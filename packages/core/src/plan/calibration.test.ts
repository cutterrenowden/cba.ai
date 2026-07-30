import { describe, expect, it } from "vitest";

import {
  computeCalibration,
  EFFORT_CORRECTION_CLAMP,
  MIN_CALIBRATION_SAMPLES,
  PROPOSAL_MIN_SAMPLES,
  type OutcomeSample,
} from "./calibration";

function sample(
  actual: number,
  predicted: number,
  appliedEffortCorrection?: number,
): OutcomeSample {
  return {
    actualTimeHours: actual,
    actualCostUsd: null,
    predictedEffortHours: predicted,
    predictedCostUsd: null,
    appliedEffortCorrection: appliedEffortCorrection ?? null,
  };
}

describe("computeCalibration", () => {
  it("labels everything an uncalibrated default with no history and no outcomes", () => {
    const result = computeCalibration({}, []);
    expect(result.effortCorrectionFactor).toBeNull();
    expect(result.costBiasFactor).toBeNull();
    expect(result.reworkProbabilityDefault).toBeNull();
    expect(result.proposalEligible).toBe(false);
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

  it("derives a median observed bias from enough samples, labeled as measurement", () => {
    const result = computeCalibration({}, [
      sample(120, 100),
      sample(130, 100),
      sample(110, 100),
    ]);
    expect(result.effortCorrectionFactor).toBeCloseTo(1.2, 2);
    expect(result.medianEffortRatio).toBeCloseTo(1.2, 2);
    const label = result.assumptions.find((a) => a.provenance === "historical_measurement");
    expect(label?.text).toContain("Observed effort bias 1.2x across 3 delivered outcome(s)");
    expect(label?.text).toContain("only after approval as a company parameter");
  });

  it("computes ratios against the RAW pre-correction baseline (no oscillation)", () => {
    // A true 1.4x bias was corrected by an approved 1.4x parameter; the
    // corrected forecasts then came true. Measured against the corrected
    // prediction the ratio is 1.0 and the correction would un-learn
    // itself; against the raw baseline it stays 1.4 — the cumulative bias.
    const result = computeCalibration({}, [
      sample(140, 140, 1.4),
      sample(280, 280, 1.4),
      sample(70, 70, 1.4),
    ]);
    expect(result.medianEffortRatio).toBeCloseTo(1.4, 2);
    expect(result.effortCorrectionFactor).toBeCloseTo(1.4, 2);
  });

  it("a single contaminated sample cannot drag the correction (median robustness)", () => {
    const result = computeCalibration({}, [
      sample(110, 100),
      sample(1000, 100),
      sample(120, 100),
      sample(115, 100),
      sample(105, 100),
    ]);
    expect(result.effortCorrectionFactor).toBeCloseTo(1.1, 1);
  });

  it("clamps pathological ratios and DISCLOSES that the clamp bound", () => {
    const high = computeCalibration({}, [sample(1000, 10), sample(900, 10), sample(800, 10)]);
    expect(high.effortCorrectionFactor).toBe(EFFORT_CORRECTION_CLAMP.max);
    expect(high.effortClampApplied).toBe(true);
    expect(high.medianEffortRatio).toBeCloseTo(90, 0);
    expect(
      high.assumptions.some((a) => a.text.includes(`capped at ${EFFORT_CORRECTION_CLAMP.max}x`)),
    ).toBe(true);
    const low = computeCalibration({}, [sample(1, 100), sample(2, 100), sample(1, 100)]);
    expect(low.effortCorrectionFactor).toBe(EFFORT_CORRECTION_CLAMP.min);
    expect(low.effortClampApplied).toBe(true);
  });

  it("offers a proposal only at n>=5 with sign-consistent ratios", () => {
    const consistent = computeCalibration({}, [
      sample(120, 100),
      sample(130, 100),
      sample(110, 100),
      sample(140, 100),
      sample(125, 100),
    ]);
    expect(PROPOSAL_MIN_SAMPLES).toBe(5);
    expect(consistent.proposalEligible).toBe(true);
    expect(consistent.effortSignCounts).toEqual({ above: 5, below: 0 });

    const inconsistent = computeCalibration({}, [
      sample(120, 100),
      sample(80, 100),
      sample(130, 100),
      sample(70, 100),
      sample(125, 100),
    ]);
    expect(inconsistent.proposalEligible).toBe(false);

    const tooFew = computeCalibration({}, [
      sample(120, 100),
      sample(130, 100),
      sample(110, 100),
      sample(140, 100),
    ]);
    expect(tooFew.proposalEligible).toBe(false);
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
      result.assumptions.some((a) => a.text.includes("shown for transparency")),
    ).toBe(true);
  });

  it("surfaces a cost residual only when cost deviates beyond effort error", () => {
    // Effort ran 1.2x AND cost ran ~1.8x on the same samples: rates or AI
    // spend are off by ~1.5x beyond what hours explain.
    const skewed: OutcomeSample[] = Array.from({ length: 5 }, () => ({
      actualTimeHours: 120,
      actualCostUsd: 180,
      predictedEffortHours: 100,
      predictedCostUsd: 100,
    }));
    const result = computeCalibration({}, skewed);
    expect(result.costResidualFactor).toBeCloseTo(1.5, 2);
    expect(
      result.assumptions.some((a) => a.text.includes("review configured rates and AI spend")),
    ).toBe(true);

    // Cost tracking effort exactly -> residual ~1, no warning label.
    const aligned: OutcomeSample[] = Array.from({ length: 5 }, () => ({
      actualTimeHours: 120,
      actualCostUsd: 120,
      predictedEffortHours: 100,
      predictedCostUsd: 100,
    }));
    const alignedResult = computeCalibration({}, aligned);
    expect(alignedResult.costResidualFactor).toBeCloseTo(1, 2);
    expect(
      alignedResult.assumptions.some((a) => a.text.includes("review configured rates")),
    ).toBe(false);
  });

  it("takes the rework probability from company history when provided", () => {
    const result = computeCalibration({ reworkRate: 0.22 }, []);
    expect(result.reworkProbabilityDefault).toBe(0.22);
    expect(
      result.assumptions.some(
        (a) => a.provenance === "historical_measurement" && a.text.includes("22%"),
      ),
    ).toBe(true);
  });

  it("never claims outcomes calibrate the rework default (they do not)", () => {
    const result = computeCalibration({}, []);
    const reworkLabel = result.assumptions.find((a) => a.text.includes("Rework probability"));
    expect(reworkLabel?.text).not.toContain("log outcomes");
    expect(reworkLabel?.text).toContain("company context");
  });
});
