/**
 * Sensitivity claims must reproduce: a reported flip multiplier really
 * flips the recommendation when applied, and "no flip within tested range"
 * really means no probe flips. Also: the absorption ceiling is linear in
 * reviewer capacity — the exact arithmetic the client's what-if clause
 * (ux-c2-02) relies on.
 */
import { describe, expect, it } from "vitest";
import {
  applyMultiplier,
  computeAbsorptionCeiling,
  generateScenarios,
  runPlanSensitivity,
} from "@cba/core";

import { devCases, packet } from "./datasets/dev-cases";

const templateOf = (id: string | null) => (id ? id.split("@")[0] : null);

describe("sensitivity flip reproduction", () => {
  const cases = devCases().filter((c) =>
    ["hybrid_org_baseline", "deadline_bound", "intern_pod"].includes(c.name),
  );

  for (const devCase of cases) {
    it(`${devCase.name}: every reported flip reproduces; every null is probe-complete`, () => {
      const base = generateScenarios(devCase.inputs);
      const drivers = runPlanSensitivity(devCase.inputs);
      const baseTemplate = templateOf(base.recommendedPlanId);

      for (const driver of drivers) {
        if (driver.flipMultiplier !== null) {
          const probed = generateScenarios(
            applyMultiplier(devCase.inputs, driver.variable, driver.flipMultiplier),
          );
          expect(
            templateOf(probed.recommendedPlanId),
            `${driver.variable} at ×${driver.flipMultiplier} should flip from ${baseTemplate}`,
          ).not.toBe(baseTemplate);
        } else {
          for (const multiplier of [0.5, 0.75, 1.25, 1.5, 2]) {
            const probed = generateScenarios(
              applyMultiplier(devCase.inputs, driver.variable, multiplier),
            );
            expect(
              templateOf(probed.recommendedPlanId),
              `${driver.variable} reported no flip but ×${multiplier} flips`,
            ).toBe(baseTemplate);
          }
        }
      }
    });
  }
});

describe("absorption ceiling arithmetic", () => {
  const packets = [
    packet("a", 100, { aiSuitability: 0.8 }),
    packet("b", 200, { aiSuitability: 0.5 }),
    packet("c", 50, { aiSuitability: 0 }),
  ];

  it("ratio equals available/needed and scales linearly in reviewer hours", () => {
    const base = computeAbsorptionCeiling({
      reviewerHoursAvailable: 10,
      packets,
      horizonWeeks: 12,
    });
    expect(base.maxAiThroughputMultiplier).not.toBeNull();
    expect(base.maxAiThroughputMultiplier!).toBeCloseTo(
      base.reviewHoursPerWeekAvailable / base.reviewHoursPerWeekRequiredAtFullAi,
      2,
    );

    const doubled = computeAbsorptionCeiling({
      reviewerHoursAvailable: 20,
      packets,
      horizonWeeks: 12,
    });
    expect(doubled.reviewHoursPerWeekRequiredAtFullAi).toBeCloseTo(
      base.reviewHoursPerWeekRequiredAtFullAi,
      2,
    );
    expect(doubled.maxAiThroughputMultiplier!).toBeCloseTo(
      base.maxAiThroughputMultiplier! * 2,
      1,
    );
  });

  it("no AI-suitable work yields a null ceiling with the volume constraint named", () => {
    const ceiling = computeAbsorptionCeiling({
      reviewerHoursAvailable: 10,
      packets: [packet("h", 100, { aiSuitability: 0 })],
      horizonWeeks: 12,
    });
    expect(ceiling.maxAiThroughputMultiplier).toBeNull();
    expect(ceiling.bindingConstraint).toBe("ai_suitable_work_volume");
  });
});
