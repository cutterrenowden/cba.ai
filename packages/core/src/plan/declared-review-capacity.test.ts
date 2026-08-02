/**
 * The declared-review-capacity contract: a number the customer declares must
 * reach the SCHEDULER, not just the policy gate.
 *
 * The defect this pins down was reported independently by all four
 * evaluators on the rendered app: raising declared review capacity (3.2 -> 8,
 * 3.2 -> 40) produced a recompute identical in every figure — same cost, same
 * duration, same phases — because the override was written onto
 * `policy.reviewerHoursPerWeekAvailable` while the timeline kept scheduling
 * reviews at the untouched per-profile `reviewHoursPerWeek`. The same split
 * hard-rejected every plan at a LOW declared capacity: the gate compared the
 * new number against a schedule that had never stretched to fit it.
 */
import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { computeCapacityReport, declaredReviewHoursPerWeek } from "./capacity";
import type { PolicyContext } from "./policy";
import {
  generateScenarios,
  withDeclaredReviewCapacity,
  withDeclaredReviewHours,
  type ScenarioInputs,
} from "./scenario";
import type { WorkPacket } from "./types";

const seniors: ResourceProfile = {
  label: "Senior engineers", type: "engineer", level: "senior", headcount: 1,
  availabilityPct: 0.8, allocationPct: 0.2, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: ["typescript"], mentorHoursPerWeek: 4, reviewHoursPerWeek: 4,
};

const aiAgents: ResourceProfile = {
  label: "Coding agents", type: "ai_agent", level: "na", headcount: 4,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 4, skills: [],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: ["coding"], reliability: 0.9 },
};

function packet(id: string, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id, taskRefs: [id], category: "backend",
    effortHours: { optimistic: 40, expected: 80, pessimistic: 140 },
    aiSuitability: 0.8, requiredSkills: [], securitySensitivity: "none",
    dependencies: [], ...overrides,
  };
}

/** 4 review h/wk x 1 head x 0.8 availability — the fixture org's 3.2. */
const DECLARED_BASE = 3.2;

const policy: PolicyContext = {
  riskTolerance: "medium",
  allowAiOnSecuritySensitive: false,
  budgetUsd: null,
  deadlineWeeks: null,
  mentorHoursPerWeekAvailable: 3.2,
  reviewerHoursPerWeekAvailable: DECLARED_BASE,
  reviewCapacityDeclared: true,
  maxSupportedInterns: 0,
  prohibitedDataDetected: false,
};

function inputs(overrides: Partial<ScenarioInputs> = {}): ScenarioInputs {
  return {
    packets: Array.from({ length: 6 }, (_, i) => packet(`W${i + 1}`)),
    profiles: [seniors, aiAgents],
    aiPricing: { inputPer1M: 3, outputPer1M: 15 },
    policy,
    ...overrides,
  };
}

function aggregateReviewHours(profiles: ResourceProfile[]): number {
  return profiles.reduce((sum, p) => sum + declaredReviewHoursPerWeek(p), 0);
}

function recommendedDuration(set: ReturnType<typeof generateScenarios>): number {
  const plan = set.candidates.find((c) => c.plan.id === set.recommendedPlanId);
  return plan?.timeline.durationWeeks.expected ?? Number.NaN;
}

describe("withDeclaredReviewCapacity", () => {
  it("puts the declared aggregate on the profiles the scheduler reads", () => {
    const raised = withDeclaredReviewCapacity(inputs(), 8);
    expect(raised.policy.reviewerHoursPerWeekAvailable).toBe(8);
    expect(raised.policy.reviewCapacityDeclared).toBe(true);
    expect(aggregateReviewHours(raised.profiles)).toBeCloseTo(8, 9);
    // ...and the capacity report re-derives the same number from them, so
    // the board and the schedule cannot disagree.
    const report = computeCapacityReport({ profiles: raised.profiles, plans: [], horizonWeeks: 12 });
    expect(report.reviewer.availableHoursPerWeek).toBeCloseTo(8, 2);
  });

  it("never mutates the input", () => {
    const base = inputs();
    const before = JSON.stringify(base);
    withDeclaredReviewCapacity(base, 40);
    expect(JSON.stringify(base)).toBe(before);
  });

  it("splits proportionally across every profile that carries a review budget", () => {
    const juniorReviewer: ResourceProfile = { ...seniors, label: "Mid engineers", level: "mid", reviewHoursPerWeek: 1 };
    const base = inputs({ profiles: [seniors, juniorReviewer, aiAgents] });
    const raised = withDeclaredReviewCapacity(base, 20);
    expect(aggregateReviewHours(raised.profiles)).toBeCloseTo(20, 9);
    const byLabel = new Map(raised.profiles.map((p) => [p.label, p.reviewHoursPerWeek]));
    // 4:1 before, 4:1 after — nobody's share of the review rotation changes.
    expect(byLabel.get("Senior engineers")! / byLabel.get("Mid engineers")!).toBeCloseTo(4, 9);
  });

  it("lands a declared aggregate on a reviewer when no profile carries review hours yet", () => {
    const base = inputs({ profiles: [{ ...seniors, reviewHoursPerWeek: undefined }, aiAgents] });
    expect(aggregateReviewHours(base.profiles)).toBe(0);
    const declared = withDeclaredReviewCapacity(base, 12);
    expect(aggregateReviewHours(declared.profiles)).toBeCloseTo(12, 9);
    // AI agents never carry a human review budget.
    expect(declared.profiles.find((p) => p.type === "ai_agent")?.reviewHoursPerWeek).toBeUndefined();
  });

  it("exposes the profile split on its own, so surfaces can measure against the same budgets", () => {
    // The capacity board projects a specific version but derived every
    // reviewer figure from the workspace's current profiles: a version that
    // declared 12 review h/week was reported as "7.4 review h/wk of their 3.2
    // h/wk dedicated review budget — 232% — over the declared review budget"
    // (evaluator panel, both reviewers). One rule, used by the schedule and
    // by the board.
    const scoped = withDeclaredReviewHours([seniors, aiAgents], 12);
    expect(aggregateReviewHours(scoped)).toBeCloseTo(12, 9);
    const report = computeCapacityReport({ profiles: scoped, plans: [], horizonWeeks: 12 });
    expect(report.reviewer.availableHoursPerWeek).toBeCloseTo(12, 2);
    // ...and it is the same split `withDeclaredReviewCapacity` applies.
    const viaInputs = withDeclaredReviewCapacity(inputs({ profiles: [seniors, aiAgents] }), 12);
    expect(viaInputs.profiles.map((p) => p.reviewHoursPerWeek)).toEqual(
      scoped.map((p) => p.reviewHoursPerWeek),
    );
  });

  it("declaring zero leaves the policy figure at zero without inventing a reviewer", () => {
    const base = inputs({ profiles: [{ ...seniors, reviewHoursPerWeek: undefined }, aiAgents] });
    const declared = withDeclaredReviewCapacity(base, 0);
    expect(declared.policy.reviewerHoursPerWeekAvailable).toBe(0);
    expect(aggregateReviewHours(declared.profiles)).toBe(0);
  });
});

describe("a declared review-capacity override reaches the schedule", () => {
  it("raising declared capacity shortens the plan instead of changing nothing", () => {
    const base = generateScenarios(inputs());
    const raised = generateScenarios(withDeclaredReviewCapacity(inputs(), 40));

    expect(base.recommendedPlanId).not.toBeNull();
    const baseDuration = recommendedDuration(base);
    const raisedDuration = recommendedDuration(raised);
    // The reported defect: "identical in every figure".
    expect(raisedDuration).not.toBe(baseDuration);
    expect(raisedDuration).toBeLessThan(baseDuration);
  });

  it("the plan stops being reviewer-bound once capacity is ample", () => {
    const tight = generateScenarios(inputs());
    const ample = generateScenarios(withDeclaredReviewCapacity(inputs(), 200));
    const boundOf = (set: ReturnType<typeof generateScenarios>) =>
      set.candidates.find((c) => c.plan.templateId === "ai_heavy")?.timeline.capacityWait.reviewerBound;
    expect(boundOf(tight)).toBe(true);
    expect(boundOf(ample)).toBe(false);
  });

  it("lowering declared capacity stretches the schedule instead of rejecting every plan", () => {
    // 45 weeks of deadline headroom and a large budget: the product's stated
    // model is that a review-constrained plan stretches to fit and is only
    // removed when a hard constraint leaves no room (evaluator panel: VP,
    // planning-engine reviewer, designer — eight plans hard-rejected at 1.6
    // h/week with headroom to spare).
    const roomy = inputs({ policy: { ...policy, deadlineWeeks: 200, budgetUsd: 5_000_000 } });
    const base = generateScenarios(roomy);
    const lowered = generateScenarios(withDeclaredReviewCapacity(roomy, 1.6));

    expect(lowered.candidates.length).toBeGreaterThan(0);
    expect(lowered.rejected).toHaveLength(0);
    expect(lowered.feasibility).not.toBe("none");
    expect(recommendedDuration(lowered)).toBeGreaterThan(recommendedDuration(base));
  });

  it("is monotone: more declared review capacity is never a longer plan", () => {
    let previous = Number.POSITIVE_INFINITY;
    for (const declared of [1.6, DECLARED_BASE, 8, 20, 40]) {
      const set = generateScenarios(withDeclaredReviewCapacity(inputs(), declared));
      const duration = recommendedDuration(set);
      expect(duration).toBeLessThanOrEqual(previous + 0.011);
      previous = duration;
    }
  });

  it("still rejects when the team declares no review capacity at all", () => {
    const none = generateScenarios(withDeclaredReviewCapacity(inputs(), 0));
    expect(none.candidates).toHaveLength(0);
    expect(none.rejected.length).toBeGreaterThan(0);
    expect(
      none.rejected.flatMap((r) => r.policy.rejections.map((x) => x.code)),
    ).toContain("REVIEWER_CAPACITY_EXCEEDED");
  });
});
