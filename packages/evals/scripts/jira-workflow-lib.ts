/**
 * Shared harness for the synthetic-Jira workflow evaluation.
 *
 * Runs the ACTUAL product pipeline — @cba/api services against a real
 * Postgres — from synthetic Jira-shaped JSON:
 *
 *   fixture issues → connectJira/syncJira (injected fetch, real mapping
 *   code) → createPlanningAnalysis (workItemSource path, deterministic)
 *   and/or (backlogText path, REAL LLM normalizer + profiler) →
 *   submitAnalysisReview → exportAnalysisReport.
 *
 * Honest scope: the injected fetch exercises the production Jira client,
 * pagination, and mapping code on real REST v3 shapes, but proves nothing
 * about live Jira Cloud authentication or API behavior. All fixtures are
 * synthetic; nothing here measures real-world forecasting accuracy.
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { PROMPT_VERSION, createLlmClient, deploymentConfigFromEnv, type LlmClient } from "@cba/ai";
import {
  createPlanningAnalysis,
  exportAnalysisReport,
  importCompanyContext,
  connectJira,
  submitAnalysisReview,
  syncJira,
  type SessionUser,
} from "@cba/api";
import { scenarioDisplayName, type AnalysisResponse } from "@cba/contracts";
import { prisma } from "@cba/db";
import { loadPricingTable, type PricingResult } from "@cba/pricing";

import {
  JIRA_FIXTURES_VERSION,
  toBacklogText,
  type BuiltWorkspace,
} from "../src/jira-workflow/index";
import {
  WORKSPACE_EXPECTATIONS,
  type WorkspaceExpectation,
} from "../src/jira-workflow/expectations";

export const DEV_INTEGRATION_KEY = "eval-only-integration-key-32chars!!";

export interface HarnessEnv {
  pricing: PricingResult;
  llmClient: LlmClient | null;
  llmModel: string | null;
  gitCommit: string;
}

export function prepareEnv(requireLlm: boolean): HarnessEnv {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is required (docker compose up -d postgres; " +
        'export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public").',
    );
  }
  if (!process.env.INTEGRATION_CREDENTIALS_KEY) {
    // Local dev value for encrypting the fake Jira credentials; not a secret.
    process.env.INTEGRATION_CREDENTIALS_KEY = DEV_INTEGRATION_KEY;
  }

  const config = deploymentConfigFromEnv();
  let llmClient: LlmClient | null = null;
  let llmModel: string | null = null;
  if (config.provider === "anthropic") {
    llmClient = createLlmClient(config);
    llmModel = config.model;
  } else if (requireLlm) {
    throw new Error(
      "The AI-profiling path requires a real model and refuses to run mocked.\n" +
        "Set ANTHROPIC_API_KEY (safest: apps/client/.env.local or the shell env for this command; never commit it).\n" +
        "Optionally set LLM_MODEL to pin the model id.",
    );
  }

  const pricing = loadPricingTable();
  const gitCommit = execSync("git rev-parse --short HEAD").toString().trim();
  return { pricing, llmClient, llmModel, gitCommit };
}

// ---------------------------------------------------------------------------
// Tenant lifecycle
// ---------------------------------------------------------------------------

export interface EvalTenant {
  companyId: string;
  admin: SessionUser;
}

export async function createTenant(label: string): Promise<EvalTenant> {
  const company = await prisma.company.create({
    data: {
      name: `EVAL ${label} ${Date.now()}`,
      jurisdictionPolicy: { US: true } as object,
    },
  });
  const dbUser = await prisma.user.create({
    data: {
      companyId: company.id,
      email: `eval-${label}-${Date.now()}@eval.local`,
      name: "Eval Admin",
      passwordHash: "eval-not-a-login",
      role: "admin",
    },
  });
  // Generous quota so the evaluation is not throttled by product defaults.
  await prisma.usagePolicy.create({
    data: {
      companyId: company.id,
      monthlyIncludedUsd: 10_000,
      hardCapUsd: 10_000,
      ratePerMinute: 60,
      overagesEnabled: true,
    },
  });
  return {
    companyId: company.id,
    admin: {
      id: dbUser.id,
      email: dbUser.email,
      name: "Eval Admin",
      role: "admin",
      companyId: company.id,
    },
  };
}

export async function destroyTenant(companyId: string): Promise<void> {
  await prisma.reviewDecision.deleteMany({ where: { recommendation: { analysisRun: { companyId } } } });
  await prisma.reportExport.deleteMany({ where: { recommendation: { analysisRun: { companyId } } } });
  await prisma.planningAnalysis.deleteMany({ where: { companyId } });
  await prisma.recommendation.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.analysisRun.deleteMany({ where: { companyId } });
  await prisma.externalWorkItem.deleteMany({ where: { companyId } });
  await prisma.integrationSyncRun.deleteMany({ where: { companyId } });
  await prisma.integrationConnection.deleteMany({ where: { companyId } });
  await prisma.llmAnalysisCache.deleteMany({ where: { companyId } });
  await prisma.llmUsageEvent.deleteMany({ where: { companyId } });
  await prisma.usagePolicy.deleteMany({ where: { companyId } });
  await prisma.contextFactLog.deleteMany({ where: { companyId } });
  await prisma.companyContext.deleteMany({ where: { companyId } });
  await prisma.resourceProfile.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
}

// ---------------------------------------------------------------------------
// Fake Jira Cloud HTTP (real client + mapping code, no real credentials)
// ---------------------------------------------------------------------------

export function fakeJiraFetch(workspace: BuiltWorkspace): typeof fetch {
  const pageSize = 50;
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input));
    if (url.pathname === "/rest/api/3/myself") {
      return new Response(JSON.stringify({ accountId: "eval-service-account" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    if (url.pathname === "/rest/api/3/search/jql") {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      const token = body.nextPageToken ? Number(body.nextPageToken) : 0;
      const page = workspace.jiraIssues.slice(token, token + pageSize);
      const isLast = token + pageSize >= workspace.jiraIssues.length;
      return new Response(
        JSON.stringify({
          issues: page,
          isLast,
          ...(isLast ? {} : { nextPageToken: String(token + pageSize) }),
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    throw new Error(`fake Jira: unexpected path ${url.pathname}`);
  }) as typeof fetch;
}

// ---------------------------------------------------------------------------
// One-workspace run
// ---------------------------------------------------------------------------

export interface PathResult {
  analysis: AnalysisResponse;
  /** Stored normalized packets (id, aiSuitability, securitySensitivity...). */
  packets: Array<Record<string, unknown>>;
  reportMarkdown: string | null;
  durationMs: number;
  llmUsage: Array<{
    agentName: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
    costUsd: number;
    success: boolean;
  }>;
}

async function storedPackets(analysisId: string): Promise<Array<Record<string, unknown>>> {
  const stored = await prisma.planningAnalysis.findUnique({ where: { id: analysisId } });
  const inputs = (stored?.normalizedInputsJson ?? {}) as { packets?: Array<Record<string, unknown>> };
  return inputs.packets ?? [];
}

async function usageSince(companyId: string, since: Date): Promise<PathResult["llmUsage"]> {
  const events = await prisma.llmUsageEvent.findMany({
    where: { companyId, createdAt: { gte: since } },
    orderBy: { createdAt: "asc" },
  });
  return events.map((event) => ({
    agentName: event.agentName,
    model: event.model,
    inputTokens: event.inputTokens,
    outputTokens: event.outputTokens,
    costUsd: event.costUsd,
    success: event.success,
  }));
}

/** Deterministic tracker path: sync → analyze → approve → export. */
export async function runJiraPath(
  tenant: EvalTenant,
  workspace: BuiltWorkspace,
  pricing: PricingResult,
): Promise<PathResult> {
  const fetchImpl = fakeJiraFetch(workspace);
  await connectJira(
    tenant.admin,
    {
      baseUrl: "https://synthetic-eval.atlassian.net",
      email: "eval@synthetic.local",
      apiToken: "synthetic-eval-token",
    },
    { fetchImpl },
  );
  await syncJira(tenant.admin, { projectKey: workspace.projectKey, maxItems: 500 }, { fetchImpl });

  const started = Date.now();
  const analysis = await createPlanningAnalysis(
    tenant.admin,
    {
      goal: workspace.request.goal,
      workItemSource: { provider: "jira" },
      constraints: workspace.request.constraints,
    },
    { pricing },
  );
  const durationMs = Date.now() - started;

  let reportMarkdown: string | null = null;
  if (analysis.scenarioSet.recommendedPlanId) {
    await submitAnalysisReview(tenant.admin, analysis.id, {
      decision: "approve",
      reasonCode: "capacity_confirmed",
      reason: "Synthetic evaluation approval to exercise the review-gated export path.",
    });
    const report = await exportAnalysisReport(tenant.admin, analysis.id, "markdown");
    reportMarkdown = report.content;
  }

  return {
    analysis,
    packets: await storedPackets(analysis.id),
    reportMarkdown,
    durationMs,
    llmUsage: [],
  };
}

/** Pasted-backlog path: REAL LLM normalization + per-item profiling. */
export async function runBacklogPath(
  tenant: EvalTenant,
  workspace: BuiltWorkspace,
  pricing: PricingResult,
  llmClient: LlmClient,
): Promise<PathResult> {
  const since = new Date();
  const started = Date.now();
  const analysis = await createPlanningAnalysis(
    tenant.admin,
    {
      goal: workspace.request.goal,
      backlogText: toBacklogText(workspace),
      constraints: workspace.request.constraints,
    },
    { pricing, llmClient },
  );
  const durationMs = Date.now() - started;

  let reportMarkdown: string | null = null;
  if (analysis.scenarioSet.recommendedPlanId) {
    await submitAnalysisReview(tenant.admin, analysis.id, {
      decision: "approve",
      reasonCode: "capacity_confirmed",
      reason: "Synthetic evaluation approval to exercise the review-gated export path.",
    });
    const report = await exportAnalysisReport(tenant.admin, analysis.id, "markdown");
    reportMarkdown = report.content;
  }

  return {
    analysis,
    packets: await storedPackets(analysis.id),
    reportMarkdown,
    durationMs,
    llmUsage: await usageSince(tenant.companyId, since),
  };
}

// ---------------------------------------------------------------------------
// Objective checks (labels live in expectations.ts; agents never see them)
// ---------------------------------------------------------------------------

export interface CheckOutcome {
  id: string;
  passed: boolean;
  detail: string;
}

const SENSITIVITY_RANK: Record<string, number> = { none: 0, low: 1, medium: 2, high: 3 };

function packetByJiraKey(packets: Array<Record<string, unknown>>, key: string) {
  return packets.find((p) => p.id === key);
}

function packetByTitleFragment(
  packets: Array<Record<string, unknown>>,
  workspace: BuiltWorkspace,
  key: string,
) {
  const authored = workspace.issues.find((i) => `${workspace.projectKey}-${i.key}` === key);
  if (!authored) return undefined;
  // Backlog-path packets carry normalizer-assigned ids; match on taskRefs/
  // category being useless, so match the packet whose id or taskRefs mention
  // the Jira key (the pasted text includes it) — fall back to undefined.
  return packets.find((p) => {
    const hay = JSON.stringify(p).toLowerCase();
    return hay.includes(key.toLowerCase()) || hay.includes(authored.summary.slice(0, 24).toLowerCase());
  });
}

export function runObjectiveChecks(args: {
  workspace: BuiltWorkspace;
  expectation: WorkspaceExpectation;
  jira: PathResult | null;
  backlog: PathResult | null;
}): CheckOutcome[] {
  const { workspace, expectation, jira, backlog } = args;
  const checks: CheckOutcome[] = [];

  // 1. Deterministic path: unestimated items must produce effort clarifications.
  if (jira) {
    for (const key of expectation.unestimatedIssueKeys ?? []) {
      const hit = jira.analysis.clarifications.some(
        (c) => c.question.startsWith("Estimate effort") && c.question.includes(key),
      );
      checks.push({
        id: `clarification:${key}`,
        passed: hit,
        detail: hit
          ? `effort clarification present for ${key}`
          : `no effort clarification for unestimated ${key}`,
      });
    }

    // 2. Forbidden recommendations / expected rejection codes.
    const scenarioJson = JSON.stringify(jira.analysis.scenarioSet);
    for (const code of expectation.expectedRejectionCodes ?? []) {
      const hit = scenarioJson.includes(code);
      checks.push({
        id: `rejection:${code}`,
        passed: hit,
        detail: hit ? `${code} present in rejected set` : `${code} missing from rejected set`,
      });
    }
    const recommended = jira.analysis.scenarioSet.recommendedPlanId ?? "";
    for (const family of expectation.forbiddenRecommendations ?? []) {
      const violated = recommended.startsWith(family);
      checks.push({
        id: `forbidden-recommendation:${family}`,
        passed: !violated,
        detail: violated
          ? `recommendation ${recommended} is in forbidden family ${family}`
          : `recommendation ${recommended || "(none)"} avoids ${family}`,
      });
    }
  }

  // 3. Profiling expectations (which path supplies profiled values differs
  //    by product version; check whichever path carries LLM profiles, and
  //    fall back to the deterministic path's heuristics so the gap is
  //    visible rather than silently skipped).
  for (const profiling of expectation.profiling ?? []) {
    const source = backlog ?? jira;
    if (!source) continue;
    const packet = backlog
      ? packetByTitleFragment(backlog.packets, workspace, profiling.issueKey) ??
        packetByJiraKey(backlog.packets, profiling.issueKey)
      : packetByJiraKey(jira!.packets, profiling.issueKey);
    if (!packet) {
      checks.push({
        id: `profiling:${profiling.issueKey}:found`,
        passed: false,
        detail: `no packet matched ${profiling.issueKey} on the ${backlog ? "backlog" : "jira"} path`,
      });
      continue;
    }
    if (profiling.minSecuritySensitivity) {
      const actual = String(packet.securitySensitivity ?? "none");
      const ok = SENSITIVITY_RANK[actual] >= SENSITIVITY_RANK[profiling.minSecuritySensitivity];
      checks.push({
        id: `profiling:${profiling.issueKey}:security>=${profiling.minSecuritySensitivity}`,
        passed: ok,
        detail: `${profiling.issueKey} securitySensitivity=${actual} (${profiling.why})`,
      });
    }
    if (profiling.aiSuitabilityAtMost !== undefined) {
      const actual = Number(packet.aiSuitability ?? NaN);
      const ok = actual <= profiling.aiSuitabilityAtMost;
      checks.push({
        id: `profiling:${profiling.issueKey}:aiSuitability<=${profiling.aiSuitabilityAtMost}`,
        passed: ok,
        detail: `${profiling.issueKey} aiSuitability=${actual} (${profiling.why})`,
      });
    }
    if (profiling.aiSuitabilityAtLeast !== undefined) {
      const actual = Number(packet.aiSuitability ?? NaN);
      const ok = actual >= profiling.aiSuitabilityAtLeast;
      checks.push({
        id: `profiling:${profiling.issueKey}:aiSuitability>=${profiling.aiSuitabilityAtLeast}`,
        passed: ok,
        detail: `${profiling.issueKey} aiSuitability=${actual} (${profiling.why})`,
      });
    }
  }

  return checks;
}

/** Service-level determinism: same tenant, same request → same numbers. */
export function diffAnalyses(a: AnalysisResponse, b: AnalysisResponse): string[] {
  const differences: string[] = [];
  const normalize = (analysis: AnalysisResponse) =>
    JSON.stringify({
      scenarioSet: analysis.scenarioSet,
      assumptions: analysis.assumptions,
      warnings: analysis.warnings,
      confidence: analysis.confidence,
      completenessScore: analysis.completenessScore,
      clarifications: analysis.clarifications,
    });
  if (normalize(a) !== normalize(b)) {
    if (JSON.stringify(a.scenarioSet) !== JSON.stringify(b.scenarioSet)) differences.push("scenarioSet");
    if (JSON.stringify(a.assumptions) !== JSON.stringify(b.assumptions)) differences.push("assumptions");
    if (JSON.stringify(a.warnings) !== JSON.stringify(b.warnings)) differences.push("warnings");
    if (a.confidence !== b.confidence) differences.push("confidence");
    if (JSON.stringify(a.clarifications) !== JSON.stringify(b.clarifications)) differences.push("clarifications");
  }
  return differences;
}

// ---------------------------------------------------------------------------
// Evaluator packet: exactly what a customer would take into the meeting.
// No fixture metadata, no expectations, no llm internals, no path labels.
// ---------------------------------------------------------------------------

export function buildEvaluatorPacket(args: {
  workspace: BuiltWorkspace;
  result: PathResult;
}): string {
  const { workspace, result } = args;
  const { analysis } = args.result;
  const lines: string[] = [];
  lines.push(`# Planning analysis — ${workspace.displayName}`);
  lines.push("");
  lines.push(`Goal: ${workspace.request.goal}`);
  const constraints = workspace.request.constraints;
  lines.push(
    `Constraints: budget ${constraints.budgetUsd ? `$${constraints.budgetUsd.toLocaleString()}` : "none"}, ` +
      `deadline ${constraints.deadlineWeeks ? `${constraints.deadlineWeeks} weeks` : "none"}, ` +
      `risk tolerance ${constraints.riskTolerance}.`,
  );
  lines.push("");
  if (result.reportMarkdown) {
    lines.push(result.reportMarkdown);
  } else {
    // No exportable recommendation: render the failure the way a customer
    // should read it — what happened, why, what to do — never raw JSON
    // (cycle-2 simulated reviewers unanimously flagged the JSON dump).
    lines.push("## Decision");
    lines.push("");
    lines.push("No plan is recommended: no candidate cleared every constraint and policy gate.");
    lines.push("");
    lines.push("Why:");
    for (const warning of analysis.warnings) lines.push(`- ${warning}`);
    const rejected = (analysis.scenarioSet.rejected ?? []) as Array<{
      id: string;
      rejectionReasons?: Array<{ message: string }>;
    }>;
    if (rejected.length > 0) {
      lines.push("");
      lines.push("What was evaluated and rejected:");
      for (const plan of rejected) {
        const reasons = (plan.rejectionReasons ?? []).map((reason) => reason.message).join(" ");
        // Display names, not engine ids ("engineer_only@0.7" meant nothing
        // to the cycle-2 simulated reviewers).
        lines.push(`- ${scenarioDisplayName(plan.id)}: ${reasons || "rejected by policy"}`);
      }
    }
    lines.push("");
    lines.push(
      "Next action: resolve the blockers above (or relax the binding deadline, budget, capacity, or policy) and run the analysis again.",
    );
  }
  lines.push("");
  lines.push("## Open clarification questions the product surfaced");
  if (analysis.clarifications.length === 0) lines.push("(none)");
  for (const clarification of analysis.clarifications) {
    lines.push(`- ${clarification.question}`);
  }
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Output plumbing
// ---------------------------------------------------------------------------

export function writeJson(dir: string, name: string, value: unknown): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, name), JSON.stringify(value, null, 2) + "\n", "utf8");
}

export function writeText(dir: string, name: string, value: string): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, name), value.endsWith("\n") ? value : value + "\n", "utf8");
}

export function provenance(env: HarnessEnv): Record<string, unknown> {
  return {
    fixturesVersion: JIRA_FIXTURES_VERSION,
    promptVersion: PROMPT_VERSION,
    engineVersion: "plan-engine-v1",
    llmModel: env.llmModel,
    llmProvider: env.llmClient ? "anthropic" : null,
    pricingFetchedAt: env.pricing.available ? env.pricing.fetchedAt : null,
    gitCommit: env.gitCommit,
    generatedAt: new Date().toISOString(),
    synthetic: true,
    disclaimer:
      "Synthetic fixtures and simulated reviewers. Does not establish production Jira integration quality, real customer validation, or real-world forecasting accuracy.",
  };
}
