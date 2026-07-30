/**
 * End-to-end Jira -> analysis path: connect (injected fetch) -> sync ->
 * createPlanningAnalysis({ workItemSource }) -> deterministic scenario set.
 * No LLM client is provided anywhere: this path must never need one.
 */
import { loadFixture } from "@cba/contracts";
import { prisma } from "@cba/db";
import type { PricingResult } from "@cba/pricing";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { importCompanyContext } from "./context";
import { IntegrationNotConnectedError, connectJira } from "./jira";
import { syncJira } from "./jira-sync";
import { createPlanningAnalysis, recomputePlanningAnalysis } from "./planning";
import type { SessionUser } from "./rbac";

const pricing: PricingResult = {
  available: true,
  fetchedAt: "2026-07-10T00:00:00.000Z",
  source: "test",
  staleAfterDays: 14,
  isStale: false,
  models: [
    {
      id: "anthropic/claude-sonnet-5",
      name: "Claude Sonnet 5",
      provider: "Anthropic",
      inputPer1M: 3,
      outputPer1M: 15,
      contextLength: 1_000_000,
    },
  ],
};

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

const issues = [
  {
    id: "1",
    key: "CBA-1",
    fields: {
      summary: "Implement CSV export",
      description: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Export rows." }] }] },
      labels: ["reporting"],
      status: { name: "To Do" },
      issuetype: { name: "Story" },
      priority: { name: "High" },
      updated: "2026-07-10T09:00:00.000+0000",
      issuelinks: [],
      customfield_10016: 5,
    },
  },
  {
    id: "2",
    key: "CBA-2",
    fields: {
      summary: "Add audit filters",
      description: null,
      labels: [],
      status: { name: "To Do" },
      issuetype: { name: "Task" },
      priority: { name: "Medium" },
      updated: "2026-07-10T10:00:00.000+0000",
      issuelinks: [
        { type: { name: "Blocks", inward: "is blocked by", outward: "blocks" }, inwardIssue: { key: "CBA-1" } },
      ],
      customfield_10016: 3,
    },
  },
];

const jiraFetch = vi.fn(async (url: string | URL | Request) => {
  const path = new URL(String(url)).pathname;
  if (path === "/rest/api/3/myself") return jsonResponse({ accountId: "svc-1" });
  if (path === "/rest/api/3/search/jql") return jsonResponse({ issues, isLast: true });
  throw new Error(`unexpected path ${path}`);
}) as unknown as typeof fetch;

let companyId: string;
let admin: SessionUser;

beforeAll(async () => {
  process.env.INTEGRATION_CREDENTIALS_KEY = "test-only-key-with-enough-length";
  const company = await prisma.company.create({
    data: { name: `Jira Planning Co ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  companyId = company.id;
  const dbUser = await prisma.user.create({
    data: {
      companyId,
      email: `jira-plan-${Date.now()}@test.local`,
      name: "Admin",
      passwordHash: "x",
      role: "admin",
    },
  });
  admin = { id: dbUser.id, email: dbUser.email, name: "Admin", role: "admin", companyId };
  // Full context so the engines have resource profiles to plan with.
  await importCompanyContext(admin, loadFixture("context-import-template"));
});

afterAll(async () => {
  delete process.env.INTEGRATION_CREDENTIALS_KEY;
  await prisma.planningAnalysis.deleteMany({ where: { companyId } });
  await prisma.recommendation.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.analysisRun.deleteMany({ where: { companyId } });
  await prisma.externalWorkItem.deleteMany({ where: { companyId } });
  await prisma.integrationSyncRun.deleteMany({ where: { companyId } });
  await prisma.integrationConnection.deleteMany({ where: { companyId } });
  await prisma.llmAnalysisCache.deleteMany({ where: { companyId } });
  await prisma.llmUsageEvent.deleteMany({ where: { companyId } });
  await prisma.contextFactLog.deleteMany({ where: { companyId } });
  await prisma.companyContext.deleteMany({ where: { companyId } });
  await prisma.resourceProfile.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
  await prisma.$disconnect();
});

describe("workItemSource analysis path", () => {
  it("fails with IntegrationNotConnectedError before Jira is connected", async () => {
    await expect(
      createPlanningAnalysis(
        admin,
        { goal: "Ship reporting", workItemSource: { provider: "jira" }, constraints: { budgetUsd: null, deadlineWeeks: null } },
        { pricing },
      ),
    ).rejects.toBeInstanceOf(IntegrationNotConnectedError);
  });

  it("runs a fully deterministic analysis from synced Jira items (no LLM client)", async () => {
    await connectJira(
      admin,
      { baseUrl: "https://acme-pilot.atlassian.net", email: "svc@acme.test", apiToken: "not-a-real-token" },
      { fetchImpl: jiraFetch },
    );
    await syncJira(admin, { projectKey: "CBA" }, { fetchImpl: jiraFetch });

    const analysis = await createPlanningAnalysis(
      admin,
      { goal: "Ship reporting", workItemSource: { provider: "jira" }, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing }, // no llmClient: must not be needed
    );

    expect(analysis.scenarioSet.candidates.length).toBeGreaterThan(0);
    // Packets carry the Jira keys and dependency edges.
    const stored = await prisma.planningAnalysis.findUnique({ where: { id: analysis.id } });
    const inputs = stored!.normalizedInputsJson as { packets: Array<{ id: string; dependencies: string[] }> };
    expect(inputs.packets.map((packet) => packet.id).sort()).toEqual(["CBA-1", "CBA-2"]);
    expect(inputs.packets.find((packet) => packet.id === "CBA-2")?.dependencies).toEqual(["CBA-1"]);
    // No LLM usage was metered for this deterministic path.
    const usage = await prisma.llmUsageEvent.count({ where: { companyId } });
    expect(usage).toBe(0);
  });

  it("profiles synced Jira items with the SAME task profiler as the pasted path when a model is configured", async () => {
    // Mock LLM scripted to the profiler wire shape: proves the tracker
    // path feeds items through profileItems() — equivalent work must get
    // equivalent profiles regardless of ingestion (trust cycle 3; the
    // measured heuristic-vs-LLM divergence silently flipped
    // recommendations between paths).
    const { createLlmClient } = await import("@cba/ai");
    const mockClient = createLlmClient(
      { mode: "managed", provider: "mock", model: "mock-model", credentialsRef: "none" },
      {
        mockResponder: () =>
          JSON.stringify({
            category: "backend",
            requiredSkills: ["typescript"],
            aiSuitability: 0.82,
            aiSuitabilityRationale: "mechanical export work",
            reviewIntensity: 0.6,
            complexity: 0.4,
            ambiguity: 0.2,
            securitySensitivityGuess: "low",
            evidence: ["Export rows."],
            missingInformation: [],
            dependencyHints: [],
            confidence: 0.8,
          }),
      },
    );

    const profiled = await createPlanningAnalysis(
      admin,
      { goal: "Ship reporting (profiled)", workItemSource: { provider: "jira" }, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing, llmClient: mockClient },
    );

    const stored = await prisma.planningAnalysis.findUnique({ where: { id: profiled.id } });
    const inputs = stored!.normalizedInputsJson as {
      packets: Array<{ id: string; aiSuitability: number; reviewIntensity?: number; profileProvenance?: string }>;
    };
    for (const packet of inputs.packets) {
      expect(packet.profileProvenance).toBe("llm_inferred");
      expect(packet.aiSuitability).toBe(0.82);
      expect(packet.reviewIntensity).toBe(0.6);
    }
    // Profiling was metered like any other LLM use.
    const usage = await prisma.llmUsageEvent.count({
      where: { companyId, agentName: "TaskProfilerAgent" },
    });
    expect(usage).toBeGreaterThan(0);
    // Evidence reflects the AI-drafted profiles.
    expect(profiled.evidence?.profileSources.llmInferred).toBe(inputs.packets.length);
  });

  it("stamps per-item source fingerprints and post-cutoff Jira edits cannot reach a recompute", async () => {
    const analysis = await createPlanningAnalysis(
      admin,
      { goal: "Fingerprint cutoff", workItemSource: { provider: "jira" }, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing },
    );

    // The analysis records which synced content it consumed.
    const row = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: analysis.id } });
    const meta = row.llmMetaJson as {
      workItemSource: { items?: Array<{ externalKey: string; contentHash: string; title: string }> };
    };
    const fingerprints = meta.workItemSource.items ?? [];
    expect(fingerprints.map((f) => f.externalKey).sort()).toEqual(["CBA-1", "CBA-2"]);
    for (const fp of fingerprints) {
      expect(fp.contentHash).toMatch(/^[0-9a-f]{64}$/);
      expect(fp.title.length).toBeGreaterThan(0);
    }
    const liveBefore = await prisma.externalWorkItem.findFirst({
      where: { companyId, externalKey: "CBA-1" },
    });
    expect(fingerprints.find((f) => f.externalKey === "CBA-1")?.contentHash).toBe(
      liveBefore?.contentHash,
    );

    // Post-cutoff mutation: the synced row is overwritten in place (as a
    // real re-sync does). The stored forecast must not change, the
    // recompute must not see the edit, and the drift must be DETECTABLE by
    // comparing the stored fingerprint against the live row.
    await prisma.externalWorkItem.update({
      where: { id: liveBefore!.id },
      data: {
        title: "CBA-1 rewritten after planning cutoff",
        contentHash: "f".repeat(64),
        normalizedJson: {
          ...(liveBefore!.normalizedJson as Record<string, unknown>),
          title: "CBA-1 rewritten after planning cutoff",
          effortHoursEstimate: 999,
        } as object,
      },
    });

    const replay = await recomputePlanningAnalysis(admin, analysis.id, {}, { pricing });
    // Stored-vs-stored equality: Prisma/Postgres JSONB serializes floats to
    // ~15 significant digits, so an in-memory engine result can differ from
    // its own persisted record by one ulp (e.g. 1.2000000000000002 is
    // stored as 1.2). The product claim is about the RECORD: the replay's
    // persisted forecast must equal the original persisted forecast, even
    // though the live Jira row was rewritten after the cutoff.
    const replayRow = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: replay.id } });
    expect(replayRow.scenarioSetJson).toEqual(row.scenarioSetJson);
    const liveAfter = await prisma.externalWorkItem.findFirst({
      where: { companyId, externalKey: "CBA-1" },
    });
    expect(liveAfter?.contentHash).not.toBe(
      fingerprints.find((f) => f.externalKey === "CBA-1")?.contentHash,
    );
  });

  it("filters by externalKeys and reports missing keys as NotFound", async () => {
    const filtered = await createPlanningAnalysis(
      admin,
      {
        goal: "Ship only the exporter",
        workItemSource: { provider: "jira", externalKeys: ["CBA-1"] },
        constraints: { budgetUsd: null, deadlineWeeks: null },
      },
      { pricing },
    );
    const stored = await prisma.planningAnalysis.findUnique({ where: { id: filtered.id } });
    const inputs = stored!.normalizedInputsJson as { packets: Array<{ id: string }> };
    expect(inputs.packets.map((packet) => packet.id)).toEqual(["CBA-1"]);

    await expect(
      createPlanningAnalysis(
        admin,
        {
          goal: "Missing item",
          workItemSource: { provider: "jira", externalKeys: ["CBA-999"] },
          constraints: { budgetUsd: null, deadlineWeeks: null },
        },
        { pricing },
      ),
    ).rejects.toThrow(/NotFound.*CBA-999/);
  });
});
