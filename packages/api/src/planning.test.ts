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

  it("a scope override selects whole deliverables instead of thinning every item", async () => {
    // The reported defect, end to end: choosing "70% of scope" produced a
    // plan naming the IDENTICAL delivered items and the IDENTICAL deferred
    // items as the unscoped run, with every figure exactly 0.7x — because
    // `applyOverrides` scaled packet effort (`applyMultiplier(…,
    // "scope_pct", 0.7)`) instead of running the engine's whole-item
    // deferral. At 90% every figure was exactly 0.9x with the same items.
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      {
        goal: "Scope override",
        workItems: template.work.items,
        constraints: { budgetUsd: null, deadlineWeeks: null },
      },
      { pricing },
    );
    // A full-scope candidate carries the submitted backlog verbatim.
    const fullScope = base.scenarioSet.candidates.find((c) => c.scopePct === 1)!;
    expect(fullScope).toBeDefined();
    expect(fullScope.deferredPacketIds ?? []).toEqual([]);
    const backlog = fullScope.packets;
    const backlogIds = backlog.map((p) => p.id).sort();
    const submittedEffort = new Map(backlog.map((p) => [p.id, p.effortHours]));
    expect(backlogIds.length).toBeGreaterThan(2);

    const seventy = await recomputePlanningAnalysis(user, base.id, { scopePct: 0.7 }, { pricing });
    const ninety = await recomputePlanningAnalysis(user, base.id, { scopePct: 0.9 }, { pricing });

    const recommendedOf = (r: typeof base) =>
      r.scenarioSet.candidates.find((c) => c.id === r.scenarioSet.recommendedPlanId)!;

    for (const run of [seventy, ninety]) {
      for (const plan of run.scenarioSet.candidates) {
        // Delivered + deferred partition the SUBMITTED backlog…
        const delivered = plan.packets.map((p) => p.id);
        const deferred = plan.deferredPacketIds ?? [];
        expect([...delivered, ...deferred].sort()).toEqual(backlogIds);
        expect(delivered.filter((id) => deferred.includes(id))).toEqual([]);
        // …and nothing delivered was thinned to represent the reduction.
        for (const p of plan.packets) {
          expect(p.effortHours, `${plan.id} ${p.id}`).toEqual(submittedEffort.get(p.id));
        }
        // Nobody is assigned to, reviewed on, or billed for deferred work.
        for (const id of deferred) {
          expect(plan.assignments.some((a) => a.packetId === id)).toBe(false);
          expect(plan.reviewChains[id]).toBeUndefined();
          expect(plan.schedule.some((s) => s.packetId === id)).toBe(false);
        }
      }
    }

    const deferredOf = (r: typeof base) => [...(recommendedOf(r).deferredPacketIds ?? [])].sort();
    const deliveredOf = (r: typeof base) => recommendedOf(r).packets.map((p) => p.id).sort();
    const costOf = (r: typeof base) => recommendedOf(r).cost.total.expected;

    // The core claim: two different scope targets do not name the same
    // deliverables unless they genuinely defer the same work — and when
    // they do, the figures match too, because the work is identical.
    if (JSON.stringify(deferredOf(seventy)) === JSON.stringify(deferredOf(ninety))) {
      expect(deliveredOf(seventy)).toEqual(deliveredOf(ninety));
      expect(costOf(seventy)).toBe(costOf(ninety));
    } else {
      expect(deliveredOf(seventy)).not.toEqual(deliveredOf(ninety));
    }
    // And the reported signature is gone: neither run is the base run's
    // figures multiplied by the requested percentage.
    expect(costOf(seventy) / costOf(base)).not.toBeCloseTo(0.7, 3);
    expect(costOf(ninety) / costOf(base)).not.toBeCloseTo(0.9, 3);
    // The share the plan reports delivering is derived from the kept set,
    // not echoed back from the request.
    const share = recommendedOf(seventy).deliveredEffortShare;
    expect(share).toBeDefined();
    const keptEffort = recommendedOf(seventy).packets.reduce(
      (sum, p) => sum + p.effortHours.expected,
      0,
    );
    const totalEffort = backlog.reduce((sum, p) => sum + p.effortHours.expected, 0);
    expect(share!).toBeCloseTo(keptEffort / totalEffort, 3);
  });

  it("a declared scope target survives a later, unrelated recompute", async () => {
    // Scope no longer lives in the packets (it defers whole items rather
    // than thinning them), so it has to be pinned like pricing and cost
    // config or the next recompute silently restores the deferred work.
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      {
        goal: "Scope stickiness",
        workItems: template.work.items,
        constraints: { budgetUsd: null, deadlineWeeks: null },
      },
      { pricing },
    );
    const scoped = await recomputePlanningAnalysis(user, base.id, { scopePct: 0.7 }, { pricing });
    const deferred = scoped.scenarioSet.candidates[0]?.deferredPacketIds ?? [];
    expect(deferred.length).toBeGreaterThan(0);

    const later = await recomputePlanningAnalysis(
      user,
      scoped.id,
      { laborRateMultiplier: 1.1 },
      { pricing },
    );
    for (const plan of later.scenarioSet.candidates) {
      expect([...(plan.deferredPacketIds ?? [])].sort()).toEqual([...deferred].sort());
    }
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

  it("re-enabling AI tooling actually restores AI plans and the recommendation is recalculated", async () => {
    // THE P0, end to end. Turning AI off used to DELETE the ai_agent
    // profiles (and the pinned AI pricing) from the stored inputs, and
    // `applyOverrides` had no branch for `true` at all — so the next
    // version recorded "AI tooling available", announced it in the version
    // banner, and ran the identical human-only candidate set. Rendered:
    // "Recomputed version (v3) … changed in this version: AI tooling
    // available." above "RECOMMENDED PLAN — ENGINEER-LED / AI's role: none
    // — implementation in this plan is all-human / the 2 plans compared".
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      { goal: "AI toggle round trip", workItems: template.work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing },
    );
    const aiPlanIds = (r: typeof base) =>
      [...r.scenarioSet.candidates, ...r.scenarioSet.rejected]
        .filter((p) => p.resources.some((res) => res.type === "ai_agent"))
        .map((p) => p.id)
        .sort();

    expect(base.inputsUsed?.aiToolingAvailable).toBe(true);
    expect(aiPlanIds(base).length).toBeGreaterThan(0);

    const off = await recomputePlanningAnalysis(user, base.id, { aiToolingAvailable: false }, { pricing });
    expect(off.inputsUsed?.aiToolingAvailable).toBe(false);
    expect(aiPlanIds(off)).toEqual([]);
    // The profile is WITHHELD, never deleted — that is what makes the next
    // step possible at all.
    expect(off.inputsUsed?.aiToolingConfigured).toBe(true);

    const on = await recomputePlanningAnalysis(user, off.id, { aiToolingAvailable: true }, { pricing });
    expect(on.inputsUsed?.aiToolingAvailable).toBe(true);
    expect(aiPlanIds(on)).toEqual(aiPlanIds(base));
    // (2) the engine received it, (4) every strategy is compared under the
    // same rules, and the ranking ran again over the restored pool.
    expect(on.scenarioSet.candidates.length).toBe(base.scenarioSet.candidates.length);
    expect(on.scenarioSet.recommendedPlanId).toBe(base.scenarioSet.recommendedPlanId);
    expect(JSON.stringify(on.scenarioSet)).not.toBe(JSON.stringify(off.scenarioSet));
    // (5) the version claims exactly the change it made — no more, no less.
    expect(on.overrides?.aiToolingAvailable).toBe(true);
  });

  it("re-asserting a value already in force records no change instead of forking a false version", async () => {
    // Requirement (5)/(8): the lineage banner prints `overrides` as
    // "changed in this version", so an override equal to the value already
    // in force produced a version claiming a change whose figures were
    // identical to its parent's.
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      { goal: "No-op overrides", workItems: template.work.items, constraints: { budgetUsd: 50_000, deadlineWeeks: 12 } },
      { pricing },
    );
    expect(base.inputsUsed?.aiToolingAvailable).toBe(true);

    const replay = await recomputePlanningAnalysis(
      user,
      base.id,
      {
        aiToolingAvailable: true,
        scopePct: 1,
        budgetUsd: 50_000,
        deadlineWeeks: 12,
        riskTolerance: base.inputsUsed!.riskTolerance,
        laborRateMultiplier: 1,
      },
      { pricing },
    );
    expect(replay.overrides ?? {}).toEqual({});
    // Structural equality, not string equality: the packets round-trip
    // through JSONB, which reorders object keys without changing anything.
    expect(replay.scenarioSet).toEqual(base.scenarioSet);
    // …while a genuine change still records itself.
    const real = await recomputePlanningAnalysis(user, base.id, { aiToolingAvailable: false }, { pricing });
    expect(real.overrides?.aiToolingAvailable).toBe(false);
  });

  it("exposes the scope and AI values this version used, and full scope retires a declared target", async () => {
    // Requirement for the edit panel: "current" must be the value THIS
    // version used. Scope and AI availability had no read-side field at
    // all, so the panel hard-coded "Full scope (current)" on a 70%-scope
    // analysis and "Available (current)" on an all-human one.
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      { goal: "Inputs used", workItems: template.work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing },
    );
    expect(base.inputsUsed).toMatchObject({ scopePct: 1, scopeDeclared: false, aiToolingAvailable: true });

    const scoped = await recomputePlanningAnalysis(user, base.id, { scopePct: 0.7 }, { pricing });
    expect(scoped.inputsUsed).toMatchObject({ scopePct: 0.7, scopeDeclared: true });
    expect(scoped.scenarioSet.candidates.every((p) => p.scopePct === 0.7)).toBe(true);

    // Choosing Full scope from a 70% analysis is a REAL change: it retires
    // the declared target instead of inheriting it forever.
    const restored = await recomputePlanningAnalysis(user, scoped.id, { scopePct: 1 }, { pricing });
    expect(restored.overrides?.scopePct).toBe(1);
    expect(restored.inputsUsed).toMatchObject({ scopePct: 1, scopeDeclared: false });
    expect(restored.scenarioSet.candidates.some((p) => p.scopePct === 1)).toBe(true);
    const stillDeferring = restored.scenarioSet.candidates
      .filter((p) => p.scopePct === 1)
      .every((p) => (p.deferredPacketIds ?? []).length === 0);
    expect(stillDeferring).toBe(true);
  });

  it("repairs a row whose ancestors DELETED the AI profiles, and reports it as a change", async () => {
    // Rows written before AI availability became a reversible flag have no
    // ai_agent profile in their stored inputs at all. Re-enabling has to
    // restore one (with a disclosure that it came from today's profile) —
    // and must still record the change: pruning against the already-repaired
    // inputs made the version print "nothing changed in this version
    // (identical-input replay)" over a plan set that went 2 → 6.
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const base = await createPlanningAnalysis(
      user,
      { goal: "Legacy AI strip", workItems: template.work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing },
    );
    const stripped = await recomputePlanningAnalysis(user, base.id, { aiToolingAvailable: false }, { pricing });

    // Simulate the OLD destructive override on the stored row.
    const row = await prisma.planningAnalysis.findUniqueOrThrow({ where: { id: stripped.id } });
    const stored = row.normalizedInputsJson as { profiles: Array<{ type: string }>; policy: Record<string, unknown> };
    const { aiToolingAvailable: _dropped, ...legacyPolicy } = stored.policy;
    await prisma.planningAnalysis.update({
      where: { id: stripped.id },
      data: {
        normalizedInputsJson: {
          ...stored,
          profiles: stored.profiles.filter((p) => p.type !== "ai_agent"),
          policy: legacyPolicy,
          aiPricing: null,
        } as unknown as object,
      },
    });

    const legacy = await getPlanningAnalysis(user, stripped.id);
    expect(legacy?.inputsUsed?.aiToolingAvailable).toBe(false);
    expect(legacy?.inputsUsed?.aiToolingConfigured).toBe(false);

    const repaired = await recomputePlanningAnalysis(user, stripped.id, { aiToolingAvailable: true }, { pricing });
    expect(repaired.inputsUsed?.aiToolingAvailable).toBe(true);
    expect(repaired.overrides?.aiToolingAvailable).toBe(true);
    expect(
      [...repaired.scenarioSet.candidates, ...repaired.scenarioSet.rejected].some((p) =>
        p.resources.some((r) => r.type === "ai_agent"),
      ),
    ).toBe(true);
    expect(repaired.warnings.join(" ")).toContain("AI tooling was re-enabled on this version");
  });

  it("refuses to claim AI tooling it cannot enable", async () => {
    // Requirement (6): a failed application must say so, never come back
    // as a version headed "changed in this version: AI tooling available".
    const noAiCompany = await prisma.company.create({
      data: { name: `No AI Co ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
    });
    const noAiDbUser = await prisma.user.create({
      data: { companyId: noAiCompany.id, email: `no-ai-${Date.now()}@test.local`, name: "No AI", role: "admin", passwordHash: "x" },
    });
    const noAiUser: SessionUser = {
      id: noAiDbUser.id,
      companyId: noAiCompany.id,
      email: noAiDbUser.email,
      name: noAiDbUser.name,
      role: "admin",
    };
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    await importCompanyContext(noAiUser, {
      ...template,
      team: {
        ...template.team,
        resourceProfiles: template.team.resourceProfiles.filter((p) => p.type !== "ai_agent"),
      },
    });
    const base = await createPlanningAnalysis(
      noAiUser,
      { goal: "No AI workspace", workItems: template.work.items, constraints: { budgetUsd: null, deadlineWeeks: null } },
      { pricing },
    );
    // Honest read-back: this workspace has no AI tooling to offer.
    expect(base.inputsUsed?.aiToolingAvailable).toBe(false);
    expect(base.inputsUsed?.aiToolingConfigured).toBe(false);

    await expect(
      recomputePlanningAnalysis(noAiUser, base.id, { aiToolingAvailable: true }, { pricing }),
    ).rejects.toThrow(/no AI agent resource profile is configured/i);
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
