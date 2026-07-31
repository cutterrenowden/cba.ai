/**
 * Forecast-vs-actual accuracy report: pure, counts-first, no percentages
 * below the sample sizes that support them.
 *
 * Two distinct questions are kept separate:
 * - THIS module answers "how did the forecasts the company actually saw
 *   compare to outcomes?" — ratios are against the forecast AS MADE
 *   (post-correction, the numbers that drove decisions).
 * - computeCalibration answers "what correction does the evidence
 *   support?" — its ratios are against the RAW pre-correction baseline so
 *   learning does not oscillate.
 *
 * Missing actuals stay missing: a row without a comparable field yields
 * null for that metric plus a note, never a zero. Coverage percentages are
 * withheld below 20 samples (a 4-of-6 coverage observation has a 95% CI of
 * roughly [0.22, 0.96] — the count is honest, a percentage is not).
 */
import type { Triplet } from "@cba/contracts";

export type OutcomeStatus = "delivered" | "partially_delivered" | "abandoned";

export interface AccuracySample {
  analysisId: string;
  goal: string;
  loggedAt: string;
  status: OutcomeStatus;
  /** Stored candidate id the company executed; null = adopted plan assumed. */
  executedPlanId: string | null;
  /** Effort correction factor applied when the analysis was created. */
  appliedEffortCorrection: number | null;
  /**
   * Scope-matched predicted effort triplet AS MADE (deferred and
   * undelivered packets excluded by the caller). Null when unknowable.
   */
  predictedEffortHours: Triplet | null;
  /** Adopted plan's predicted cost triplet. Null when unknowable. */
  predictedCostUsd: Triplet | null;
  /** Predicted orchestration share of total effort hours (0-1), if known. */
  predictedOrchestrationShare: number | null;
  /** True when undelivered packets were excluded from predicted effort. */
  effortProrated: boolean;
  /**
   * False when delivered scope drifted in a way that makes the stored cost
   * forecast non-comparable (undelivered packets — cost is not linear in
   * effort, so it is excluded rather than guessed).
   */
  costComparable: boolean;
  actualTimeHours: number;
  /** Null = not provided; excluded from cost ratios with a note. */
  actualCostUsd: number | null;
  actualSupervisionHours: number | null;
  actualUnplannedHours: number | null;
  deadlineMet: boolean | null;
}

export interface AccuracyRow {
  analysisId: string;
  goal: string;
  status: OutcomeStatus;
  loggedAt: string;
  /** actual (minus unplanned) / predicted expected hours; null + note if not comparable. */
  effortRatio: number | null;
  costRatio: number | null;
  withinEffortRange: boolean | null;
  withinCostRange: boolean | null;
  supervisionShareObserved: number | null;
  supervisionSharePredicted: number | null;
  notes: string[];
}

export interface AccuracyMetricSummary {
  n: number;
  medianRatio: number;
  minRatio: number;
  maxRatio: number;
  above: number;
  below: number;
  coverageInside: number;
  coverageN: number;
}

export type AccuracyStanding =
  | "no_evidence"
  | "early_evidence"
  | "observed"
  | "provisional"
  | "established";

export interface AccuracyReport {
  rows: AccuracyRow[];
  totals: {
    withOutcomes: number;
    delivered: number;
    partiallyDelivered: number;
    abandoned: number;
  };
  effort: AccuracyMetricSummary | null;
  cost: AccuracyMetricSummary | null;
  supervision: {
    n: number;
    medianObservedShare: number;
    medianPredictedShare: number | null;
  } | null;
  standing: AccuracyStanding;
  /** Counts-first sentences suitable for direct display. */
  statements: string[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function within(value: number, range: Triplet): boolean {
  const lo = Math.min(range.optimistic, range.pessimistic);
  const hi = Math.max(range.optimistic, range.pessimistic);
  return value >= lo && value <= hi;
}

export function standingFor(effortSampleCount: number): AccuracyStanding {
  if (effortSampleCount === 0) return "no_evidence";
  if (effortSampleCount < 3) return "early_evidence";
  if (effortSampleCount < 5) return "observed";
  if (effortSampleCount < 10) return "provisional";
  return "established";
}

function summarize(
  pairs: Array<{ ratio: number; inside: boolean | null }>,
): AccuracyMetricSummary | null {
  if (pairs.length === 0) return null;
  const ratios = pairs.map((p) => p.ratio);
  const withRange = pairs.filter((p) => p.inside !== null);
  return {
    n: pairs.length,
    medianRatio: round2(median(ratios)),
    minRatio: round2(Math.min(...ratios)),
    maxRatio: round2(Math.max(...ratios)),
    above: ratios.filter((r) => r > 1).length,
    below: ratios.filter((r) => r < 1).length,
    coverageInside: withRange.filter((p) => p.inside === true).length,
    coverageN: withRange.length,
  };
}

function metricStatement(
  label: string,
  summary: AccuracyMetricSummary,
  ratios: number[],
): string {
  const listed =
    summary.n <= 4
      ? ` (${ratios
          .map((r) => `${round2(r)}x`)
          .join(", ")})`
      : ` (range ${summary.minRatio}x-${summary.maxRatio}x)`;
  const side =
    summary.above === summary.n
      ? `All ${summary.n} above forecast.`
      : summary.below === summary.n
        ? `All ${summary.n} below forecast.`
        : `${summary.above} of ${summary.n} above forecast.`;
  const coverage =
    summary.coverageN > 0
      ? ` ${summary.coverageInside} of ${summary.coverageN} fell inside the optimistic-pessimistic range.`
      : "";
  return `${label}: actuals ran a median ${summary.medianRatio}x of forecast across ${summary.n} delivered outcome(s)${listed}. ${side}${coverage}`;
}

export function computeAccuracyReport(samples: AccuracySample[]): AccuracyReport {
  const rows: AccuracyRow[] = [];
  const effortPairs: Array<{ ratio: number; inside: boolean | null }> = [];
  const costPairs: Array<{ ratio: number; inside: boolean | null }> = [];
  const supervisionShares: Array<{ observed: number; predicted: number | null }> = [];

  for (const s of samples) {
    const notes: string[] = [];
    let effortRatio: number | null = null;
    let costRatio: number | null = null;
    let withinEffortRange: boolean | null = null;
    let withinCostRange: boolean | null = null;
    let supervisionShareObserved: number | null = null;

    if (s.status === "abandoned") {
      notes.push("Abandoned — excluded from accuracy metrics (counted, not hidden).");
    } else if (s.status === "partially_delivered" && !s.effortProrated) {
      notes.push(
        "Partially delivered without a list of undelivered items — effort and cost are not comparable, so this outcome is excluded from ratio metrics.",
      );
    } else {
      let comparableHours = s.actualTimeHours;
      if (s.actualUnplannedHours !== null && s.actualUnplannedHours > 0) {
        if (s.actualUnplannedHours >= s.actualTimeHours) {
          notes.push(
            "Unplanned hours equal or exceed total actual hours — effort ratio excluded.",
          );
          comparableHours = 0;
        } else {
          comparableHours = s.actualTimeHours - s.actualUnplannedHours;
          notes.push(
            `Effort ratio excludes ${s.actualUnplannedHours}h of unplanned work from actual hours.`,
          );
        }
      }
      if (s.effortProrated) {
        notes.push("Predicted effort prorated to delivered scope (undelivered items excluded).");
      }
      if (
        comparableHours > 0 &&
        s.predictedEffortHours &&
        s.predictedEffortHours.expected > 0
      ) {
        effortRatio = round2(comparableHours / s.predictedEffortHours.expected);
        withinEffortRange = within(comparableHours, s.predictedEffortHours);
        effortPairs.push({ ratio: comparableHours / s.predictedEffortHours.expected, inside: withinEffortRange });
      }
      if (
        s.costComparable &&
        s.predictedCostUsd &&
        s.predictedCostUsd.expected > 0 &&
        s.actualCostUsd !== null &&
        s.actualCostUsd > 0
      ) {
        costRatio = round2(s.actualCostUsd / s.predictedCostUsd.expected);
        withinCostRange = within(s.actualCostUsd, s.predictedCostUsd);
        costPairs.push({ ratio: s.actualCostUsd / s.predictedCostUsd.expected, inside: withinCostRange });
      } else if (!s.costComparable) {
        notes.push("Cost not comparable after scope drift (cost is not linear in effort).");
      } else if (s.actualCostUsd === null) {
        notes.push("Actual cost not provided — cost ratio omitted.");
      } else if (s.actualCostUsd === 0) {
        notes.push("Actual cost recorded as $0 — excluded from cost ratios.");
      }
      if (s.actualSupervisionHours !== null && s.actualTimeHours > 0) {
        supervisionShareObserved = round2(s.actualSupervisionHours / s.actualTimeHours);
        supervisionShares.push({
          observed: s.actualSupervisionHours / s.actualTimeHours,
          predicted: s.predictedOrchestrationShare,
        });
      }
      if (s.executedPlanId === null) {
        notes.push("Executed plan not recorded — compared against the adopted/recommended plan.");
      }
    }

    rows.push({
      analysisId: s.analysisId,
      goal: s.goal,
      status: s.status,
      loggedAt: s.loggedAt,
      effortRatio,
      costRatio,
      withinEffortRange,
      withinCostRange,
      supervisionShareObserved,
      supervisionSharePredicted: s.predictedOrchestrationShare,
      notes,
    });
  }

  const effort = summarize(effortPairs);
  const cost = summarize(costPairs);
  const supervision =
    supervisionShares.length > 0
      ? {
          n: supervisionShares.length,
          medianObservedShare: round2(median(supervisionShares.map((x) => x.observed))),
          medianPredictedShare: supervisionShares.some((x) => x.predicted !== null)
            ? round2(
                median(
                  supervisionShares
                    .filter((x) => x.predicted !== null)
                    .map((x) => x.predicted as number),
                ),
              )
            : null,
        }
      : null;

  const totals = {
    withOutcomes: samples.length,
    delivered: samples.filter((s) => s.status === "delivered").length,
    partiallyDelivered: samples.filter((s) => s.status === "partially_delivered").length,
    abandoned: samples.filter((s) => s.status === "abandoned").length,
  };

  const statements: string[] = [];
  if (effort) {
    statements.push(
      metricStatement("Delivery hours", effort, effortPairs.map((p) => p.ratio)),
    );
  }
  if (cost) {
    statements.push(metricStatement("Cost", cost, costPairs.map((p) => p.ratio)));
  }
  if (supervision) {
    statements.push(
      `AI supervision: observed median ${supervision.medianObservedShare} of delivery hours across ${supervision.n} outcome(s)` +
        (supervision.medianPredictedShare !== null
          ? ` vs ${supervision.medianPredictedShare} predicted by the orchestration assumption.`
          : "."),
    );
  }
  if (totals.abandoned > 0) {
    statements.push(
      `${totals.abandoned} abandoned project(s) are excluded from ratio metrics and disclosed here instead.`,
    );
  }
  const effortN = effort?.n ?? 0;
  if (effortN > 0 && effortN < 20) {
    statements.push(
      `Counts are reported instead of percentages: ${effortN} comparable outcome(s) cannot support a coverage percentage.`,
    );
  }

  return {
    rows,
    totals,
    effort,
    cost,
    supervision,
    standing: standingFor(effortN),
    statements,
  };
}
