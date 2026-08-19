/**
 * THE OFFLINE CALIBRATION EXPERIMENT.
 *
 * ===========================================================================
 * NOTHING HERE TOUCHES THE PRODUCT
 * ===========================================================================
 *
 * `fitDriverCorrection` returns a NUMBER. No function in this file, and no
 * caller of it in this repository, writes that number into a forecasting
 * constant, a config file, a database row or a customer-facing range. The
 * result is a report, and applying it is a separate, deliberate act somebody
 * has to perform.
 *
 * That is not caution for its own sake. A correction fitted on this corpus
 * today would be fitted on ZERO measured observations (see `registryStatus`
 * and the benchmark store's `measuredEvidenceCount`), and the honest output at
 * n=0 is a refusal — which is exactly what this module produces.
 *
 * ===========================================================================
 * THE MODEL IS ONE MULTIPLICATIVE FACTOR PER DRIVER, AND IT IS INTERPRETABLE
 * ===========================================================================
 *
 * For a driver with predicted/actual pairs:
 *
 *     k = exp( weighted median of ln(actual / predicted) )
 *
 * and the proposal is "multiply this driver's prediction by k". One number per
 * driver, in the units of the driver, readable by a person who has never seen
 * this file.
 *
 * MEDIAN, not mean. A single run that went badly wrong — an agent that looped,
 * a window that swept in a neighbour's usage — moves a mean by more than the
 * correction being fitted. The median is also what `calibrateRepositoryContext`
 * already uses in @cba/core, so the two calibration paths do not disagree
 * about robustness.
 *
 * LOG SPACE, because the forecast is a product of ratios. A factor of 2 too
 * high and a factor of 2 too low are equal and opposite mistakes, and in
 * linear space they average to +25%.
 *
 * ===========================================================================
 * PUBLIC DATA CANNOT VOTE ON WHETHER WE ARE WRONG
 * ===========================================================================
 *
 * A correction needs a prediction to correct. Public runs have none — nobody
 * forecast them — so they are excluded from `fitDriverCorrection` outright
 * rather than down-weighted into it. What they can do is `fitDriverLevel`:
 * establish where a quantity sits in the world, as a weak prior, reported
 * separately and never blended into the correction.
 */
import {
  isPredictiveAccuracyTier,
  type BenchmarkEvidenceTier,
} from "@cba/contracts";

import {
  CALIBRATION_DRIVERS,
  CALIBRATION_DRIVER_LABELS,
  isCorrectionObservation,
  type CalibrationDriver,
  type DriverObservation,
} from "./observations";
import {
  HOLDOUT_STRATEGIES,
  HOLDOUT_STRATEGY_LABELS,
  forDriver,
  leakedGroups,
  splitIsClean,
  splitObservations,
  type HoldoutSplit,
  type HoldoutStrategy,
} from "./holdout";

/**
 * Correction observations required before a factor is produced at all.
 *
 * Five, and the number is a judgement rather than a derivation: below it, one
 * unusual run moves the median. Stated here so the threshold is a constant
 * somebody can argue with rather than a condition buried in an `if`.
 */
export const MIN_CORRECTION_OBSERVATIONS = 5;

/** Level observations required before a prior is reported. */
export const MIN_LEVEL_OBSERVATIONS = 3;

/**
 * How far a fitted factor may sit from 1 before the report calls it large.
 *
 * Not a clamp. Nothing here limits what the data says; this only decides
 * whether the report says "and that is a big move, look at it before applying
 * it".
 */
export const LARGE_CORRECTION_LOG_RATIO = Math.log(1.5);

// ---------------------------------------------------------------------------
// Weighted statistics
// ---------------------------------------------------------------------------

/**
 * Weighted median.
 *
 * Sorts by value and walks until half the weight is behind. Deterministic: ties
 * break on value, so two runs over the same rows produce the same answer.
 */
export function weightedMedian(rows: Array<{ value: number; weight: number }>): number | null {
  const usable = rows.filter((row) => Number.isFinite(row.value) && row.weight > 0);
  if (usable.length === 0) return null;
  const sorted = [...usable].sort((a, b) => a.value - b.value);
  const total = sorted.reduce((sum, row) => sum + row.weight, 0);
  let seen = 0;
  for (const row of sorted) {
    seen += row.weight;
    if (seen >= total / 2) return row.value;
  }
  return sorted[sorted.length - 1].value;
}

function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

// ---------------------------------------------------------------------------
// The correction fit
// ---------------------------------------------------------------------------

export interface DriverCorrection {
  driver: CalibrationDriver;
  label: string;
  /** exp(weighted median of ln(actual/predicted)). Null when not fitted. */
  factor: number | null;
  /** The median itself, in log space. */
  medianLogRatio: number | null;
  observationCount: number;
  /** Counts by tier of the rows that went into the fit. */
  byTier: Partial<Record<BenchmarkEvidenceTier, number>>;
  /** True when the factor moves the prediction by more than the large threshold. */
  large: boolean;
  /** Non-null exactly when `factor` is null. */
  unavailableReason: string | null;
  /** One sentence a reader can act on. */
  statement: string;
}

export function fitDriverCorrection(
  observations: DriverObservation[],
  driver: CalibrationDriver,
): DriverCorrection {
  const label = CALIBRATION_DRIVER_LABELS[driver];
  const rows = forDriver(observations, driver)
    .filter(isCorrectionObservation)
    .filter((row) => isPredictiveAccuracyTier(row.tier) && row.weight > 0);

  const byTier: Partial<Record<BenchmarkEvidenceTier, number>> = {};
  for (const row of rows) byTier[row.tier] = (byTier[row.tier] ?? 0) + 1;

  if (rows.length < MIN_CORRECTION_OBSERVATIONS) {
    return {
      driver,
      label,
      factor: null,
      medianLogRatio: null,
      observationCount: rows.length,
      byTier,
      large: false,
      unavailableReason: `${rows.length} correction observation(s); ${MIN_CORRECTION_OBSERVATIONS} are required. A factor fitted on fewer is one run's idiosyncrasy with a decimal point.`,
      statement: `${label}: NOT FITTED — ${rows.length} of ${MIN_CORRECTION_OBSERVATIONS} required observations. Nothing was estimated and nothing was applied.`,
    };
  }

  const median = weightedMedian(
    rows.map((row) => ({
      value: Math.log(row.actual / (row.predicted as number)),
      weight: row.weight,
    })),
  );
  if (median === null) {
    return {
      driver,
      label,
      factor: null,
      medianLogRatio: null,
      observationCount: rows.length,
      byTier,
      large: false,
      unavailableReason: "every observation had zero weight",
      statement: `${label}: NOT FITTED — every observation had zero weight.`,
    };
  }

  const factor = round6(Math.exp(median));
  const large = Math.abs(median) > LARGE_CORRECTION_LOG_RATIO;
  return {
    driver,
    label,
    factor,
    medianLogRatio: round6(median),
    observationCount: rows.length,
    byTier,
    large,
    unavailableReason: null,
    statement: `${label}: the forecast would need to be multiplied by ${factor.toFixed(3)} to sit at the median of ${rows.length} measured observation(s)${large ? ". That is a LARGE move; read the observations before anyone applies it" : ""}. OFFLINE ONLY — nothing in the product changed.`,
  };
}

// ---------------------------------------------------------------------------
// The level prior
// ---------------------------------------------------------------------------

export interface DriverLevel {
  driver: CalibrationDriver;
  label: string;
  /** Weighted median of the actual values. */
  median: number | null;
  observationCount: number;
  byTier: Partial<Record<BenchmarkEvidenceTier, number>>;
  /** Share of the weight that came from public tiers. */
  publicWeightShare: number | null;
  unavailableReason: string | null;
  statement: string;
}

const PUBLIC_TIERS: BenchmarkEvidenceTier[] = ["public_same_agent", "public_different_agent"];

/**
 * Where a driver sits in the world, from every measured observation of it.
 *
 * A WEAK PRIOR and labelled as one. `publicWeightShare` is reported because a
 * level dominated by public runs of a different scaffold says more about that
 * scaffold than about ours, and the reader needs that on the same line as the
 * number.
 */
export function fitDriverLevel(
  observations: DriverObservation[],
  driver: CalibrationDriver,
): DriverLevel {
  const label = CALIBRATION_DRIVER_LABELS[driver];
  const rows = forDriver(observations, driver).filter(
    (row) => isPredictiveAccuracyTier(row.tier) && row.weight > 0,
  );

  const byTier: Partial<Record<BenchmarkEvidenceTier, number>> = {};
  for (const row of rows) byTier[row.tier] = (byTier[row.tier] ?? 0) + 1;

  if (rows.length < MIN_LEVEL_OBSERVATIONS) {
    return {
      driver,
      label,
      median: null,
      observationCount: rows.length,
      byTier,
      publicWeightShare: null,
      unavailableReason: `${rows.length} observation(s); ${MIN_LEVEL_OBSERVATIONS} are required for a level`,
      statement: `${label}: no level — ${rows.length} of ${MIN_LEVEL_OBSERVATIONS} required observations.`,
    };
  }

  const median = weightedMedian(rows.map((row) => ({ value: row.actual, weight: row.weight })));
  const totalWeight = rows.reduce((sum, row) => sum + row.weight, 0);
  const publicWeight = rows
    .filter((row) => PUBLIC_TIERS.includes(row.tier))
    .reduce((sum, row) => sum + row.weight, 0);
  const publicShare = totalWeight === 0 ? null : round6(publicWeight / totalWeight);

  return {
    driver,
    label,
    median: median === null ? null : round6(median),
    observationCount: rows.length,
    byTier,
    publicWeightShare: publicShare,
    unavailableReason: null,
    statement: `${label}: sits at ${(median ?? 0).toLocaleString("en-US")} across ${rows.length} observation(s)${publicShare !== null && publicShare > 0 ? `, ${(publicShare * 100).toFixed(0)}% of the weight from public runs of other agents — a weak prior, not a correction` : ""}.`,
  };
}

// ---------------------------------------------------------------------------
// Fit on train, score on the untouched holdout
// ---------------------------------------------------------------------------

export interface HoldoutEvaluation {
  driver: CalibrationDriver;
  strategy: HoldoutStrategy;
  strategyLabel: string;
  trainCount: number;
  testCount: number;
  /** The factor fitted on the TRAINING half only. */
  factor: number | null;
  /** Median |ln(pred/actual)| on the holdout, before applying the factor. */
  baselineMedianLogError: number | null;
  /** The same after multiplying predictions by the factor. */
  calibratedMedianLogError: number | null;
  /** Positive means the calibration helped on data it never saw. */
  improvement: number | null;
  /** Group ids that appear on both sides. Must be empty. */
  leaked: string[];
  unavailableReason: string | null;
  statement: string;
}

/**
 * The only honest way to report a calibration: fit on one half, score on a
 * half the fit never saw, and check the halves do not share a task.
 *
 * `leaked` is carried on the result rather than merely asserted in a test, so
 * a report generated from a leaking split says so on its own face.
 */
export function evaluateOnHoldout(
  observations: DriverObservation[],
  driver: CalibrationDriver,
  strategy: HoldoutStrategy,
): HoldoutEvaluation {
  const rows = forDriver(observations, driver);
  const split: HoldoutSplit = splitObservations(rows, { strategy });
  const base = {
    driver,
    strategy,
    strategyLabel: HOLDOUT_STRATEGY_LABELS[strategy],
    trainCount: split.train.length,
    testCount: split.test.length,
    factor: null,
    baselineMedianLogError: null,
    calibratedMedianLogError: null,
    improvement: null,
    leaked: leakedGroups(split),
  };

  if (split.unavailableReason !== null) {
    return {
      ...base,
      unavailableReason: split.unavailableReason,
      statement: `${CALIBRATION_DRIVER_LABELS[driver]} / ${strategy}: no holdout — ${split.unavailableReason}`,
    };
  }
  if (!splitIsClean(split)) {
    return {
      ...base,
      unavailableReason: `the split leaks ${base.leaked.length} group(s) across train and test: ${base.leaked.join(", ")}`,
      statement: `${CALIBRATION_DRIVER_LABELS[driver]} / ${strategy}: REFUSED — repeated runs of the same task appear on both sides.`,
    };
  }

  const fit = fitDriverCorrection(split.train, driver);
  const testRows = split.test.filter(isCorrectionObservation);
  if (fit.factor === null || testRows.length === 0) {
    return {
      ...base,
      unavailableReason:
        fit.factor === null
          ? `no factor could be fitted on the training half: ${fit.unavailableReason}`
          : "the holdout contains no observation with both a prediction and an actual, so there is nothing to score",
      statement: `${CALIBRATION_DRIVER_LABELS[driver]} / ${strategy}: not evaluated.`,
    };
  }

  const baseline = median(testRows.map((row) => Math.abs(Math.log((row.predicted as number) / row.actual))));
  const calibrated = median(
    testRows.map((row) => Math.abs(Math.log(((row.predicted as number) * (fit.factor as number)) / row.actual))),
  );
  const improvement = baseline === null || calibrated === null ? null : round6(baseline - calibrated);

  return {
    ...base,
    factor: fit.factor,
    baselineMedianLogError: baseline === null ? null : round6(baseline),
    calibratedMedianLogError: calibrated === null ? null : round6(calibrated),
    improvement,
    unavailableReason: null,
    statement:
      improvement === null
        ? `${CALIBRATION_DRIVER_LABELS[driver]} / ${strategy}: scored, but the improvement could not be computed.`
        : `${CALIBRATION_DRIVER_LABELS[driver]} / ${strategy}: fitting x${(fit.factor as number).toFixed(3)} on ${split.train.length} training observation(s) ${improvement > 0 ? "REDUCED" : improvement < 0 ? "INCREASED" : "did not change"} median log error on ${testRows.length} untouched holdout observation(s), from ${(baseline as number).toFixed(4)} to ${(calibrated as number).toFixed(4)}. OFFLINE ONLY.`,
  };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// ---------------------------------------------------------------------------
// The whole experiment
// ---------------------------------------------------------------------------

export interface CalibrationExperiment {
  corrections: DriverCorrection[];
  levels: DriverLevel[];
  holdouts: HoldoutEvaluation[];
  /** True when every split that ran was group-clean. */
  allSplitsClean: boolean;
  /** What this experiment may be used to claim. Always present. */
  claim: string;
  /** Stated on the experiment itself, not only in a document. */
  appliedToProduct: false;
}

export function runCalibrationExperiment(observations: DriverObservation[]): CalibrationExperiment {
  const corrections = CALIBRATION_DRIVERS.map((driver) => fitDriverCorrection(observations, driver));
  const levels = CALIBRATION_DRIVERS.map((driver) => fitDriverLevel(observations, driver));
  const holdouts = CALIBRATION_DRIVERS.flatMap((driver) =>
    HOLDOUT_STRATEGIES.map((strategy) => evaluateOnHoldout(observations, driver, strategy)),
  );

  const fitted = corrections.filter((row) => row.factor !== null);
  const scored = holdouts.filter((row) => row.improvement !== null);

  return {
    corrections,
    levels,
    holdouts,
    allSplitsClean: holdouts.every((row) => row.leaked.length === 0),
    claim:
      fitted.length === 0
        ? "No driver could be calibrated. This corpus holds no measured execution with both a frozen forecast and an outcome, so there is no predicted/actual pair for any driver, and no correction factor exists to apply, report or argue about."
        : `${fitted.length} driver(s) fitted and ${scored.length} scored on an untouched holdout. Every figure is OFFLINE: no forecasting constant, no benchmark, and no customer-visible range was changed by this experiment.`,
    appliedToProduct: false,
  };
}
