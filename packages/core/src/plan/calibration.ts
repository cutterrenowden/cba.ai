/**
 * Initial predicted-vs-actual calibration path.
 *
 * Pure and deterministic: takes company history plus logged outcome samples
 * (predicted numbers captured at analysis time vs. actuals logged later)
 * and derives correction factors for the engine. Every derived value is
 * labeled with its provenance; anything without enough samples stays an
 * explicitly "uncalibrated default". No LLM involvement anywhere.
 */

export const MIN_CALIBRATION_SAMPLES = 3;

/** Corrections are clamped so a few bad samples cannot wreck plans. */
export const EFFORT_CORRECTION_CLAMP = { min: 0.5, max: 2 };

export interface OutcomeSample {
  /** Hours the work actually took. */
  actualTimeHours: number | null;
  /** What the work actually cost. */
  actualCostUsd: number | null;
  /** Sum of expected packet effort hours at analysis time. */
  predictedEffortHours: number | null;
  /** Recommended plan's expected cost at analysis time. */
  predictedCostUsd: number | null;
}

export interface CalibrationHistory {
  /** Company-reported historical rework rate, 0-1. */
  reworkRate?: number;
}

export interface CalibrationAssumption {
  text: string;
  provenance: "historical_measurement" | "configured_assumption";
}

export interface CalibrationResult {
  /**
   * Multiplier applied to packet effort triplets (actual / predicted mean,
   * clamped). Null when there are fewer than MIN_CALIBRATION_SAMPLES valid
   * samples - callers must then use estimates as-is.
   */
  effortCorrectionFactor: number | null;
  /**
   * Observed actual/predicted cost ratio. Reported as an assumption but
   * NOT applied (effort correction already moves cost; applying both would
   * double-count).
   */
  costBiasFactor: number | null;
  /** Rework probability from company history; null = engine default. */
  reworkProbabilityDefault: number | null;
  samples: number;
  assumptions: CalibrationAssumption[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Median of ratios — chosen over the mean because outcome logs are
 * contaminated in practice (a mis-logged 10× actual is one typo away) and
 * ratio distributions are right-skewed: a single bad sample among the
 * first handful pushed a mean-of-ratios correction to the clamp and
 * nearly doubled every subsequent estimate. Measured on the synthetic
 * holdout worlds in @cba/evals: one 8× outlier in 8 training samples
 * moved holdout MAPE 0.10 → 0.85 under the mean; the median holds ~0.10
 * while matching the mean on clean biased worlds.
 */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function computeCalibration(
  history: CalibrationHistory,
  outcomes: OutcomeSample[],
): CalibrationResult {
  const assumptions: CalibrationAssumption[] = [];

  const effortRatios = outcomes
    .filter(
      (o) =>
        o.actualTimeHours !== null &&
        o.actualTimeHours > 0 &&
        o.predictedEffortHours !== null &&
        o.predictedEffortHours > 0,
    )
    .map((o) => (o.actualTimeHours as number) / (o.predictedEffortHours as number));

  let effortCorrectionFactor: number | null = null;
  if (effortRatios.length >= MIN_CALIBRATION_SAMPLES) {
    effortCorrectionFactor = round2(
      clamp(median(effortRatios), EFFORT_CORRECTION_CLAMP.min, EFFORT_CORRECTION_CLAMP.max),
    );
    assumptions.push({
      text: `Effort correction ${effortCorrectionFactor}x calibrated from ${effortRatios.length} logged outcome(s) (median of actual vs. predicted delivery hours).`,
      provenance: "historical_measurement",
    });
  } else {
    assumptions.push({
      text: `Effort estimates are uncalibrated defaults (${effortRatios.length} of ${MIN_CALIBRATION_SAMPLES} required logged outcomes). Log actual outcomes to calibrate.`,
      provenance: "configured_assumption",
    });
  }

  const costRatios = outcomes
    .filter(
      (o) =>
        o.actualCostUsd !== null &&
        o.actualCostUsd > 0 &&
        o.predictedCostUsd !== null &&
        o.predictedCostUsd > 0,
    )
    .map((o) => (o.actualCostUsd as number) / (o.predictedCostUsd as number));

  let costBiasFactor: number | null = null;
  if (costRatios.length >= MIN_CALIBRATION_SAMPLES) {
    costBiasFactor = round2(median(costRatios));
    assumptions.push({
      text: `Observed cost bias ${costBiasFactor}x across ${costRatios.length} logged outcome(s) (median; reported only — effort correction already moves cost).`,
      provenance: "historical_measurement",
    });
  }

  let reworkProbabilityDefault: number | null = null;
  if (history.reworkRate !== undefined && history.reworkRate >= 0 && history.reworkRate <= 1) {
    reworkProbabilityDefault = history.reworkRate;
    assumptions.push({
      text: `Rework probability ${history.reworkRate} taken from company history.`,
      provenance: "historical_measurement",
    });
  } else {
    assumptions.push({
      text: "Rework probability uses the engine's uncalibrated default (0.15); provide history.reworkRate or log outcomes to calibrate.",
      provenance: "configured_assumption",
    });
  }

  return {
    effortCorrectionFactor,
    costBiasFactor,
    reworkProbabilityDefault,
    samples: outcomes.length,
    assumptions,
  };
}
