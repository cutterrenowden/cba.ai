/**
 * LARGE-PLAN SAFETY SUITE.
 *
 * The gap this closes: every other suite pushes at most 12 packets through
 * `generateScenarios`, while real customers submit quarters. These tests run
 * the three fixtures in `datasets/large-plans.ts` (16 / 104 / 320 packets)
 * through the full engine and pin the plan-level properties that NO
 * execution-level calibration may break:
 *
 *   (1)  adding independent work never reduces total cost or shortens the
 *        schedule of a comparable plan;
 *   (3)  a strict dependency chain is not parallelized away by more agents;
 *   (4/7/15) AI execution speed — the thing the live benchmarks say the
 *        model most misjudges — cannot change policy routing, assignments,
 *        human labor, or review cost; only AI spans and AI billing move;
 *   (8)  quarter-scale plans pass the same ~30-check invariant battery the
 *        12-packet corpus does, including determinism;
 *   (14) 20 -> 200 identical items scale explainably, not explosively.
 *
 * The fixtures are jittered by fixed seeds but the assertions here never
 * read a fixture's specific numbers — they compare engine runs against
 * engine runs, so recalibrating the engine moves both sides together and
 * only PATHOLOGICAL change (routing flips, vanished human work, broken
 * scaling) fails.
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  DEFAULT_PLAN_COST_CONFIG,
  generateScenarios,
  type ScenarioInputs,
} from "@cba/core";

import { checkScenarioSet } from "./support/checks";
import { LARGE_PLAN_FIXTURES, mediumPlanInputs, quarterPlanInputs } from "./datasets/large-plans";
import {
  DEFAULT_AI_PRICING,
  aiProfile,
  engineerProfile,
  packet,
  policyContext,
} from "./datasets/dev-cases";

/** A benchmarks object 100x faster than the default on the time anchor —
 * the direction the live measurements point. Used ONLY to prove the
 * scheduler/routing surface is insensitive to it where it must be. */
const FAST_BENCHMARKS = {
  ...DEFAULT_AI_USAGE_BENCHMARKS,
  agentHoursPerEffortHour: { optimistic: 0.012, expected: 0.02, pessimistic: 0.04 },
};

function withBenchmarks(inputs: ScenarioInputs, benchmarks: typeof DEFAULT_AI_USAGE_BENCHMARKS) {
  return {
    ...inputs,
    costConfig: { ...DEFAULT_PLAN_COST_CONFIG, aiUsageBenchmarks: benchmarks },
  };
}

describe("large plans pass the full invariant battery (property 8)", () => {
  for (const fixture of LARGE_PLAN_FIXTURES) {
    it(`${fixture.name} (${fixture.expectedPackets} packets): every check, including determinism`, () => {
      const inputs = fixture.build();
      expect(inputs.packets).toHaveLength(fixture.expectedPackets);
      const set = generateScenarios(inputs);
      expect(set.candidates.length).toBeGreaterThan(0);
      expect(checkScenarioSet(inputs, set)).toEqual([]);
    });
  }

  it("fixture builders are deterministic: two builds are value-identical", () => {
    for (const fixture of LARGE_PLAN_FIXTURES) {
      expect(JSON.stringify(fixture.build())).toBe(JSON.stringify(fixture.build()));
    }
  });
});

describe("adding independent work never shrinks a plan (property 1)", () => {
  it("medium fixture + 10 independent items: comparable plans cost no less and finish no sooner", () => {
    const base = mediumPlanInputs();
    const augmented = {
      ...base,
      packets: [
        ...base.packets,
        ...Array.from({ length: 10 }, (_, i) =>
          packet(`extra-${i + 1}`, 16, { aiSuitability: 0.6, dependencies: [] }),
        ),
      ],
    };
    const baseSet = generateScenarios(base);
    const augmentedSet = generateScenarios(augmented);

    const baseById = new Map(baseSet.candidates.map((entry) => [entry.plan.id, entry]));
    let compared = 0;
    for (const entry of augmentedSet.candidates) {
      const before = baseById.get(entry.plan.id);
      if (!before) continue;
      compared += 1;
      // A cent and a hundredth of a week of float-addition tolerance, the
      // same allowances the monotonicity suite uses.
      expect(entry.cost.total.expected).toBeGreaterThanOrEqual(before.cost.total.expected - 0.01);
      expect(entry.timeline.durationWeeks.expected).toBeGreaterThanOrEqual(
        before.timeline.durationWeeks.expected - 0.01,
      );
    }
    expect(compared).toBeGreaterThan(0);
  });
});

describe("a dependency chain is not parallelized away by agents (property 3)", () => {
  function chainVsIndependents(agentHeadcount: number) {
    const efforts = [24, 16, 20, 24, 16, 20, 24, 16, 20, 24];
    const common = { aiSuitability: 0.9 as const };
    const chainInputs: ScenarioInputs = {
      packets: efforts.map((hours, i) =>
        packet(`ch-${i + 1}`, hours, {
          ...common,
          dependencies: i === 0 ? [] : [`ch-${i}`],
        }),
      ),
      profiles: [engineerProfile({ headcount: 2 }), aiProfile({ headcount: agentHeadcount })],
      aiPricing: DEFAULT_AI_PRICING,
      policy: policyContext(),
    };
    const independentInputs: ScenarioInputs = {
      ...chainInputs,
      packets: efforts.map((hours, i) => packet(`in-${i + 1}`, hours, { ...common })),
    };
    return { chain: generateScenarios(chainInputs), independent: generateScenarios(independentInputs) };
  }

  it("with many agents, the chained backlog still takes at least as long as the independent one", () => {
    for (const agents of [2, 10]) {
      const { chain, independent } = chainVsIndependents(agents);
      const chainById = new Map(chain.candidates.map((entry) => [entry.plan.id, entry]));
      let compared = 0;
      for (const entry of independent.candidates) {
        const chained = chainById.get(entry.plan.id);
        if (!chained) continue;
        compared += 1;
        expect(chained.timeline.durationWeeks.expected).toBeGreaterThanOrEqual(
          entry.timeline.durationWeeks.expected - 0.01,
        );
      }
      expect(compared).toBeGreaterThan(0);
    }
  });

  it("adding agents to a pure chain does not make the total work smaller", () => {
    const two = chainVsIndependents(2).chain;
    const ten = chainVsIndependents(10).chain;
    const twoById = new Map(two.candidates.map((entry) => [entry.plan.id, entry]));
    let compared = 0;
    for (const entry of ten.candidates) {
      const before = twoById.get(entry.plan.id);
      if (!before || !entry.aiUsage || !before.aiUsage) continue;
      compared += 1;
      // Work is metered on the backlog, not on the calendar: agent count
      // must leave agent-hours and tokens untouched.
      expect(entry.aiUsage.workload.agentHours).toBeCloseTo(before.aiUsage.workload.agentHours, 6);
      expect(entry.aiUsage.workload.totalTokens.expected).toBeCloseTo(
        before.aiUsage.workload.totalTokens.expected,
        3,
      );
    }
    expect(compared).toBeGreaterThan(0);
  });
});

describe("AI speed cannot change routing, human work, or review (properties 4, 7, 15)", () => {
  const inputs = quarterPlanInputs();
  const current = generateScenarios(inputs);
  const fast = generateScenarios(withBenchmarks(inputs, FAST_BENCHMARKS));

  const securityIds = new Set(
    inputs.packets
      .filter((item) => item.securitySensitivity === "high")
      .map((item) => item.id),
  );

  it("compares a non-empty set of matching candidates, including AI-staffed ones", () => {
    const fastIds = new Set(fast.candidates.map((entry) => entry.plan.id));
    const shared = current.candidates.filter((entry) => fastIds.has(entry.plan.id));
    expect(shared.length).toBeGreaterThan(0);
    expect(shared.some((entry) => entry.aiUsage !== undefined)).toBe(true);
  });

  it("assignments, security routing, and policy reroutes are identical under 100x-faster benchmarks", () => {
    const fastById = new Map(fast.candidates.map((entry) => [entry.plan.id, entry]));
    for (const entry of current.candidates) {
      const after = fastById.get(entry.plan.id);
      if (!after) continue;
      expect(after.plan.assignments).toEqual(entry.plan.assignments);
      expect(after.plan.policyReroutedPacketIds ?? []).toEqual(
        entry.plan.policyReroutedPacketIds ?? [],
      );
      for (const evaluated of [entry, after]) {
        for (const assignment of evaluated.plan.assignments) {
          if (assignment.executionMode === "ai_generation") {
            expect(securityIds.has(assignment.packetId)).toBe(false);
          }
        }
      }
    }
  });

  it("human labor, reviewer, mentor, and rework cost are identical; only AI billing moves", () => {
    const fastById = new Map(fast.candidates.map((entry) => [entry.plan.id, entry]));
    let aiMoved = 0;
    for (const entry of current.candidates) {
      const after = fastById.get(entry.plan.id);
      if (!after) continue;
      expect(after.cost.labor).toEqual(entry.cost.labor);
      expect(after.cost.reviewer).toEqual(entry.cost.reviewer);
      expect(after.cost.mentor.expected).toBeCloseTo(entry.cost.mentor.expected, 0);
      expect(after.cost.rework.expected).toBeCloseTo(entry.cost.rework.expected, 0);
      if (entry.aiUsage && after.aiUsage) {
        if (
          after.aiUsage.workload.totalTokens.expected <
          entry.aiUsage.workload.totalTokens.expected * 0.5
        ) {
          aiMoved += 1;
        }
      }
    }
    // The seam that SHOULD move, moved: at least one AI-staffed plan billed
    // far fewer tokens under the faster anchor.
    expect(aiMoved).toBeGreaterThan(0);
  });

  it("faster agents may shorten the calendar but never lengthen it, and human-only plans do not move", () => {
    const fastById = new Map(fast.candidates.map((entry) => [entry.plan.id, entry]));
    for (const entry of current.candidates) {
      const after = fastById.get(entry.plan.id);
      if (!after) continue;
      expect(after.timeline.durationWeeks.expected).toBeLessThanOrEqual(
        entry.timeline.durationWeeks.expected + 0.01,
      );
      if (!entry.aiUsage) {
        expect(after.timeline.durationWeeks).toEqual(entry.timeline.durationWeeks);
      }
    }
  });
});

describe("20 -> 200 identical items scale explainably (property 14)", () => {
  function uniformInputs(count: number): ScenarioInputs {
    return {
      packets: Array.from({ length: count }, (_, i) =>
        packet(`u-${i + 1}`, 12, { aiSuitability: 0.6 }),
      ),
      profiles: [engineerProfile({ headcount: 4 }), aiProfile({ headcount: 4 })],
      aiPricing: DEFAULT_AI_PRICING,
      policy: policyContext({ reviewerHoursPerWeekAvailable: 40 }),
    };
  }

  it("tokens and cost grow near-linearly in item count; duration never shrinks", () => {
    const at20 = generateScenarios(uniformInputs(20));
    const at60 = generateScenarios(uniformInputs(60));
    const at200 = generateScenarios(uniformInputs(200));
    const by20 = new Map(at20.candidates.map((entry) => [entry.plan.id, entry]));
    const by60 = new Map(at60.candidates.map((entry) => [entry.plan.id, entry]));

    let comparedTokens = 0;
    let comparedCost = 0;
    for (const entry of at200.candidates) {
      const small = by20.get(entry.plan.id);
      const mid = by60.get(entry.plan.id);
      if (!small || !mid) continue;

      comparedCost += 1;
      const costRatio = entry.cost.total.expected / small.cost.total.expected;
      // 10x the work: linear labor, calendar-bound coordination/mentor may
      // push it modestly above 10x; anything outside [7, 14] is pathology.
      expect(costRatio).toBeGreaterThan(7);
      expect(costRatio).toBeLessThan(14);

      expect(entry.timeline.durationWeeks.expected).toBeGreaterThanOrEqual(
        mid.timeline.durationWeeks.expected - 0.01,
      );
      expect(mid.timeline.durationWeeks.expected).toBeGreaterThanOrEqual(
        small.timeline.durationWeeks.expected - 0.01,
      );

      if (entry.aiUsage && small.aiUsage && mid.aiUsage) {
        comparedTokens += 1;
        const tokenRatio =
          entry.aiUsage.workload.totalTokens.expected /
          small.aiUsage.workload.totalTokens.expected;
        expect(tokenRatio).toBeGreaterThan(9);
        expect(tokenRatio).toBeLessThan(11);
        // No discontinuity at the middle point either.
        const midRatio =
          mid.aiUsage.workload.totalTokens.expected / small.aiUsage.workload.totalTokens.expected;
        expect(midRatio).toBeGreaterThan(2.5);
        expect(midRatio).toBeLessThan(3.5);
      }
    }
    expect(comparedCost).toBeGreaterThan(0);
    expect(comparedTokens).toBeGreaterThan(0);
  });
});
