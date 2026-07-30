import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { computePlanCost, DEFAULT_PLAN_COST_CONFIG } from "./cost";
import { T } from "./triplet";
import type { ExecutionPlanInput } from "./types";

const engineer: ResourceProfile = {
  label: "Mid engineers",
  type: "engineer",
  level: "mid",
  headcount: 3,
  availabilityPct: 0.8,
  allocationPct: 0.2,
  maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 },
  skills: [],
};

const senior: ResourceProfile = {
  label: "Senior engineers",
  type: "engineer",
  level: "senior",
  headcount: 2,
  availabilityPct: 0.8,
  allocationPct: 0.5,
  maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: [],
  mentorHoursPerWeek: 4,
  reviewHoursPerWeek: 6,
};

const aiAgents: ResourceProfile = {
  label: "Coding agents",
  type: "ai_agent",
  level: "na",
  headcount: 4,
  availabilityPct: 1,
  allocationPct: 0,
  maxConcurrency: 4,
  skills: [],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: [], reliability: 0.9 },
};

const interns: ResourceProfile = {
  label: "Interns",
  type: "intern",
  level: "junior",
  headcount: 2,
  availabilityPct: 1,
  allocationPct: 0,
  maxConcurrency: 1,
  hourlyCostUsd: { optimistic: 20, expected: 25, pessimistic: 35 },
  skills: [],
};

const pricing = { inputPer1M: 3, outputPer1M: 15 };
const weeks = { optimistic: 2, expected: 3, pessimistic: 5 };

function hybridPlan(): ExecutionPlanInput {
  return {
    id: "plan-hybrid",
    templateId: "ai_with_engineer_review",
    label: "AI implementation with engineer review",
    resources: [
      { ref: "eng", profile: engineer, quantity: 1 },
      { ref: "ai", profile: aiAgents, quantity: 2 },
      { ref: "senior", profile: senior, quantity: 1 },
    ],
    packets: [
      {
        id: "P1",
        taskRefs: ["PORT-101"],
        category: "backend",
        effortHours: { optimistic: 20, expected: 30, pessimistic: 50 },
        aiSuitability: 0.6,
        requiredSkills: [],
        securitySensitivity: "low",
        dependencies: [],
      },
    ],
    assignments: [
      { packetId: "P1", resourceRef: "eng", share: 0.5, executionMode: "human" },
      { packetId: "P1", resourceRef: "ai", share: 0.5, executionMode: "ai_generation" },
    ],
    reviewChains: {
      P1: [
        {
          resourceRef: "senior",
          hours: { optimistic: 2, expected: 3, pessimistic: 5 },
          kind: "code_review",
        },
      ],
    },
    mentorships: [],
    aiModelId: "anthropic/claude-sonnet-4.5",
    scopePct: 1,
  };
}

describe("computePlanCost golden values", () => {
  it("prices the hybrid AI+engineer plan exactly", () => {
    const cost = computePlanCost(hybridPlan(), weeks, pricing);

    // Labor: 50% of {20,30,50}h at {70,82,95}/h = {700,1230,2375}, plus AI
    // orchestration on the agent share: {10,15,25}h x 0.15 at the avg human
    // rate (82+110)/2=96 -> {144,216,360}.
    expect(cost.labor).toEqual({ optimistic: 844, expected: 1446, pessimistic: 2735 });
    // AI: 50% of effort -> tokens at 30k in / 15k out per hour, $3/$15 per 1M,
    // retry factor 1/0.9.
    expect(cost.ai).toEqual({ optimistic: 3.5, expected: 5.25, pessimistic: 8.75 });
    // Review: {2,3,5}h at senior {95,110,130}/h.
    expect(cost.reviewer).toEqual({ optimistic: 190, expected: 330, pessimistic: 650 });
    // Rework: 0.15 * 0.3 * (labor + AI-share hours repriced at the human fix
    // rate). Humans fix agent output, so the AI share {10,15,25}h is priced
    // at the reviewing senior's {95,110,130}/h - not token rates:
    // base = {844,1446,2735} + {950,1650,3250} = {1794,3096,5985}; * 0.045.
    expect(cost.rework).toEqual({ optimistic: 80.73, expected: 139.32, pessimistic: 269.33 });
    // Coordination: 2 human heads -> 1 pair; k=0.05 * avg((82+110)/2=96) * weeks.
    expect(cost.coordination).toEqual({ optimistic: 9.6, expected: 14.4, pessimistic: 24 });
    expect(cost.mentor).toEqual(T.zero());
    expect(cost.qa).toEqual(T.zero());
    expect(cost.securityReview).toEqual(T.zero());

    expect(cost.total).toEqual({
      optimistic: 844 + 3.5 + 190 + 80.73 + 9.6,
      expected: 1446 + 5.25 + 330 + 139.32 + 14.4,
      pessimistic: 2735 + 8.75 + 650 + 269.33 + 24,
    });
    expect(cost.warnings).toEqual([]);
  });

  it("prices mentorship over the plan duration and applies the intern ramp", () => {
    const plan = hybridPlan();
    plan.resources.push(
      { ref: "interns", profile: interns, quantity: 1 },
      { ref: "mentor", profile: senior, quantity: 1 },
    );
    plan.assignments = [
      { packetId: "P1", resourceRef: "interns", share: 1, executionMode: "human" },
    ];
    plan.reviewChains = {};
    plan.mentorships = [{ menteeRef: "interns", mentorRef: "mentor", hoursPerWeek: 4 }];

    const cost = computePlanCost(plan, weeks, pricing);
    // Intern labor: {20,30,50}h * ramp 1.5 at {20,25,35}/h.
    expect(cost.labor).toEqual({ optimistic: 600, expected: 1125, pessimistic: 2625 });
    // Mentor: 4h/wk * {2,3,5}wk at {95,110,130}/h.
    expect(cost.mentor).toEqual({ optimistic: 760, expected: 1320, pessimistic: 2600 });
  });

  it("floors review hours for AI work and warns instead of allowing zero review", () => {
    const plan = hybridPlan();
    plan.reviewChains = {};
    const cost = computePlanCost(plan, weeks, pricing);
    const floor = DEFAULT_PLAN_COST_CONFIG.minAiReviewHours;
    expect(cost.reviewer).toEqual(
      T.round(T.scale(floor, DEFAULT_PLAN_COST_CONFIG.fallbackReviewerHourlyUsd)),
    );
    expect(cost.warnings.join(" ")).toContain("insufficient human review");
  });

  it("falls back to the blended AI rate with a warning when pricing is unavailable", () => {
    const cost = computePlanCost(hybridPlan(), weeks, null);
    // 50% of {20,30,50}h * $4/h * retry 1/0.9.
    expect(cost.ai).toEqual({ optimistic: 44.44, expected: 66.67, pessimistic: 111.11 });
    expect(cost.warnings.join(" ")).toContain("fallback blended rate");
  });

  it("buckets qa and security review separately from code review", () => {
    const plan = hybridPlan();
    plan.reviewChains.P1.push(
      { resourceRef: "senior", hours: { optimistic: 1, expected: 2, pessimistic: 3 }, kind: "qa" },
      { resourceRef: "senior", hours: { optimistic: 1, expected: 1, pessimistic: 2 }, kind: "security_review" },
    );
    const cost = computePlanCost(plan, weeks, pricing);
    expect(cost.qa).toEqual({ optimistic: 95, expected: 220, pessimistic: 390 });
    expect(cost.securityReview).toEqual({ optimistic: 95, expected: 110, pessimistic: 260 });
  });
});

describe("computePlanCost properties", () => {
  it("all buckets are ordered triplets and non-negative", () => {
    const cost = computePlanCost(hybridPlan(), weeks, pricing);
    for (const bucket of [cost.labor, cost.ai, cost.mentor, cost.reviewer, cost.qa, cost.securityReview, cost.coordination, cost.rework, cost.total]) {
      expect(T.isValid(bucket)).toBe(true);
      expect(bucket.optimistic).toBeGreaterThanOrEqual(0);
    }
  });

  it("treats scopePct as a label: reduced scope prices less by DEFERRING packets, not scaling", () => {
    // Deferral model (trust cycle 3): the declared scope no longer
    // multiplies anything — a plan with identical packets costs the same
    // at any label; removing a packet is what reduces cost.
    const full = computePlanCost(hybridPlan(), weeks, pricing);
    const relabeled = computePlanCost({ ...hybridPlan(), scopePct: 0.7 }, weeks, pricing);
    expect(relabeled.total).toEqual(full.total);

    const deferred = computePlanCost(
      {
        ...hybridPlan(),
        packets: [],
        assignments: [],
        reviewChains: {},
        deferredPacketIds: ["P1"],
        scopePct: 0.7,
      },
      weeks,
      pricing,
    );
    expect(deferred.total.expected).toBeLessThan(full.total.expected);
  });

  it("is deterministic", () => {
    const a = JSON.stringify(computePlanCost(hybridPlan(), weeks, pricing));
    const b = JSON.stringify(computePlanCost(hybridPlan(), weeks, pricing));
    expect(a).toBe(b);
  });
});
