/**
 * End-to-end HTTP smoke test against a deployed (or local) instance, using
 * the permanent synthetic smoke tenant. Deterministic path only: structured
 * work items, no LLM calls, no real customer data.
 *
 * Prepare the tenant first (once, or to reset it):
 *   SMOKE_PASSWORD=... npx pnpm --filter @cba/db smoke:reset
 *
 * Run:
 *   SMOKE_BASE_URL=https://<staging-host> \
 *   SMOKE_EMAIL=smoke-admin@synthetic.invalid \
 *   SMOKE_PASSWORD=... \
 *   node scripts/smoke-test.mjs
 *
 * Exit code 0 = all checks passed.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE_URL = (process.env.SMOKE_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const EMAIL = process.env.SMOKE_EMAIL ?? "smoke-admin@synthetic.invalid";
const PASSWORD = process.env.SMOKE_PASSWORD;

if (!PASSWORD) {
  console.error("smoke-test: SMOKE_PASSWORD is required");
  process.exit(1);
}

const fixturePath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "packages", "contracts", "fixtures", "context-import-template.json",
);
const contextTemplate = JSON.parse(readFileSync(fixturePath, "utf8"));

let cookie = "";
let passed = 0;

function check(name, condition, detail = "") {
  if (!condition) {
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok    ${name}`);
}

async function api(method, path, body) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  let json = null;
  try {
    json = await response.clone().json();
  } catch {
    /* non-JSON (e.g. redirects) */
  }
  return { response, json };
}

// 1. Health — must be up, and pricing degradation must not read as down.
{
  const { response, json } = await api("GET", "/api/health");
  check("GET /api/health responds 200", response.status === 200, `status ${response.status}`);
  check("health status is ok or degraded", json?.status === "ok" || json?.status === "degraded", JSON.stringify(json));
  check("health exposes a request-safe payload", JSON.stringify(json).includes("checks"));
}

// 2. Login with the smoke admin (form POST, expects 303 + session cookie).
{
  const form = new URLSearchParams({ email: EMAIL, password: PASSWORD });
  const response = await fetch(`${BASE_URL}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form,
    redirect: "manual",
  });
  const setCookie = response.headers.get("set-cookie") ?? "";
  const match = setCookie.match(/cba_session=[^;]+/);
  check("POST /api/login sets a session", response.status === 303 && Boolean(match), `status ${response.status}`);
  check("login response carries x-request-id", Boolean(response.headers.get("x-request-id")));
  cookie = match ? match[0] : "";
}

// 3. Import synthetic company context.
{
  const { response } = await api("POST", "/api/v1/context/import", contextTemplate);
  check("POST /api/v1/context/import responds 201", response.status === 201, `status ${response.status}`);
}

// 4. Create a deterministic analysis from structured work items (no LLM).
let analysisId = "";
{
  const { response, json } = await api("POST", "/api/v1/analyses", {
    goal: "Smoke: ship the synthetic portal work",
    workItems: contextTemplate.work.items,
    constraints: { budgetUsd: null, deadlineWeeks: null },
  });
  check("POST /api/v1/analyses responds 201", response.status === 201, JSON.stringify(json)?.slice(0, 300));
  analysisId = json?.data?.id ?? "";
  check("analysis has an id and scenario set", Boolean(analysisId) && Boolean(json?.data?.scenarioSet));
  check("response carries x-request-id", Boolean(response.headers.get("x-request-id")));
}

// 5. Read it back and recompute deterministically.
{
  const { response } = await api("GET", `/api/v1/analyses/${analysisId}`);
  check("GET /api/v1/analyses/:id responds 200", response.status === 200, `status ${response.status}`);

  const recompute = await api("POST", `/api/v1/analyses/${analysisId}/recompute`, {
    overrides: { effortMultiplier: 1.2 },
  });
  check("POST recompute responds 201", recompute.response.status === 201, `status ${recompute.response.status}`);
}

// 6. Export before review must be blocked (CONFLICT review_required)
//    whenever the recommendation requires human review.
{
  const { response, json } = await api("POST", `/api/v1/analyses/${analysisId}/export`, { format: "markdown" });
  if (response.status === 409) {
    check("export blocked pending review", json?.error?.code === "CONFLICT" && json?.error?.details?.reason === "review_required");
    const review = await api("POST", `/api/v1/analyses/${analysisId}/review`, {
      decision: "approve",
      reasonCode: "smoke_test",
      reason: "Synthetic smoke-test approval.",
    });
    check("POST review approve responds 201", review.response.status === 201, `status ${review.response.status}`);
  } else {
    check("export allowed without review (no human review required)", response.status === 201, `status ${response.status}`);
  }
}

// 7. Export after approval + report list.
{
  const { response, json } = await api("POST", `/api/v1/analyses/${analysisId}/export`, { format: "markdown" });
  check("POST export responds 201 after approval", response.status === 201, `status ${response.status}`);
  check("report content is decision-support-labelled", String(json?.data?.content ?? "").includes("Decision support only"));

  const reports = await api("GET", "/api/v1/reports");
  check("GET /api/v1/reports lists the export", reports.response.status === 200 && (reports.json?.data?.reports?.length ?? 0) > 0);
}

// 8. Reviews queue and pricing endpoints respond.
{
  const reviews = await api("GET", "/api/v1/reviews");
  check("GET /api/v1/reviews responds 200", reviews.response.status === 200);
  const pricing = await api("GET", "/api/v1/pricing/models");
  check("GET /api/v1/pricing/models responds 200", pricing.response.status === 200);
}

// 9. Auth guard: no cookie means UNAUTHORIZED.
{
  cookie = "";
  const { response, json } = await api("GET", "/api/v1/analyses");
  check("unauthenticated request is rejected", response.status === 401 && json?.error?.code === "UNAUTHORIZED");
}

console.log(`\nSmoke test passed (${passed} checks) against ${BASE_URL}`);
