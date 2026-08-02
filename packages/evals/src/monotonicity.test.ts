/**
 * Directional (monotonicity) properties: turning a dial the costly way must
 * never make a plan cheaper or faster. Compared per plan id across runs —
 * the candidate SET may legitimately change (policy gates), the numbers of
 * a surviving plan may not move the wrong way.
 */
import { describe, expect, it } from "vitest";
import { applyMultiplier, generateScenarios, type ScenarioInputs, type ScenarioSet } from "@cba/core";

import { devCases } from "./datasets/dev-cases";
import { generateScenarioInputs } from "./generators";

const ROUND_EPS = 0.011;

function byPlanId(set: ScenarioSet) {
  return new Map([...set.candidates, ...set.rejected].map((e) => [e.plan.id, e]));
}

/** Cases with at least one evaluated plan; degenerate ones prove nothing here. */
function meaningfulInputs(): Array<{ name: string; inputs: ScenarioInputs }> {
  const named = devCases()
    .filter((c) => !["empty_backlog", "no_viable_plan"].includes(c.name))
    .map(({ name, inputs }) => ({ name, inputs }));
  const generated = [11, 23, 42].map((seed) => ({
    name: `seed_${seed}`,
    inputs: generateScenarioInputs(seed),
  }));
  return [...named, ...generated];
}

describe("monotonicity", () => {
  for (const { name, inputs } of meaningfulInputs()) {
    it(`${name}: effort ×1.5 never lowers cost or duration of a surviving plan`, () => {
      const base = byPlanId(generateScenarios(inputs));
      const scaled = byPlanId(generateScenarios(applyMultiplier(inputs, "effort_estimates", 1.5)));
      for (const [id, after] of scaled) {
        const before = base.get(id);
        if (!before) continue;
        expect(after.cost.total.expected, `${id} cost`).toBeGreaterThanOrEqual(
          before.cost.total.expected - ROUND_EPS,
        );
        expect(after.timeline.durationWeeks.expected, `${id} duration`).toBeGreaterThanOrEqual(
          before.timeline.durationWeeks.expected - ROUND_EPS,
        );
      }
    });

    it(`${name}: labor rates ×1.5 never lower cost; duration untouched`, () => {
      const base = byPlanId(generateScenarios(inputs));
      const scaled = byPlanId(generateScenarios(applyMultiplier(inputs, "labor_rates", 1.5)));
      for (const [id, after] of scaled) {
        const before = base.get(id);
        if (!before) continue;
        expect(after.cost.total.expected, `${id} cost`).toBeGreaterThanOrEqual(
          before.cost.total.expected - ROUND_EPS,
        );
        expect(after.timeline.durationWeeks.expected, `${id} duration`).toBeCloseTo(
          before.timeline.durationWeeks.expected,
          2,
        );
      }
    });

    it(`${name}: reviewer capacity ×2 never slows a surviving plan`, () => {
      const base = byPlanId(generateScenarios(inputs));
      const scaled = byPlanId(generateScenarios(applyMultiplier(inputs, "reviewer_capacity", 2)));
      for (const [id, after] of scaled) {
        const before = base.get(id);
        if (!before) continue;
        expect(after.timeline.durationWeeks.expected, `${id} duration`).toBeLessThanOrEqual(
          before.timeline.durationWeeks.expected + ROUND_EPS,
        );
      }
    });

    it(`${name}: AI price ×2 scales the AI bucket ×2 and touches nothing else`, () => {
      if (!inputs.aiPricing) return;
      const base = byPlanId(generateScenarios(inputs));
      const scaled = byPlanId(generateScenarios(applyMultiplier(inputs, "ai_model_price", 2)));
      for (const [id, after] of scaled) {
        const before = base.get(id);
        if (!before) continue;
        expect(after.cost.ai.expected, `${id} ai bucket`).toBeCloseTo(before.cost.ai.expected * 2, 0);
        expect(after.cost.labor.expected, `${id} labor bucket`).toBeCloseTo(before.cost.labor.expected, 1);
        expect(after.timeline.durationWeeks.expected, `${id} duration`).toBeCloseTo(
          before.timeline.durationWeeks.expected,
          2,
        );
      }
    });

    it(`${name}: the 70% scope variant of a template never costs more or takes longer than full scope`, () => {
      const all = byPlanId(generateScenarios(inputs));
      for (const [id, full] of all) {
        if (!id.endsWith("@1")) continue;
        const reduced = all.get(id.replace(/@1$/, "@0.7"));
        if (!reduced) continue;
        expect(reduced.cost.total.expected, `${id} scope cost`).toBeLessThanOrEqual(
          full.cost.total.expected + ROUND_EPS,
        );
        expect(reduced.timeline.durationWeeks.expected, `${id} scope duration`).toBeLessThanOrEqual(
          full.timeline.durationWeeks.expected + ROUND_EPS,
        );
      }
    });

    it(`${name}: widening uncertainty moves neither expected cost nor expected duration`, () => {
      const base = byPlanId(generateScenarios(inputs));
      const widened = byPlanId(generateScenarios(applyMultiplier(inputs, "uncertainty_spread", 2)));
      for (const [id, after] of widened) {
        const before = base.get(id);
        if (!before) continue;
        expect(after.cost.total.expected, `${id} expected cost`).toBeCloseTo(before.cost.total.expected, 1);
        expect(after.timeline.durationWeeks.expected, `${id} expected duration`).toBeCloseTo(
          before.timeline.durationWeeks.expected,
          2,
        );
      }
    });
  }

  /**
   * plan-engine-v5, end to end: a schedule stretched by HUMAN review
   * capacity must not bill more AI tokens for the same AI work. Halving
   * reviewer capacity is the product's real stretch mechanism (the
   * "timeline is reviewer-bound" regime), and for a plan whose agents are
   * already work-bound the AI estimate must come out identical — the
   * defect was that it scaled with elapsed calendar instead.
   *
   * Plans whose agents are calendar-bound (the AI work needs more
   * agent-hours than the schedule can hold) are excluded by construction:
   * for those, extra calendar genuinely buys extra agent execution.
   */
  it("stretching the schedule via reviewer capacity leaves work-bound AI estimates unchanged", () => {
    let compared = 0;
    for (const { name, inputs } of meaningfulInputs()) {
      const base = byPlanId(generateScenarios(inputs));
      const stretched = byPlanId(
        generateScenarios(applyMultiplier(inputs, "reviewer_capacity", 0.5)),
      );
      for (const [id, before] of base) {
        const after = stretched.get(id);
        if (!after || !before.aiUsage || !after.aiUsage) continue;
        if (before.aiUsage.workload.agentHoursBasis !== "ai_work") continue;
        // Same plan id, same assignments ⇒ same AI work; skip if routing moved.
        if (
          Math.abs(after.aiUsage.workload.aiEffortHours - before.aiUsage.workload.aiEffortHours) >
          1e-6
        ) {
          continue;
        }
        compared += 1;
        expect(
          after.timeline.durationWeeks.expected,
          `${name}/${id} schedule should not shorten`,
        ).toBeGreaterThanOrEqual(before.timeline.durationWeeks.expected - ROUND_EPS);
        expect(after.aiUsage.workload.agentHours, `${name}/${id} agent-hours`).toBeCloseTo(
          before.aiUsage.workload.agentHours,
          6,
        );
        expect(
          after.aiUsage.workload.totalTokens.expected,
          `${name}/${id} tokens`,
        ).toBeCloseTo(before.aiUsage.workload.totalTokens.expected, 6);
        expect(
          after.aiUsage.cost.attributedTotal.expected,
          `${name}/${id} attributed AI cost`,
        ).toBeCloseTo(before.aiUsage.cost.attributedTotal.expected, 6);
      }
    }
    // The property must actually be exercised, not vacuously satisfied.
    expect(compared).toBeGreaterThan(0);
  });
});
