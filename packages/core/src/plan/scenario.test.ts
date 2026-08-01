import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import type { PolicyContext } from "./policy";
import { confidenceScore, generateScenarios, riskScore, type ScenarioInputs } from "./scenario";
import type { WorkPacket } from "./types";

const seniors: ResourceProfile = {
  label: "Senior engineers", type: "engineer", level: "senior", headcount: 2,
  availabilityPct: 0.8, allocationPct: 0.5, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: ["typescript", "architecture"], mentorHoursPerWeek: 4, reviewHoursPerWeek: 6,
};

const mids: ResourceProfile = {
  label: "Mid engineers", type: "engineer", level: "mid", headcount: 3,
  availabilityPct: 0.85, allocationPct: 0.4, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 },
  skills: ["typescript", "react"], reviewHoursPerWeek: 3,
};

const interns: ResourceProfile = {
  label: "Interns", type: "intern", level: "junior", headcount: 2,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 1,
  hourlyCostUsd: { optimistic: 20, expected: 25, pessimistic: 35 }, skills: [],
};

const aiAgents: ResourceProfile = {
  label: "Coding agents", type: "ai_agent", level: "na", headcount: 4,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 4, skills: [],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: ["coding"], reliability: 0.9 },
};

function packet(id: string, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id, taskRefs: [id], category: "backend",
    effortHours: { optimistic: 20, expected: 40, pessimistic: 70 },
    aiSuitability: 0.6, requiredSkills: [], securitySensitivity: "low",
    dependencies: [], ...overrides,
  };
}

const policy: PolicyContext = {
  riskTolerance: "medium",
  allowAiOnSecuritySensitive: false,
  budgetUsd: null,
  deadlineWeeks: null,
  mentorHoursPerWeekAvailable: 6.4,
  reviewerHoursPerWeekAvailable: 17.25,
  maxSupportedInterns: 1,
  prohibitedDataDetected: false,
};

function inputs(overrides: Partial<ScenarioInputs> = {}): ScenarioInputs {
  return {
    packets: [packet("P1"), packet("P2", { aiSuitability: 0.8 }), packet("P3", { aiSuitability: 0.1, dependencies: ["P1"] })],
    profiles: [seniors, mids, interns, aiAgents],
    aiPricing: { inputPer1M: 3, outputPer1M: 15 },
    policy,
    ...overrides,
  };
}

describe("generateScenarios", () => {
  it("produces multiple policy-valid candidates with named cards and a recommendation", () => {
    const set = generateScenarios(inputs());
    expect(set.candidates.length).toBeGreaterThanOrEqual(3);
    expect(set.recommendedPlanId).not.toBeNull();
    expect(set.named.cheapest).toBeDefined();
    expect(set.named.fastest).toBeDefined();
    expect(set.named.lowest_risk).toBeDefined();
    expect(set.named.balanced).toBe(set.recommendedPlanId);
    // Every candidate carries full cost breakdown and duration ranges.
    for (const candidate of set.candidates) {
      expect(candidate.cost.total.expected).toBeGreaterThan(0);
      expect(candidate.timeline.durationWeeks.pessimistic).toBeGreaterThanOrEqual(candidate.timeline.durationWeeks.optimistic);
      expect(candidate.confidence).toBeGreaterThan(0);
    }
  });

  it("routes AI-ineligible work to humans instead of proposing policy-violating plans", () => {
    // ALL packets security-sensitive: nothing is AI-eligible, so no AI
    // plan exists at all — and, crucially, nothing is policy-REJECTED
    // (the old behavior proposed a violating plan and then blocked it).
    const allSensitive = generateScenarios(
      inputs({
        packets: [
          packet("SEC-1", { securitySensitivity: "high", aiSuitability: 0.9 }),
          packet("SEC-2", { securitySensitivity: "high", aiSuitability: 0.9 }),
        ],
      }),
    );
    expect(allSensitive.candidates.some((e) => e.plan.templateId === "engineer_only")).toBe(true);
    expect(
      [...allSensitive.candidates, ...allSensitive.rejected].some(
        (e) => e.plan.templateId === "ai_heavy" || e.plan.templateId === "balanced_hybrid",
      ),
    ).toBe(false);
    for (const rejected of allSensitive.rejected) {
      expect(rejected.policy.rejections.map((r) => r.code)).not.toContain("AI_ON_SECURITY_SENSITIVE");
    }

    // MIXED backlog: one restricted item must not invalidate the hybrid —
    // it is rerouted to humans with disclosure, the clean item still goes
    // to AI, and no AI_ON_SECURITY_SENSITIVE rejection fires.
    const mixed = generateScenarios(
      inputs({
        packets: [
          packet("SEC-1", { securitySensitivity: "high", aiSuitability: 0.9 }),
          packet("APP-1", { securitySensitivity: "none", aiSuitability: 0.9 }),
        ],
      }),
    );
    for (const templateId of ["ai_heavy", "balanced_hybrid"]) {
      const plan = mixed.candidates.find((e) => e.plan.templateId === templateId);
      expect(plan, `${templateId} should be a candidate`).toBeDefined();
      expect(plan!.policy.rejections.map((r) => r.code)).not.toContain("AI_ON_SECURITY_SENSITIVE");
      expect(plan!.plan.policyReroutedPacketIds).toEqual(["SEC-1"]);
      const secAssignments = plan!.plan.assignments.filter((a) => a.packetId === "SEC-1");
      expect(secAssignments.every((a) => a.executionMode === "human")).toBe(true);
      expect(
        plan!.plan.assignments.some(
          (a) => a.packetId === "APP-1" && a.executionMode === "ai_generation",
        ),
      ).toBe(true);
    }
  });

  it("keeps over-target plans as disclosed near-feasible candidates instead of failing", () => {
    // Impossible budget + deadline TARGETS: plans are kept, each carrying
    // quantified overages, and the recommendation is the closest plan —
    // a business tradeoff is decision support, never a dead end (RC1).
    const set = generateScenarios(
      inputs({
        policy: { ...policy, budgetUsd: 1, deadlineWeeks: 0.01 },
      }),
    );
    expect(set.feasibility).toBe("near_feasible");
    expect(set.candidates.length).toBeGreaterThan(0);
    expect(set.recommendedPlanId).not.toBeNull();
    expect(set.recommendationBasis).toBe("over_targets");
    for (const candidate of set.candidates) {
      expect(candidate.policy.withinTargets).toBe(false);
      expect(candidate.policy.targetOverages.length).toBeGreaterThan(0);
      for (const overage of candidate.policy.targetOverages) {
        expect(overage.overBy).toBeGreaterThan(0);
        expect(overage.actualValue).toBeGreaterThan(overage.limitValue);
      }
    }
    const recommended = set.candidates.find((c) => c.plan.id === set.recommendedPlanId);
    // The recommended near-feasible plan has the smallest normalized overage.
    const overageOf = (c: (typeof set.candidates)[number]) =>
      c.policy.targetOverages.reduce((sum, o) => sum + o.overPct, 0);
    for (const candidate of set.candidates) {
      expect(overageOf(recommended!)).toBeLessThanOrEqual(overageOf(candidate) + 1e-9);
    }
  });

  it("reserves feasibility 'none' for hard-constraint elimination", () => {
    // All packets security-sensitive + prohibited data detected: every
    // template is hard-blocked; nothing is presentable.
    const set = generateScenarios(
      inputs({
        policy: { ...policy, prohibitedDataDetected: true },
      }),
    );
    expect(set.feasibility).toBe("none");
    expect(set.candidates).toEqual([]);
    expect(set.recommendedPlanId).toBeNull();
    expect(set.rejected.length).toBeGreaterThan(0);
    expect(set.warnings.join(" ")).toContain("hard constraints");
    for (const rejected of set.rejected) {
      expect(rejected.policy.rejections.some((r) => r.kind === "hard")).toBe(true);
    }
  });

  it("never recommends a reduced-scope plan while a full-scope plan meets every target", () => {
    // Generous targets: full-scope plans are within targets, so the
    // recommendation must be full scope even though scope-cut variants
    // are cheaper and faster (RC4).
    const set = generateScenarios(
      inputs({
        packets: [
          packet("A", {}),
          packet("B", {}),
          packet("C", { priority: "low", effortHours: { optimistic: 8, expected: 10, pessimistic: 16 } }),
        ],
        policy: { ...policy, budgetUsd: 1_000_000, deadlineWeeks: 100 },
      }),
    );
    expect(set.feasibility).toBe("feasible");
    expect(set.recommendationBasis).toBe("within_targets");
    const recommended = set.candidates.find((c) => c.plan.id === set.recommendedPlanId);
    expect(recommended?.plan.scopePct).toBe(1);
  });

  it("marks the Pareto front and dominance relations consistently", () => {
    const set = generateScenarios(inputs());
    const front = set.candidates.filter((c) => c.paretoOptimal);
    expect(front.length).toBeGreaterThan(0);
    for (const candidate of set.candidates) {
      if (!candidate.paretoOptimal) {
        expect(candidate.dominatedBy.length).toBeGreaterThan(0);
        for (const dominatorId of candidate.dominatedBy) {
          expect(set.candidates.some((c) => c.plan.id === dominatorId)).toBe(true);
        }
      }
    }
  });

  it("includes scope-cut variants that DEFER named low-priority work", () => {
    // Add a small low-priority packet so the (1 - scope) effort budget has
    // something dependency-safe to defer; with three equal packets nothing
    // fits the 30% budget and no @0.7 variant is emitted (by design).
    const set = generateScenarios(
      inputs({
        packets: [
          packet("P1"),
          packet("P2", { aiSuitability: 0.8 }),
          packet("P3", { aiSuitability: 0.1, dependencies: ["P1"] }),
          packet("P4", {
            priority: "low",
            effortHours: { optimistic: 10, expected: 20, pessimistic: 35 },
          }),
        ],
      }),
    );
    const scoped = [...set.candidates, ...set.rejected].filter((c) => c.plan.scopePct === 0.7);
    expect(scoped.length).toBeGreaterThan(0);
    expect(scoped[0].plan.label).toContain("scope 70%");
    // The deferral is concrete and named: the low-priority packet is out,
    // and it is not among the planned packets.
    expect(scoped[0].plan.deferredPacketIds).toEqual(["P4"]);
    expect(scoped[0].plan.packets.map((p) => p.id)).not.toContain("P4");
  });

  it("emits no scope-cut variant when nothing can be deferred", () => {
    const set = generateScenarios(inputs());
    const scoped = [...set.candidates, ...set.rejected].filter((c) => c.plan.scopePct === 0.7);
    expect(scoped).toHaveLength(0);
  });

  it("is deterministic: identical inputs produce identical JSON", () => {
    const a = JSON.stringify(generateScenarios(inputs()));
    const b = JSON.stringify(generateScenarios(inputs()));
    expect(a).toBe(b);
  });

  it("intern-friendly template respects the suitability rubric", () => {
    const set = generateScenarios(
      inputs({
        packets: [
          packet("SAFE", { securitySensitivity: "low" }),
          packet("RISKY", { securitySensitivity: "high", aiSuitability: 0.2 }),
        ],
      }),
    );
    const internPlan = [...set.candidates, ...set.rejected].find((e) => e.plan.templateId === "intern_friendly");
    expect(internPlan).toBeDefined();
    const internAssignments = internPlan!.plan.assignments.filter((a) => a.resourceRef === "interns");
    expect(internAssignments.map((a) => a.packetId)).toEqual(["SAFE"]);
  });
});

describe("AI usage integration (plan-engine-v4)", () => {
  it("attaches a three-layer estimate to AI-staffed plans and prices the ai bucket from it", () => {
    const set = generateScenarios(inputs());
    const ai = set.candidates.find((c) => c.plan.templateId === "ai_heavy");
    expect(ai?.aiUsage).toBeDefined();
    const usage = ai!.aiUsage!;
    expect(usage.validation.status).toBe("passed");
    // The ai bucket IS the estimate's attributed total (rounded to cents).
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      expect(ai!.cost.ai[band]).toBeCloseTo(usage.cost.attributedTotal[band], 1);
    }
    // The retired scale is gone: a multi-week sustained agent plan costs
    // real money, not $2–17.
    expect(usage.cost.providerTotal.expected).toBeGreaterThan(50);
    expect(usage.workload.totalTokens.expected).toBeGreaterThan(50e6);
    expect(ai!.cost.assumptions).toContain(
      "AI compute from the three-layer usage estimate; see the AI operating plan.",
    );
  });

  it("gives engineer-only plans no estimate and a zero ai bucket", () => {
    const set = generateScenarios(inputs());
    const eng = set.candidates.find((c) => c.plan.templateId === "engineer_only");
    expect(eng).toBeDefined();
    expect(eng!.aiUsage).toBeUndefined();
    expect(eng!.cost.ai).toEqual({ optimistic: 0, expected: 0, pessimistic: 0 });
  });

  it("orders expected tokens engineer_only (0) <= balanced_hybrid <= ai_heavy at the same scope", () => {
    const set = generateScenarios(inputs());
    const tokensOf = (templateId: string) =>
      set.candidates.find((c) => c.plan.templateId === templateId && c.plan.scopePct === 1)?.aiUsage
        ?.workload.totalTokens.expected ?? 0;
    expect(tokensOf("engineer_only")).toBe(0);
    expect(tokensOf("balanced_hybrid")).toBeGreaterThan(0);
    expect(tokensOf("balanced_hybrid")).toBeLessThanOrEqual(tokensOf("ai_heavy"));
    // Ordering holds, so no set-level ordering warning is emitted.
    expect(set.warnings.join(" ")).not.toContain("AI-consumption ordering");
  });

  it("skips the estimate and uses the labeled fallback when no rate source exists", () => {
    const set = generateScenarios(inputs({ aiPricing: null }));
    const ai = set.candidates.find((c) => c.plan.templateId === "ai_heavy");
    expect(ai).toBeDefined();
    expect(ai!.aiUsage).toBeUndefined();
    expect(ai!.cost.warnings.join(" ")).toContain("fallback blended rate");
  });

  it("estimates from the customer AI cost profile when the pricing snapshot is unavailable", () => {
    const set = generateScenarios(
      inputs({
        aiPricing: null,
        aiCostProfile: { rates: { inputPer1M: 3, outputPer1M: 15 } },
      }),
    );
    const ai = set.candidates.find((c) => c.plan.templateId === "ai_heavy");
    expect(ai?.aiUsage).toBeDefined();
    expect(
      ai!.aiUsage!.assumptions.some(
        (a) => a.source === "customer_input" && a.text.includes("your AI cost profile"),
      ),
    ).toBe(true);
  });

  it("every candidate carries execution phases whose costs sum to cost.total per band", () => {
    const set = generateScenarios(inputs());
    for (const e of [...set.candidates, ...set.rejected]) {
      expect(e.phases.length).toBeGreaterThanOrEqual(1);
      expect(e.phases.length).toBeLessThanOrEqual(6);
      // Phase packet ids partition the plan's packets exactly.
      const covered = e.phases.flatMap((p) => p.packetIds).sort();
      expect(covered).toEqual(e.plan.packets.map((p) => p.id).sort());
      // Phase costs reconcile to the plan total (cent-exact allocation;
      // float summation noise only).
      for (const band of ["optimistic", "expected", "pessimistic"] as const) {
        const phaseSum = e.phases.reduce((sum, p) => sum + p.cost[band], 0);
        expect(Math.abs(phaseSum - e.cost.total[band]), `${e.plan.id} ${band}`).toBeLessThanOrEqual(0.011);
      }
      // Windows sit inside the schedule.
      const maxFinish = Math.max(0, ...e.timeline.schedule.map((s) => s.finishWeek));
      for (const phase of e.phases) {
        expect(phase.startWeek).toBeGreaterThanOrEqual(0);
        expect(phase.finishWeek).toBeLessThanOrEqual(maxFinish + 1e-9);
      }
    }
  });

  it("per-packet costs + coordination + mentor reconcile to each plan's total", () => {
    const set = generateScenarios(inputs());
    for (const e of [...set.candidates, ...set.rejected]) {
      const ids = Object.keys(e.cost.packetCosts).sort();
      expect(ids).toEqual(e.plan.packets.map((p) => p.id).sort());
      const tolerance = 0.005 * (ids.length + 9);
      for (const band of ["optimistic", "expected", "pessimistic"] as const) {
        const packetSum = ids.reduce((sum, id) => sum + e.cost.packetCosts[id][band], 0);
        expect(
          Math.abs(packetSum + e.cost.coordination[band] + e.cost.mentor[band] - e.cost.total[band]),
          `${e.plan.id} ${band}`,
        ).toBeLessThanOrEqual(tolerance);
      }
    }
  });
});

describe("risk and confidence scores", () => {
  it("AI-heavy plans score riskier than engineer-only plans", () => {
    const set = generateScenarios(inputs());
    const ai = set.candidates.find((c) => c.plan.templateId === "ai_heavy");
    const eng = set.candidates.find((c) => c.plan.templateId === "engineer_only");
    expect(ai && eng).toBeTruthy();
    expect(ai!.risk).toBeGreaterThan(eng!.risk);
  });

  it("riskScore and confidenceScore stay within [0,1]", () => {
    const set = generateScenarios(inputs());
    for (const candidate of set.candidates) {
      expect(candidate.risk).toBeGreaterThanOrEqual(0);
      expect(candidate.risk).toBeLessThanOrEqual(1);
      expect(candidate.confidence).toBeGreaterThanOrEqual(0.2);
      expect(candidate.confidence).toBeLessThanOrEqual(0.95);
    }
    expect(riskScore(set.candidates[0].plan)).toBe(set.candidates[0].risk);
    expect(
      confidenceScore({ optimistic: 90, expected: 100, pessimistic: 115 }, { optimistic: 3.5, expected: 4, pessimistic: 5 }),
    ).toBeGreaterThan(confidenceScore({ optimistic: 20, expected: 100, pessimistic: 400 }, { optimistic: 1, expected: 4, pessimistic: 16 }));
  });
});
