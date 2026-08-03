/**
 * Risk-driven tests for the calibration loop: pinning, outcome integrity,
 * adopted-plan attachment, parameter lifecycle, and tenant isolation.
 * DB-backed (local Postgres), LLM-free (structured work items only).
 */
import { ContextImportSchema, loadFixture } from "@cba/contracts";
import { DEFAULT_PLAN_COST_CONFIG, PLAN_ENGINE_VERSION } from "@cba/core";
import { prisma } from "@cba/db";
import type { PricingResult } from "@cba/pricing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { parseProviderUsageExport } from "./ai-usage-actuals";
import {
  getCalibrationOverview,
  listAnalysisOutcomes,
  logAnalysisOutcome,
  proposeEffortCorrection,
} from "./calibration";
import { decideParameter } from "./calibration-parameters";
import { importCompanyContext } from "./context";
import { createPlanningAnalysis, recomputePlanningAnalysis } from "./planning";
import type { SessionUser } from "./rbac";
import { submitAnalysisReview } from "./review-api";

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

let companyA: string;
let admin: SessionUser;
let manager: SessionUser;
let reviewer: SessionUser;
let companyB: string;
let adminB: SessionUser;

async function makeTenant(suffix: string, role: "admin") {
  const company = await prisma.company.create({
    data: { name: `Calibration Loop Co ${suffix} ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  const dbUser = await prisma.user.create({
    data: {
      companyId: company.id,
      email: `cal-${suffix}-${Date.now()}@test.local`,
      name: `Cal ${suffix}`,
      passwordHash: "x",
      role,
    },
  });
  return {
    companyId: company.id,
    user: {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role,
      companyId: company.id,
    } as SessionUser,
  };
}

async function cleanupTenant(companyId: string) {
  await prisma.calibrationParameter.deleteMany({ where: { companyId } });
  await prisma.outcomeRecord.deleteMany({ where: { companyId } });
  await prisma.planningAnalysis.deleteMany({ where: { companyId } });
  await prisma.reviewDecision.deleteMany({
    where: { recommendation: { analysisRun: { companyId } } },
  });
  await prisma.recommendation.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.analysisRun.deleteMany({ where: { companyId } });
  await prisma.contextFactLog.deleteMany({ where: { companyId } });
  await prisma.companyContext.deleteMany({ where: { companyId } });
  await prisma.resourceProfile.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
}

const template = () => ContextImportSchema.parse(loadFixture("context-import-template"));

function makeAnalysis(user: SessionUser, goal: string) {
  return createPlanningAnalysis(
    user,
    { goal, workItems: template().work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
    { pricing },
  );
}

beforeAll(async () => {
  const a = await makeTenant("A", "admin");
  companyA = a.companyId;
  admin = a.user;
  const managerRow = await prisma.user.create({
    data: {
      companyId: companyA,
      email: `cal-mgr-${Date.now()}@test.local`,
      name: "Cal Manager",
      passwordHash: "x",
      role: "manager",
    },
  });
  manager = { id: managerRow.id, email: managerRow.email, name: managerRow.name, role: "manager", companyId: companyA };
  const reviewerRow = await prisma.user.create({
    data: {
      companyId: companyA,
      email: `cal-rev-${Date.now()}@test.local`,
      name: "Cal Reviewer",
      passwordHash: "x",
      role: "reviewer",
    },
  });
  reviewer = { id: reviewerRow.id, email: reviewerRow.email, name: reviewerRow.name, role: "reviewer", companyId: companyA };
  await importCompanyContext(admin, loadFixture("context-import-template"));

  const b = await makeTenant("B", "admin");
  companyB = b.companyId;
  adminB = b.user;
  await importCompanyContext(adminB, loadFixture("context-import-template"));
});

afterAll(async () => {
  await cleanupTenant(companyA);
  await cleanupTenant(companyB);
  await prisma.$disconnect();
});

describe("formula-input pinning", () => {
  it("always pins the effective cost config, engine version, and output hash", async () => {
    const analysis = await makeAnalysis(admin, "Pinning check");
    const row = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: analysis.id } });
    const inputs = row.normalizedInputsJson as { costConfig?: Record<string, unknown> };
    expect(inputs.costConfig).toBeDefined();
    // The full config is pinned: engine defaults plus any calibrated
    // override (the template context declares a company rework rate).
    expect(inputs.costConfig).toMatchObject({
      aiOrchestrationFraction: DEFAULT_PLAN_COST_CONFIG.aiOrchestrationFraction,
      reworkFraction: DEFAULT_PLAN_COST_CONFIG.reworkFraction,
      coordinationFactorK: DEFAULT_PLAN_COST_CONFIG.coordinationFactorK,
    });
    expect(typeof inputs.costConfig?.defaultReworkProbability).toBe("number");
    expect(row.engineVersion).toBe(PLAN_ENGINE_VERSION);
    expect(row.outputHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("recompute reads the STORED cost config, not the live defaults", async () => {
    const analysis = await makeAnalysis(admin, "Stored-config replay");
    // Simulate an old row pinned under different constants by rewriting the
    // stored config (the same trick the legacy-pricing test uses).
    const row = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: analysis.id } });
    const inputs = row.normalizedInputsJson as {
      costConfig: { reworkFraction: number };
      [k: string]: unknown;
    };
    inputs.costConfig = { ...inputs.costConfig, reworkFraction: 0 };
    await prisma.planningAnalysis.update({
      where: { id: analysis.id },
      data: { normalizedInputsJson: inputs as object },
    });

    const replay = await recomputePlanningAnalysis(admin, analysis.id, {}, { pricing });
    for (const candidate of replay.scenarioSet.candidates) {
      expect(candidate.cost.rework.expected).toBe(0);
    }
    // And no legacy warning fires: the config was present, just different.
    expect(
      replay.warnings.some((w) => w.includes("predates cost-config pinning")),
    ).toBe(false);
  });

  it("legacy rows without a pinned config recompute with the live defaults and a warning", async () => {
    const analysis = await makeAnalysis(admin, "Legacy-config replay");
    const row = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: analysis.id } });
    const inputs = row.normalizedInputsJson as Record<string, unknown>;
    delete inputs.costConfig;
    await prisma.planningAnalysis.update({
      where: { id: analysis.id },
      data: { normalizedInputsJson: inputs as object },
    });

    const replay = await recomputePlanningAnalysis(admin, analysis.id, {}, { pricing });
    expect(
      replay.warnings.some((w) => w.includes("predates cost-config pinning")),
    ).toBe(true);
    // The child row is pinned going forward.
    const childRow = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: replay.id } });
    expect((childRow.normalizedInputsJson as { costConfig?: unknown }).costConfig).toBeDefined();
  });
});

describe("outcome integrity", () => {
  it("rejects non-finite, negative, and unknown-plan inputs", async () => {
    const analysis = await makeAnalysis(admin, "Validation target");
    await expect(
      logAnalysisOutcome(admin, analysis.id, { actualCostUsd: Number.NaN, actualTimeHours: 10 }),
    ).rejects.toThrow();
    await expect(
      logAnalysisOutcome(admin, analysis.id, { actualCostUsd: -5, actualTimeHours: 10 }),
    ).rejects.toThrow();
    await expect(
      logAnalysisOutcome(admin, analysis.id, {
        actualCostUsd: 1000,
        actualTimeHours: 10,
        actualReworkHours: Number.NaN,
      }),
    ).rejects.toThrow();
    await expect(
      logAnalysisOutcome(admin, analysis.id, {
        actualCostUsd: 1000,
        actualTimeHours: 10,
        executedPlanId: "not-a-real-plan",
      }),
    ).rejects.toThrow(/not a stored candidate/);
    await expect(
      logAnalysisOutcome(admin, analysis.id, {
        actualCostUsd: 1000,
        actualTimeHours: 10,
        status: "partially_delivered",
        undeliveredPacketIds: ["NOPE-999"],
      }),
    ).rejects.toThrow(/not in this analysis/);
  });

  it("missing optional actuals stay NULL — never zero", async () => {
    const analysis = await makeAnalysis(admin, "Null preservation");
    const logged = await logAnalysisOutcome(admin, analysis.id, {
      actualCostUsd: 5000,
      actualTimeHours: 80,
    });
    const row = await prisma.outcomeRecord.findUniqueOrThrow({ where: { id: logged.id } });
    expect(row.actualReworkHours).toBeNull();
    expect(row.actualReviewHours).toBeNull();
    expect(row.actualSupervisionHours).toBeNull();
    expect(row.actualAiSpendUsd).toBeNull();
    expect(row.unplannedHours).toBeNull();
    expect(row.deadlineMet).toBeNull();
    expect(row.actualQualityScore).toBeNull();
    expect(row.status).toBe("delivered");
    expect(row.companyId).toBe(companyA);
  });

  it("read-back lists outcomes newest-first with superseded flags", async () => {
    const analysis = await makeAnalysis(admin, "Read-back");
    await logAnalysisOutcome(admin, analysis.id, { actualCostUsd: 1000, actualTimeHours: 50 });
    await logAnalysisOutcome(admin, analysis.id, { actualCostUsd: 1200, actualTimeHours: 60 });
    const outcomes = await listAnalysisOutcomes(admin, analysis.id);
    expect(outcomes).toHaveLength(2);
    expect(outcomes[0].superseded).toBe(false);
    expect(outcomes[0].actualCostUsd).toBe(1200);
    expect(outcomes[1].superseded).toBe(true);
  });

  it("abandoned and unprorated-partial outcomes are counted but excluded from ratios", async () => {
    const abandoned = await makeAnalysis(admin, "Abandoned project");
    await logAnalysisOutcome(admin, abandoned.id, {
      actualCostUsd: 2000,
      actualTimeHours: 30,
      status: "abandoned",
    });
    const partial = await makeAnalysis(admin, "Partial no list");
    await logAnalysisOutcome(admin, partial.id, {
      actualCostUsd: 3000,
      actualTimeHours: 40,
      status: "partially_delivered",
    });

    const overview = await getCalibrationOverview(admin);
    expect(overview.report.totals.abandoned).toBeGreaterThanOrEqual(1);
    expect(overview.report.totals.partiallyDelivered).toBeGreaterThanOrEqual(1);
    const abandonedRow = overview.report.rows.find((r) => r.analysisId === abandoned.id);
    expect(abandonedRow?.effortRatio).toBeNull();
    const partialRow = overview.report.rows.find((r) => r.analysisId === partial.id);
    expect(partialRow?.effortRatio).toBeNull();
    expect(partialRow?.notes.some((n) => n.includes("not comparable"))).toBe(true);
    expect(overview.analysesWithoutOutcome).toBeGreaterThanOrEqual(0);
  });
});

describe("AI-usage actuals on outcomes", () => {
  it("persists actuals with the outcome and reads them back with derived burn", async () => {
    const analysis = await makeAnalysis(admin, "AI actuals roundtrip");
    await logAnalysisOutcome(admin, analysis.id, {
      actualTimeHours: 200,
      aiUsageActuals: {
        source: "manual",
        periodCovered: { from: "2026-07-06", to: "2026-07-17" },
        totalTokens: 82_970_000,
        agentHours: 160,
        loops: 1_200,
        retriesObserved: 300,
        providerSpendUsd: 127,
        notes: "Typed from the provider console for the delivery window.",
      },
    });

    const outcomes = await listAnalysisOutcomes(admin, analysis.id);
    expect(outcomes[0].aiUsageActuals).toMatchObject({
      source: "manual",
      totalTokens: 82_970_000,
      agentHours: 160,
      tokensPerAgentHour: 518_563, // derived at read time, never stored
    });

    // A record without actuals stays SQL NULL (never `{}`) and reads null.
    const bare = await logAnalysisOutcome(admin, analysis.id, { actualTimeHours: 210 });
    const bareRow = await prisma.outcomeRecord.findUniqueOrThrow({ where: { id: bare.id } });
    expect(bareRow.aiUsageActualsJson).toBeNull();
    const relisted = await listAnalysisOutcomes(admin, analysis.id);
    expect(relisted[0].aiUsageActuals).toBeNull();
    expect(relisted[1].aiUsageActuals?.totalTokens).toBe(82_970_000);
  });

  it("rejects negative and contradictory actuals at the door", async () => {
    const analysis = await makeAnalysis(admin, "AI actuals validation");
    await expect(
      logAnalysisOutcome(admin, analysis.id, {
        actualTimeHours: 100,
        aiUsageActuals: { source: "manual", totalTokens: -1 },
      }),
    ).rejects.toThrow();
    await expect(
      logAnalysisOutcome(admin, analysis.id, {
        actualTimeHours: 100,
        aiUsageActuals: {
          source: "manual",
          totalTokens: 1_000,
          tokensByType: {
            uncachedInput: 900,
            cachedRead: 900,
            cacheWrite: 100,
            tool: 50,
            output: 50,
          },
        },
      }),
    ).rejects.toThrow(/contradicts/);
  });

  it("a parsed provider-export fixture logs and reads back as fixture-sourced actuals", async () => {
    const analysis = await makeAnalysis(admin, "AI actuals from export fixture");
    const actuals = parseProviderUsageExport(
      loadFixture("provider-usage-export-anthropic"),
    );
    await logAnalysisOutcome(admin, analysis.id, {
      actualTimeHours: 320,
      aiUsageActuals: actuals,
    });
    const [latest] = await listAnalysisOutcomes(admin, analysis.id);
    expect(latest.aiUsageActuals?.source).toBe("provider_export_fixture");
    expect(latest.aiUsageActuals?.totalTokens).toBe(82_970_000);
    expect(latest.aiUsageActuals?.providerSpendUsd).toBe(127);
    // The export knows no agent-hours, so no burn rate is invented.
    expect(latest.aiUsageActuals?.tokensPerAgentHour).toBeNull();
    expect(latest.aiUsageActuals?.notes).toMatch(/SYNTHETIC/);
  });

  it("overview aiCalibration gates below 3 recorded outcomes, then derives the median", async () => {
    // Isolated tenant: sample counts must not depend on sibling tests.
    const c = await makeTenant("C", "admin");
    try {
      await importCompanyContext(c.user, loadFixture("context-import-template"));

      const first = await makeAnalysis(c.user, "AI calibration sample 1");
      await logAnalysisOutcome(c.user, first.id, {
        actualTimeHours: 250,
        aiUsageActuals: { source: "manual", totalTokens: 80_000_000, agentHours: 200 },
      });
      const gated = await getCalibrationOverview(c.user);
      expect(gated.aiCalibration).toMatchObject({
        tokensPerAgentHour: null,
        sampleSize: 1,
      });
      expect(gated.aiCalibration?.confidenceNote).toMatch(/Insufficient history/);
      expect(gated.aiCalibration?.confidenceNote).toMatch(/1 of 3/);

      const second = await makeAnalysis(c.user, "AI calibration sample 2");
      await logAnalysisOutcome(c.user, second.id, {
        actualTimeHours: 260,
        aiUsageActuals: { source: "manual", totalTokens: 100_000_000, agentHours: 200 },
      });
      const third = await makeAnalysis(c.user, "AI calibration sample 3");
      await logAnalysisOutcome(c.user, third.id, {
        actualTimeHours: 270,
        aiUsageActuals: { source: "manual", totalTokens: 120_000_000, agentHours: 200 },
      });

      const derived = await getCalibrationOverview(c.user);
      expect(derived.aiCalibration).toMatchObject({
        tokensPerAgentHour: 500_000, // median of 400k / 500k / 600k
        sampleSize: 3,
      });
      expect(derived.aiCalibration?.confidenceNote).toMatch(/median/i);
    } finally {
      await cleanupTenant(c.companyId);
    }
  });

  it("recorded actuals reach the ESTIMATE, not just the calibration report", async () => {
    // The gap this closes: recorded AI usage used to stop at the overview
    // above. Nothing supplied it to the estimator, so every scale check the
    // engine ran was a benchmark checking a benchmark — and it said so.
    const c = await makeTenant("D", "admin");
    try {
      await importCompanyContext(c.user, loadFixture("context-import-template"));

      const before = await makeAnalysis(c.user, "AI estimate with no history");
      const beforePlan = before.scenarioSet.candidates.find((p) => p.aiUsage)!;
      expect(beforePlan).toBeDefined();
      const beforeCheck = beforePlan.aiUsage!.validation.scaleChecks?.find(
        (check) => check.method === "company_history_burn",
      );
      // Unavailable — never a silent pass.
      expect(beforeCheck?.status).toBe("unavailable");
      expect(beforePlan.aiUsage!.evidence).toMatchObject({
        calibrationApplied: false,
        recordedSampleSize: 0,
      });

      // Three recorded outcomes at 400k / 500k / 600k tokens per agent-hour.
      for (const [i, tokens] of [80_000_000, 100_000_000, 120_000_000].entries()) {
        const run = await makeAnalysis(c.user, `AI estimate history ${i}`);
        await logAnalysisOutcome(c.user, run.id, {
          actualTimeHours: 250,
          aiUsageActuals: { source: "manual", totalTokens: tokens, agentHours: 200 },
        });
      }

      const after = await makeAnalysis(c.user, "AI estimate with history");
      const plan = after.scenarioSet.candidates.find((p) => p.aiUsage)!;
      const usage = plan.aiUsage!;

      // Layer 1 is calibrated, and labeled as company history.
      expect(usage.evidence).toMatchObject({ calibrationApplied: true, recordedSampleSize: 3 });
      expect(usage.assumptions.some((a) => a.source === "company_history")).toBe(true);
      const burn = usage.workload.totalTokens.expected / usage.workload.agentHours;
      expect(burn).toBeGreaterThan(450_000);
      expect(burn).toBeLessThan(550_000);

      // Layer 3's measured check RAN.
      const check = usage.validation.scaleChecks?.find(
        (c_) => c_.method === "company_history_burn",
      );
      expect(check?.status).toBe("passed");
      expect(check?.detail).toMatch(/3 recorded outcome/);

      // …and the honesty ledger crossed the boundary intact.
      expect(usage.reconciliation?.reconciles).toBe(true);
      expect(usage.reconciliation?.toolTokenTreatment).toMatch(/input rate/);
      expect(
        usage.validation.scaleChecks?.find((c_) => c_.method === "repository_scale")?.status,
      ).toBe("unavailable");
      expect(
        usage.workloadDrivers?.find((d) => d.key === "cachedReadPerLoop")?.origin,
      ).toBe("company_history");
      // The driver the whole forecast is proportional to is still a
      // benchmark, and does not get relabeled by a burn calibration.
      expect(
        usage.workloadDrivers?.find((d) => d.key === "agentHoursPerEffortHour")?.origin,
      ).toBe("benchmark");
    } finally {
      await cleanupTenant(c.companyId);
    }
  });

  it("pins the history a run was calibrated against, so a recompute replays it", async () => {
    const c = await makeTenant("E", "admin");
    try {
      await importCompanyContext(c.user, loadFixture("context-import-template"));
      for (const [i, tokens] of [80_000_000, 100_000_000, 120_000_000].entries()) {
        const run = await makeAnalysis(c.user, `pinned history ${i}`);
        await logAnalysisOutcome(c.user, run.id, {
          actualTimeHours: 250,
          aiUsageActuals: { source: "manual", totalTokens: tokens, agentHours: 200 },
        });
      }
      const original = await makeAnalysis(c.user, "pinned AI history");
      const originalUsage = original.scenarioSet.candidates.find((p) => p.aiUsage)!.aiUsage!;
      expect(originalUsage.evidence?.recordedSampleSize).toBe(3);

      // A fourth outcome logged AFTER the run, at a very different burn.
      const later = await makeAnalysis(c.user, "pinned history 4");
      await logAnalysisOutcome(c.user, later.id, {
        actualTimeHours: 250,
        aiUsageActuals: { source: "manual", totalTokens: 600_000_000, agentHours: 200 },
      });

      // Recompute replays the pinned history: a recompute that changed
      // nothing else must not silently reprice AI on newer records.
      const replay = await recomputePlanningAnalysis(c.user, original.id, {}, { pricing });
      const replayUsage = replay.scenarioSet.candidates.find((p) => p.aiUsage)!.aiUsage!;
      expect(replayUsage.evidence?.recordedSampleSize).toBe(3);
      expect(replayUsage.workload.totalTokens.expected).toBeCloseTo(
        originalUsage.workload.totalTokens.expected,
        3,
      );
    } finally {
      await cleanupTenant(c.companyId);
    }
  });
});

describe("adopted-plan attachment", () => {
  it("an override decision redirects comparison to the adopted candidate", async () => {
    const analysis = await makeAnalysis(admin, "Override attachment");
    const other = analysis.scenarioSet.candidates.find(
      (c) => c.id !== analysis.scenarioSet.recommendedPlanId,
    );
    if (!other) return; // template yields multiple candidates; guard anyway
    await submitAnalysisReview(admin, analysis.id, {
      decision: "override",
      reasonCode: "other_plan",
      reason: "Team chose a different mix",
      selectedOption: other.id,
    });
    await logAnalysisOutcome(admin, analysis.id, {
      actualCostUsd: other.cost.total.expected,
      actualTimeHours: 100,
    });
    const overview = await getCalibrationOverview(admin);
    const row = overview.report.rows.find((r) => r.analysisId === analysis.id);
    expect(row?.costRatio).toBeCloseTo(1, 2);
  });

  it("review decisions cannot select a plan that does not exist", async () => {
    const analysis = await makeAnalysis(admin, "Override validation");
    await expect(
      submitAnalysisReview(admin, analysis.id, {
        decision: "override",
        reasonCode: "other_plan",
        reason: "Typo plan id",
        selectedOption: "made-up-plan@9",
      }),
    ).rejects.toThrow(/not a stored candidate/);
  });
});

describe("parameter lifecycle and RBAC", () => {
  it("propose refuses below the evidence bar; reject never applies; approval is admin-only", async () => {
    // Company B has no comparable outcomes at all.
    await expect(proposeEffortCorrection(adminB)).rejects.toThrow(/does not support a proposal/);

    // Build five distinct biased outcomes in company B.
    for (let i = 0; i < 5; i += 1) {
      const analysis = await makeAnalysis(adminB, `B distinct ${i}`);
      const row = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: analysis.id } });
      const stored = row.normalizedInputsJson as {
        packets: Array<{ id: string; effortHours: { expected: number } }>;
      };
      const recommended = analysis.scenarioSet.candidates.find(
        (c) => c.id === analysis.scenarioSet.recommendedPlanId,
      );
      const deferred = new Set(recommended?.deferredPacketIds ?? []);
      const predicted = stored.packets.reduce(
        (sum, p) => sum + (deferred.has(p.id) ? 0 : p.effortHours.expected),
        0,
      );
      await logAnalysisOutcome(adminB, analysis.id, {
        actualCostUsd: 10_000,
        actualTimeHours: predicted * 1.3,
      });
    }

    const proposal = await proposeEffortCorrection(adminB);
    expect(proposal.proposedValue).toBeCloseTo(1.3, 2);

    // A manager in company A cannot decide anything (adminSettings only) —
    // and company A's admin cannot see or decide company B's proposal.
    await expect(
      decideParameter(manager, { action: "approve", parameterId: proposal.id }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      decideParameter(admin, { action: "approve", parameterId: proposal.id }),
    ).rejects.toThrow(/NotFound/);

    // Reject: recorded, never applied.
    const rejected = await decideParameter(adminB, { action: "reject", parameterId: proposal.id });
    expect(rejected.status).toBe("rejected");
    const after = await makeAnalysis(adminB, "B after rejection");
    expect(
      after.assumptions.some((a) => a.text.includes("applied from approved company parameter")),
    ).toBe(false);
    const row = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: after.id } });
    expect(
      (row.normalizedInputsJson as { calibrationApplied?: unknown }).calibrationApplied,
    ).toBeNull();
  });
});

describe("repair cycle 1 regressions", () => {
  it("write-path evidence matches the read path when a parameter is applied", async () => {
    // Company B has an approved 1.3x parameter from the lifecycle test's
    // proposal flow? No — that one was rejected. Approve a fresh one here.
    const proposal = await proposeEffortCorrection(adminB);
    const approved = await decideParameter(adminB, { action: "approve", parameterId: proposal.id });
    expect(approved.status).toBe("approved");

    const analysis = await makeAnalysis(adminB, "B write-path evidence");
    // POST response evidence (write path) must acknowledge the applied
    // correction — it previously denied it while the GET reported it.
    expect(analysis.evidence?.calibration.calibrated).toBe(true);
    expect(analysis.evidence?.calibration.appliedFactor).toBeCloseTo(1.3, 2);
    // Restore company B to no-applied-parameter state for later tests.
    await decideParameter(adminB, { action: "rollback" });
  });

  it("heavy re-logging of one analysis cannot evict other analyses from the window", async () => {
    const target = await makeAnalysis(admin, "Dedup eviction target");
    await logAnalysisOutcome(admin, target.id, { actualTimeHours: 40, actualCostUsd: 900 });
    const spammed = await makeAnalysis(admin, "Dedup spam source");
    for (let i = 0; i < 12; i += 1) {
      await logAnalysisOutcome(admin, spammed.id, { actualTimeHours: 50 + i, actualCostUsd: 1000 + i });
    }
    const overview = await getCalibrationOverview(admin);
    const targetRow = overview.report.rows.find((r) => r.analysisId === target.id);
    expect(targetRow).toBeDefined();
    const spamRows = overview.report.rows.filter((r) => r.analysisId === spammed.id);
    expect(spamRows).toHaveLength(1);
  });

  it("rollback is key-scoped and cannot touch another parameter key", async () => {
    // Plant an approved row under a different key directly (no app path
    // creates other keys yet — this is the forward-compat guard).
    const other = await prisma.calibrationParameter.create({
      data: {
        companyId: companyA,
        key: "other_probe_key",
        baselineValue: 1,
        proposedValue: 1.7,
        appliedValue: 1.7,
        method: "median_ratio_v1",
        sampleCount: 9,
        sourceOutcomeIdsJson: [],
        evidenceJson: {},
        status: "approved",
        version: 1,
      },
    });
    await expect(decideParameter(admin, { action: "rollback" })).rejects.toThrow(/NotFound/);
    const untouched = await prisma.calibrationParameter.findUniqueOrThrow({ where: { id: other.id } });
    expect(untouched.status).toBe("approved");
    const rolled = await decideParameter(admin, { action: "rollback", key: "other_probe_key" });
    expect(rolled.status).toBe("rolled_back");
  });

  it("unknown actual cost stays null and is disclosed, not zero", async () => {
    const analysis = await makeAnalysis(admin, "Unknown cost");
    const logged = await logAnalysisOutcome(admin, analysis.id, { actualTimeHours: 30 });
    const row = await prisma.outcomeRecord.findUniqueOrThrow({ where: { id: logged.id } });
    expect(row.actualCost).toBeNull();
    const overview = await getCalibrationOverview(admin);
    const reportRow = overview.report.rows.find((r) => r.analysisId === analysis.id);
    expect(reportRow?.costRatio).toBeNull();
    expect(reportRow?.effortRatio).not.toBeNull();
    expect(reportRow?.notes.some((n) => n.includes("Actual cost not provided"))).toBe(true);
  });

  it("rejects unknown outcome fields loudly (strict contract)", async () => {
    const analysis = await makeAnalysis(admin, "Strict input");
    await expect(
      logAnalysisOutcome(admin, analysis.id, {
        actualTimeHours: 10,
        actualSupervisonHours: 5, // typo'd field name must not vanish
      }),
    ).rejects.toThrow();
  });

  it("duplicate open proposals are refused by the database, not just the check", async () => {
    // Bypass the app-level findFirst check to hit the partial unique index.
    const first = await prisma.calibrationParameter.create({
      data: {
        companyId: companyA,
        key: "race_probe_key",
        baselineValue: 1,
        proposedValue: 1.2,
        method: "median_ratio_v1",
        sampleCount: 5,
        sourceOutcomeIdsJson: [],
        evidenceJson: {},
        status: "proposed",
        version: 1,
      },
    });
    await expect(
      prisma.calibrationParameter.create({
        data: {
          companyId: companyA,
          key: "race_probe_key",
          baselineValue: 1,
          proposedValue: 1.4,
          method: "median_ratio_v1",
          sampleCount: 5,
          sourceOutcomeIdsJson: [],
          evidenceJson: {},
          status: "proposed",
          version: 2,
        },
      }),
    ).rejects.toThrow();
    await prisma.calibrationParameter.delete({ where: { id: first.id } });
  });
});

describe("tenant isolation", () => {
  it("outcomes cannot be logged cross-tenant and never leak into another tenant's window", async () => {
    const analysisA = await makeAnalysis(admin, "A isolation target");
    await expect(
      logAnalysisOutcome(adminB, analysisA.id, { actualCostUsd: 1, actualTimeHours: 1 }),
    ).rejects.toThrow(/NotFound/);
    await expect(listAnalysisOutcomes(adminB, analysisA.id)).rejects.toThrow(/NotFound/);

    const overviewB = await getCalibrationOverview(adminB);
    expect(overviewB.report.rows.some((r) => r.analysisId === analysisA.id)).toBe(false);
    const overviewA = await getCalibrationOverview(admin);
    expect(overviewA.report.rows.every((r) => !r.analysisId.startsWith("B "))).toBe(true);
    // Company B's parameter history never shows in A.
    expect(overviewA.parameterHistory).toHaveLength(0);
    expect(overviewB.parameterHistory.length).toBeGreaterThan(0);
  });

  it("reviewers can read outcomes but cannot log them", async () => {
    const analysis = await makeAnalysis(admin, "RBAC read/write split");
    await logAnalysisOutcome(manager, analysis.id, { actualCostUsd: 500, actualTimeHours: 10 });
    const outcomes = await listAnalysisOutcomes(reviewer, analysis.id);
    expect(outcomes).toHaveLength(1);
    await expect(
      logAnalysisOutcome(reviewer, analysis.id, { actualCostUsd: 1, actualTimeHours: 1 }),
    ).rejects.toThrow(/Forbidden/);
  });
});
