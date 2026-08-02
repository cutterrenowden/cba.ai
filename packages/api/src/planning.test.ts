/**
 * End-to-end planning service tests against the local SQLite database
 * (created via `prisma db push`; CI prepares it the same way). The LLM is
 * always the scripted mock provider — no key, no network.
 */
import { createLlmClient } from "@cba/ai";
import {
  AnalysisResponseSchema,
  ContextImportSchema,
  CreateAnalysisRequestSchema,
  loadFixture,
} from "@cba/contracts";
import { prisma } from "@cba/db";
import type { PricingResult } from "@cba/pricing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { logAnalysisOutcome, predictedEffortForSample, proposeEffortCorrection } from "./calibration";
import { decideParameter } from "./calibration-parameters";
import { getCompanyContext, importCompanyContext } from "./context";
import {
  aiPricingFrom,
  answerPlanningQuestions,
  createPlanningAnalysis,
  executePlanningAnalysis,
  getPlanningAnalysis,
  recomputePlanningAnalysis,
  retryPlanningAnalysis,
  startPlanningAnalysis,
} from "./planning";
import { overridesFromAnswers } from "./questions";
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

let companyId: string;
let user: SessionUser;

beforeAll(async () => {
  const company = await prisma.company.create({
    data: { name: `Planning Test Co ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  companyId = company.id;
  // Admin: needs manageAssumptions (context import) + runAnalysis + reads.
  const dbUser = await prisma.user.create({
    data: {
      companyId,
      email: `planner-${Date.now()}@test.local`,
      name: "Planner",
      passwordHash: "x",
      role: "admin",
    },
  });
  user = { id: dbUser.id, email: dbUser.email, name: dbUser.name, role: "admin", companyId };
});

afterAll(async () => {
  // Clean up in dependency order; scoped to this test company only.
  await prisma.calibrationParameter.deleteMany({ where: { companyId } });
  await prisma.outcomeRecord.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.planningAnalysis.deleteMany({ where: { companyId } });
  await prisma.reviewDecision.deleteMany({ where: { recommendation: { analysisRun: { companyId } } } });
  await prisma.recommendation.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.analysisRun.deleteMany({ where: { companyId } });
  await prisma.llmUsageEvent.deleteMany({ where: { companyId } });
  await prisma.llmAnalysisCache.deleteMany({ where: { companyId } });
  await prisma.contextFactLog.deleteMany({ where: { companyId } });
  await prisma.companyContext.deleteMany({ where: { companyId } });
  await prisma.resourceProfile.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
  await prisma.$disconnect();
});

describe("context import", () => {
  it("imports the pilot template, stores provenance, and mirrors resource profiles", async () => {
    const context = await importCompanyContext(user, loadFixture("context-import-template"));
    expect(context.completenessScore).toBe(1);

    const stored = await getCompanyContext(user);
    expect(stored?.factMeta["org.goals"].provenance).toBe("company_provided");

    const profiles = await prisma.resourceProfile.findMany({ where: { companyId } });
    expect(profiles.length).toBeGreaterThanOrEqual(4);

    const audit = await prisma.auditLog.findFirst({
      where: { companyId, eventType: "context.imported" },
    });
    expect(audit).not.toBeNull();
  });

  it("rejects invalid imports with structured Zod issues", async () => {
    await expect(importCompanyContext(user, { schemaVersion: "1.0.0", work: { items: [{}] } }))
      .rejects.toMatchObject({ name: "ZodError" });
  });
});

describe("createPlanningAnalysis (structured items, fully deterministic)", () => {
  it("produces a schema-valid response with scenarios, sensitivity, and audit", async () => {
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const response = await createPlanningAnalysis(
      user,
      {
        goal: "Ship portal v2 before the fall conference",
        workItems: template.work.items,
        constraints: { budgetUsd: null, deadlineWeeks: null },
      },
      { pricing },
    );

    const parsed = AnalysisResponseSchema.safeParse(response);
    expect(parsed.success, JSON.stringify(!parsed.success && parsed.error.issues)).toBe(true);

    expect(response.scenarioSet.candidates.length).toBeGreaterThanOrEqual(3);
    expect(response.scenarioSet.recommendedPlanId).not.toBeNull();
    expect(response.sensitivity.length).toBeGreaterThan(0);
    expect(response.requiresHumanReview).toBe(true);
    expect(response.reviewStatus).toBe("pending");
    expect(response.pricingFetchedAt).toBe("2026-07-10T00:00:00.000Z");
    // Deterministic path: no LLM, no data categories recorded.
    expect(response.includedDataCategories).toEqual([]);

    const usageEvents = await prisma.llmUsageEvent.count({ where: { companyId } });
    expect(usageEvents).toBe(0);

    const audit = await prisma.auditLog.findFirst({
      where: { companyId, eventType: "planning_analysis.created" },
    });
    expect(audit).not.toBeNull();

    const fetched = await getPlanningAnalysis(user, response.id);
    expect(fetched?.scenarioSet.recommendedPlanId).toBe(response.scenarioSet.recommendedPlanId);
  });

  it("recompute is deterministic, LLM-free, and versioned to its parent", async () => {
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      { goal: "Recompute test", workItems: template.work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing },
    );

    const usageBefore = await prisma.llmUsageEvent.count({ where: { companyId } });

    const doubled = await recomputePlanningAnalysis(
      user,
      base.id,
      { laborRateMultiplier: 2 },
      { pricing },
    );

    const usageAfter = await prisma.llmUsageEvent.count({ where: { companyId } });
    expect(usageAfter).toBe(usageBefore); // recompute never calls the LLM

    const baseCost = recommendedCost(base);
    const doubledCost = recommendedCost(doubled);
    expect(doubledCost).toBeGreaterThan(baseCost);

    const row = await prisma.planningAnalysis.findUnique({ where: { id: doubled.id } });
    expect(row?.parentId).toBe(base.id);

    // Lineage is part of the public response (BL-04): the recompute names
    // its parent and the exact overrides applied; originals carry neither.
    expect(doubled.parentId).toBe(base.id);
    expect(doubled.overrides).toEqual({ laborRateMultiplier: 2 });
    expect(base.parentId).toBeNull();
    const refetched = await getPlanningAnalysis(user, doubled.id);
    expect(refetched?.parentId).toBe(base.id);
    expect(refetched?.overrides).toEqual({ laborRateMultiplier: 2 });

    // Identical recompute inputs reproduce identical scenario JSON.
    const again = await recomputePlanningAnalysis(user, base.id, { laborRateMultiplier: 2 }, { pricing });
    expect(JSON.stringify(again.scenarioSet)).toBe(JSON.stringify(doubled.scenarioSet));
  });

  it("a declared review-capacity override changes the plan instead of nothing", async () => {
    // The single most-reported defect of the evaluation panel, end to end:
    // raising declared review capacity (3.2 -> 8, 3.2 -> 40) produced a
    // recompute identical in EVERY figure — same cost, same duration, same
    // phases — because the override landed only on the policy gate while the
    // scheduler kept reading the untouched per-profile review hours.
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      {
        goal: "Review capacity override",
        workItems: template.work.items,
        constraints: { budgetUsd: null, deadlineWeeks: null },
      },
      { pricing },
    );
    const declared = base.capacityContext?.reviewerHoursPerWeekAvailable ?? 0;
    expect(declared).toBeGreaterThan(0);

    const raised = await recomputePlanningAnalysis(
      user,
      base.id,
      { reviewCapacityHoursPerWeek: declared * 10 },
      { pricing },
    );

    const durationOf = (r: typeof base) =>
      r.scenarioSet.candidates.find((c) => c.id === r.scenarioSet.recommendedPlanId)
        ?.durationWeeks.expected ?? Number.NaN;

    expect(raised.capacityContext?.reviewerHoursPerWeekAvailable).toBeCloseTo(declared * 10, 6);
    expect(durationOf(raised)).toBeLessThan(durationOf(base));
    // ...and the whole scenario set moved, not just the displayed capacity.
    expect(JSON.stringify(raised.scenarioSet)).not.toBe(JSON.stringify(base.scenarioSet));
  });

  it("a low declared review capacity stretches the schedule instead of rejecting every plan", async () => {
    // With deadline and budget headroom, the product's stated model is that
    // review-constrained plans stretch to fit and stay decidable. Eight plans
    // were hard-rejected at 1.6 h/week instead (evaluator panel: VP,
    // planning-engine reviewer, designer).
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      {
        goal: "Review capacity squeeze",
        workItems: template.work.items,
        constraints: { budgetUsd: null, deadlineWeeks: null },
      },
      { pricing },
    );
    const lowered = await recomputePlanningAnalysis(
      user,
      base.id,
      { reviewCapacityHoursPerWeek: 0.5 },
      { pricing },
    );
    expect(lowered.scenarioSet.candidates.length).toBeGreaterThan(0);
    expect(lowered.scenarioSet.recommendedPlanId).not.toBeNull();
    expect(
      lowered.scenarioSet.rejected.flatMap((p) =>
        p.rejectionReasons.map((r) => r.code),
      ),
    ).not.toContain("REVIEWER_CAPACITY_EXCEEDED");

    const durationOf = (r: typeof base) =>
      r.scenarioSet.candidates.find((c) => c.id === r.scenarioSet.recommendedPlanId)
        ?.durationWeeks.expected ?? Number.NaN;
    expect(durationOf(lowered)).toBeGreaterThan(durationOf(base));
  });

  it("supports the aiToolingAvailable=false override", async () => {
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      { goal: "No AI variant", workItems: template.work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing },
    );
    const withoutAi = await recomputePlanningAnalysis(user, base.id, { aiToolingAvailable: false }, { pricing });
    const allPlans = [...withoutAi.scenarioSet.candidates, ...withoutAi.scenarioSet.rejected];
    expect(allPlans.every((p) => p.resources.every((r) => r.type !== "ai_agent"))).toBe(true);
  });

  it("replays the pinned AI pricing even when the current snapshot moved", async () => {
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      { goal: "Pricing pinning", workItems: template.work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing },
    );
    // The snapshot moves 10x between the analysis and its replay.
    const repriced: PricingResult = {
      ...pricing,
      fetchedAt: "2026-08-01T00:00:00.000Z",
      models: [{ ...pricing.models[0], inputPer1M: 30, outputPer1M: 150 }],
    };
    const replay = await recomputePlanningAnalysis(user, base.id, {}, { pricing: repriced });
    // A blank-override replay reproduces the original numbers and keeps the
    // original pricing effective date: no silent repricing.
    expect(replay.scenarioSet.candidates.map((c) => c.cost.total)).toEqual(
      base.scenarioSet.candidates.map((c) => c.cost.total),
    );
    expect(replay.pricingFetchedAt).toBe(base.pricingFetchedAt);
    expect(replay.warnings.join(" ")).not.toContain("predates pricing pinning");
  });

  it("legacy analyses without pinned pricing reprice with an explicit warning", async () => {
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      { goal: "Legacy repricing", workItems: template.work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing },
    );
    // Simulate a pre-pinning row: strip the pinned fields from stored inputs.
    const row = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: base.id } });
    const inputs = row.normalizedInputsJson as Record<string, unknown>;
    delete inputs.aiPricing;
    delete inputs.pricingFetchedAt;
    await prisma.planningAnalysis.update({
      where: { id: base.id },
      data: { normalizedInputsJson: inputs as object },
    });

    const replay = await recomputePlanningAnalysis(user, base.id, {}, { pricing });
    expect(replay.warnings.join(" ")).toContain("predates pricing pinning");
  });
});

describe("aiPricingFrom model matching", () => {
  const table: PricingResult = {
    available: true,
    fetchedAt: "2026-07-10T00:00:00.000Z",
    source: "test",
    staleAfterDays: 14,
    isStale: false,
    models: [
      { id: "anthropic/claude-sonnet-5", name: "Sonnet 5", provider: "Anthropic", inputPer1M: 2, outputPer1M: 10, contextLength: 1_000_000 },
      { id: "anthropic/claude-sonnet-5:batch", name: "Sonnet 5 batch", provider: "Anthropic", inputPer1M: 1, outputPer1M: 5, contextLength: 1_000_000 },
    ],
  };
  const profilesFor = (modelId: string) => [
    {
      label: "Coding agents", type: "ai_agent" as const, level: "na" as const, headcount: 1,
      availabilityPct: 1, allocationPct: 0, maxConcurrency: 1, skills: [],
      aiModel: { id: modelId, capabilityTags: [], reliability: 0.9 },
    },
  ];

  it("prefers the exact id even when a variant id contains it", () => {
    const resolved = aiPricingFrom(table, profilesFor("anthropic/claude-sonnet-5"));
    expect(resolved.pricing).toEqual({ inputPer1M: 2, outputPer1M: 10 });
    expect(resolved.warning).toBeNull();
  });

  it("resolves a bare model name by suffix equality and discloses the mapping", () => {
    const resolved = aiPricingFrom(table, profilesFor("claude-sonnet-5"));
    expect(resolved.pricing).toEqual({ inputPer1M: 2, outputPer1M: 10 });
    expect(resolved.warning).toContain("anthropic/claude-sonnet-5");
  });

  it("never substring-matches: an unknown id falls back with a warning instead of borrowing a variant's price", () => {
    const resolved = aiPricingFrom(table, profilesFor("anthropic/claude-sonnet"));
    expect(resolved.pricing).toBeNull();
    expect(resolved.warning).toContain("No usable pricing entry");
  });
});

describe("createPlanningAnalysis (pasted backlog via mock LLM)", () => {
  it("normalizes, profiles, meters usage, and records included data categories", async () => {
    const normalizerResponse = {
      items: [
        { title: "Build settings page", description: "User settings CRUD", dependencies: [] },
        { title: "Add audit log export", description: "CSV export", dependencies: [] },
      ],
      duplicates: [],
      clarifications: ["Which roles can export audit logs?"],
      confidence: 0.8,
    };
    const profilerResponse = {
      category: "backend",
      requiredSkills: ["typescript"],
      aiSuitability: 0.7,
      aiSuitabilityRationale: "CRUD work with clear acceptance criteria",
      reviewIntensity: 0.6,
      complexity: 0.4,
      ambiguity: 0.3,
      securitySensitivityGuess: "low",
      evidence: ["User settings CRUD"],
      missingInformation: ["Which database stores user settings?"],
      dependencyHints: [],
      confidence: 0.8,
    };
    const client = createLlmClient(
      { mode: "managed", provider: "mock", model: "mock-model", credentialsRef: "none" },
      {
        mockResponder: ({ user: prompt }) =>
          prompt.includes("Normalize the following raw backlog")
            ? JSON.stringify(normalizerResponse)
            : JSON.stringify(profilerResponse),
      },
    );

    const response = await createPlanningAnalysis(
      user,
      {
        goal: "Ship admin improvements",
        backlogText: "settings page\naudit log export",
        constraints: { budgetUsd: null, deadlineWeeks: null },
      },
      { llmClient: client, pricing },
    );

    expect(response.scenarioSet.candidates.length).toBeGreaterThan(0);
    // The data-minimization record names exactly what the prompts carried:
    // pasted backlog text and per-item text — never company-context
    // categories, which do not leave the deterministic engine.
    expect(response.includedDataCategories).toEqual(["backlog_text", "work_item_text"]);
    expect(response.clarifications.some((c) => c.question.includes("export audit logs"))).toBe(true);
    // Profiler-reported gaps surface as clarifications, never invented values.
    expect(
      response.clarifications.some((c) => c.question.includes("Which database stores user settings?")),
    ).toBe(true);

    // Usage was metered: 1 normalizer call + 2 profiler calls.
    const events = await prisma.llmUsageEvent.findMany({
      where: { companyId, success: true },
      orderBy: { createdAt: "asc" },
    });
    expect(events.length).toBeGreaterThanOrEqual(3);
    expect(events.every((e) => e.provider === "mock")).toBe(true);

    // Identical re-run hits the cache: no new usage events.
    const before = events.length;
    await createPlanningAnalysis(
      user,
      {
        goal: "Ship admin improvements",
        backlogText: "settings page\naudit log export",
        constraints: { budgetUsd: null, deadlineWeeks: null },
      },
      { llmClient: client, pricing },
    );
    const after = await prisma.llmUsageEvent.count({ where: { companyId, success: true } });
    expect(after).toBe(before);
  });
});

describe("calibration (predicted vs actual)", () => {
  it("observes bias, requires approval before applying, then applies the versioned parameter", async () => {
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const makeAnalysis = (goal: string) =>
      createPlanningAnalysis(
        user,
        { goal, workItems: template.work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
        { pricing },
      );
    const predictedFor = async (analysisId: string, set: { candidates: Array<{ id: string; deferredPacketIds?: string[] }>; recommendedPlanId: string | null }) => {
      const row = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: analysisId } });
      const stored = row.normalizedInputsJson as { packets: Array<{ id: string; effortHours: { expected: number } }> };
      const recommendedPlan = set.candidates.find((c) => c.id === set.recommendedPlanId);
      const deferred = new Set(recommendedPlan?.deferredPacketIds ?? []);
      return stored.packets.reduce(
        (sum, p) => sum + (deferred.has(p.id) ? 0 : p.effortHours.expected),
        0,
      );
    };

    const base = await makeAnalysis("Calibration base");
    expect(
      base.assumptions.some((a) => a.text.includes("uncalibrated defaults")),
    ).toBe(true);

    // Repeated logs of ONE analysis must not cross the sample bar: only the
    // latest outcome per analysis counts (duplicates once owned the window).
    const basePredicted = await predictedFor(base.id, base.scenarioSet);
    expect(basePredicted).toBeGreaterThan(0);
    for (let i = 0; i < 3; i += 1) {
      await logAnalysisOutcome(user, base.id, {
        actualCostUsd: 10_000,
        actualTimeHours: basePredicted * 1.5,
        deadlineMet: false,
      });
    }
    const afterDuplicates = await makeAnalysis("Calibration after duplicate logs");
    expect(
      afterDuplicates.assumptions.some((a) => a.text.includes("1 of 3 required logged outcomes")),
    ).toBe(true);

    // Five DISTINCT analyses with 1.5x outcomes: observed, sign-consistent,
    // proposable — but never silently applied.
    const distinct = [base, afterDuplicates];
    while (distinct.length < 5) {
      distinct.push(await makeAnalysis(`Calibration distinct ${distinct.length}`));
    }
    for (const analysis of distinct.slice(1)) {
      const predicted = await predictedFor(analysis.id, analysis.scenarioSet);
      await logAnalysisOutcome(user, analysis.id, {
        actualCostUsd: 10_000,
        actualTimeHours: predicted * 1.5,
        deadlineMet: false,
      });
    }

    const observedOnly = await makeAnalysis("Calibration observed, unapproved");
    expect(
      observedOnly.assumptions.some((a) =>
        a.text.includes("Observed effort bias 1.5x"),
      ),
    ).toBe(true);
    expect(
      observedOnly.assumptions.some((a) => a.text.includes("pending approval")),
    ).toBe(true);
    // No approved parameter -> estimates unchanged.
    expect(recommendedCost(observedOnly)).toBe(recommendedCost(base));

    // Propose (deterministic, evidence-carrying) and approve (versioned).
    const proposal = await proposeEffortCorrection(user);
    expect(proposal.status).toBe("proposed");
    expect(proposal.proposedValue).toBeCloseTo(1.5, 2);
    expect(proposal.sampleCount).toBe(5);
    const approved = await decideParameter(user, { action: "approve", parameterId: proposal.id });
    expect(approved.status).toBe("approved");
    expect(approved.appliedValue).toBeCloseTo(1.5, 2);

    const calibrated = await makeAnalysis("Calibration applied");
    const appliedLabel = calibrated.assumptions.find((a) =>
      a.text.includes("applied from approved company parameter v1"),
    );
    expect(appliedLabel).toBeDefined();
    expect(appliedLabel?.provenance).toBe("historical_measurement");
    expect(recommendedCost(calibrated)).toBeGreaterThan(recommendedCost(base));
    // The applied factor is stored numerically, not just in prose.
    const calibratedRow = await prisma.planningAnalysis.findUniqueOrThrow({
      where: { id: calibrated.id },
    });
    const calibratedInputs = calibratedRow.normalizedInputsJson as {
      calibrationApplied?: { effortCorrectionFactor: number; parameterVersion: number };
    };
    expect(calibratedInputs.calibrationApplied?.effortCorrectionFactor).toBeCloseTo(1.5, 2);
    expect(calibratedInputs.calibrationApplied?.parameterVersion).toBe(1);

    // Recompute replays the stored calibration deterministically.
    const replay = await recomputePlanningAnalysis(user, calibrated.id, {}, { pricing });
    expect(
      replay.assumptions.some((a) => a.text.includes("applied from approved company parameter")),
    ).toBe(true);
    expect(recommendedCost(replay)).toBe(recommendedCost(calibrated));

    // Rollback restores the uncorrected behavior for FUTURE analyses only.
    await decideParameter(user, { action: "rollback" });
    const afterRollback = await makeAnalysis("Calibration after rollback");
    expect(recommendedCost(afterRollback)).toBe(recommendedCost(base));
    const replayAfterRollback = await recomputePlanningAnalysis(user, calibrated.id, {}, { pricing });
    expect(recommendedCost(replayAfterRollback)).toBe(recommendedCost(calibrated));

    const audit = await prisma.auditLog.findFirst({
      where: { companyId, eventType: "outcome.logged" },
    });
    expect(audit).not.toBeNull();
    const paramAudit = await prisma.auditLog.findMany({
      where: { companyId, eventType: "calibration.parameter_decided" },
    });
    expect(paramAudit.length).toBeGreaterThanOrEqual(2);
  });

  it("excludes deferred packets from predicted effort when the recommended plan cut scope", () => {
    const packets = [
      { id: "A", effortHours: { optimistic: 10, expected: 20, pessimistic: 40 } },
      { id: "B", effortHours: { optimistic: 10, expected: 30, pessimistic: 50 } },
      { id: "C", effortHours: { optimistic: 5, expected: 10, pessimistic: 20 } },
    ];
    // Full-scope recommendation: predicted covers the whole backlog.
    expect(predictedEffortForSample(packets, { deferredPacketIds: [] })).toBe(60);
    // Scope-cut recommendation deferring C: actuals for the delivered work
    // must be compared against the delivered scope, not the full backlog.
    expect(predictedEffortForSample(packets, { deferredPacketIds: ["C"] })).toBe(50);
    expect(predictedEffortForSample(packets, undefined)).toBe(60);
  });
});

function recommendedCost(response: { scenarioSet: { candidates: Array<{ id: string; cost: { total: { expected: number } } }>; recommendedPlanId: string | null } }): number {
  const plan = response.scenarioSet.candidates.find((c) => c.id === response.scenarioSet.recommendedPlanId);
  return plan?.cost.total.expected ?? 0;
}

describe("rescue: async lifecycle, near-feasible ladder, answers", () => {
  // Parsed through the request schema so the literals carry the same
  // defaulted shape the HTTP route produces.
  const structuredItems = CreateAnalysisRequestSchema.parse({
    goal: "shape-only",
    workItems: [
      {
        title: "Auth hardening",
        estimatedHours: { optimistic: 60, expected: 80, pessimistic: 120 },
        labels: ["backend", "security"],
      },
      {
        title: "Billing exports",
        estimatedHours: { optimistic: 40, expected: 60, pessimistic: 90 },
        labels: ["backend"],
      },
      {
        title: "Docs refresh",
        estimatedHours: { optimistic: 10, expected: 16, pessimistic: 30 },
        labels: ["docs"],
        priority: "low",
      },
    ],
  }).workItems!;

  it("keeps over-target plans as near-feasible candidates with quantified overages, never 'failed'", async () => {
    const response = await createPlanningAnalysis(
      user,
      {
        goal: "Rescue near-feasible ladder",
        workItems: structuredItems,
        constraints: { budgetUsd: 1_000, deadlineWeeks: 1 },
      },
      { pricing },
    );

    expect(response.status).not.toBe("failed");
    expect(["review_required", "complete"]).toContain(response.status);
    expect(response.scenarioSet.feasibility).toBe("near_feasible");
    expect(response.scenarioSet.recommendationBasis).toBe("over_targets");
    expect(response.scenarioSet.recommendedPlanId).not.toBeNull();
    expect(response.scenarioSet.candidates.length).toBeGreaterThan(0);

    const recommended = response.scenarioSet.candidates.find(
      (c) => c.id === response.scenarioSet.recommendedPlanId,
    );
    expect(recommended?.withinTargets).toBe(false);
    expect(recommended?.targetOverages?.length).toBeGreaterThan(0);
    for (const overage of recommended?.targetOverages ?? []) {
      expect(overage.overBy).toBeGreaterThan(0);
      expect(overage.actualValue - overage.limitValue).toBeCloseTo(overage.overBy, 1);
      expect(overage.overPct).toBeGreaterThan(0);
    }
  });

  it("recommends a full-scope within-targets plan under generous targets", async () => {
    const response = await createPlanningAnalysis(
      user,
      {
        goal: "Rescue generous targets",
        workItems: structuredItems,
        constraints: { budgetUsd: 10_000_000, deadlineWeeks: 500 },
      },
      { pricing },
    );
    expect(response.scenarioSet.feasibility).toBe("feasible");
    expect(response.scenarioSet.recommendationBasis).toBe("within_targets");
    const recommended = response.scenarioSet.candidates.find(
      (c) => c.id === response.scenarioSet.recommendedPlanId,
    );
    expect(recommended?.scopePct).toBe(1);
    expect(recommended?.withinTargets).toBe(true);
  });

  it("start creates a running row with progress + stored input; execute completes the SAME row", async () => {
    const request = {
      goal: "Rescue start/execute lifecycle",
      workItems: CreateAnalysisRequestSchema.parse({
        goal: "shape-only",
        workItems: [{ title: "Unestimated item A" }, { title: "Unestimated item B" }],
      }).workItems!,
      constraints: { budgetUsd: null, deadlineWeeks: null },
    };
    const started = await startPlanningAnalysis(user, request, { pricing });
    expect(started.created).toBe(true);
    expect(started.analysis.status).toBe("running");
    expect(started.analysis.progress?.stage).toBe("queued");
    expect(started.analysis.rawInput).toBeDefined();

    const completed = await executePlanningAnalysis(user, started.analysis.id, { pricing });
    expect(completed.id).toBe(started.analysis.id);
    expect(["review_required", "complete"]).toContain(completed.status);
    expect(completed.progress).toBeNull();
    // Unestimated items produce the single grouped estimates question.
    expect(completed.questions?.some((q) => q.id === "estimates")).toBe(true);

    const reread = await getPlanningAnalysis(user, started.analysis.id);
    expect(reread?.status).toBe(completed.status);
    expect(reread?.questions?.length).toBe(completed.questions?.length);
  });

  it("duplicate in-flight submissions return the existing run without creating a second row", async () => {
    const request = {
      goal: "Rescue duplicate guard",
      workItems: structuredItems,
      constraints: { budgetUsd: null, deadlineWeeks: null },
    };
    const first = await startPlanningAnalysis(user, request, { pricing });
    const second = await startPlanningAnalysis(user, request, { pricing });
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.analysis.id).toBe(first.analysis.id);

    const rows = await prisma.planningAnalysis.count({
      where: { companyId, goal: "Rescue duplicate guard" },
    });
    expect(rows).toBe(1);

    // Completing the run frees the fingerprint for future submissions.
    await executePlanningAnalysis(user, first.analysis.id, { pricing });
    const third = await startPlanningAnalysis(user, request, { pricing });
    expect(third.created).toBe(true);
    await executePlanningAnalysis(user, third.analysis.id, { pricing });
  });

  it("answers persist and flow through recompute as declared estimates", async () => {
    const parent = await createPlanningAnalysis(
      user,
      {
        goal: "Rescue answers flow",
        workItems: CreateAnalysisRequestSchema.parse({
          goal: "shape-only",
          workItems: [{ title: "Mystery migration" }, { title: "Mystery integration" }],
        }).workItems!,
        constraints: { budgetUsd: null, deadlineWeeks: null },
      },
      { pricing },
    );
    const estimates = parent.questions?.find((q) => q.id === "estimates");
    expect(estimates).toBeDefined();
    const [keyA, keyB] = estimates!.relatedItems.map((i) => i.key);

    const saved = await answerPlanningQuestions(user, parent.id, [
      {
        questionId: "estimates",
        response: "answered",
        itemValues: { [keyA]: 200, [keyB]: 120 },
      },
    ]);
    expect(saved.answers?.some((a) => a.questionId === "estimates")).toBe(true);

    const overrides = overridesFromAnswers(saved.questions ?? [], saved.answers ?? []);
    expect(overrides.itemEffortHours).toEqual({ [keyA]: 200, [keyB]: 120 });

    const child = await recomputePlanningAnalysis(user, parent.id, overrides, { pricing });
    expect(recommendedCost(child)).toBeGreaterThan(recommendedCost(parent));

    const childRow = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: child.id } });
    const childInputs = childRow.normalizedInputsJson as {
      packets: Array<{ id: string; effortProvenance: string; effortHours: { expected: number } }>;
    };
    const packetA = childInputs.packets.find((p) => p.id === keyA);
    expect(packetA?.effortProvenance).toBe("declared");
    expect(packetA?.effortHours.expected).toBe(200);
  });

  it("a broken LLM run persists a retryable error and retry + working client completes it", async () => {
    const badClient = createLlmClient(
      { mode: "managed", provider: "mock", model: "mock-model", credentialsRef: "none" },
      { mockResponder: () => "this is not json at all" },
    );
    const goodClient = createLlmClient(
      { mode: "managed", provider: "mock", model: "mock-model", credentialsRef: "none" },
      {
        mockResponder: ({ user: prompt }) =>
          prompt.includes("Normalize the following raw backlog")
            ? JSON.stringify({
                items: [{ title: "Rebuild reports page", description: "", dependencies: [] }],
                duplicates: [],
                clarifications: [],
                confidence: 0.8,
              })
            : JSON.stringify({
                category: "frontend",
                requiredSkills: ["react"],
                aiSuitability: 0.5,
                aiSuitabilityRationale: "Standard UI work",
                reviewIntensity: 0.4,
                complexity: 0.4,
                ambiguity: 0.3,
                securitySensitivityGuess: "none",
                evidence: [],
                missingInformation: [],
                dependencyHints: [],
                confidence: 0.8,
              }),
      },
    );

    const request = {
      goal: "Rescue error retry",
      backlogText: "rebuild the reports page",
      constraints: { budgetUsd: null, deadlineWeeks: null },
    };
    const started = await startPlanningAnalysis(user, request, { llmClient: badClient, pricing });
    expect(started.created).toBe(true);

    await expect(
      executePlanningAnalysis(user, started.analysis.id, { llmClient: badClient, pricing }),
    ).rejects.toThrow();

    const errored = await getPlanningAnalysis(user, started.analysis.id);
    expect(errored?.status).toBe("error");
    expect(errored?.error?.code).toBe("LLM_INVALID_OUTPUT");
    expect(errored?.error?.retryable).toBe(true);
    // Failure states never show half-built result sections.
    expect(errored?.scenarioSet.candidates).toEqual([]);
    // The stored input survives for retry / edit.
    expect(errored?.rawInput).toBeDefined();

    const rerun = await retryPlanningAnalysis(user, started.analysis.id);
    expect(rerun.status).toBe("running");

    const completed = await executePlanningAnalysis(user, started.analysis.id, {
      llmClient: goodClient,
      pricing,
    });
    expect(["review_required", "complete"]).toContain(completed.status);
    expect(completed.error).toBeNull();
  });

  it("whitespace-only backlogText is rejected at the contract, before any LLM call", () => {
    expect(() =>
      CreateAnalysisRequestSchema.parse({
        goal: "x",
        backlogText: "   ",
        constraints: { budgetUsd: null, deadlineWeeks: null },
      }),
    ).toThrow();
  });
});
