/**
 * Calibration evaluation on SYNTHETIC worlds with a train/holdout split.
 *
 * Honest labeling: no real historical outcomes exist in this repository,
 * so these worlds are simulations — each world fixes a "true" effort bias
 * and noise model, we show the calibrator only the training samples, and
 * measure prediction error on held-out projects it never saw. This
 * validates the ESTIMATOR's behavior (direction, clamping, robustness); it
 * says nothing about real-world forecasting accuracy, which requires real
 * logged outcomes.
 *
 * Metric: MAPE of predicted vs actual effort hours on the holdout set,
 * uncalibrated (prediction as-is) vs calibrated (prediction × factor).
 */
import { describe, expect, it } from "vitest";
import { computeCalibration, EFFORT_CORRECTION_CLAMP, type OutcomeSample } from "@cba/core";

import { logNormalNoise, mulberry32, uniform, type Rng } from "./rng";

interface World {
  name: string;
  /** True multiplicative effort bias (actual = predicted × bias × noise). */
  bias: number;
  noiseSigma: number;
  /** Index-based outlier injector applied to TRAINING samples only. */
  outlier?: (index: number, actual: number) => number;
}

const WORLDS: World[] = [
  { name: "underestimating_org (bias 1.35)", bias: 1.35, noiseSigma: 0.15 },
  { name: "overestimating_org (bias 0.75)", bias: 0.75, noiseSigma: 0.15 },
  { name: "well_calibrated_org (bias 1.0)", bias: 1.0, noiseSigma: 0.2 },
  { name: "extreme_bias_org (bias 3.0, clamp binds)", bias: 3.0, noiseSigma: 0.1 },
  {
    name: "outlier_contaminated (bias 1.1, one 8× training outlier)",
    bias: 1.1,
    noiseSigma: 0.1,
    outlier: (index, actual) => (index === 2 ? actual * 8 : actual),
  },
];

const TRAIN_SIZE = 8;
const HOLDOUT_SIZE = 30;

interface Project {
  predicted: number;
  actual: number;
}

function simulate(world: World, rng: Rng, count: number, isTraining: boolean): Project[] {
  return Array.from({ length: count }, (_, index) => {
    const predicted = Math.round(uniform(rng, 100, 2000));
    let actual = predicted * world.bias * logNormalNoise(rng, world.noiseSigma);
    if (isTraining && world.outlier) actual = world.outlier(index, actual);
    return { predicted, actual };
  });
}

function mape(projects: Project[], factor: number): number {
  const errors = projects.map(
    (p) => Math.abs(p.predicted * factor - p.actual) / p.actual,
  );
  return errors.reduce((a, b) => a + b, 0) / errors.length;
}

export function evaluateWorld(world: World, seed: number) {
  const rng = mulberry32(seed);
  const training = simulate(world, rng, TRAIN_SIZE, true);
  const holdout = simulate(world, rng, HOLDOUT_SIZE, false);

  const samples: OutcomeSample[] = training.map((p) => ({
    actualTimeHours: p.actual,
    actualCostUsd: null,
    predictedEffortHours: p.predicted,
    predictedCostUsd: null,
  }));
  const calibration = computeCalibration({}, samples);
  const factor = calibration.effortCorrectionFactor ?? 1;

  return {
    factor,
    uncalibratedMape: mape(holdout, 1),
    calibratedMape: mape(holdout, factor),
  };
}

describe("calibration on synthetic holdout worlds", () => {
  for (const world of WORLDS) {
    it(`${world.name}: calibration must not make holdout error worse`, () => {
      // Three seeds per world so a single lucky draw cannot pass the world.
      for (const seed of [101, 202, 303]) {
        const { factor, uncalibratedMape, calibratedMape } = evaluateWorld(world, seed);
        expect(factor).toBeGreaterThanOrEqual(EFFORT_CORRECTION_CLAMP.min);
        expect(factor).toBeLessThanOrEqual(EFFORT_CORRECTION_CLAMP.max);
        // Allowed regression margin: 2 MAPE points, so a well-calibrated
        // world (factor ≈ 1) cannot fail on noise alone.
        expect(
          calibratedMape,
          `seed ${seed}: calibrated ${calibratedMape.toFixed(3)} vs uncalibrated ${uncalibratedMape.toFixed(3)} (factor ${factor})`,
        ).toBeLessThanOrEqual(uncalibratedMape + 0.02);
      }
    });
  }

  it("biased worlds see a real improvement, not just non-regression", () => {
    for (const world of WORLDS.filter((w) => w.bias >= 1.3 || w.bias <= 0.8)) {
      const { uncalibratedMape, calibratedMape } = evaluateWorld(world, 101);
      expect(
        calibratedMape,
        `${world.name} should improve materially`,
      ).toBeLessThan(uncalibratedMape * 0.7);
    }
  });

  it("below the sample minimum the calibrator abstains instead of guessing", () => {
    const rng = mulberry32(7);
    const training = simulate(WORLDS[0], rng, 2, true);
    const calibration = computeCalibration(
      {},
      training.map((p) => ({
        actualTimeHours: p.actual,
        actualCostUsd: null,
        predictedEffortHours: p.predicted,
        predictedCostUsd: null,
      })),
    );
    expect(calibration.effortCorrectionFactor).toBeNull();
    expect(calibration.assumptions.some((a) => a.provenance === "configured_assumption")).toBe(true);
  });
});
