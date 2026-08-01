/**
 * Predicted-vs-actual calibration observations.
 *
 * Pure and deterministic: takes company history plus logged outcome samples
 * (predicted numbers captured at analysis time vs. actuals logged later)
 * and derives OBSERVED statistics plus a supported correction factor.
 *
 * Observation vs. application are deliberately separate: this module only
 * measures. Applying a factor to future forecasts is an approval-gated,
 * versioned company parameter handled in the API layer — a median of a
 * handful of ratios is evidence, not a mandate (at n=3 with log-sigma 0.4
 * an unbiased org has a ~41% chance of a >25% spurious "correction").
 *
 * Ratios are computed against the RAW pre-correction baseline: each sample
 * carries the correction factor that was applied to its analysis, and the
 * predicted value is divided by it first. Without this, ratios measured
 * against already-corrected forecasts make the correction un-learn itself
 * (true bias 1.4x -> corrected forecasts come true -> next window measures
 * 1.0 -> correction removed -> bias returns: a period-2 oscillation).
 *
 * Every derived value is labeled with its provenance; anything without
 * enough samples stays an explicitly "uncalibrated default". No LLM
 * involvement anywhere.
 */

export const MIN_CALIBRATION_SAMPLES = 3;

/**
 * Distinct eligible analyses required before a correction factor may even
 * be PROPOSED for approval. Below this, the sampling band of the median is
 * wider than most biases worth correcting.
 */
export const PROPOSAL_MIN_SAMPLES = 5;

/**
 * Share of ratios that must sit on the same side of 1.0 before a proposal
 * is offered — a factor built from 3-above/2-below evidence is noise.
 */
export const PROPOSAL_SIGN_CONSISTENCY = 0.8;

/** Corrections are clamped so a few bad samples cannot wreck plans. */
export const EFFORT_CORRECTION_CLAMP = { min: 0.5, max: 2 };

export interface OutcomeSample {
  /** Hours the work actually took. */
  actualTimeHours: number | null;
  /** What the work actually cost. */
  actualCostUsd: number | null;
  /**
   * Sum of expected packet effort hours at analysis time — as stored,
   * i.e. AFTER any correction that was applied to that analysis.
   */
  predictedEffortHours: number | null;
  /** Recommended/adopted plan's expected cost at analysis time. */
  predictedCostUsd: number | null;
  /**
   * Effort-correction factor that was applied when the analysis was
   * created (1 or null = none). Used to recover the raw baseline so
   * corrections do not compound or oscillate across generations.
   */
  appliedEffortCorrection?: number | null;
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
   * The correction factor the current evidence SUPPORTS (median of
   * raw-baseline ratios, clamped). Null below MIN_CALIBRATION_SAMPLES.
   * This is an observation and proposal candidate — the engine only
   * applies an approved company parameter, never this value directly.
   */
  effortCorrectionFactor: number | null;
  /** Unclamped median of raw-baseline effort ratios (null below minimum). */
  medianEffortRatio: number | null;
  /** True when the clamp changed the supported factor. */
  effortClampApplied: boolean;
  /** How many valid effort ratios sat above / below 1.0. */
  effortSignCounts: { above: number; below: number };
  /**
   * True when the evidence clears the proposal bar: at least
   * PROPOSAL_MIN_SAMPLES valid ratios with PROPOSAL_SIGN_CONSISTENCY of
   * them on the same side of 1.0.
   */
  proposalEligible: boolean;
  /**
   * Observed actual/predicted cost ratio. Reported as an assumption but
   * NOT applied (effort correction already moves cost; applying both would
   * double-count).
   */
  costBiasFactor: number | null;
  /**
   * Median of per-sample costRatio/effortRatio on samples having all four
   * fields: cost deviation that effort error alone does not explain
   * (rate configuration, AI spend). Diagnostic only, null below minimum.
   */
  costResidualFactor: number | null;
  /** Rework probability from company history; null = engine default. */
  reworkProbabilityDefault: number | null;
  /** Count of samples provided (callers pass deduped eligible samples). */
  samples: number;
  /** Count of valid effort ratios among them. */
  effortSamples: number;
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

/** Predicted value restored to its raw pre-correction baseline. */
function rawPredicted(predicted: number, appliedCorrection: number | null | undefined): number {
  const factor = appliedCorrection ?? 1;
  return factor > 0 ? predicted / factor : predicted;
}

export function computeCalibration(
  history: CalibrationHistory,
  outcomes: OutcomeSample[],
): CalibrationResult {
  const assumptions: CalibrationAssumption[] = [];

  const effortPairs = outcomes.filter(
    (o) =>
      o.actualTimeHours !== null &&
      o.actualTimeHours > 0 &&
      o.predictedEffortHours !== null &&
      o.predictedEffortHours > 0,
  );
  const effortRatios = effortPairs.map(
    (o) =>
      (o.actualTimeHours as number) /
      rawPredicted(o.predictedEffortHours as number, o.appliedEffortCorrection),
  );

  const effortSignCounts = {
    above: effortRatios.filter((r) => r > 1).length,
    below: effortRatios.filter((r) => r < 1).length,
  };
  const signTotal = effortSignCounts.above + effortSignCounts.below;
  const signConsistent =
    signTotal > 0 &&
    Math.max(effortSignCounts.above, effortSignCounts.below) / signTotal >=
      PROPOSAL_SIGN_CONSISTENCY;

  let effortCorrectionFactor: number | null = null;
  let medianEffortRatio: number | null = null;
  let effortClampApplied = false;
  if (effortRatios.length >= MIN_CALIBRATION_SAMPLES) {
    medianEffortRatio = round2(median(effortRatios));
    effortCorrectionFactor = round2(
      clamp(median(effortRatios), EFFORT_CORRECTION_CLAMP.min, EFFORT_CORRECTION_CLAMP.max),
    );
    effortClampApplied = medianEffortRatio !== effortCorrectionFactor;
    const clampNote = effortClampApplied
      ? ` — measured ${medianEffortRatio}x, capped at ${effortCorrectionFactor}x`
      : "";
    assumptions.push({
      text: `Observed effort bias ${medianEffortRatio}x across ${effortRatios.length} delivered outcome(s) (median of actual vs. predicted delivery hours${clampNote}). Corrections apply to new analyses only after approval as a company parameter.`,
      provenance: "historical_measurement",
    });
  } else {
    assumptions.push({
      text: `Effort estimates are uncalibrated defaults (${effortRatios.length} of ${MIN_CALIBRATION_SAMPLES} required logged outcomes). Log actual outcomes to calibrate.`,
      provenance: "configured_assumption",
    });
  }

  const proposalEligible =
    effortRatios.length >= PROPOSAL_MIN_SAMPLES && signConsistent;

  const costPairs = outcomes.filter(
    (o) =>
      o.actualCostUsd !== null &&
      o.actualCostUsd > 0 &&
      o.predictedCostUsd !== null &&
      o.predictedCostUsd > 0,
  );
  const costRatios = costPairs.map(
    (o) =>
      (o.actualCostUsd as number) /
      rawPredicted(o.predictedCostUsd as number, o.appliedEffortCorrection),
  );

  let costBiasFactor: number | null = null;
  if (costRatios.length >= MIN_CALIBRATION_SAMPLES) {
    costBiasFactor = round2(median(costRatios));
    assumptions.push({
      text: `Observed cost bias ${costBiasFactor}x across ${costRatios.length} logged outcome(s) (median; shown for transparency — the effort correction already moves cost, so this is not applied on top).`,
      provenance: "historical_measurement",
    });
  }

  // Cost deviation the effort error alone does not explain (rate config,
  // AI spend, mix shifts). Requires all four fields on the same sample.
  const residualRatios = outcomes
    .filter(
      (o) =>
        o.actualTimeHours !== null &&
        o.actualTimeHours > 0 &&
        o.predictedEffortHours !== null &&
        o.predictedEffortHours > 0 &&
        o.actualCostUsd !== null &&
        o.actualCostUsd > 0 &&
        o.predictedCostUsd !== null &&
        o.predictedCostUsd > 0,
    )
    .map((o) => {
      const effortRatio =
        (o.actualTimeHours as number) /
        rawPredicted(o.predictedEffortHours as number, o.appliedEffortCorrection);
      const costRatio =
        (o.actualCostUsd as number) /
        rawPredicted(o.predictedCostUsd as number, o.appliedEffortCorrection);
      return costRatio / effortRatio;
    });
  let costResidualFactor: number | null = null;
  if (residualRatios.length >= PROPOSAL_MIN_SAMPLES) {
    costResidualFactor = round2(median(residualRatios));
    if (costResidualFactor < 0.8 || costResidualFactor > 1.25) {
      assumptions.push({
        text: `Actual costs deviate ${costResidualFactor}x from what effort error alone explains (${residualRatios.length} outcomes) — review configured rates and AI spend.`,
        provenance: "historical_measurement",
      });
    }
  }

  let reworkProbabilityDefault: number | null = null;
  if (history.reworkRate !== undefined && history.reworkRate >= 0 && history.reworkRate <= 1) {
    reworkProbabilityDefault = history.reworkRate;
    assumptions.push({
      // history.reworkRate is a WORKSPACE-PROFILE setting an admin typed in,
      // not a measured outcome statistic — "taken from company history" read
      // as validated evidence (rendered-audit finding). Name the real source
      // and what the number does.
      text: `Rework probability ${Math.round(history.reworkRate * 100)}% from your workspace profile (history.reworkRate) — a configured setting, not yet validated against logged outcomes. Expected rework is priced at this probability times a 30% fix-effort fraction.`,
      provenance: "historical_measurement",
    });
  } else {
    assumptions.push({
      text: "Rework probability uses the engine's uncalibrated default (15%); set your team's historical rework rate in company context to override it.",
      provenance: "configured_assumption",
    });
  }

  return {
    effortCorrectionFactor,
    medianEffortRatio,
    effortClampApplied,
    effortSignCounts,
    proposalEligible,
    costBiasFactor,
    costResidualFactor,
    reworkProbabilityDefault,
    samples: outcomes.length,
    effortSamples: effortRatios.length,
    assumptions,
  };
}
