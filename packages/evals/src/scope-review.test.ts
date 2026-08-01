/**
 * Regression cases from the synthetic-Jira workflow evaluation (cycle 1,
 * this continuation). Three objective defects observed on the committed
 * baseline run (results/jira-workflow/baseline-jira-only):
 *
 *  A. scopePct was never applied to review hours, so a 70%-scope plan
 *     carried 100% of the review load in both schedule and cost — a 30%
 *     scope cut moved reviewer-bound durations by ~1%.
 *  B. Review steps marked the reviewer's WHOLE resource busy, so a pool
 *     that both executes and reviews stalled all execution while any
 *     review ran; reviewer-bound schedules inflated ~2x.
 *  C. A backlog dependency cycle failed every template inside structural
 *     validation and surfaced as "No composition template is applicable"
 *     with no pointer to the cycle.
 */
import { describe, expect, it } from "vitest";
import { generateScenarios, type ScenarioInputs } from "@cba/core";

import {
  DEFAULT_AI_PRICING,
  engineerProfile,
  packet,
  policyContext,
} from "./datasets/dev-cases";

/** A deliberately reviewer-bound org: one dual-role senior pool. */
function reviewerBoundInputs(overrides: Partial<ScenarioInputs> = {}): ScenarioInputs {
  return {
    packets: [
      packet("r1", 120, { aiSuitability: 0.2 }),
      packet("r2", 120, { aiSuitability: 0.2 }),
      packet("r3", 120, { aiSuitability: 0.2 }),
      packet("r4", 120, { aiSuitability: 0.2 }),
      packet("r5", 120, { aiSuitability: 0.2 }),
      packet("r6", 120, { aiSuitability: 0.2 }),
    ],
    profiles: [
      engineerProfile({
        label: "Dual-role seniors",
        headcount: 4,
        reviewHoursPerWeek: 4,
        mentorHoursPerWeek: 0,
      }),
    ],
    aiPricing: DEFAULT_AI_PRICING,
    policy: policyContext({ reviewerHoursPerWeekAvailable: 16 }),
    ...overrides,
  };
}

function planById(inputs: ScenarioInputs, id: string) {
  const set = generateScenarios(inputs);
  const all = [...set.candidates, ...set.rejected];
  const found = all.find((e) => e.plan.id === id);
  expect(found, `${id} should exist (have: ${all.map((e) => e.plan.id).join(", ")})`).toBeDefined();
  return found!;
}

describe("A: reduced scope defers concrete work (deferral model, trust cycle 3)", () => {
  it("names the deferred packets; kept + deferred partition the backlog within the effort budget", () => {
    const inputs = reviewerBoundInputs({
      packets: [
        packet("r1", 120, { priority: "low" }),
        packet("r2", 120, { priority: "medium" }),
        packet("r3", 120, { priority: "high" }),
        packet("r4", 120, { priority: "critical" }),
        packet("r5", 120, { priority: "low" }),
        packet("r6", 120, { priority: "medium" }),
      ],
    });
    const reduced = planById(inputs, "engineer_only@0.7");
    const deferred = reduced.plan.deferredPacketIds ?? [];
    // 30% of 720h = 216h budget: exactly one 120h packet fits, lowest
    // priority first with id tiebreak -> r1.
    expect(deferred).toEqual(["r1"]);
    const keptIds = reduced.plan.packets.map((p) => p.id);
    expect(keptIds).not.toContain("r1");
    expect(keptIds).toHaveLength(5);
    // Kept packets are planned at FULL effort — no multiplier semantics.
    const full = planById(inputs, "engineer_only@1");
    const keptEffort = reduced.plan.packets.reduce((s, p) => s + p.effortHours.expected, 0);
    const fullEffort = full.plan.packets.reduce((s, p) => s + p.effortHours.expected, 0);
    expect(fullEffort - keptEffort).toBe(120);
  });

  it("never defers a packet whose dependent stays in scope (DAG-safe)", () => {
    const inputs = reviewerBoundInputs({
      packets: [
        // Low-priority foundation with a critical dependent: must be kept.
        packet("base", 60, { priority: "low" }),
        packet("crown", 120, { priority: "critical", dependencies: ["base"] }),
        packet("loose", 60, { priority: "low" }),
        packet("mid", 120, { priority: "medium" }),
      ],
    });
    const reduced = planById(inputs, "engineer_only@0.7");
    const deferred = reduced.plan.deferredPacketIds ?? [];
    expect(deferred).toContain("loose");
    expect(deferred).not.toContain("base");
  });

  it("reduced scope strictly reduces cost and review load (never a rounding-tick change)", () => {
    const inputs = reviewerBoundInputs();
    const full = planById(inputs, "engineer_only@1");
    const reduced = planById(inputs, "engineer_only@0.7");
    const chainHours = (e: typeof full) =>
      Object.values(e.plan.reviewChains)
        .flat()
        .reduce((sum, step) => sum + step.hours.expected, 0);
    expect(chainHours(reduced)).toBeLessThan(chainHours(full));
    expect(reduced.cost.total.expected).toBeLessThan(full.cost.total.expected);
    expect(reduced.timeline.durationWeeks.expected).toBeLessThanOrEqual(
      full.timeline.durationWeeks.expected,
    );
  });

  it("emits no reduced-scope variant when nothing can be deferred", () => {
    const inputs = reviewerBoundInputs({
      packets: [packet("only", 200)],
    });
    const set = generateScenarios(inputs);
    const ids = [...set.candidates, ...set.rejected].map((e) => e.plan.id);
    expect(ids.some((id) => id.endsWith("@1"))).toBe(true);
    expect(ids.some((id) => id.endsWith("@0.7"))).toBe(false);
  });
});

describe("B: dedicated review budgets do not block execution", () => {
  it("keeps the schedule near the effort-bound duration when review fits its own lane", () => {
    // 6 packets, 720h expected effort. Pool executes ~102h/wk
    // (4 heads x 40h x 0.8 avail x (1-0.2 alloc)) => ~7.1 effort-weeks.
    // Review: 72h at 12.8 review-h/wk (4 x 4h x 0.8) => ~5.6 review-weeks,
    // overlapping execution in its own lane. The old serialized model
    // pushed the total well past effort + one review tail.
    const inputs = reviewerBoundInputs();
    const full = planById(inputs, "engineer_only@1");
    const duration = full.timeline.durationWeeks.expected;
    expect(duration).toBeLessThan(11);
    // Sanity floor: it can never beat pure execution time.
    expect(duration).toBeGreaterThan(7);
  });

  it("still serializes review within execution capacity when no budget exists", () => {
    // No reviewHoursPerWeek anywhere: review falls back to execution
    // capacity and must still consume the execution lane (cycle-2 semantics
    // preserved: no free review).
    const inputs = reviewerBoundInputs({
      profiles: [
        engineerProfile({
          label: "Seniors without review budget",
          headcount: 4,
          reviewHoursPerWeek: undefined,
          mentorHoursPerWeek: 0,
        }),
      ],
      policy: policyContext({ reviewerHoursPerWeekAvailable: 12.8 }),
    });
    const full = planById(inputs, "engineer_only@1");
    // Execution ~7.1wk + review 72h consuming the same 102h/wk lane
    // (~0.7wk): total must exceed the execution-only bound.
    expect(full.timeline.durationWeeks.expected).toBeGreaterThan(7.4);
  });
});

describe("agent work carries human orchestration labor (trust cycle 2)", () => {
  function aiOrgInputs(): ScenarioInputs {
    return {
      packets: [
        packet("o1", 100, { aiSuitability: 0.9 }),
        packet("o2", 100, { aiSuitability: 0.9 }),
      ],
      profiles: [
        engineerProfile({ label: "Seniors", headcount: 2, reviewHoursPerWeek: 5 }),
        {
          label: "AI agents",
          type: "ai_agent",
          level: "na",
          headcount: 4,
          availabilityPct: 1,
          allocationPct: 0,
          maxConcurrency: 4,
          skills: [],
          aiModel: { id: "anthropic/claude-sonnet-5", capabilityTags: [], reliability: 0.9 },
        },
      ],
      aiPricing: DEFAULT_AI_PRICING,
      policy: policyContext({ reviewerHoursPerWeekAvailable: 10 }),
    };
  }

  it("prices engineering labor on fully agent-executed plans (no more $0 labor)", () => {
    const aiHeavy = planById(aiOrgInputs(), "ai_heavy@1");
    // Both packets execute on agents; labor must still carry the human
    // orchestration share (0.15 h per AI effort-hour at the avg human rate).
    expect(aiHeavy.cost.labor.expected).toBeGreaterThan(0);
    const expectedOrchestration = 200 * 0.15 * 110; // effort x fraction x senior expected rate
    expect(aiHeavy.cost.labor.expected).toBeCloseTo(expectedOrchestration, -2);
    expect(
      aiHeavy.cost.assumptions.some((a) => a.startsWith("AI orchestration:")),
    ).toBe(true);
    // Model disclosure moved with the pricing: the three-layer usage
    // estimate (plan-engine-v4) names the model in its mix, and the cost
    // breakdown points at it.
    expect(aiHeavy.aiUsage?.workload.modelMix).toEqual([
      { modelId: "anthropic/claude-sonnet-5", share: 1 },
    ]);
    expect(aiHeavy.cost.assumptions).toContain(
      "AI compute from the three-layer usage estimate; see the AI operating plan.",
    );
  });

  it("keeps human-only plans free of orchestration charges", () => {
    const engineerOnly = planById(aiOrgInputs(), "engineer_only@1");
    expect(
      engineerOnly.cost.assumptions.some((a) => a.startsWith("AI orchestration:")),
    ).toBe(false);
  });
});

describe("undeclared review capacity is a question, not a rejection (trust cycle 1)", () => {
  it("keeps plans viable when capacity was never declared, but still rejects on a declared zero", () => {
    const packets = [packet("u1", 60), packet("u2", 80)];
    const profiles = [
      engineerProfile({ label: "Founders", headcount: 2, reviewHoursPerWeek: undefined, mentorHoursPerWeek: 0 }),
    ];

    // Declared zero (historical strict behavior, e.g. the no_reviewer_org
    // dev case): reviewer gate applies.
    const declaredZero = generateScenarios({
      packets,
      profiles,
      aiPricing: DEFAULT_AI_PRICING,
      policy: policyContext({ reviewerHoursPerWeekAvailable: 0 }),
    });
    expect(declaredZero.candidates).toHaveLength(0);
    expect(
      declaredZero.rejected.some((e) =>
        e.policy.rejections.some((r) => r.code === "REVIEWER_CAPACITY_EXCEEDED"),
      ),
    ).toBe(true);

    // Undeclared: the same numbers, but the gate is skipped — plans stay
    // schedulable (reviews consume execution capacity in the timeline).
    const undeclared = generateScenarios({
      packets,
      profiles,
      aiPricing: DEFAULT_AI_PRICING,
      policy: policyContext({ reviewerHoursPerWeekAvailable: 0, reviewCapacityDeclared: false }),
    });
    expect(undeclared.candidates.length).toBeGreaterThan(0);
    expect(
      [...undeclared.candidates, ...undeclared.rejected].every((e) =>
        e.policy.rejections.every((r) => r.code !== "REVIEWER_CAPACITY_EXCEEDED"),
      ),
    ).toBe(true);
  });
});

describe("C: dependency cycles are named, not masked", () => {
  it("returns a cycle warning naming the offending packets", () => {
    const inputs = reviewerBoundInputs({
      packets: [
        packet("a1", 40, { dependencies: ["a2"] }),
        packet("a2", 40, { dependencies: ["a1"] }),
        packet("a3", 40),
      ],
    });
    const set = generateScenarios(inputs);
    expect(set.candidates).toHaveLength(0);
    expect(set.rejected).toHaveLength(0);
    expect(set.warnings.some((w) => w.includes("Dependency cycle") && w.includes("a1") && w.includes("a2"))).toBe(true);
    expect(set.warnings.some((w) => w.includes("No composition template"))).toBe(false);
  });
});
