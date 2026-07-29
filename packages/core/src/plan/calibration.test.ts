import { describe, expect, it } from "vitest";

import {
  computeCalibration,
  EFFORT_CORRECTION_CLAMP,
  MIN_CALIBRATION_SAMPLES,
  type OutcomeSample,
} from "./calibration";

function sample(actual: number, predicted: number): OutcomeSample {
  return {
    actualTimeHours: actual,
    actualCostUsd: null,
    predictedEffortHours: predicted,
    predictedCostUsd: null,
  };
}

describe("computeCalibration", () => {
  it("labels everything an uncalibrated default with no history and no outcomes", () => {
    const result = computeCalibration({}, []);
    expect(result.effortCorrectionFactor).toBeNull();
    expect(result.costBiasFactor).toBeNull();
    expect(result.reworkProbabilityDefault).toBeNull();
    expect(result.assumptions.every((a) => a.provenance === "configured_assumption")).toBe(true);
    expect(
      result.assumptions.some((a) => a.text.includes("uncalibrated default")),
    ).toBe(true);
  });

  it("stays uncalibrated below the minimum sample count", () => {
    const result = computeCalibration({}, [sample(120, 100), sample(90, 100)]);
    expect(MIN_CALIBRATION_SAMPLES).toBeGreaterThan(2);
    expect(result.effortCorrectionFactor).toBeNull();
    expect(result.assumptions.some((a) => a.text.includes("2 of 3"))).toBe(true);
  });

  it("derives a median effort correction from enough samples, labeled as measurement", () => {
    const result = computeCalibration({}, [
      sample(120, 100),
      sample(130, 100),
      sample(110, 100),
    ]);
    expect(result.effortCorrectionFactor).toBeCloseTo(1.2, 2);
    const label = result.assumptions.find((a) => a.provenance === "historical_measurement");
    expect(label?.text).toContain("calibrated from 3 logged outcome(s)");
  });

  it("a single contaminated sample cannot drag the correction (median robustness)", () => {
    // One mis-logged 10x actual among otherwise-consistent samples: the
    // old mean-of-ratios pushed the factor to the clamp (2.0); the median
    // stays at the consistent samples' ratio.
    const result = computeCalibration({}, [
      sample(110, 100),
      sample(1000, 100),
      sample(120, 100),
      sample(115, 100),
      sample(105, 100),
    ]);
    expect(result.effortCorrectionFactor).toBeCloseTo(1.1, 1);
  });

  it("clamps pathological ratios so bad samples cannot wreck plans", () => {
    const high = computeCalibration({}, [sample(1000, 10), sample(900, 10), sample(800, 10)]);
    expect(high.effortCorrectionFactor).toBe(EFFORT_CORRECTION_CLAMP.max);
    const low = computeCalibration({}, [sample(1, 100), sample(2, 100), sample(1, 100)]);
    expect(low.effortCorrectionFactor).toBe(EFFORT_CORRECTION_CLAMP.min);
  });

  it("reports cost bias but never applies it", () => {
    const outcomes: OutcomeSample[] = [
      { actualTimeHours: null, actualCostUsd: 110, predictedEffortHours: null, predictedCostUsd: 100 },
      { actualTimeHours: null, actualCostUsd: 120, predictedEffortHours: null, predictedCostUsd: 100 },
      { actualTimeHours: null, actualCostUsd: 130, predictedEffortHours: null, predictedCostUsd: 100 },
    ];
    const result = computeCalibration({}, outcomes);
    expect(result.costBiasFactor).toBeCloseTo(1.2, 2);
    expect(result.effortCorrectionFactor).toBeNull();
    expect(
      result.assumptions.some((a) => a.text.includes("reported only")),
    ).toBe(true);
  });

  it("takes the rework probability from company history when provided", () => {
    const result = computeCalibration({ reworkRate: 0.22 }, []);
    expect(result.reworkProbabilityDefault).toBe(0.22);
    expect(
      result.assumptions.some(
        (a) => a.provenance === "historical_measurement" && a.text.includes("0.22"),
      ),
    ).toBe(true);
  });
});
