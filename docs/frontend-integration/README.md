# Frontend integration guide

Backend contract documentation for the planning-copilot backend. This file is
the **milestone gate** for the Phase 1 backend: the milestone is not complete
until every section below is filled in.

Maintained by the backend branch. Updated in the same commit as any change to
`@cba/contracts` schemas, API endpoints, or fixtures.

---

## 1. Architecture

### Package ownership

| Package | Role | Deterministic or LLM |
|---|---|---|
| `@cba/contracts` | Public Zod schemas, types, fixtures, `SCHEMA_VERSION` | n/a (shapes only) |
| `@cba/core` | Cost, capacity, timeline, policy, scenario, sensitivity engines (`src/plan/*`) plus the original decision engine | 100% deterministic — sole source of user-visible numbers |
| `@cba/ai` | LLM client (Anthropic managed / mock), redaction allowlist, normalizer agents (backlog, context, task profile) | LLM proposals only, Zod-validated, one repair retry |
| `@cba/pricing` | Adapter over the docs-agents pricing snapshot with staleness metadata | deterministic |
| `@cba/api` | Services: planning, context import, capacity, usage metering, review, reports, RBAC, audit | deterministic orchestration; calls LLM only via metered wrapper |
| `@cba/db` | Prisma schema + migrations (PostgreSQL), seed | n/a |
| `apps/client/src/app/api/v1/**` | Thin route handlers (backend-owned, additive files only) | n/a |
| `tools/docs-agents` | Keeps `docs/model-pricing.md` + pricing snapshot fresh (supporting infra, never the planning engine) | n/a |

### Pricing-data flow

docs-agents (weekly CI) → `tools/docs-agents/data/pricing-snapshot.json` →
`@cba/pricing` `loadPricingTable()` (validates, adds `fetchedAt`/`isStale`) →
cost engine AI pricing + usage-metering cost attribution. Missing/invalid
snapshot degrades to fallback blended rates plus a warning — never a failure.

### Canonical request flow

```mermaid
flowchart TB
  FE[Frontend] --> Val[API validation contracts schemas]
  Val --> Norm[Context normalization provenance tagging]
  Norm --> LLM[LLM proposal layer redacted input metered and cached]
  LLM --> Engine[Deterministic planning engine cba core]
  Engine --> Scen[Scenario generation]
  Scen --> Calc[Cost capacity timeline calculation]
  Calc --> Pol[Policy filtering kept rejections]
  Pol --> Rec[Recommendation selection Pareto plus balanced]
  Rec --> Persist[Persistence and audit PlanningAnalysis AnalysisRun Recommendation AuditLog]
  Persist --> Resp[API response envelope with schemaVersion]
  Resp --> FE2[Frontend rendering]
```

Text form:

Frontend
→ API validation (`@cba/contracts` schemas)
→ context normalization (provenance tagging)
→ LLM proposal layer (`@cba/ai`, redacted input; proposals only)
→ deterministic planning engine (`@cba/core`)
→ scenario generation
→ cost/capacity/timeline calculation
→ policy filtering
→ recommendation selection
→ persistence/audit (`@cba/api` + `@cba/db`)
→ API response (contracts envelope + `schemaVersion`)
→ frontend rendering

Core invariant: **LLM outputs are proposals.** Every number rendered in the
UI is recomputed deterministically in `@cba/core`. LLM numerics enter the
engine only as discounted, overridable, provenance-tagged assumptions.

### Review and audit flow

Every planning analysis creates an `AnalysisRun` + `Recommendation` (the
existing review machinery): staffing-affecting plans get
`reviewStatus: pending`; reviewers act via `submitReviewDecision`
(approve/reject/override/request_info); report export stays blocked by
`requiresHumanReviewForExport` until resolved. Every mutation writes an
`AuditLog` row with a SHA-256 payload hash.

## 2. Local development

- Node.js 20+, pnpm 9+ (`npx pnpm` works without a global install)
- Install: `npx pnpm install`
- Database (PostgreSQL — Phase 2 retired SQLite; schema changes ship as
  committed Prisma migrations):
  - `docker compose up -d postgres` (repo root)
  - `$env:DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"`
    (PowerShell) or `export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"`
  - `npx pnpm --filter @cba/db generate`
  - `npx pnpm db:migrate:deploy`
  - `npx pnpm --filter @cba/db seed` (seeds Acme tenant, users
    `admin|manager|finance|reviewer@acme.test` / the seed-printed password, demo context,
    resource profiles)
- Backend dev server: `npx pnpm dev:client` → `/api/v1/*` on
  [http://localhost:3000](http://localhost:3000)
- Tests: `npx pnpm --filter "./packages/**" test`
- Typecheck: `npx pnpm --filter "./packages/**" build`
- Fixture regeneration: `npx pnpm --filter @cba/contracts fixtures:regen`
  and `npx pnpm --filter @cba/api fixtures:planning`
- Health check: `GET /api/v1/pricing/models` (authenticated) returns 200
  with pricing freshness when the backend is healthy.
- CI: `.github/workflows/ci.yml` — typecheck, Postgres service container,
  `prisma migrate deploy`, schema-drift check, package tests, fixture secret
  scan on every push/PR. **CI uses the mock LLM provider only and never
  requires a real Anthropic key.**

Environment variable names (values are never committed):

| Name | Used by | Purpose |
|---|---|---|
| `DATABASE_URL` | `@cba/db` | PostgreSQL connection string (required; local dev uses the docker-compose instance) |
| `AUTH_SECRET` | `apps/client` | HMAC secret for session cookies |
| `APP_URL` | `apps/client`, `@cba/api` | Base URL for links |
| `LLM_MODE` | `@cba/ai` | `managed` (default); `byok`/`private` are typed stubs |
| `LLM_PROVIDER` | `@cba/ai` | `anthropic` or `mock` (auto: mock when no key) |
| `LLM_MODEL` | `@cba/ai` | Provider model id |
| `ANTHROPIC_API_KEY` | `@cba/ai` | Server-side only; never `NEXT_PUBLIC_*` |
| `INTEGRATION_CREDENTIALS_KEY` | `@cba/api` | Secret passphrase from which the 32-byte AES-256-GCM key is derived (SHA-256). Minimum 16 characters enforced; use 32+ random characters (e.g. `openssl rand -base64 32`). Required before connecting Jira. Rotating it invalidates stored credentials (reconnect required) |

## 3. Shared schemas

- Package: `@cba/contracts` (`packages/contracts`) — zod-only, safe to import
  from frontend code.
- `SCHEMA_VERSION` (`src/version.ts`): embedded in every response envelope
  and fixture. Semver; breaking schema change ⇒ major bump ⇒ entry in the
  changelog section below.
- Envelopes (`src/errors.ts`): success `{ schemaVersion, data }`, error
  `{ schemaVersion, error: { code, message, details?, retryable } }`.
- Import example:

```ts
import { ApiErrorResponseSchema, SCHEMA_VERSION } from "@cba/contracts";
```

- Internal vs public: `@cba/core` engine types are internal; they are mapped
  to public contracts schemas at the API boundary.
- Runtime validation: the frontend should parse responses with the matching
  schema and warn on major-version mismatch (example in section 5).

## 4. API endpoints

All endpoints: session cookie auth (section 10), tenant scoping from the
session, success envelope `{ schemaVersion, data }`, error envelope per
section 9. Route files live in `apps/client/src/app/api/v1/**`.

| Method + path | Purpose | Permission | Request schema | Response `data` schema | LLM | Persists / audits |
|---|---|---|---|---|---|---|
| `POST /api/v1/analyses` | Create a planning analysis | `runAnalysis` | `CreateAnalysisRequestSchema` | `AnalysisResponseSchema` | Only for `backlogText` (normalizer + profiler, metered + cached); structured `workItems` and `workItemSource` (synced Jira items, loaded server-side) are fully deterministic | `PlanningAnalysis` + `AnalysisRun` + `Recommendation`; audit `planning_analysis.created` |
| `GET /api/v1/analyses` | List recent analyses (50) | `viewRecommendations` | — | `AnalysisResponseSchema[]` | No | — |
| `GET /api/v1/analyses/:id` | Read one analysis | `viewRecommendations` | — | `AnalysisResponseSchema` | No | — |
| `POST /api/v1/analyses/:id/recompute` | Deterministic re-run with overrides | `runAnalysis` | `RecomputeRequestSchema` | `AnalysisResponseSchema` | **Never** | New `PlanningAnalysis` version (`parentId` set); audit `plan.recomputed` |
| `GET /api/v1/context` | Stored provenance-tagged context | `viewRecommendations` | — | `CompanyContextSchema` | No | — |
| `POST /api/v1/context/import` | Pilot JSON context import | `manageAssumptions` | `ContextImportSchema` | `CompanyContextSchema` | No | `CompanyContext` + `ContextFactLog` + `ResourceProfile` rows; audit `context.imported` |
| `GET /api/v1/capacity` | Utilization, bottlenecks, intern planning | `viewRecommendations` | — | `CapacityReportResponseSchema` | No | — |
| `GET /api/v1/usage` | Month-to-date AI usage vs limits | `adminSettings` | — | `UsageSummaryResponseSchema` | No | — |
| `GET /api/v1/pricing/models` | Model pricing + freshness | any session | — | `PricingModelsResponseSchema` | No | — |
| `GET /api/v1/integrations` | Connection status per provider (never credentials) | `manageIntegrations` | — | `IntegrationsResponseSchema` | No | — |
| `POST /api/v1/integrations/jira/connect` | Connect Jira Cloud (validated against `/myself` before storing; credentials encrypted at rest) | `manageIntegrations` | `JiraConnectRequestSchema` | `IntegrationsResponseSchema` | No | `IntegrationConnection`; audit `integration.connected` |
| `POST /api/v1/integrations/jira/disconnect` | Disconnect + clear credentials (synced items retained) | `manageIntegrations` | — | `IntegrationsResponseSchema` | No | audit `integration.disconnected` |
| `POST /api/v1/integrations/jira/sync` | Manual backlog pull (paginated JQL, hash-based upsert) | `manageIntegrations` | `JiraSyncRequestSchema` | `SyncRunResponseSchema` | No | `ExternalWorkItem` rows + `IntegrationSyncRun`; audit `integration.sync_completed` / `integration.sync_failed` (counts only) |
| `GET /api/v1/work-items` | Synced normalized tracker items for selection UIs | `viewRecommendations` | — | `WorkItemsResponseSchema` | No | — |
| `GET /api/v1/reviews` | Pending review queue (recommendations awaiting human review) | `viewRecommendations` | — | `ReviewsResponseSchema` | No | — |
| `POST /api/v1/analyses/:id/review` | Submit a review decision (approve/reject/override/request_info; reasonCode + reason mandatory, `selectedOption` required for override) | `reviewRecommendations` | `SubmitReviewRequestSchema` | `ReviewDecisionResponseSchema` | No | `ReviewDecision` + `Recommendation.reviewStatus`; audit `review.decision` / `review.override` |
| `POST /api/v1/analyses/:id/export` | Export a decision-support report (blocked with `CONFLICT` + `details.reason: "review_required"` until required review is approved/overridden) | `exportReports` | `ExportReportRequestSchema` | `ReportExportResponseSchema` | No | `ReportExport`; audit `report.exported` |
| `GET /api/v1/reports` | Previously exported reports, newest first | `exportReports` | — | `ReportsResponseSchema` | No | — |
| `POST /api/v1/auth/password` | Change own password (current password re-verified; min 12 chars) | any session | `ChangePasswordRequestSchema` | `ChangePasswordResponseSchema` | No | audit `user.password_changed` (no password material) |

Behavior notes:

- **Status codes:** 200 (GET), 201 (POST create/recompute/import), errors per
  section 9 mapping.
- **Timeouts:** LLM calls abort at 60s per call (`TIMEOUT`, retryable).
  Deterministic recompute is sub-second on typical inputs.
- **Idempotency:** GETs are safe. `recompute` with identical overrides
  reproduces byte-identical scenario JSON (creates a new version row).
  `POST /analyses` with identical `backlogText` reuses the LLM cache (no new
  provider spend) but creates a new analysis record.
- **Retries:** retry only when `error.retryable` is true
  (`LLM_UNAVAILABLE`, `PRICING_UNAVAILABLE`, `RATE_LIMITED`, `TIMEOUT`), with
  backoff; honor `details.retryAfterSeconds` when present.
- **Usage limits:** limits are checked before any LLM call; failed provider
  calls never consume the included quota; cache hits are never billed.
- **Request IDs:** every `/api/v1` response (and `POST /api/login`) carries an
  `x-request-id` header matching one structured server log line — include it
  in bug reports.
- **Mutation guards (CSRF defense-in-depth):** mutating `/api/v1` requests
  with a cross-origin `Origin` header return `FORBIDDEN`; non-JSON content
  types return `VALIDATION_ERROR`. Send `content-type: application/json`
  (body-less POSTs may omit it).
- **Login rate limiting:** repeated failed `POST /api/login` attempts
  (per IP + email) return the `RATE_LIMITED` envelope with
  `details.retryAfterSeconds` and a `Retry-After` header.

### Jira integration flow (Phase 2)

1. Admin connects: `POST /api/v1/integrations/jira/connect` with site base
   URL (`https://<site>.atlassian.net` only), account email, and API token.
   **Prefer a dedicated Jira service account with a scoped, expiring token.**
   Credentials are validated against Jira before storage, encrypted with
   AES-256-GCM, and never appear in any response, fixture, or log. This
   API-token posture is the pilot architecture; OAuth 2.0 (3LO) is the
   planned production upgrade.
2. Admin pulls the backlog: `POST /api/v1/integrations/jira/sync` (optional
   `projectKey` or raw `jql`, `maxItems` cap 500). Issues are mapped to
   normalized `WorkItemInput` shapes (ADF descriptions flattened to plain
   text, "is blocked by" links become `dependencies`, story points from
   common custom fields) and upserted by `(company, provider, externalKey)`
   with hash-based change detection.
3. Anyone with `viewRecommendations` lists items: `GET /api/v1/work-items`
   (includes a `prohibitedDataFlagged` boolean per item from the
   deterministic safety scan).
4. Analyses reference items server-side:
   `POST /api/v1/analyses` with `workItemSource: { provider: "jira", externalKeys?: [...] }`.
   The backend loads the stored normalized items itself — the frontend never
   echoes issue contents back, and this path never calls the LLM.

## 5. Frontend-safe API examples

Documentation only — the backend branch adds no client code. A minimal
type-safe fetch wrapper:

```ts
import {
  AnalysisResponseSchema,
  ApiErrorResponseSchema,
  apiResponseSchema,
  CreateAnalysisRequestSchema,
  RETRYABLE_ERROR_CODES,
  SCHEMA_VERSION,
  type AnalysisResponse,
  type ApiError,
  type CreateAnalysisRequest,
} from "@cba/contracts";

export class ApiRequestError extends Error {
  constructor(readonly apiError: ApiError) {
    super(apiError.message);
  }
}

export async function createAnalysis(
  input: CreateAnalysisRequest,
  { timeoutMs = 120_000 }: { timeoutMs?: number } = {},
): Promise<AnalysisResponse> {
  // 1. Validate the request before sending.
  const body = CreateAnalysisRequestSchema.parse(input);

  // 2. AbortController-based timeout.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch("/api/v1/analyses", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin", // session cookie auth
      signal: controller.signal,
    });
    const json = await response.json();

    // 3. Structured error handling.
    if (!response.ok) {
      const parsed = ApiErrorResponseSchema.parse(json);
      // Retry guidance: only when parsed.error.retryable is true.
      throw new ApiRequestError(parsed.error);
    }

    // 4. Runtime response validation + version drift warning.
    const envelope = apiResponseSchema(AnalysisResponseSchema).parse(json);
    if (envelope.schemaVersion.split(".")[0] !== SCHEMA_VERSION.split(".")[0]) {
      console.warn(`contracts major version mismatch: ${envelope.schemaVersion} vs ${SCHEMA_VERSION}`);
    }
    return envelope.data;
  } finally {
    clearTimeout(timer);
  }
}
```

Recompute (deterministic; safe to call on every assumption-slider commit):

```ts
import { RecomputeRequestSchema, type RecomputeOverrides } from "@cba/contracts";

export async function recompute(id: string, overrides: RecomputeOverrides) {
  const body = RecomputeRequestSchema.parse({ overrides });
  const response = await fetch(`/api/v1/analyses/${id}/recompute`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    credentials: "same-origin",
  });
  // ...validate as above. Never triggers an LLM call or AI spend.
}
```

## 6. Frontend field mapping

| Surface / element | Backend source |
|---|---|
| Plan Composer: plan card list | `AnalysisResponse.scenarioSet.candidates[]` (`ExecutionPlanSchema`) |
| Plan Composer: recommended badge | `scenarioSet.recommendedPlanId` (equals `named.balanced`) |
| Plan Composer: cost display | `plan.cost.total` (triplet) + per-bucket breakdown `labor/ai/mentor/reviewer/qa/securityReview/coordination/rework` |
| Plan Composer: timeline display | `plan.durationWeeks` (triplet), `plan.schedule[]` (start/finish/slack per packet), `plan.criticalPath[]` |
| Plan Composer: confidence ranges | `plan.confidence`, `AnalysisResponse.confidence`, all triplets render as O/E/P ranges — never point estimates |
| Plan Composer: assumptions panel | `AnalysisResponse.assumptions[]` (`{ text, provenance }` — render provenance badges) + `plan.cost.assumptions[]` |
| Plan Composer: warnings | `AnalysisResponse.warnings[]` + `plan.warnings[]` |
| Plan Composer: clarification questions | `AnalysisResponse.clarifications[]` (`{ question, relatedPath?, reason }`) |
| Plan Composer: approval gate | `requiresHumanReview` + `reviewStatus` (`pending` blocks export; `approved`/`overridden` unblock) |
| Plan Composer: source/methodology drill-down | `plan.cost.assumptions`, `sensitivity[]`, `includedDataCategories`, `pricingFetchedAt`, `contextSnapshotAt` |
| Scenario Simulator: scenario cards | `scenarioSet.named` (cheapest/fastest/lowest_risk/balanced/ai_heavy/engineer_heavy/intern_friendly) + `plan.tags` |
| Scenario Simulator: Pareto view | `plan.paretoOptimal`, `plan.dominatedBy[]` |
| Scenario Simulator: rejected plans | `scenarioSet.rejected[]` with `plan.rejectionReasons[]` (`{ code, message, bindingConstraint }`) |
| Scenario Simulator: what-if controls | `RecomputeOverridesSchema` fields → `POST .../recompute` |
| Capacity Board: utilization rows | `CapacityReportResponse.utilization[]` (`flag`: over_allocated/at_risk/healthy/under_utilized) |
| Capacity Board: bottleneck alerts | `CapacityReportResponse.bottlenecks[]` (`bindingConstraint` names the limit) |
| Task-assignment views | `plan.assignments[]` (packet → resource ref + share + executionMode) joined with `plan.resources[]` (role-level labels — never person names) |
| Intern planning | `CapacityReportResponse.internPlanning` (`recommendedInternRange`, `supportedByMentorCapacity`, notes) |
| Mentor-capacity view | `internPlanning.mentorHoursPerWeekAvailable` + `MENTOR_CAPACITY_EXCEEDED` rejections |
| Reviewer-capacity view | `CapacityReportResponse.reviewer` (`maxAiPacketsPerWeek` = AI throughput bound) |
| Sensitivity results | `AnalysisResponse.sensitivity[]` (`variable`, `description`, `flipMultiplier`, impact percentages) |
| Usage/limit displays | `GET /api/v1/usage` (`remainingIncludedUsd`, `policy`) + `USAGE_LIMIT_EXCEEDED` error state |
| Pricing freshness badge | `GET /api/v1/pricing/models` (`fetchedAt`, `isStale`) and `AnalysisResponse.pricingFetchedAt` (null = fallback rates used) |
| Predicted-vs-actual views | Phase 4 (calibration) — not implemented |

## 7. Deterministic recomputation

`POST /api/v1/analyses/:id/recompute` re-runs the engines from the stored
normalized inputs. **It never calls the LLM** — cached task understanding
(normalized items, profiles) is reused as-is.

Recompute without any LLM call (send as `RecomputeOverrides`):

| User edit | Override field |
|---|---|
| Labor / intern rates | `laborRateMultiplier` |
| Effort estimates / scope percentage | `effortMultiplier` / `scopePct` |
| Resource quantities / capacity / AI tooling availability | `aiToolingAvailable`, capacity multipliers |
| Mentor availability | `mentorCapacityMultiplier` |
| Reviewer availability | `reviewerCapacityMultiplier` |
| Model prices / AI model choice | `aiPriceMultiplier` |
| Budget | `budgetUsd` |
| Deadline | `deadlineWeeks` |
| Risk tolerance | `riskTolerance` |
| Uncertainty multipliers | `uncertaintyMultiplier` |

Requires a NEW `POST /api/v1/analyses` (invalidates cached task
understanding, may call the LLM):

- Task titles, descriptions, or acceptance criteria change
- New or removed work items; changed dependencies
- A different goal
- Context re-import that changes work items

Context edits via `POST /api/v1/context/import` do not auto-invalidate
existing analyses; each analysis pins its `contextSnapshotAt`, so the UI
should offer "re-run with updated context" when
`context.updatedAt > analysis.contextSnapshotAt`.

## 8. Fixtures

Location: `packages/contracts/fixtures/*.json`. Every fixture embeds
`schemaVersion`, passes Zod validation in `contracts.test.ts`, and contains
no secrets (CI-scanned).

Every fixture is registered in `packages/contracts/src/fixture-schemas.ts`
(fixture name → schema); the contract test fails if a fixture is missing,
unregistered, or schema-invalid.

Current catalog:

| Fixture | Schema | Description |
|---|---|---|
| `error-validation` | `ApiErrorResponseSchema` | 400 body when request validation fails |
| `error-authentication` | `ApiErrorResponseSchema` | 401 body when no valid session |
| `error-rate-limit` | `ApiErrorResponseSchema` | 429 body with retry-after detail |
| `error-timeout` | `ApiErrorResponseSchema` | 504 body for analysis timeout |
| `error-usage-limit-exceeded` | `ApiErrorResponseSchema` | 429 body when the monthly included AI usage is exhausted |
| `llm-unavailable` | `ApiErrorResponseSchema` | 503 body when the AI provider is down (retryable) |
| `context-import-template` | `ContextImportSchema` | Pilot-facing JSON import template (hand-authored reference) |
| `context-complete` | `CompanyContextSchema` | Stored context from the full template; completeness 1.0 |
| `context-missing-fields` | `CompanyContextSchema` | Sparse import; lowered completeness + `missingFacts` |
| `context-contradictory` | `CompanyContextSchema` | Mentor capacity conflict; both values kept in `factMeta` |
| `analysis-success` | envelope(`AnalysisResponseSchema`) | Full successful analysis with candidates, sensitivity, assumptions |
| `scenarios-multiple-staffing` | envelope(`ScenarioSetSchema`) | The scenario set alone (multiple staffing compositions) |
| `scenario-cheapest` | `{ schemaVersion, plan }` | Named card: lowest expected cost |
| `scenario-fastest` | `{ schemaVersion, plan }` | Named card: shortest expected duration |
| `scenario-lowest-risk` | `{ schemaVersion, plan }` | Named card: lowest composite risk |
| `scenario-balanced-recommendation` | `{ schemaVersion, plan }` | Named card: balanced pick (the recommendation) |
| `scenario-ai-heavy` | `{ schemaVersion, plan }` | AI implementation with human review |
| `scenario-engineer-heavy` | `{ schemaVersion, plan }` | Engineer-led delivery |
| `scenario-intern-friendly` | `{ schemaVersion, plan }` | Intern pod with mentor + structured review |
| `scenario-insufficient-mentor-capacity` | `{ schemaVersion, plan }` | Rejected plan: mentor capacity binding constraint |
| `scenario-insufficient-reviewer-capacity` | `{ schemaVersion, plan }` | Rejected plan: reviewer capacity binding constraint |
| `scenario-too-many-interns` | `{ schemaVersion, plan }` | Rejected plan: intern count exceeds supported range |
| `analysis-no-viable-plan` | envelope(`AnalysisResponseSchema`) | Every candidate rejected; structured reasons kept |
| `analysis-missing-information` | envelope(`AnalysisResponseSchema`) | Sparse context: clarification questions + lowered confidence |
| `analysis-low-confidence` | envelope(`AnalysisResponseSchema`) | Low-confidence variant of the sparse-context run |
| `analysis-conflicting-information` | envelope(`AnalysisResponseSchema`) | Contradictory context surfaced as warnings |
| `pricing-unavailable` | envelope(`AnalysisResponseSchema`) | Pricing snapshot down: fallback rates + warning, `pricingFetchedAt: null` |
| `analysis-high-risk-approval-required` | envelope(`AnalysisResponseSchema`) | AI on security-sensitive work: explicit approval required |
| `analysis-approved` | envelope(`AnalysisResponseSchema`) | Post-review state: `reviewStatus: approved` |
| `analysis-rejected` | envelope(`AnalysisResponseSchema`) | Post-review state: `reviewStatus: rejected` |
| `usage-summary` | envelope(`UsageSummaryResponseSchema`) | Month-to-date usage vs policy |
| `pricing-models` | envelope(`PricingModelsResponseSchema`) | Model pricing with freshness metadata |
| `jira-connect-request` | `JiraConnectRequestSchema` | Connect body template (placeholder token) |
| `integrations-status` | envelope(`IntegrationsResponseSchema`) | Connection status list (Jira connected) |
| `sync-run-summary` | envelope(`SyncRunResponseSchema`) | Successful sync-run counts |
| `work-items-imported` | envelope(`WorkItemsResponseSchema`) | Synced normalized Jira items |
| `error-integration-not-connected` | `ApiErrorResponseSchema` | 409 body when Jira is not connected |
| `error-integration-auth-failed` | `ApiErrorResponseSchema` | 502 body when Jira rejects stored credentials |
| `reviews-pending` | envelope(`ReviewsResponseSchema`) | Review queue with a planning-analysis entry and a legacy entry |
| `review-decision-approved` | envelope(`ReviewDecisionResponseSchema`) | Successful approve decision |
| `report-export-markdown` | envelope(`ReportExportResponseSchema`) | Exported markdown report |
| `reports-list` | envelope(`ReportsResponseSchema`) | Export history (markdown + json entries) |
| `error-review-required` | `ApiErrorResponseSchema` | 409 body when export is blocked pending human review |
| `password-changed` | envelope(`ChangePasswordResponseSchema`) | Successful password change |

Regeneration (deterministic; review the git diff):

- Context fixtures: `npx pnpm --filter @cba/contracts fixtures:regen`
- Planning fixtures (run the real engines, no DB/LLM):
  `npx pnpm --filter @cba/api fixtures:planning`

Hand-authored seeds (`context-import-template`, `error-*`, `llm-unavailable`,
`usage-summary`, `pricing-models`) are never overwritten by generators.

Contract-test command: `npx pnpm --filter @cba/contracts test`

### Context import format (pilots, pre-UI)

Pilots load company context by POSTing JSON matching `ContextImportSchema`
(see `context-import-template` fixture for a complete worked example) to the
import endpoint `POST /api/v1/context/import` (section 4). Validation failures return
`VALIDATION_ERROR` with Zod issues in `details.issues`. On success the server
converts the import to provenance-tagged stored context
(`buildCompanyContext`): every provided fact is `company_provided`, every
absent weighted fact appears in `missingFacts` and lowers
`completenessScore` per the documented `COMPLETENESS_WEIGHTS`.

## 9. Errors

Stable shape: `{ schemaVersion, error: { code, message, details?, retryable } }`.

| Code | HTTP | Retryable | Recommended frontend behavior |
|---|---|---|---|
| `VALIDATION_ERROR` | 400 | no | Show field errors from `details.issues` |
| `UNAUTHORIZED` | 401 | no | Redirect to login |
| `FORBIDDEN` | 403 | no | Show permission message; hide action |
| `NOT_FOUND` | 404 | no | Show not-found state |
| `CONFLICT` | 409 | no | Reload resource, prompt user |
| `CONTRADICTORY_CONTEXT` | 409 | no | Surface both conflicting values; link to context |
| `NO_VIABLE_PLAN` | 422 | no | Render structured rejection reasons |
| `MISSING_INFORMATION` | 422 | no | Render clarification questions |
| `INTEGRATION_NOT_CONNECTED` | 409 | no | Prompt admin to connect the provider (Admin → Integrations) |
| `RATE_LIMITED` | 429 | yes | Backoff using `details.retryAfterSeconds` |
| `USAGE_LIMIT_EXCEEDED` | 429 | no | Show usage limit state; link to usage page |
| `INTEGRATION_AUTH_FAILED` | 502 | no | Prompt admin to reconnect with a valid token |
| `INTEGRATION_UNAVAILABLE` | 503 | yes | Provider is down; retry with backoff |
| `INTERNAL` | 500 | no | Generic error state |
| `LLM_INVALID_OUTPUT` | 502 | no | Suggest retry later; report |
| `LLM_UNAVAILABLE` | 503 | yes | Retry with backoff |
| `PRICING_UNAVAILABLE` | 503 | yes | Results may still render with fallback rates + warning |
| `TIMEOUT` | 504 | yes | Retry with backoff |

## 10. Authentication and authorization

- Session: `cba_session` HMAC-SHA256-signed cookie (`AUTH_SECRET`), httpOnly,
  sameSite lax, 7-day maxAge. Set by `POST /api/login`, cleared by
  `POST /api/logout`.
- Roles: `manager`, `finance_analyst`, `reviewer`, `admin`. Permission keys
  enforced in `@cba/api` (`can`/`assertCan`). Per-endpoint keys documented in
  section 4.
- Organization scoping: `companyId` always comes from the session, never from
  the request body.
- Password change: `POST /api/v1/auth/password`
  (`ChangePasswordRequestSchema`; re-verifies the current password, min 12
  chars). Wrong current password returns `UNAUTHORIZED` without clearing the
  session.
- Login brute-force protection: failed attempts are rate-limited per
  IP + email (`RATE_LIMITED` envelope + `Retry-After`).
- Limitations: single company per user; no SSO/OIDC/MFA (Phase 4, not
  implemented).

## 11. Persistence and audit

### Models (Prisma, `packages/db/prisma/schema.prisma`)

| Model | Role |
|---|---|
| `PlanningAnalysis` | Full planning payload: context snapshot, normalized inputs, scenario set, sensitivity, clarifications, assumptions, warnings, included data categories, LLM meta, confidence, `parentId` for recompute versions |
| `AnalysisRun` + `Recommendation` | Created per analysis so the existing review/approval/export machinery applies unchanged (`reviewStatus` lives on `Recommendation`) |
| `ReviewDecision` | Approve/reject/override/request_info with snapshots |
| `ReportExport` | Gated exports (blocked while review is pending) |
| `CompanyContext` / `ContextFactLog` / `ResourceProfile` | Stored context, append-only provenance history, role-level capacity rows |
| `LlmUsageEvent` / `UsagePolicy` / `LlmAnalysisCache` | Usage metering, limits, and the input-hash output cache |
| `ExternalWorkItem` | Synced tracker items: relational keys/status plus `normalizedJson` (WorkItemInput) and trimmed `rawJson`; unique per `(company, provider, externalKey)` |
| `IntegrationSyncRun` | Per-sync history: status, created/updated/unchanged counts, errors |
| `AuditLog` | Every mutation, SHA-256 payload hash |
| `OutcomeRecord` | Actuals — the Phase 4 calibration seed (predicted-vs-actual) |

### Analysis lifecycle

`complete` (no review needed) | `review_required` (staffing/AI-sensitive
work; `Recommendation.reviewStatus: pending`) | `failed` (no viable plan).
Review decisions move `reviewStatus` to
`approved`/`rejected`/`overridden`/`info_requested`; export unblocks on
`approved`/`overridden` only.

### Versioning and recomputation history

Recompute never mutates an analysis: it creates a new `PlanningAnalysis`
with `parentId` pointing at its source and `overridesJson` recording what
changed. Walking the `parentId` chain reproduces the full recomputation
history.

### Audit event catalog (planning additions)

`planning_analysis.created`, `plan.recomputed`, `context.imported`,
`integration.connected`, `integration.disconnected`,
`integration.sync_completed`, `integration.sync_failed`, plus the
existing `analysis_run.created`, `recommendation.generated`,
`review.decision`, `report.exported`, `prohibited_data.detected`,
`misuse.automated_hiring_attempt`. Audit payloads for LLM activity carry
hashes and data-category lists, never prompt bodies; sync audits carry
counts only, never issue contents.

Calibration records: Phase 4 placeholder (`OutcomeRecord` exists; the
predicted-vs-actual comparison store lands with the Delivery Watchtower).

## 12. Secrets and security

Server-side only, never in frontend source, `NEXT_PUBLIC_*` variables,
browser responses, fixtures, logs, or commits:

`CURSOR_API_KEY`, `ANTHROPIC_API_KEY` (and any future LLM provider keys),
Jira/Slack/GitHub credentials, `DATABASE_URL` credentials, OAuth secrets,
`AUTH_SECRET`, `INTEGRATION_CREDENTIALS_KEY`.

Jira credentials specifically: accepted only by the connect endpoint,
validated against Jira, then AES-256-GCM-encrypted into
`IntegrationConnection.credentialsJson`. Status responses expose the site
host only. Raw synced payloads are trimmed to the mapped fields (no
comments, avatars, or personal emails).

CI scans `packages/contracts/fixtures` for secret-shaped strings on every
run. Early testing uses synthetic or explicitly approved non-sensitive data
only.

Data minimization: labor rates, salaries, and budgets are excluded from LLM
prompts by default (`allowRatesInPrompts` per-company opt-in). Every analysis
records which data categories were included in its prompts.

## 13. Branch integration

- **Ownership:** `apps/marketing/**` is cofounder-owned and frozen for the
  backend branch. Backend additions inside `apps/client` are additive-only
  under `src/app/api/v1/**` — no existing frontend file was modified.
- **Backend commits required per surface:** everything on the backend branch
  through the fixture-set commit; the whole Phase 1 sequence merges as one
  reviewed unit (small commits, each green).
- **Package dependency order:** `@cba/contracts` → `@cba/pricing` →
  `@cba/core` → `@cba/ai` → `@cba/db` → `@cba/api` → route handlers.
- **Safe cherry-picks before full merge:** the `@cba/contracts` commits and
  fixture commits (zod-only, no backend runtime deps).
- **Likely conflicts + mitigation:** `pnpm-lock.yaml` (regenerate on rebase:
  `npx pnpm install`; never hand-merge) and root `package.json`. Nothing
  else is shared between the branches.
- **Recommended merge order:** backend branch → main first; frontend branch
  rebases onto main, then wires surfaces against the live endpoints.
- **Schema synchronization:** pin `@cba/contracts` via the workspace; on
  rebase re-run `npx pnpm --filter @cba/contracts test`. Breaking schema
  changes bump the major of `SCHEMA_VERSION` and are listed in the
  changelog below; runtime major-version mismatch should log a console
  warning (pattern in section 5).
- **Fixture updates:** after any engine change, regenerate
  (`fixtures:regen`, `fixtures:planning`) and review the diff.
- **Pre-merge verification:**
  `npx pnpm --filter @cba/contracts test; npx pnpm --filter @cba/api test; npx pnpm --filter @cba/client build`

## 14. Frontend integration checklist

1. `npx pnpm install`, set `DATABASE_URL`, run `db push` + `seed`
   (section 2); log in as `manager@acme.test`.
2. Import `@cba/contracts` and render each fixture through your components
   first (`loadFixture` in tests/stories, or import the JSON directly) —
   every UI state below has a fixture:
   success, no-viable-plan, missing-information, low-confidence,
   conflicting-information, pricing-unavailable, high-risk approval,
   approved, rejected, each named scenario card, capacity-violation
   rejections, all error envelopes.
3. Wire the Context Hub flow: `POST /api/v1/context/import` with the
   `context-import-template` fixture body → render `completenessScore`,
   `missingFacts`, provenance badges from `factMeta`.
4. Wire Plan Composer: `POST /api/v1/analyses` (structured `workItems`
   first — deterministic, no key needed) → render candidates, ranges,
   assumptions, clarifications, warnings.
5. Wire the assumption editor to `POST /api/v1/analyses/:id/recompute` —
   verify edits listed in section 7 never hit the LLM (usage summary
   unchanged) and update numbers in place.
6. Wire Scenario Simulator from `scenarioSet.named` + Pareto flags +
   `rejected[].rejectionReasons`.
7. Wire Capacity Board from `GET /api/v1/capacity`; always render the
   human-review notice on staffing outputs.
8. Handle every error code in section 9, retrying only `retryable` codes.
9. Render approval gates from `requiresHumanReview`/`reviewStatus`; keep
   export disabled until `approved`/`overridden`.
10. Show freshness: `pricingFetchedAt` (null ⇒ fallback-rate warning) and
    `contextSnapshotAt` vs current context `updatedAt`.
11. Wire the Jira admin flow (admin role): connect →
    `POST /api/v1/integrations/jira/connect` (never store or re-display the
    token), sync → `POST .../jira/sync`, render `GET /api/v1/work-items`,
    then start analyses with `workItemSource` instead of copying items into
    the request. Handle `INTEGRATION_NOT_CONNECTED` / `INTEGRATION_AUTH_FAILED` /
    `INTEGRATION_UNAVAILABLE` per section 9.
12. Run `npx pnpm --filter @cba/contracts test` and the pre-merge
    verification commands (section 13) before merging.

## Changelog

- `1.3.0` (additive) — the capacity report gains `absorptionCeiling`
  (`reviewHoursPerWeekAvailable`, `reviewHoursPerWeekRequiredAtFullAi`,
  `maxAiThroughputMultiplier`, `bindingConstraint`, `notes`): a
  deterministic measure of how much AI-agent output the org's review
  capacity can merge, computed from resource profiles and the synced
  backlog. `GET /api/v1/capacity` now grounds intern-suitable volume and
  the ceiling in synced work items. `REVIEWER_CAPACITY_EXCEEDED`
  rejections state the sustainable share of the required review load and
  name the reviewer-bound timeline. The task profiler contributes
  `reviewIntensity`, evidence quotes, and missing-information
  clarifications (LLM proposals only; all math stays deterministic).
  Fixtures regenerated; `capacity-report` includes the ceiling.
- `1.2.0` (Phase 3, additive) — review, report, and account endpoints join
  the public contract: `GET /api/v1/reviews`,
  `POST /api/v1/analyses/:id/review`, `POST /api/v1/analyses/:id/export`,
  `GET /api/v1/reports`, `POST /api/v1/auth/password`. New schemas
  (`SubmitReviewRequestSchema`, `ReviewDecisionResponseSchema`,
  `ReviewsResponseSchema`, `ExportReportRequestSchema`,
  `ReportExportResponseSchema`, `ReportsResponseSchema`,
  `ChangePasswordRequestSchema`, `ChangePasswordResponseSchema`); six new
  fixtures (`reviews-pending`, `review-decision-approved`,
  `report-export-markdown`, `reports-list`, `error-review-required`,
  `password-changed`). Infrastructure additions (no contract change):
  unauthenticated `GET /api/health`, `x-request-id` response header,
  structured request logging, login rate limiting, origin/content-type
  mutation guards, production startup validation.
- `1.1.0` (Phase 2, additive) — PostgreSQL + migrations replace SQLite +
  `db push`. New integration schemas (`JiraConnectRequestSchema`,
  `IntegrationsResponseSchema`, `JiraSyncRequestSchema`,
  `SyncRunResponseSchema`, `WorkItemsResponseSchema`,
  `ExternalWorkItemResponseSchema`, `WorkItemSourceSchema`); new optional
  `CreateAnalysisRequest.workItemSource` field (canonical Jira → analysis
  path); new error codes `INTEGRATION_NOT_CONNECTED`,
  `INTEGRATION_AUTH_FAILED`, `INTEGRATION_UNAVAILABLE`; six new fixtures
  (`jira-connect-request`, `integrations-status`, `sync-run-summary`,
  `work-items-imported`, `error-integration-not-connected`,
  `error-integration-auth-failed`). New endpoints under
  `/api/v1/integrations/**` and `/api/v1/work-items`. The legacy
  `github_jira` provider id was renamed to `jira` across the contract, DB
  enum, and fixtures before first external use (GitHub will get its own id
  when it arrives).
- `1.0.0` — initial contracts package: version constant, error envelope,
  error fixtures. Added context/resource schemas with provenance model and
  the pilot JSON import template. Added plan/scenario schemas
  (`ExecutionPlanSchema`, `ScenarioSetSchema`, `SensitivityResultSchema`)
  and API request/response schemas (`CreateAnalysisRequestSchema`,
  `AnalysisResponseSchema`, `RecomputeRequestSchema`,
  `CapacityReportResponseSchema`, `UsageSummaryResponseSchema`,
  `PricingModelsResponseSchema`).
