/**
 * ACCURACY METRICS over completed-project fixtures.
 *
 * Pure and deterministic: no Date.now(), no Math.random(), no I/O. The same
 * corpus produces byte-identical output on every run and on every machine.
 *
 * ---------------------------------------------------------------------------
 * THE TWO QUESTIONS, KEPT APART (accuracy standard §0)
 * ---------------------------------------------------------------------------
 *
 * A. Does the displayed price RECONCILE with the token categories and the
 *    rates? A multiplication check. Answered by `reconcileAiUsage`.
 * B. Is the inferred token consumption itself DEFENSIBLE at this scale?
 *    Answered — where it can be answered at all — by
 *    `AiValidationResult.scaleChecks`, in which `unavailable` is a
 *    first-class outcome.
 *
 * They are reported as different metrics and never summed. A fixture whose
 * price reconciles perfectly while every independent scale method is
 * `unavailable` is counted in `reconciledButScaleUnvalidated`, not in
 * anything that reads as an accuracy success. The single most important
 * number this module produces is
 * `scalePassedWhileForecastMateriallyWrong`: fixtures where every scale
 * check that could run PASSED while the forecast was wrong by more than
 * `MATERIAL_ERROR_THRESHOLD`. That count is the measured form of the
 * finding that motivated this framework — the ratio-based checks are
 * invariant under an error in the operating-hours driver.
 *
 * ---------------------------------------------------------------------------
 * HONESTY GATES
 * ---------------------------------------------------------------------------
 *
 * - N accompanies every metric, always.
 * - `MIN_SAMPLES_FOR_HEADLINE` (3, the same gate
 *   `deriveAiCalibrationFromOutcomes` applies) is required before any
 *   headline accuracy claim is emitted.
 * - `MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE` (20, the gate `accuracy.ts`
 *   applies) is required before a coverage COUNT becomes a coverage
 *   PERCENTAGE. Below it the report says "k of n" and nothing else.
 * - A corpus with no recorded outcome in it emits NO headline accuracy
 *   claim at any sample size. Synthetic inputs cannot become evidence by
 *   being numerous.
 *
 * ---------------------------------------------------------------------------
 * HOLD-OUT DISCIPLINE
 * ---------------------------------------------------------------------------
 *
 * Fixtures marked `holdout` are scored as UNFAMILIAR projects: their project
 * shape must not appear in the reference corpus, and no evidence derived
 * from a hold-out fixture ever reaches any forecast. Company-history
 * evidence is built leave-one-out from the REFERENCE fixtures of the same
 * company only.
 */
import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  deriveAiScaleEvidence,
  estimateAiUsage,
  reconcileAiUsage,
  resolveAiCostProfile,
  type AiActualsSample,
  type AiScaleCheck,
  type AiScaleEvidence,
} from "@cba/core";
import type { Triplet } from "@cba/contracts";

import {
  AI_ACCURACY_FIXTURES_VERSION,
  COMPLETED_PROJECT_FIXTURES,
  fixtureAssignments,
  fixturePackets,
  isSyntheticOrigin,
  type ActualOrigin,
  type CompletedProjectFixture,
} from "./fixtures";

/**
 * Qualifying samples required before ANY headline accuracy claim is emitted.
 * Deliberately the same number as `AI_ACTUALS_MIN_SAMPLES` in
 * packages/core/src/plan/ai-actuals.ts: one completed project is an
 * anecdote, not an accuracy rate, and the two gates should not drift.
 */
export const MIN_SAMPLES_FOR_HEADLINE = 3;

/**
 * Samples required before a coverage COUNT may be rendered as a coverage
 * PERCENTAGE. Mirrors the gate in packages/core/src/plan/accuracy.ts: a
 * 4-of-6 coverage observation has a 95% CI of roughly [0.22, 0.96], so the
 * count is honest and the percentage is not.
 */
export const MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE = 20;

/** |signed error| above which a forecast counts as materially wrong. */
export const MATERIAL_ERROR_THRESHOLD = 0.5;

/** Metric families scored per fixture. */
export const METRIC_FAMILIES = ["tokens", "cost", "agentHours"] as const;
export type MetricFamily = (typeof METRIC_FAMILIES)[number];

export const METRIC_FAMILY_LABELS: Record<MetricFamily, string> = {
  tokens: "Total tokens",
  cost: "Provider spend (USD)",
  agentHours: "Agent operating hours",
};

export interface ErrorPoint {
  /** The expected (point) forecast. */
  forecast: number;
  /** The low-high forecast range, when the quantity has one. */
  range: Triplet | null;
  actual: number;
  /** (forecast - actual) / actual. Positive = OVER-forecast. */
  signedError: number;
  absError: number;
  /** Whether the actual landed inside the low-high range; null with no range. */
  withinRange: boolean | null;
}

export interface FixtureScaleReading {
  /** All 13 methods, verbatim from Layer 3. */
  checks: AiScaleCheck[];
  passed: number;
  failed: number;
  unavailable: number;
  /** Passed checks that can move when the effort estimate is off by 10x. */
  independentPassed: number;
  /** company_history_burn outcome, and how much history stood behind it. */
  companyHistory: {
    status: AiScaleCheck["status"];
    sampleSize: number;
    /** Origins of the outcome records that produced the evidence. */
    evidenceOrigins: ActualOrigin[];
  };
  /**
   * No scale method failed AND at least one ran. Deliberately NOT called
   * "validated": most of what ran is a benchmark checking a benchmark.
   */
  standing: "checked_against_recorded_history" | "benchmark_only" | "failed";
}

export interface FixtureEvaluation {
  fixtureId: string;
  companyId: string;
  projectType: string;
  strategy: string;
  modelId: string;
  provider: string;
  origin: ActualOrigin;
  /** One sentence on how this outcome record came to exist. Always rendered. */
  provenance: string;
  synthetic: boolean;
  holdout: boolean;
  /** Derived, never declared: is this shape in the reference corpus? */
  familiarity: "familiar" | "unfamiliar";
  /** Layer-3 status of the forecast itself. */
  validationStatus: "passed" | "revised" | "unresolved";
  revisions: number;
  errors: Record<MetricFamily, ErrorPoint>;
  /** QUESTION A — the multiplication check. */
  reconciles: boolean;
  /** QUESTION B — the scale ledger. */
  scale: FixtureScaleReading;
  /**
   * Every scale check that could run passed, and the forecast was still
   * wrong by more than MATERIAL_ERROR_THRESHOLD. The measured form of
   * "arithmetic reconciliation is not forecast validation".
   */
  scalePassedWhileForecastMateriallyWrong: boolean;
  /**
   * True if attaching leave-one-out company evidence changed the forecast
   * numbers. Evidence is meant to CHECK, not to move, the estimate; a true
   * here means the scale ledger and the scored forecast came from different
   * workloads and the report must say so.
   */
  evidenceChangedForecast: boolean;
}

export interface CoverageReading {
  inside: number;
  n: number;
  /** Withheld below MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE — null, never 0. */
  percentage: number | null;
  withheldReason: string | null;
}

export type HeadlineStatus =
  | { emitted: true; claim: string }
  | { emitted: false; reason: string };

export interface ErrorSummary {
  n: number;
  /** Median |signed error|. Null below one sample. */
  medianAbsError: number | null;
  /** Median SIGNED error — the systematic over/under-estimation. */
  medianSignedError: number | null;
  minSignedError: number | null;
  maxSignedError: number | null;
  /** Counts, not rates: how many forecasts ran high and how many ran low. */
  over: number;
  under: number;
  coverage: CoverageReading;
  headline: HeadlineStatus;
}

export interface GroupSummary {
  key: string;
  n: number;
  metrics: Record<MetricFamily, ErrorSummary>;
}

export interface GroupedErrors {
  dimension: string;
  /** Why this grouping exists, for readers who did not write it. */
  question: string;
  groups: GroupSummary[];
}

export interface BenchmarkLedgerEntry {
  driver: string;
  /** The labeled benchmark the estimator uses today. */
  benchmark: string;
  /** What the corpus MEASURES for the same driver, if it can. */
  corpusMeasured: string;
  /** Origin of the measurement, so a synthetic median never reads as history. */
  measurementOrigin: string;
  status: "benchmark_only" | "measurable_from_corpus" | "not_measurable";
  note: string;
}

export interface AiAccuracyReport {
  fixturesVersion: string;
  corpus: {
    total: number;
    reference: number;
    holdout: number;
    scored: number;
    byOrigin: Array<{ origin: ActualOrigin; count: number }>;
    allSynthetic: boolean;
    /** The banner. Rendered first, everywhere, unmissable. */
    originStatement: string;
  };
  evaluations: FixtureEvaluation[];
  overall: Record<MetricFamily, ErrorSummary>;
  grouped: GroupedErrors[];
  /** QUESTION A, aggregated. */
  arithmeticReconciliation: {
    passed: number;
    n: number;
    statement: string;
  };
  /** QUESTION B, aggregated — never merged with question A. */
  scaleCredibility: {
    byMethod: Array<{
      method: AiScaleCheck["method"];
      passed: number;
      failed: number;
      unavailable: number;
      independentOfEffortEstimate: boolean;
    }>;
    checkedAgainstRecordedHistory: number;
    benchmarkOnly: number;
    failed: number;
    reconciledButScaleUnvalidated: number;
    scalePassedWhileForecastMateriallyWrong: number;
    statements: string[];
  };
  benchmarkLedger: BenchmarkLedgerEntry[];
  /** Everything the corpus cannot currently answer, and why. */
  limitations: string[];
}

// ---------------------------------------------------------------------------
// Small deterministic numeric helpers
// ---------------------------------------------------------------------------

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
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

function errorPoint(forecast: number, range: Triplet | null, actual: number): ErrorPoint {
  const signed = (forecast - actual) / actual;
  return {
    forecast: round4(forecast),
    range: range
      ? {
          optimistic: round4(range.optimistic),
          expected: round4(range.expected),
          pessimistic: round4(range.pessimistic),
        }
      : null,
    actual,
    signedError: round4(signed),
    absError: round4(Math.abs(signed)),
    withinRange: range ? within(actual, range) : null,
  };
}

// ---------------------------------------------------------------------------
// Evidence assembly — how real telemetry reaches Layer 3
// ---------------------------------------------------------------------------

/** A fixture's outcome record in the shape `@cba/core` consumes. */
export function toActualsSample(fixture: CompletedProjectFixture): AiActualsSample {
  const a = fixture.actual;
  return {
    source: a.origin === "recorded_provider_export" ? "provider_export_fixture" : "manual",
    totalTokens: a.totalTokens,
    agentHours: a.agentHours,
    loops: a.loops,
    retriesObserved: a.retriesObserved,
    providerSpendUsd: a.providerSpendUsd,
    aiItems: a.aiItems,
    aiEffortHours: a.aiEffortHours,
  };
}

/**
 * Leave-one-out company evidence: the REFERENCE outcomes of the same
 * company, excluding the fixture being scored. Hold-out fixtures never
 * contribute. Below `AI_ACTUALS_MIN_SAMPLES` this yields nulls and Layer 3
 * reports `company_history_burn: unavailable` — which is the honest answer,
 * not a gap to paper over.
 */
export function companyEvidenceFor(
  fixture: CompletedProjectFixture,
  corpus: CompletedProjectFixture[],
): { evidence: AiScaleEvidence; origins: ActualOrigin[] } {
  const peers = corpus.filter(
    (f) => !f.holdout && f.companyId === fixture.companyId && f.id !== fixture.id,
  );
  return {
    evidence: deriveAiScaleEvidence(peers.map(toActualsSample)),
    origins: [...new Set(peers.map((f) => f.actual.origin))].sort(),
  };
}

// ---------------------------------------------------------------------------
// Per-fixture evaluation
// ---------------------------------------------------------------------------

function estimateFor(fixture: CompletedProjectFixture, evidence?: AiScaleEvidence) {
  return estimateAiUsage({
    templateId: fixture.strategy,
    packets: fixturePackets(fixture),
    assignments: fixtureAssignments(fixture),
    durationWeeks: fixture.durationWeeks,
    agentQuantity: fixture.agentQuantity,
    modelId: fixture.modelId,
    aiPricing: fixture.aiPricing,
    costProfile: fixture.costProfile,
    evidence,
  });
}

export function evaluateFixture(
  fixture: CompletedProjectFixture,
  corpus: CompletedProjectFixture[],
): FixtureEvaluation {
  // The SCORED forecast is the one the product produces today: scenario.ts
  // passes no evidence, so no company history reaches Layer 3 in production.
  const scored = estimateFor(fixture);
  if (!scored) {
    throw new Error(
      `Fixture ${fixture.id} produced no AI-usage estimate (no AI-executed work?). ` +
        "An accuracy fixture must forecast something to be scorable.",
    );
  }

  const { evidence, origins } = companyEvidenceFor(fixture, corpus);
  const withEvidence = estimateFor(fixture, evidence) ?? scored;
  const evidenceChangedForecast =
    withEvidence.workload.totalTokens.expected !== scored.workload.totalTokens.expected ||
    withEvidence.workload.agentHours !== scored.workload.agentHours;

  const profile = resolveAiCostProfile(fixture.aiPricing, fixture.costProfile);
  const reconciliation = reconcileAiUsage(scored.workload, scored.cost, profile);

  const checks = withEvidence.validation.scaleChecks;
  const companyHistoryCheck = checks.find((c) => c.method === "company_history_burn");
  const passed = checks.filter((c) => c.status === "passed").length;
  const failed = checks.filter((c) => c.status === "failed").length;
  const unavailable = checks.filter((c) => c.status === "unavailable").length;
  const independentPassed = checks.filter(
    (c) => c.status === "passed" && c.independentOfEffortEstimate,
  ).length;

  const scale: FixtureScaleReading = {
    checks,
    passed,
    failed,
    unavailable,
    independentPassed,
    companyHistory: {
      status: companyHistoryCheck?.status ?? "unavailable",
      sampleSize: evidence.sampleSize,
      evidenceOrigins: origins,
    },
    standing:
      failed > 0
        ? "failed"
        : companyHistoryCheck?.status === "passed"
          ? "checked_against_recorded_history"
          : "benchmark_only",
  };

  const errors: Record<MetricFamily, ErrorPoint> = {
    tokens: errorPoint(
      scored.workload.totalTokens.expected,
      scored.workload.totalTokens,
      fixture.actual.totalTokens,
    ),
    cost: errorPoint(
      scored.cost.providerTotal.expected,
      scored.cost.providerTotal,
      fixture.actual.providerSpendUsd,
    ),
    // The estimator emits agent-hours as a scalar, not a range: there is no
    // low-high to check coverage against, so coverage stays null rather than
    // being invented. This is the SCALE DRIVER — a 10x error here moves the
    // whole forecast and none of the ratio-based checks.
    agentHours: errorPoint(scored.workload.agentHours, null, fixture.actual.agentHours),
  };

  const familiarTypes = new Set(
    corpus.filter((f) => !f.holdout && f.id !== fixture.id).map((f) => f.projectType),
  );

  const materiallyWrong = METRIC_FAMILIES.some(
    (family) => errors[family].absError > MATERIAL_ERROR_THRESHOLD,
  );

  return {
    fixtureId: fixture.id,
    companyId: fixture.companyId,
    projectType: fixture.projectType,
    strategy: fixture.strategy,
    modelId: fixture.modelId,
    provider: fixture.provider,
    origin: fixture.actual.origin,
    provenance: fixture.actual.provenance,
    synthetic: isSyntheticOrigin(fixture.actual.origin),
    holdout: fixture.holdout,
    familiarity: familiarTypes.has(fixture.projectType) ? "familiar" : "unfamiliar",
    validationStatus: scored.validation.status,
    revisions: scored.validation.revisions,
    errors,
    reconciles: reconciliation.reconciles,
    scale,
    scalePassedWhileForecastMateriallyWrong: failed === 0 && materiallyWrong,
    evidenceChangedForecast,
  };
}

// ---------------------------------------------------------------------------
// Aggregation
// ---------------------------------------------------------------------------

function summarize(
  points: ErrorPoint[],
  family: MetricFamily,
  scope: string,
  corpusHasRecordedOutcomes: boolean,
): ErrorSummary {
  const n = points.length;
  const signed = points.map((p) => p.signedError);
  const withRange = points.filter((p) => p.withinRange !== null);
  const inside = withRange.filter((p) => p.withinRange === true).length;

  const coveragePctAvailable = withRange.length >= MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE;
  const coverage: CoverageReading = {
    inside,
    n: withRange.length,
    percentage:
      coveragePctAvailable && withRange.length > 0
        ? round4(inside / withRange.length)
        : null,
    withheldReason: coveragePctAvailable
      ? null
      : withRange.length === 0
        ? "This quantity is forecast as a point, not a range — there is no low-high band to fall inside."
        : `${withRange.length} of ${MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE} outcomes needed before a coverage COUNT becomes a coverage PERCENTAGE.`,
  };

  const medianAbs = n > 0 ? round4(median(points.map((p) => p.absError))) : null;
  const medianSigned = n > 0 ? round4(median(signed)) : null;

  let headline: HeadlineStatus;
  if (!corpusHasRecordedOutcomes) {
    headline = {
      emitted: false,
      reason:
        "No recorded outcome exists in this corpus. Every input is synthetic, so no sample size makes this an accuracy claim.",
    };
  } else if (n < MIN_SAMPLES_FOR_HEADLINE) {
    headline = {
      emitted: false,
      reason: `${n} of ${MIN_SAMPLES_FOR_HEADLINE} recorded outcomes required for a headline claim.`,
    };
  } else {
    headline = {
      emitted: true,
      claim: `${METRIC_FAMILY_LABELS[family]} — ${scope}: median error ${((medianAbs ?? 0) * 100).toFixed(1)}% across ${n} recorded outcome(s); systematic bias ${medianSigned !== null && medianSigned >= 0 ? "+" : ""}${((medianSigned ?? 0) * 100).toFixed(1)}%.`,
    };
  }

  return {
    n,
    medianAbsError: medianAbs,
    medianSignedError: medianSigned,
    minSignedError: n > 0 ? round4(Math.min(...signed)) : null,
    maxSignedError: n > 0 ? round4(Math.max(...signed)) : null,
    over: signed.filter((s) => s > 0).length,
    under: signed.filter((s) => s < 0).length,
    coverage,
    headline,
  };
}

function summarizeAll(
  evaluations: FixtureEvaluation[],
  scope: string,
  corpusHasRecordedOutcomes: boolean,
): Record<MetricFamily, ErrorSummary> {
  const out = {} as Record<MetricFamily, ErrorSummary>;
  for (const family of METRIC_FAMILIES) {
    out[family] = summarize(
      evaluations.map((e) => e.errors[family]),
      family,
      scope,
      corpusHasRecordedOutcomes,
    );
  }
  return out;
}

function groupBy(
  evaluations: FixtureEvaluation[],
  dimension: string,
  question: string,
  key: (e: FixtureEvaluation) => string,
  corpusHasRecordedOutcomes: boolean,
): GroupedErrors {
  const buckets = new Map<string, FixtureEvaluation[]>();
  for (const evaluation of evaluations) {
    const k = key(evaluation);
    const existing = buckets.get(k);
    if (existing) existing.push(evaluation);
    else buckets.set(k, [evaluation]);
  }
  const groups: GroupSummary[] = [...buckets.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, rows]) => ({
      key: k,
      n: rows.length,
      metrics: summarizeAll(rows, `${dimension} = ${k}`, corpusHasRecordedOutcomes),
    }));
  return { dimension, question, groups };
}

// ---------------------------------------------------------------------------
// Benchmark honesty ledger
// ---------------------------------------------------------------------------

function buildBenchmarkLedger(
  corpus: CompletedProjectFixture[],
  evaluations: FixtureEvaluation[],
): BenchmarkLedgerEntry[] {
  const reference = corpus.filter((f) => !f.holdout);
  const corpusEvidence = deriveAiScaleEvidence(reference.map(toActualsSample));
  // AiScaleEvidence fields are optional AND nullable; normalize once so a
  // missing metric and an undefined one cannot diverge downstream.
  const measuredHoursPerEffortHour = corpusEvidence.agentHoursPerEffortHour ?? null;
  const measuredBurn = corpusEvidence.tokensPerAgentHour ?? null;
  const measuredPerItem = corpusEvidence.tokensPerAiItem ?? null;
  const origins = [...new Set(reference.map((f) => f.actual.origin))].sort();
  const allSynthetic = origins.every(isSyntheticOrigin);
  const measurementOrigin = allSynthetic
    ? `SYNTHETIC (${origins.join(", ")}) — authored, not measured`
    : origins.join(", ");

  const bench = DEFAULT_AI_USAGE_BENCHMARKS;
  const historyChecked = evaluations.filter(
    (e) => e.scale.companyHistory.status !== "unavailable",
  ).length;

  /**
   * The circularity warning. When the actuals are authored, they were
   * authored somewhere near the benchmark — so a corpus median that
   * reproduces the benchmark confirms the AUTHOR, not the benchmark. Saying
   * this once per row is the difference between a ledger and a decoration.
   */
  const circular = allSynthetic
    ? " CIRCULAR ON THIS CORPUS: the actuals were authored around the benchmark, so a corpus median that agrees with it confirms the fixture author, not the constant."
    : "";

  return [
    {
      driver: "agentHoursPerEffortHour",
      benchmark: `${bench.agentHoursPerEffortHour.expected} operating hours per human-equivalent AI effort-hour (range ${bench.agentHoursPerEffortHour.optimistic}-${bench.agentHoursPerEffortHour.pessimistic})`,
      corpusMeasured:
        measuredHoursPerEffortHour !== null
          ? `${measuredHoursPerEffortHour} (median of ${reference.length} outcome(s))`
          : "not derivable (below the 3-sample gate)",
      measurementOrigin,
      status:
        measuredHoursPerEffortHour !== null
          ? "measurable_from_corpus"
          : "benchmark_only",
      note:
        "The estimator's most load-bearing unevidenced constant. The whole forecast is proportional to it with gain 1.0, and no ratio-based scale check can see an error in it. No product surface records the two fields (agentHours, aiEffortHours) needed to measure it." +
        circular,
    },
    {
      driver: "tokensPerAgentHour (sustained burn)",
      benchmark: `derived from the per-loop model; Layer 3's independent anchor is ${bench.topDownBurnPerAgentHour.expected / 1000}k (band ${bench.topDownBurnPerAgentHour.optimistic / 1000}k-${bench.topDownBurnPerAgentHour.pessimistic / 1000}k)`,
      corpusMeasured:
        measuredBurn !== null
          ? `${Math.round(measuredBurn / 1000)}k (median of ${reference.length} outcome(s))`
          : "not derivable (below the 3-sample gate)",
      measurementOrigin,
      status:
        measuredBurn !== null ? "measurable_from_corpus" : "benchmark_only",
      note: `Recordable through the existing AI-usage actuals surface. ${historyChecked} of ${evaluations.length} fixtures had enough same-company history for Layer 3 to run company_history_burn at all. Invariant under a mis-scaled effort estimate: it checks the per-hour token model, not the hours.${circular}`,
    },
    {
      driver: "tokensPerAiItem",
      benchmark: "order-of-magnitude envelope [100k, 1B] tokens per AI-assigned item",
      corpusMeasured:
        measuredPerItem !== null
          ? `${Math.round(measuredPerItem / 1e6)}M (median of ${reference.length} outcome(s))`
          : "not derivable (below the 3-sample gate)",
      measurementOrigin,
      status:
        measuredPerItem !== null ? "measurable_from_corpus" : "benchmark_only",
      note:
        "The only bound keyed on the customer's backlog rather than on an estimate, so it moves under an effort-scale error — but the band is deliberately order-of-magnitude wide, so a 10x error can still sit inside it. `aiItems` is not recorded by any product surface." +
        circular,
    },
    {
      driver: "repository scale (per-loop cached context)",
      benchmark: `${bench.perLoopTokens.cachedRead.expected / 1000}k cached-read tokens per loop, the largest single share of the forecast`,
      corpusMeasured: "not measurable",
      measurementOrigin: "n/a",
      status: "not_measurable",
      note: "No repository signal exists anywhere in this system — no VCS integration, no lines-of-code, file-count or codebase-size input. A 5k-line service and a 5M-line monorepo produce identical per-loop cached reads. Fixtures cannot close this; a repository integration can.",
    },
    {
      driver: "cache-read scaling under retries",
      benchmark: `retry x${bench.retryDebugMultiplier.expected} and review x${bench.reviewIterationMultiplier.expected} scale the NON-cached components only`,
      corpusMeasured: "not measurable",
      measurementOrigin: "n/a",
      status: "not_measurable",
      note: "An open modeling question worth ~27% of the token total. Settling it needs PER-REQUEST recorded usage (cache_read_input_tokens per call), which neither the fixtures nor the product's actuals surface carry — they record project totals.",
    },
  ];
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export function computeAiAccuracyReport(
  corpus: CompletedProjectFixture[] = COMPLETED_PROJECT_FIXTURES,
  fixturesVersion: string = AI_ACCURACY_FIXTURES_VERSION,
): AiAccuracyReport {
  const evaluations = corpus.map((fixture) => evaluateFixture(fixture, corpus));

  const originCounts = new Map<ActualOrigin, number>();
  for (const evaluation of evaluations) {
    originCounts.set(evaluation.origin, (originCounts.get(evaluation.origin) ?? 0) + 1);
  }
  const byOrigin = [...originCounts.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([origin, count]) => ({ origin, count }));
  const allSynthetic = evaluations.every((e) => e.synthetic);
  const recordedCount = evaluations.filter((e) => !e.synthetic).length;
  const corpusHasRecordedOutcomes = recordedCount > 0;

  const originStatement = allSynthetic
    ? "EVERY INPUT BELOW IS SYNTHETIC. This corpus contains no recorded company telemetry: " +
      `all ${evaluations.length} "actual" outcomes were hand-authored by a fixture author to exercise the metric code. ` +
      "The error figures below therefore measure the FRAMEWORK, not the forecast. No number here is evidence that ARCHITECT's AI-cost forecasts are accurate."
    : `${recordedCount} of ${evaluations.length} outcomes are recorded; ${evaluations.length - recordedCount} are synthetic. ` +
      "Synthetic rows are labeled per row and are excluded from nothing — read the origin column before quoting any figure.";

  const overall = summarizeAll(evaluations, "all fixtures", corpusHasRecordedOutcomes);

  const grouped: GroupedErrors[] = [
    groupBy(
      evaluations,
      "company",
      "Does the forecast run high or low for a particular customer?",
      (e) => e.companyId,
      corpusHasRecordedOutcomes,
    ),
    groupBy(
      evaluations,
      "project type",
      "Is a particular kind of work systematically mis-forecast?",
      (e) => e.projectType,
      corpusHasRecordedOutcomes,
    ),
    groupBy(
      evaluations,
      "execution strategy",
      "Does the error depend on how the plan staffs AI?",
      (e) => e.strategy,
      corpusHasRecordedOutcomes,
    ),
    groupBy(
      evaluations,
      "model",
      "Is the error specific to a model's pricing or behaviour?",
      (e) => e.modelId,
      corpusHasRecordedOutcomes,
    ),
    groupBy(
      evaluations,
      "provider",
      "Is the error specific to a provider's rate card?",
      (e) => e.provider,
      corpusHasRecordedOutcomes,
    ),
    groupBy(
      evaluations,
      "familiarity",
      "How does the forecast behave on a project shape the corpus has never seen?",
      (e) => e.familiarity,
      corpusHasRecordedOutcomes,
    ),
  ];

  const reconciled = evaluations.filter((e) => e.reconciles).length;
  const checkedAgainstHistory = evaluations.filter(
    (e) => e.scale.standing === "checked_against_recorded_history",
  ).length;
  const benchmarkOnly = evaluations.filter((e) => e.scale.standing === "benchmark_only").length;
  const scaleFailed = evaluations.filter((e) => e.scale.standing === "failed").length;
  const reconciledButScaleUnvalidated = evaluations.filter(
    (e) => e.reconciles && e.scale.standing !== "checked_against_recorded_history",
  ).length;
  const blindPasses = evaluations.filter(
    (e) => e.scalePassedWhileForecastMateriallyWrong,
  ).length;

  const methods = new Map<
    AiScaleCheck["method"],
    { passed: number; failed: number; unavailable: number; independentOfEffortEstimate: boolean }
  >();
  for (const evaluation of evaluations) {
    for (const check of evaluation.scale.checks) {
      const row = methods.get(check.method) ?? {
        passed: 0,
        failed: 0,
        unavailable: 0,
        independentOfEffortEstimate: check.independentOfEffortEstimate,
      };
      row[check.status] += 1;
      methods.set(check.method, row);
    }
  }

  const scaleStatements = [
    `Arithmetic reconciliation and scale credibility are DIFFERENT metrics. ${reconciled} of ${evaluations.length} forecasts reconcile arithmetically; ${reconciledButScaleUnvalidated} of those have no scale check backed by a recorded outcome. A reconciling price is not a validated scale, and no fixture is counted as an accuracy success for reconciling.`,
    `${checkedAgainstHistory} of ${evaluations.length} fixtures had their burn checked against same-company recorded history; ${benchmarkOnly} were checked only by benchmarks validating benchmarks; ${scaleFailed} failed a scale check.`,
    blindPasses > 0
      ? `${blindPasses} of ${evaluations.length} fixtures passed EVERY scale check that could run while the forecast was still wrong by more than ${MATERIAL_ERROR_THRESHOLD * 100}%. This is the finding the framework exists to make visible: the ratio-based methods are invariant under an error in the operating-hours driver, so "all checks passed" does not mean "the forecast was right".`
      : `No fixture passed every runnable scale check while being materially wrong — on this corpus only. That is a property of the fixtures, not a guarantee about the checks.`,
  ];

  const limitations = [
    allSynthetic
      ? "No recorded telemetry: every actual is authored, so every error figure is a property of the authoring. Headline accuracy claims are suppressed at every sample size."
      : "Mixed corpus: read the origin column before quoting a figure.",
    `Sample size: ${evaluations.length} completed projects across ${new Set(evaluations.map((e) => e.companyId)).size} companies. Coverage percentages are withheld below ${MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE} outcomes and headline claims below ${MIN_SAMPLES_FOR_HEADLINE}.`,
    "Agent operating hours are forecast as a point, not a range, so prediction-range coverage cannot be computed for the one quantity the whole forecast is proportional to.",
    "The corpus scores the forecast the product makes TODAY: scenario.ts passes neither `calibration` nor `evidence`, so no company history reaches Layer 3 in production. The company-history readings below come from evidence this framework assembles itself, to show the mechanism working.",
    "Repository scale is unmeasurable from any input this system has. It is the largest single term in the forecast and no fixture can validate it.",
    "Per-request usage is not recorded anywhere, so the cache-read-under-retry convention (worth about 27% of the token total) cannot be settled by this corpus.",
  ];

  return {
    fixturesVersion,
    corpus: {
      total: corpus.length,
      reference: corpus.filter((f) => !f.holdout).length,
      holdout: corpus.filter((f) => f.holdout).length,
      scored: evaluations.length,
      byOrigin,
      allSynthetic,
      originStatement,
    },
    evaluations,
    overall,
    grouped,
    arithmeticReconciliation: {
      passed: reconciled,
      n: evaluations.length,
      statement: `QUESTION A (multiplication): ${reconciled} of ${evaluations.length} forecasts have token categories and prices that sum exactly to the reported totals. This says nothing about whether the token volume itself is right.`,
    },
    scaleCredibility: {
      byMethod: [...methods.entries()]
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([method, row]) => ({ method, ...row })),
      checkedAgainstRecordedHistory: checkedAgainstHistory,
      benchmarkOnly,
      failed: scaleFailed,
      reconciledButScaleUnvalidated,
      scalePassedWhileForecastMateriallyWrong: blindPasses,
      statements: scaleStatements,
    },
    benchmarkLedger: buildBenchmarkLedger(corpus, evaluations),
    limitations,
  };
}
