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
 *
 * ---------------------------------------------------------------------------
 * METRICS FOR A POSITIVE, HEAVILY SKEWED QUANTITY
 * ---------------------------------------------------------------------------
 *
 * Token consumption is strictly positive and spans orders of magnitude, so a
 * single central-tendency number cannot describe it honestly. Alongside the
 * median absolute/signed error and range coverage, every `ErrorSummary`
 * carries a `skew` block (see skew-metrics.ts) with MdAPE, WAPE, the median
 * absolute log-ratio error and its fold equivalent, within-1.25x/1.5x/2x
 * counts, and the median forecast-band width.
 *
 * The pair that matters most is WAPE against MdAPE. MdAPE weights every
 * PROJECT equally; WAPE weights every TOKEN equally. WAPE materially above
 * MdAPE means the large projects are being forecast worse than the small
 * ones — a failure a median hides by construction — so `largeProjectGuard`
 * compares them explicitly, names the largest-actual fixtures with their
 * individual errors, and states the conclusion in words.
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
  DATASET_CATEGORY_PURPOSE,
  countByCategory,
  fixtureAssignments,
  fixturePackets,
  isMarketAccuracyEvidence,
  isMarketAccuracyEvidenceCategory,
  isSyntheticOrigin,
  withEffortScaled,
  type ActualOrigin,
  type CompletedProjectFixture,
  type DatasetCategory,
} from "./fixtures";
import {
  computeSkewMetrics,
  wapeMateriallyExceedsMdape,
  MATERIAL_WAPE_EXCESS,
  type SkewMetrics,
} from "./skew-metrics";
import {
  buildAttributionSummary,
  buildFixtureAttribution,
  type AttributionSummary,
  type FixtureAttribution,
} from "./attribution";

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

/**
 * The SAME threshold, restated in log space for the error-source attribution.
 *
 * DERIVED, never chosen: `ln(1 + MATERIAL_ERROR_THRESHOLD)` is the log-ratio of
 * a forecast that is wrong by exactly the framework's existing material-error
 * threshold. Picking a second, independent number here would let the report
 * call a forecast material in one section and immaterial in another.
 */
export const MATERIAL_LOG_RATIO = Math.log(1 + MATERIAL_ERROR_THRESHOLD);

/**
 * TOKEN-SCALE BUCKETS, keyed on the RECORDED actual, never on the forecast.
 *
 * Bucketing on the forecast would be circular: a forecast that is 10x too
 * high would move itself into a larger bucket and then be compared against
 * other over-forecasts. The actual is the only scale axis the estimate
 * cannot move.
 *
 * Boundaries are [0, 100M), [100M, 1B], (1B, infinity) — an order of
 * magnitude apart, because that is the granularity at which the failure this
 * framework exists to expose (large projects forecast worse than small ones)
 * becomes visible. Buckets with no fixture are ABSENT from the grouping
 * rather than rendered as zero: an empty bucket is a gap in the corpus, and
 * "0 projects, 0% error" is not a reading.
 */
export const TOKEN_SCALE_BUCKETS = ["<100M", "100M-1B", ">1B"] as const;
export type TokenScaleBucket = (typeof TOKEN_SCALE_BUCKETS)[number];

export function tokenScaleBucket(actualTokens: number): TokenScaleBucket {
  if (!Number.isFinite(actualTokens) || actualTokens < 100_000_000) return "<100M";
  if (actualTokens <= 1_000_000_000) return "100M-1B";
  return ">1B";
}

/** How many of the largest-actual fixtures the guard section names by id. */
export const LARGEST_FIXTURES_NAMED = 3;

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

/**
 * Layer 3's INDEPENDENT top-down reading, carried through to the report.
 *
 * Kept separate from `scale.checks` for the reason core states: a reader needs
 * the NUMBER an independent method arrived at, not only whether it agreed.
 * "Two independent routes put this between 200M and 900M" is evidence;
 * "check passed" is not.
 */
export interface FixtureTopDownReading {
  /** Routes that are genuinely independent of the effort estimate AND ran. */
  independentRouteCount: number;
  /** Does the bottom-up expected fall inside the independent consensus band? */
  agrees: boolean | null;
  independentBand: Triplet | null;
  routes: Array<{
    method: string;
    status: "passed" | "failed" | "unavailable";
    independentOfEffortEstimate: boolean;
    /** Present only on a failure: which way the disagreement runs. */
    direction: "over" | "under" | null;
    ratio: number | null;
  }>;
}

export interface FixtureEvaluation {
  fixtureId: string;
  /** What this record may be used for. Separate axis from `origin`. */
  category: DatasetCategory;
  /**
   * True only when the category permits evidence AND the origin is recorded.
   * False on every fixture in this repository.
   */
  marketAccuracyEvidence: boolean;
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
  /** Recorded total tokens — the scale axis the forecast cannot move. */
  actualTotalTokens: number;
  /** Order-of-magnitude band of the RECORDED total. */
  tokenScale: TokenScaleBucket;
  /** Which optional dataset-contract blocks this record actually carries. */
  contractFieldsPresent: string[];
  /** Layer-3 status of the forecast itself. */
  validationStatus: "passed" | "revised" | "unresolved";
  revisions: number;
  /** Layer-3 failure CODES raised on this forecast. Empty when it passed. */
  validationFailureCodes: string[];
  /** The independent top-down reading, with its number, not only its verdict. */
  topDown: FixtureTopDownReading;
  errors: Record<MetricFamily, ErrorPoint>;
  /**
   * WHICH LINK CARRIED THE ERROR.
   *
   * The eight quantities of the forecast chain, each compared against its own
   * recorded actual where one exists, plus an exact log-space attribution of
   * the final token and cost errors to the factors that produced them. See
   * attribution.ts — in particular why `unavailable` is never inferred from
   * the total, and why every statement on an authored record carries the
   * fixture-authoring label in its own sentence.
   */
  attribution: FixtureAttribution;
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
  /**
   * Metrics appropriate to a positive, heavily skewed quantity: MdAPE, WAPE,
   * median absolute log-ratio error and its fold equivalent, within-fold
   * counts, and median forecast-band width. See skew-metrics.ts.
   */
  skew: SkewMetrics;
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

/**
 * One of the five readings the report keeps apart. They answer five different
 * questions with five different kinds of evidence and are NEVER summed into a
 * a single score — a system that adds "the arithmetic reconciles" to "the
 * forecast was close on synthetic data" produces a number that means nothing.
 */
export type ReportSectionKey =
  | "arithmetic_correctness"
  | "structural_validation_coverage"
  | "synthetic_performance"
  | "historical_backtest_performance"
  | "unresolved_predictive_uncertainty";

export interface ReportSection {
  /** 1-5, fixed. The rendered headings carry the number. */
  index: number;
  key: ReportSectionKey;
  title: string;
  /** The question this reading answers, and nothing else. */
  question: string;
  /** Why it may not be combined with the others. */
  neverSummedBecause: string;
  /** The reading itself, in sentences a reader can quote. */
  statements: string[];
}

/** How many records carry one optional block of the dataset contract. */
export interface DatasetContractCoverage {
  field: string;
  present: number;
  n: number;
  /** What stays unmeasurable while this field is absent. */
  note: string;
}

export interface DatasetSeparation {
  byCategory: Array<{
    category: DatasetCategory;
    count: number;
    /** May figures from this category be presented as evidence? */
    evidenceEligible: boolean;
    purpose: string;
  }>;
  /** Records that may be counted as evidence about real-world accuracy. */
  marketAccuracyEvidence: number;
  realHistorical: number;
  contractCoverage: DatasetContractCoverage[];
  statements: string[];
}

/**
 * The guard against a favourable median hiding bad large-project forecasts.
 * WAPE weights every token equally, MdAPE weights every project equally; the
 * gap between them IS the large-project effect.
 */
export interface LargeProjectGuardFamily {
  family: MetricFamily;
  mdape: number | null;
  wape: number | null;
  /** wape − mdape, in error-percentage points. Null when either is withheld. */
  excess: number | null;
  materialDivergence: boolean;
  statement: string;
}

export interface LargeProjectGuard {
  /** Fixtures ranked by RECORDED total tokens, largest first. */
  largest: Array<{
    fixtureId: string;
    actualTotalTokens: number;
    tokenScale: TokenScaleBucket;
    signedErrors: Record<MetricFamily, number>;
    absErrors: Record<MetricFamily, number>;
  }>;
  byFamily: LargeProjectGuardFamily[];
  /** True when ANY family shows a material WAPE-over-MdAPE excess. */
  anyMaterialDivergence: boolean;
  statements: string[];
}

export interface AiAccuracyReport {
  fixturesVersion: string;
  corpus: {
    total: number;
    reference: number;
    holdout: number;
    scored: number;
    byOrigin: Array<{ origin: ActualOrigin; count: number }>;
    byCategory: Array<{ category: DatasetCategory; count: number }>;
    allSynthetic: boolean;
    /** The banner. Rendered first, everywhere, unmissable. */
    originStatement: string;
  };
  /** The five readings, kept apart. Rendered as five sections. */
  sections: ReportSection[];
  /** Category separation and dataset-contract coverage. */
  datasetSeparation: DatasetSeparation;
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
  /**
   * WHICH INTERMEDIATE PREDICTION CAUSED THE FINAL ERROR.
   *
   * The eight quantities rolled up over the corpus, the exact log-space
   * attribution, and an explicit statement of what this corpus can and cannot
   * answer for each. Kept OUT of `overall` and out of every headline: an
   * attribution computed on authored outcomes measures the authoring, and its
   * claim path is handed a filtered array from which authored records have
   * already been removed.
   */
  errorAttribution: AttributionSummary;
  /** WAPE vs MdAPE, plus the largest-actual fixtures named individually. */
  largeProjectGuard: LargeProjectGuard;
  /** Which defects Layer 3 can actually catch, measured by injection. */
  defectDetectability: DefectDetectability;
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
    // Absent on every committed fixture, so every scored forecast uses
    // DEFAULT_AI_USAGE_BENCHMARKS. Threaded only so a test can inject a
    // mis-stated uncertainty band (`withForecastBandScaled`).
    benchmarks: fixture.benchmarks,
    evidence,
  });
}

/**
 * Which optional dataset-contract blocks this record actually carries.
 *
 * Presence, not plausibility: the point is to count what is genuinely
 * recorded, so that a report reader can see how much of the standard's
 * completed-project contract is still empty. Nothing here is defaulted.
 */
function contractFieldsPresent(fixture: CompletedProjectFixture): string[] {
  const a = fixture.actual;
  const present: string[] = [];
  if (fixture.preExecutionContext) present.push("preExecutionContext");
  if (fixture.aiEnvironment) present.push("aiEnvironment");
  if (fixture.backlog) present.push("backlog");
  if (fixture.repositorySignals) present.push("repositorySignals");
  if (a.tokensByType) present.push("actual.tokensByType");
  if (a.tokensByModel && a.tokensByModel.length > 0) present.push("actual.tokensByModel");
  if (a.internalComputeUsd !== undefined && a.internalComputeUsd !== null) {
    present.push("actual.internalComputeUsd");
  }
  if (a.durationWeeksActual !== undefined && a.durationWeeksActual !== null) {
    present.push("actual.durationWeeksActual");
  }
  if (a.toolUsage) present.push("actual.toolUsage");
  if (a.reviewHours !== undefined && a.reviewHours !== null) present.push("actual.reviewHours");
  if (a.reworkHours !== undefined && a.reworkHours !== null) present.push("actual.reworkHours");
  if (a.scopeChanges && a.scopeChanges.length > 0) present.push("actual.scopeChanges");
  if (a.dataProvenance) present.push("actual.dataProvenance");
  return present;
}

export function evaluateFixture(
  fixture: CompletedProjectFixture,
  corpus: CompletedProjectFixture[],
): FixtureEvaluation {
  // The SCORED forecast is deliberately the BARE one — no company evidence
  // attached. Not because `scenario.ts` withholds it (since plan-engine-v11 it
  // supplies calibration, evidence and repository signals whenever a workspace
  // has them) but because no workspace has them: qualifying recorded outcomes
  // are what is missing, not the wiring. Scoring the bare estimate is
  // therefore scoring what a real customer receives today.
  //
  // The scale LEDGER below is read from the with-evidence run instead, so the
  // report can show the company-history mechanism working. The two are only
  // combined when `evidenceChangedForecast` is false, which the suite asserts.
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
    category: fixture.category,
    marketAccuracyEvidence: isMarketAccuracyEvidence(fixture),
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
    actualTotalTokens: fixture.actual.totalTokens,
    tokenScale: tokenScaleBucket(fixture.actual.totalTokens),
    contractFieldsPresent: contractFieldsPresent(fixture),
    validationStatus: scored.validation.status,
    validationFailureCodes: scored.validation.failures.map((f) => f.code).sort(),
    topDown: {
      independentRouteCount: scored.validation.topDown.independentRouteCount,
      agrees: scored.validation.topDown.agrees,
      independentBand: scored.validation.topDown.independentBand,
      routes: scored.validation.topDown.routes.map((r) => ({
        method: r.method,
        status: r.status,
        independentOfEffortEstimate: r.independentOfEffortEstimate,
        direction: r.direction ?? null,
        ratio: r.ratio === null || r.ratio === undefined ? null : round4(r.ratio),
      })),
    },
    revisions: scored.validation.revisions,
    errors,
    // Built from the SCORED estimate — the bare forecast this report scores —
    // so the attribution explains the error the rest of the report prints,
    // never a different run's.
    attribution: buildFixtureAttribution(fixture, scored, {
      materialLogRatio: MATERIAL_LOG_RATIO,
    }),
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

  // Skew-aware statistics. The rate-style ones (within-fold percentages) obey
  // the SAME gate the coverage percentage obeys — they are the same kind of
  // statistic, a proportion of binary outcomes at a tiny N.
  const skew = computeSkewMetrics(
    points.map((p) => ({
      forecast: p.forecast,
      actual: p.actual,
      low: p.range ? Math.min(p.range.optimistic, p.range.pessimistic) : null,
      high: p.range ? Math.max(p.range.optimistic, p.range.pessimistic) : null,
    })),
    { ratePercentageGate: MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE },
  );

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
    skew,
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
  /**
   * Explicit key order, for dimensions whose keys are ORDINAL rather than
   * nominal. Token-scale buckets read as "<100M, 100M-1B, >1B"; sorting them
   * as strings would print ">1B" first and invite exactly the misreading the
   * bucketing exists to prevent. Keys absent from this list sort after the
   * listed ones, alphabetically.
   */
  order?: readonly string[],
): GroupedErrors {
  const buckets = new Map<string, FixtureEvaluation[]>();
  for (const evaluation of evaluations) {
    const k = key(evaluation);
    const existing = buckets.get(k);
    if (existing) existing.push(evaluation);
    else buckets.set(k, [evaluation]);
  }
  const rank = (k: string): number => {
    const index = order ? order.indexOf(k) : -1;
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const groups: GroupSummary[] = [...buckets.entries()]
    .sort(([a], [b]) =>
      rank(a) !== rank(b) ? rank(a) - rank(b) : a < b ? -1 : a > b ? 1 : 0,
    )
    .map(([k, rows]) => ({
      key: k,
      n: rows.length,
      metrics: summarizeAll(rows, `${dimension} = ${k}`, corpusHasRecordedOutcomes),
    }));
  return { dimension, question, groups };
}

// ---------------------------------------------------------------------------
// Large-project guard: WAPE vs MdAPE, and the biggest fixtures by name
// ---------------------------------------------------------------------------

/**
 * A median hides the tail. That is what a median is FOR, and it is exactly
 * wrong when the tail is where the money is: on a corpus of many small
 * projects and a few large ones, a forecast can be excellent on the small
 * ones, catastrophic on the large ones, and still report a small MdAPE.
 *
 * WAPE (Σ|forecast−actual| / Σactual) weights every token equally instead of
 * every project equally, so a large project cannot hide inside a favourable
 * median. Reporting both and NAMING the gap is the guard:
 *
 * - WAPE materially above MdAPE => large projects are forecast worse.
 * - WAPE below MdAPE => the small projects are the noisy ones.
 * - WAPE ≈ MdAPE => the error does not depend on scale, on this corpus.
 *
 * The largest-actual fixtures are then named with their individual errors, so
 * a reader can check the conclusion against the rows rather than trusting the
 * summary sentence.
 */
function buildLargeProjectGuard(
  evaluations: FixtureEvaluation[],
  overall: Record<MetricFamily, ErrorSummary>,
): LargeProjectGuard {
  const largest = [...evaluations]
    .sort((a, b) =>
      b.actualTotalTokens !== a.actualTotalTokens
        ? b.actualTotalTokens - a.actualTotalTokens
        : a.fixtureId < b.fixtureId
          ? -1
          : 1,
    )
    .slice(0, LARGEST_FIXTURES_NAMED)
    .map((e) => ({
      fixtureId: e.fixtureId,
      actualTotalTokens: e.actualTotalTokens,
      tokenScale: e.tokenScale,
      signedErrors: {
        tokens: e.errors.tokens.signedError,
        cost: e.errors.cost.signedError,
        agentHours: e.errors.agentHours.signedError,
      },
      absErrors: {
        tokens: e.errors.tokens.absError,
        cost: e.errors.cost.absError,
        agentHours: e.errors.agentHours.absError,
      },
    }));

  const byFamily: LargeProjectGuardFamily[] = METRIC_FAMILIES.map((family) => {
    const mdape = overall[family].skew.mdape.value;
    const wape = overall[family].skew.wape.value;
    const excess = mdape !== null && wape !== null ? round4(wape - mdape) : null;
    const material = wapeMateriallyExceedsMdape(wape, mdape);
    let statement: string;
    if (mdape === null || wape === null) {
      statement = `${METRIC_FAMILY_LABELS[family]}: comparison withheld — ${
        overall[family].skew.mdape.withheldReason ??
        overall[family].skew.wape.withheldReason ??
        "one of the two statistics could not be computed."
      }`;
    } else if (material) {
      statement =
        `${METRIC_FAMILY_LABELS[family]}: WAPE ${(wape * 100).toFixed(1)}% EXCEEDS MdAPE ${(mdape * 100).toFixed(1)}% by ` +
        `${((excess as number) * 100).toFixed(1)} points across N=${overall[family].skew.wape.n}. ` +
        "Weighting every token equally is worse than weighting every project equally, which is the signature of LARGE PROJECTS BEING FORECAST WORSE THAN SMALL ONES. " +
        "The per-project median is therefore an over-favourable reading of this corpus and must not be quoted on its own.";
    } else if (wape < mdape) {
      statement =
        `${METRIC_FAMILY_LABELS[family]}: WAPE ${(wape * 100).toFixed(1)}% is BELOW MdAPE ${(mdape * 100).toFixed(1)}% across N=${overall[family].skew.wape.n} — ` +
        "the token-weighted error is smaller than the per-project median, i.e. the larger projects were forecast comparatively better and the smaller ones carry the median. " +
        "This is not a licence to quote the smaller number.";
    } else {
      statement =
        `${METRIC_FAMILY_LABELS[family]}: WAPE ${(wape * 100).toFixed(1)}% and MdAPE ${(mdape * 100).toFixed(1)}% agree within ` +
        `${MATERIAL_WAPE_EXCESS * 100} points across N=${overall[family].skew.wape.n} — no scale-dependent error is visible ON THIS CORPUS. ` +
        "With every actual authored, that is a statement about the fixtures, not about the estimator.";
    }
    return { family, mdape, wape, excess, materialDivergence: material, statement };
  });

  const anyMaterialDivergence = byFamily.some((f) => f.materialDivergence);
  const scaleBuckets = new Map<TokenScaleBucket, number>();
  for (const evaluation of evaluations) {
    scaleBuckets.set(evaluation.tokenScale, (scaleBuckets.get(evaluation.tokenScale) ?? 0) + 1);
  }
  const emptyBuckets = TOKEN_SCALE_BUCKETS.filter((b) => !scaleBuckets.has(b));

  const statements = [
    "MdAPE weights every PROJECT equally; WAPE weights every TOKEN equally. Quoting only the median lets a badly forecast large project hide behind many well forecast small ones, so both are reported and the gap between them is named.",
    anyMaterialDivergence
      ? `WAPE materially exceeds MdAPE on ${byFamily.filter((f) => f.materialDivergence).length} of ${byFamily.length} metric families. Large projects ARE being forecast worse than small ones on this corpus.`
      : `WAPE does not materially exceed MdAPE on any metric family (threshold: ${MATERIAL_WAPE_EXCESS * 100} error-percentage points). No large-project blind spot is visible on this corpus — which, with every actual authored, says nothing about the world.`,
    emptyBuckets.length > 0
      ? `Token-scale coverage is INCOMPLETE: no fixture falls in ${emptyBuckets.map((b) => `\`${b}\``).join(", ")}. The largest recorded total in this corpus is ${Math.round(Math.max(...evaluations.map((e) => e.actualTotalTokens)) / 1e6)}M tokens, so the largest scale band is untested and any statement about it would be extrapolation.`
      : "Every token-scale band contains at least one fixture.",
  ];

  return { largest, byFamily, anyMaterialDivergence, statements };
}

// ---------------------------------------------------------------------------
// Defect detectability: which defects can Layer 3 catch with today's data?
// ---------------------------------------------------------------------------

/**
 * The framework's own capability report, MEASURED rather than asserted.
 *
 * A validator ledger that says "14 passed" is worth nothing unless something
 * could have failed, so the framework injects a known defect into a reference
 * fixture and records what Layer 3 does about it. This is the same discipline
 * the corpus applies to the estimator, turned on the validator.
 *
 * The two directions are injected separately because they are NOT symmetric.
 * A backlog-keyed bound (operating hours per work item) has an upper edge that
 * an over-estimate crosses and a lower edge an under-estimate must fall below
 * — and an item-count floor sits in the way of the second. Reporting the two
 * directions together would hide whichever one is undetectable.
 */
/**
 * ONE evidence world, measured end to end from a SINGLE estimate.
 *
 * Every field below — the ledger, the status, the codes, the revisions — is
 * read from the same `estimateAiUsage` call. This is not tidiness: an earlier
 * version of this probe read `caughtBy` from the evidence-attached run and
 * `validationStatus` from the bare one, and the two halves described different
 * runs. It reported a Layer 3 defect ("a scale method failed while the status
 * stayed passed") that does not exist. Splitting the worlds into separate,
 * individually complete records is what makes that class of mistake
 * unstateable rather than merely unlikely.
 */
export interface ProbeRun {
  world: "with_company_evidence" | "no_company_evidence";
  validationStatus: "passed" | "revised" | "unresolved";
  revisions: number;
  failureCodes: string[];
  /** Methods that went `passed` -> `failed` between this world's baseline and this world's probe. */
  caughtBy: string[];
  /** Methods still reporting `passed` in this world while the forecast was this wrong. */
  stillPassed: string[];
  /** Did THIS run stop the estimate being published as clean? */
  publicationBlocked: boolean;
  /** Direction each failing route reported in THIS run. */
  directions: Array<{ method: string; direction: "over" | "under" | null }>;
  /**
   * Methods that CHANGED STATUS in this run under an effort-only defect while
   * declaring `independentOfEffortEstimate: false`.
   *
   * The declaration is the ledger's central promise — it is what tells a
   * reader which `passed` rows could ever have said otherwise. A method that
   * moves while declaring it cannot is mislabeled. Measured rather than
   * assumed, because the declaration lives in another package.
   */
  movedDespiteDeclaredInvariant: string[];
}

export interface DefectProbe {
  label: string;
  /** Effort multiplier injected into every packet of the probe fixture. */
  factor: number;
  fixtureId: string;
  /**
   * Largest absolute error across the three families, measured on the BARE
   * forecast — the one a real customer receives, and the one this report
   * scores. Stated explicitly because it belongs to the no-evidence world.
   */
  maxAbsError: number;
  /** Both worlds, each internally consistent. Never combined in one sentence. */
  runs: ProbeRun[];
  /** Caught in the evidence-attached world (what a workspace WITH history gets). */
  detected: boolean;
  /** Caught in the bare world (what every workspace gets today). */
  detectedWithoutCompanyEvidence: boolean;
  statement: string;
}

export interface DefectDetectability {
  /** Baseline: the same fixture, undamaged. */
  baselineFixtureId: string;
  probes: DefectProbe[];
  statements: string[];
}

/** Effort multipliers injected. Over-estimate first, then its mirror. */
export const DEFECT_PROBE_FACTORS = [10, 0.1] as const;

/**
 * Read one world's run off a probe.
 *
 * The only supported way to get at a probe's status, ledger or codes. There is
 * deliberately no `probe.validationStatus` shortcut: a caller must name the
 * world it means, because the bug this structure replaced was caused by a
 * caller that did not.
 */
export function probeRun(probe: DefectProbe, world: ProbeRun["world"]): ProbeRun {
  const run = probe.runs.find((r) => r.world === world);
  if (!run) throw new Error(`probe ${probe.fixtureId} has no ${world} run`);
  return run;
}

/**
 * Render a failure-code list with repeats collapsed to a count.
 *
 * Layer 3 raises one failure per disagreeing route, so two routes rejecting
 * the same estimate produce the same code twice. The raw list is kept as data
 * because the count is real information; printing it verbatim just reads like
 * a rendering bug.
 */
export function formatFailureCodes(codes: string[]): string {
  if (codes.length === 0) return "none";
  const counts = new Map<string, number>();
  for (const code of codes) counts.set(code, (counts.get(code) ?? 0) + 1);
  return [...counts.entries()]
    .map(([code, n]) => (n > 1 ? `\`${code}\` x${n}` : `\`${code}\``))
    .join(", ");
}

function buildDefectDetectability(
  corpus: CompletedProjectFixture[],
  evaluations: FixtureEvaluation[],
): DefectDetectability {
  const reference = corpus.find((f) => !f.holdout);
  if (!reference) {
    return {
      baselineFixtureId: "",
      probes: [],
      statements: [
        "No reference fixture exists, so no defect could be injected and NOTHING is known about whether Layer 3 can catch one.",
      ],
    };
  }
  const baseline = evaluations.find((e) => e.fixtureId === reference.id);
  if (!baseline) {
    return {
      baselineFixtureId: reference.id,
      probes: [],
      statements: ["The reference fixture produced no evaluation; detectability is unknown."],
    };
  }
  /**
   * One world's reading, built from ONE estimate. `baselineChecks` is the same
   * world's undamaged ledger, so `caughtBy` compares like with like.
   */
  const readRun = (
    world: ProbeRun["world"],
    estimate: ReturnType<typeof estimateFor>,
    baselineChecks: AiScaleCheck[],
  ): ProbeRun => {
    const checks = estimate?.validation.scaleChecks ?? [];
    const passedBefore = new Set(
      baselineChecks.filter((c) => c.status === "passed").map((c) => c.method),
    );
    const statusBefore = new Map(baselineChecks.map((c) => [c.method, c.status]));
    const declaredInvariant = new Set(
      baselineChecks.filter((c) => !c.independentOfEffortEstimate).map((c) => c.method),
    );
    const status = estimate?.validation.status ?? "passed";
    return {
      world,
      validationStatus: status,
      revisions: estimate?.validation.revisions ?? 0,
      failureCodes: (estimate?.validation.failures ?? []).map((f) => f.code).sort(),
      caughtBy: checks
        .filter((c) => c.status === "failed" && passedBefore.has(c.method))
        .map((c) => c.method),
      stillPassed: checks
        .filter((c) => c.status === "passed" && passedBefore.has(c.method))
        .map((c) => c.method),
      publicationBlocked: status !== "passed",
      directions: (estimate?.validation.topDown.routes ?? [])
        .filter((r) => r.status === "failed")
        .map((r) => ({ method: r.method, direction: r.direction ?? null })),
      movedDespiteDeclaredInvariant: checks
        .filter((c) => declaredInvariant.has(c.method) && statusBefore.get(c.method) !== c.status)
        .map((c) => c.method),
    };
  };

  // Two undamaged baselines, one per world. `baseline.scale.checks` is already
  // the evidence-attached ledger; the bare one is what a workspace with no
  // qualifying recorded outcomes gets, which is every workspace today.
  const baselineWithChecks = baseline.scale.checks;
  const baselineBareChecks = estimateFor(reference)?.validation.scaleChecks ?? [];

  const probes: DefectProbe[] = DEFECT_PROBE_FACTORS.map((factor) => {
    const injected = withEffortScaled(reference, factor);
    const probeCorpus = corpus.map((f) => (f.id === reference.id ? injected : f));
    // Leave-one-out peers are untouched by an effort injection, so this is the
    // same evidence the undamaged baseline saw.
    const { evidence } = companyEvidenceFor(injected, probeCorpus);

    const withRun = readRun(
      "with_company_evidence",
      estimateFor(injected, evidence),
      baselineWithChecks,
    );
    const bareRun = readRun("no_company_evidence", estimateFor(injected), baselineBareChecks);

    // Error magnitudes come from the BARE forecast — the one this report
    // scores — and the statement says so rather than leaving it ambiguous.
    const errors = evaluateFixture(injected, probeCorpus).errors;
    const maxAbsError = Math.max(...METRIC_FAMILIES.map((f) => errors[f].absError));

    const detected = withRun.caughtBy.length > 0;
    const detectedWithoutCompanyEvidence = bareRun.caughtBy.length > 0;
    const label =
      factor >= 1
        ? `AI effort OVER-estimated ${factor}x`
        : `AI effort UNDER-estimated ${Math.round(1 / factor)}x`;

    const describe = (run: ProbeRun): string => {
      const worldName =
        run.world === "with_company_evidence"
          ? "WITH measured company history"
          : "with NO company history (every workspace today)";
      if (run.caughtBy.length === 0) {
        return `${worldName}: NOT CAUGHT — all ${run.stillPassed.length} runnable method(s) still reported \`passed\`, status \`${run.validationStatus}\`, no failure code.`;
      }
      return (
        `${worldName}: CAUGHT — ${run.caughtBy.map((m) => `\`${m}\``).join(", ")} failed, status \`${run.validationStatus}\`, ` +
        `codes ${formatFailureCodes(run.failureCodes)}, revisions ${run.revisions}; ` +
        `${run.stillPassed.length} other method(s) still reported \`passed\`, so "all checks passed" would still have been the wrong summary.`
      );
    };

    let statement =
      `${label}: bare forecast wrong by ${(maxAbsError * 100).toFixed(0)}%. ` +
      `${describe(withRun)} ${describe(bareRun)}`;
    if (detected && !detectedWithoutCompanyEvidence) {
      const evidenceOnly = withRun.caughtBy.filter((m) => !bareRun.caughtBy.includes(m));
      statement += ` The whole of the detection (${evidenceOnly.map((m) => `\`${m}\``).join(", ")}) rests on MEASURED company evidence and disappears without it.`;
    }
    const mislabeled = [
      ...new Set([
        ...withRun.movedDespiteDeclaredInvariant,
        ...bareRun.movedDespiteDeclaredInvariant,
      ]),
    ].sort();
    if (mislabeled.length > 0) {
      statement += ` MISLABELED DECLARATION: ${mislabeled.map((m) => `\`${m}\``).join(", ")} changed status under an effort-only defect while declaring \`independentOfEffortEstimate: false\`.`;
    }

    return {
      label,
      factor,
      fixtureId: injected.id,
      maxAbsError,
      runs: [withRun, bareRun],
      detected,
      detectedWithoutCompanyEvidence,
      statement,
    };
  });

  const allRuns = probes.flatMap((p) => p.runs);
  const bareBlind = probes.filter((p) => !p.detectedWithoutCompanyEvidence);
  const evidenceOnly = probes.filter((p) => p.detected && !p.detectedWithoutCompanyEvidence);
  const inconsistent = probes.flatMap((p) =>
    p.runs
      .filter((r) => r.caughtBy.length > 0 && !r.publicationBlocked)
      .map((r) => `${p.label} (${r.world})`),
  );

  const statements = [
    `Measured on \`${reference.id}\` by injecting a known effort defect and re-running Layer 3, rather than asserting what the validator can do. Each defect is run TWICE — once with leave-one-out company evidence attached, once with none — and every column of a row comes from that row's SINGLE estimate. An earlier version of this probe read the ledger from one run and the status from the other, and reported a Layer 3 defect that does not exist; the split below is what makes that mistake unstateable.`,
    `WITH measured company history, ${probes.filter((p) => p.detected).length} of ${probes.length} injected defects were caught. With NO company history, ${probes.filter((p) => p.detectedWithoutCompanyEvidence).length} of ${probes.length} were.`,
    inconsistent.length === 0
      ? "In every run, a failing scale method also changed the published verdict: a non-empty `caughtBy` always coincides with a status other than `passed` AND a raised failure code. The detailed ledger and the headline agree — Layer 3 does not report a scale failure it then publishes over."
      : `LEDGER DISAGREES WITH HEADLINE in ${inconsistent.join("; ")}: a scale method reported \`failed\` while the SAME estimate's overall status stayed \`passed\`.`,
    bareBlind.length > 0
      ? `DETECTION IS ASYMMETRIC, and the asymmetry is about DATA, not about logic. ${bareBlind.map((p) => p.label).join("; ")} — nothing catches this without measured company evidence. A backlog-keyed bound on operating hours per item has an upper edge a runaway forecast crosses, but a per-item floor sits between a collapsed forecast and the lower edge, so only a method keyed on MEASURED tokens-per-item can see that direction.`
      : "Both directions are caught even with no company evidence attached.",
    evidenceOnly.length > 0
      ? `THIS IS THE ARGUMENT FOR RECORDING \`aiItems\` AND \`aiEffortHours\` ON COMPLETED OUTCOMES. ${evidenceOnly.map((p) => p.label).join("; ")} is invisible to every method a workspace can run today, and becomes a caught, publication-blocking failure the moment ${MIN_SAMPLES_FOR_HEADLINE} recorded outcomes carry a measured tokens-per-item. The gap is a MISSING INPUT FIELD, not a missing algorithm: Layer 3 already has the check and reports it \`unavailable\` for want of data.`
      : "No probe depends on company evidence for its detection.",
    allRuns.every((r) => r.revisions === 0)
      ? "No injected defect was silently repaired: `revisions` stayed 0 in every run. A forecast out of scale against its own backlog is an INPUT problem, and capping the hours to the nearest bound would publish a number chosen to quiet a validator rather than one anybody believes."
      : `WARNING: ${allRuns.filter((r) => r.revisions > 0).length} run(s) were revised rather than reported. Check whether the revision moved a number to satisfy a validator.`,
    ...(() => {
      const mislabeled = [
        ...new Set(allRuns.flatMap((r) => r.movedDespiteDeclaredInvariant)),
      ].sort();
      return mislabeled.length === 0
        ? [
            "Every method's `independentOfEffortEstimate` declaration matched its measured behaviour under both injections in both worlds: nothing declaring invariance moved, and the ledger's central promise holds.",
          ]
        : [
            `DECLARATION DOES NOT MATCH BEHAVIOUR: ${mislabeled.map((m) => `\`${m}\``).join(", ")} changed status under an effort-only defect while declaring \`independentOfEffortEstimate: false\`. ` +
              "That flag is what tells a reader which `passed` rows could ever have said otherwise, so a wrong one is not cosmetic. The declaration lives in `@cba/core`; this framework can only measure the contradiction, not fix it.",
          ];
    })(),
  ];

  return { baselineFixtureId: reference.id, probes, statements };
}

// ---------------------------------------------------------------------------
// Dataset separation: what each record may be used for
// ---------------------------------------------------------------------------

function buildDatasetSeparation(corpus: CompletedProjectFixture[]): DatasetSeparation {
  const n = corpus.length;
  const byCategory = countByCategory(corpus).map((row) => ({
    ...row,
    evidenceEligible: isMarketAccuracyEvidenceCategory(row.category),
    purpose: DATASET_CATEGORY_PURPOSE[row.category],
  }));
  const marketEvidence = corpus.filter(isMarketAccuracyEvidence).length;
  const realHistorical = corpus.filter((f) => f.category === "real_historical").length;

  const count = (predicate: (f: CompletedProjectFixture) => boolean): number =>
    corpus.filter(predicate).length;

  const contractCoverage: DatasetContractCoverage[] = [
    {
      field: "preExecutionContext",
      present: count((f) => Boolean(f.preExecutionContext)),
      n,
      note: "What was known BEFORE execution. Without it there is no way to tell a forecast from hindsight, because nothing separates an input that existed at forecast time from one that did not.",
    },
    {
      field: "aiEnvironment",
      present: count((f) => Boolean(f.aiEnvironment)),
      n,
      note: "The company's approved tools, models, providers, policies and concurrency limits, by reference. No editable surface exists for this in the product today (`aiCostProfile` appears in zero client files).",
    },
    {
      field: "backlog",
      present: count((f) => Boolean(f.backlog)),
      n,
      note: "Item count and complexity mix. Item count is the ONE scale axis a mis-scaled effort estimate cannot move, and it is the input `tokens_per_work_item` is keyed on.",
    },
    {
      field: "repositorySignals",
      present: count((f) => Boolean(f.repositorySignals)),
      n,
      note: "The codebase the agents read. Per-loop cached context is the largest single term in the forecast and is a CONSTANT; no signal in this system varies it. Every value carried here is authored, never scanned.",
    },
    {
      field: "actual.tokensByType",
      present: count((f) => Boolean(f.actual.tokensByType)),
      n,
      note: "Tokens split the way an invoice splits them. Needed to check the estimator's category PARTITION against reality rather than against itself.",
    },
    {
      field: "actual.tokensByModel",
      present: count((f) => Boolean(f.actual.tokensByModel?.length)),
      n,
      note: "Tokens by model. Layer 1 hard-codes `modelMix: [{ modelId, share: 1 }]`, so any record with more than one model is UN-FORECASTABLE as delivered — the estimate prices all tokens at one rate.",
    },
    {
      field: "actual.internalComputeUsd",
      present: count(
        (f) => f.actual.internalComputeUsd !== undefined && f.actual.internalComputeUsd !== null,
      ),
      n,
      note: "Self-hosted or committed-capacity compute. Layer 2 forecasts it from `agentHours x rate`; without the actual, that term is never checked.",
    },
    {
      field: "actual.durationWeeksActual",
      present: count(
        (f) => f.actual.durationWeeksActual !== undefined && f.actual.durationWeeksActual !== null,
      ),
      n,
      note: "Elapsed duration as delivered. Duration is one of the standard's independent top-down scale methods and is not currently used as one.",
    },
    {
      field: "actual.toolUsage",
      present: count((f) => Boolean(f.actual.toolUsage)),
      n,
      note: "Tool and test-output ingestion. It is a disjoint billed category worth ~18% of the forecast, and nothing measures it.",
    },
    {
      field: "actual.reviewHours",
      present: count((f) => f.actual.reviewHours !== undefined && f.actual.reviewHours !== null),
      n,
      note: "Human review hours. The standard requires human review cost in Layer 2's output; the corpus can only check it where the actual exists.",
    },
    {
      field: "actual.reworkHours",
      present: count((f) => f.actual.reworkHours !== undefined && f.actual.reworkHours !== null),
      n,
      note: "Human rework hours after AI output was accepted. Distinct from review: it is the cost of output that looked right.",
    },
    {
      field: "actual.scopeChanges",
      present: count((f) => Boolean(f.actual.scopeChanges?.length)),
      n,
      note: "Scope that moved after the forecast. A forecast may not be judged against a project whose scope changed without the change being visible — this field makes it visible; it does not excuse the error.",
    },
    {
      field: "actual.dataProvenance",
      present: count((f) => Boolean(f.actual.dataProvenance)),
      n,
      note: "Machine-gateable provenance (method, capture, completeness, caveats) alongside the provenance SENTENCE, which every record carries and the report always prints.",
    },
  ];

  const statements = [
    `Four dataset categories are declared and enforced by the suite, not by convention: ${byCategory
      .map((c) => `\`${c.category}\` x ${c.count}`)
      .join(", ")}.`,
    realHistorical === 0
      ? "REAL HISTORICAL RECORDS: ZERO. This repository contains no company telemetry, so no fixture may be counted as evidence about real-world forecast accuracy. The suite asserts this count is zero rather than leaving it to a reader to check."
      : `${realHistorical} record(s) are labeled \`real_historical\`; ${marketEvidence} of them also carry a recorded outcome origin and are therefore evidence-eligible.`,
    "Categories do NOT replace `actual.origin`. Origin says where a number came from and is the only field the metric code branches on; category says what the number may be used for. A `real_historical` label on an authored outcome is a labelling mistake, and `isMarketAccuracyEvidence` requires both axes to agree before anything counts as evidence.",
    "Hold-out records are excluded from the reference corpus on BOTH axes: `category = holdout_evaluation` and `holdout = true` are asserted equivalent, so setting one and forgetting the other fails the suite instead of silently leaking a hold-out outcome into company-history evidence.",
  ];

  return {
    byCategory,
    marketAccuracyEvidence: marketEvidence,
    realHistorical,
    contractCoverage,
    statements,
  };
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
      "token scale",
      "Are LARGE projects forecast worse than small ones? Bucketed on the RECORDED total, which the forecast cannot move.",
      (e) => e.tokenScale,
      corpusHasRecordedOutcomes,
      TOKEN_SCALE_BUCKETS,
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
    "The corpus scores the BARE forecast — the one a workspace with no qualifying recorded outcomes and no connected repository receives, which is every workspace today. `scenario.ts` does supply `calibration`, `evidence` and `repositorySignals` to Layer 1 when a workspace has them; what is missing is the data, not the wiring. The company-history readings in this report come from evidence the framework assembles leave-one-out, to show the mechanism working on a corpus that has enough peers.",
    "Repository scale is unmeasurable from any input this system has. It is the largest single term in the forecast and no fixture can validate it.",
    "Per-request usage is not recorded anywhere, so the cache-read-under-retry convention (worth about 27% of the token total) cannot be settled by this corpus.",
    `Token-scale coverage: the corpus spans ${Math.round(Math.min(...evaluations.map((e) => e.actualTotalTokens)) / 1e6)}M to ${Math.round(Math.max(...evaluations.map((e) => e.actualTotalTokens)) / 1e6)}M recorded tokens. Bands with no fixture are reported as absent, and nothing is claimed about them — an untested order of magnitude is not a passing one.`,
    "Model mix is not forecastable: Layer 1 hard-codes a single-model mix, so a completed project that ran two models (the fixture contract can now record one) is priced entirely at one rate. Per-model error figures in this report are confounded with company, project type and provider at this sample size and cannot be attributed to a model.",
    "MdAPE and WAPE are reported side by side precisely because either alone can be quoted misleadingly. Neither is a headline claim, and both are suppressed as headlines while the corpus is synthetic.",
    "Error-source attribution says which LINK of the chain moved, not whether the link's value is right in the world. On an authored corpus it identifies which quantity the fixture author chose to move, and every sentence it produces says so in its own words rather than relying on the banner above.",
    "Two links of the chain — total delivered engineering effort and the AI-addressable share — have no recorded actual anywhere in the completed-project contract. Only their product is recorded, so a scope error and a share error cannot be told apart, and neither is inferred from the total.",
    "Project classification and phase decomposition have no recorded outcome at all: nothing records the operating regime the agents actually ran in, the repository the agents actually read, or the phases the project actually ran. The complexity band is compared against a DECLARED backlog, which checks internal consistency and is not an accuracy reading.",
  ];

  const largeProjectGuard = buildLargeProjectGuard(evaluations, overall);
  const datasetSeparation = buildDatasetSeparation(corpus);
  const defectDetectability = buildDefectDetectability(corpus, evaluations);
  const errorAttribution = buildAttributionSummary(
    evaluations.map((e) => e.attribution),
    MIN_SAMPLES_FOR_HEADLINE,
  );

  const arithmeticReconciliation = {
    passed: reconciled,
    n: evaluations.length,
    statement: `QUESTION A (multiplication): ${reconciled} of ${evaluations.length} forecasts have token categories and prices that sum exactly to the reported totals. This says nothing about whether the token volume itself is right.`,
  };

  const scaleRan = evaluations.reduce((sum, e) => sum + e.scale.passed + e.scale.failed, 0);
  const scaleUnavailable = evaluations.reduce((sum, e) => sum + e.scale.unavailable, 0);

  /**
   * How many DISTINCT forecast-band widths the corpus produced.
   *
   * Reported because the answer is the finding. If every project — regardless
   * of size, company, shape or strategy — receives the same relative
   * uncertainty, the band is a property of the benchmark constants and
   * carries no information about the project it is attached to. A reader who
   * sees a low-high range naturally assumes the opposite.
   */
  const tokenBandRatios = [
    ...new Set(
      evaluations
        .map((e) => e.errors.tokens.range)
        .filter((r): r is Triplet => r !== null)
        .filter((r) => r.optimistic > 0)
        .map(
          (r) =>
            Math.round(
              (Math.max(r.optimistic, r.pessimistic) / Math.min(r.optimistic, r.pessimistic)) *
                10_000,
            ) / 10_000,
        ),
    ),
  ].sort((a, b) => a - b);
  const bandWidthStatement =
    tokenBandRatios.length === 0
      ? "No fixture carries a token forecast range, so band width cannot be read."
      : tokenBandRatios.length === 1
        ? `The token forecast band is ${tokenBandRatios[0].toFixed(2)}x wide (high/low) on ALL ${evaluations.length} fixtures — one distinct value across every company, project type, execution strategy and size in the corpus. The band's width is therefore a function of the benchmark triplets alone and carries NO information about the project it is attached to, while looking to a reader exactly like project-specific uncertainty. Coverage cannot be improved by knowing more about a project; it can only be improved by widening a constant.`
        : `The token forecast band takes ${tokenBandRatios.length} distinct widths across ${evaluations.length} fixtures (${tokenBandRatios.map((r) => `${r.toFixed(2)}x`).join(", ")}). Band width varies, but check what it varies WITH before reading it as project-specific uncertainty.`;

  /**
   * THE FIVE READINGS, KEPT APART.
   *
   * Each answers a different question with a different kind of evidence, and
   * none of them is a component of a total. Summing them would produce a
   * score in which a perfect multiplication check offsets the complete
   * absence of a backtest, which is precisely the confusion the standard's
   * section 0 exists to forbid.
   */
  const sections: ReportSection[] = [
    {
      index: 1,
      key: "arithmetic_correctness",
      title: "Arithmetic correctness",
      question:
        "Do the five token categories and their rates sum exactly to the totals the product displays?",
      neverSummedBecause:
        "A multiplication that reconciles is a property of the calculator, not of the forecast. It can be perfect on a number that is wrong by three orders of magnitude.",
      statements: [
        arithmeticReconciliation.statement,
        `Reconciled: ${reconciled} of ${evaluations.length}.`,
      ],
    },
    {
      index: 2,
      key: "structural_validation_coverage",
      title: "Structural validation coverage",
      question:
        "How many independent scale methods could actually RUN, and what did they say? Coverage of the checks — not a pass rate to be celebrated.",
      neverSummedBecause:
        "`unavailable` is a first-class outcome here. Folding a check that could not run into a pass rate would convert missing data into evidence.",
      statements: [
        `Across ${evaluations.length} fixtures and ${evaluations.length > 0 ? evaluations[0].scale.checks.length : 0} declared scale methods each, ${scaleRan} method-runs produced a verdict and ${scaleUnavailable} were UNAVAILABLE for want of data.`,
        `Checked against same-company recorded history: ${checkedAgainstHistory}. Benchmark-only (a benchmark checking a benchmark): ${benchmarkOnly}. Failed a scale check: ${scaleFailed}.`,
        `Reconciled but scale unvalidated: ${reconciledButScaleUnvalidated}. Passed every runnable scale check while materially mis-forecast: ${blindPasses}.`,
        "Coverage of a check is not accuracy of a forecast. A method that reports `unavailable` is printed as unavailable, not omitted, and never counted toward a pass rate.",
        // The detectability probes are the measured form of this reading. They
        // live in `defectDetectability` and are rendered in full below rather
        // than duplicated into this list.
        `Detectability was MEASURED, not asserted: ${defectDetectability.probes.length} known defect(s) were injected into \`${defectDetectability.baselineFixtureId}\` and Layer 3 re-run in TWO evidence worlds each. With measured company history ${defectDetectability.probes.filter((p) => p.detected).length} of ${defectDetectability.probes.length} were caught; with none, ${defectDetectability.probes.filter((p) => p.detectedWithoutCompanyEvidence).length} of ${defectDetectability.probes.length}. See "Which defects Layer 3 can actually catch".`,
      ],
    },
    {
      index: 3,
      key: "synthetic_performance",
      title: "Synthetic performance",
      question:
        "On the authored corpus, how far is the forecast from the authored outcome — by median, by token weight, by fold, and by band?",
      neverSummedBecause:
        "Every actual here was chosen by a fixture author. These figures describe the AUTHORING and the metric code; they are not a measurement of the estimator and may never be averaged with anything that is.",
      statements: [
        allSynthetic
          ? `All ${evaluations.length} outcomes are synthetic. Every figure in this reading measures the framework, and every headline claim derived from it is suppressed at every sample size.`
          : `${recordedCount} of ${evaluations.length} outcomes are recorded; the rest are synthetic. Read the origin column before quoting any figure in this reading.`,
        ...METRIC_FAMILIES.map((family) => {
          const s = overall[family];
          const fold = s.skew.foldError.value;
          return (
            `${METRIC_FAMILY_LABELS[family]} (N=${s.n}): MdAPE ${s.skew.mdape.value === null ? "withheld" : `${(s.skew.mdape.value * 100).toFixed(1)}%`}, ` +
            `WAPE ${s.skew.wape.value === null ? "withheld" : `${(s.skew.wape.value * 100).toFixed(1)}%`}, ` +
            `typical fold error ${fold === null ? "withheld" : `${fold.toFixed(2)}x`}, ` +
            `range coverage ${s.coverage.n === 0 ? "no range forecast" : `${s.coverage.inside} of ${s.coverage.n}`}.`
          );
        }),
        ...largeProjectGuard.statements,
        // WHICH LINK CARRIED IT. Placed inside reading 3 rather than as a
        // sixth reading on purpose: an attribution of error to intermediate
        // predictions is a DIAGNOSIS of this reading's numbers, and inherits
        // this reading's standing — on an authored corpus it describes which
        // link the author moved.
        ...errorAttribution.statements,
      ],
    },
    {
      index: 4,
      key: "historical_backtest_performance",
      title: "Historical backtest performance",
      question:
        "Against completed projects with RECORDED telemetry, how accurate were the forecasts?",
      neverSummedBecause:
        "This is the only reading that could ever support a claim about real-world accuracy, which is exactly why nothing else may be counted toward it.",
      statements:
        datasetSeparation.marketAccuracyEvidence === 0
          ? [
              "NO HISTORICAL BACKTEST EXISTS. There are zero `real_historical` records in this repository, so this reading is EMPTY — not zero, not passing, not pending: empty.",
              "Nothing in readings 1-3 substitutes for it. Arithmetic that reconciles, scale checks that ran, and small errors on authored fixtures are, in combination, still no evidence that any ARCHITECT AI-cost forecast has ever been close to a real bill.",
              `What would populate it: a completed analysis with recorded AI-usage actuals, added as a fixture with \`category: "real_historical"\` and a recorded \`actual.origin\`. At ${MIN_SAMPLES_FOR_HEADLINE} such records a headline is emitted; below that it stays withheld with the count in the reason.`,
              "Until then this section will keep saying exactly this, at any corpus size.",
            ]
          : [
              `${datasetSeparation.marketAccuracyEvidence} of ${evaluations.length} records are evidence-eligible (category \`real_historical\` AND a recorded origin).`,
              `Headline claims require ${MIN_SAMPLES_FOR_HEADLINE} recorded outcomes; coverage percentages require ${MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE}.`,
            ],
    },
    {
      index: 5,
      key: "unresolved_predictive_uncertainty",
      title: "Unresolved predictive uncertainty",
      question:
        "What does the system still not know, and what would it take to know it?",
      neverSummedBecause:
        "These are open questions, not results. A count of unresolved items cannot offset a measurement, and a measurement cannot close an unresolved item.",
      statements: [
        "The forecast is proportional to AI effort-hours with gain 1.0, and no RATIO-based scale check moves when that driver is wrong — burn per hour, cost per hour, bottom-up vs top-down and hours-proportionality all divide the error out.",
        ...defectDetectability.probes
          .filter((p) => !p.detectedWithoutCompanyEvidence)
          .map((p) => {
            const withRun = probeRun(p, "with_company_evidence");
            return (
              `UNDETECTABLE ON A WORKSPACE WITH NO RECORDED OUTCOMES — ${p.label} on \`${defectDetectability.baselineFixtureId}\` produced a ${(p.maxAbsError * 100).toFixed(0)}% error that no scale method rejects without measured company evidence` +
              (p.detected
                ? `. With ${MIN_SAMPLES_FOR_HEADLINE}+ outcomes carrying a measured tokens-per-item it becomes a ${withRun.validationStatus} estimate via ${withRun.caughtBy.map((m) => `\`${m}\``).join(", ")} — so the fix is the missing \`aiItems\` FIELD, not a new check.`
                : ". Nothing sees it in either evidence world.")
            );
          }),
        // Any run where the ledger and the headline disagree is an open
        // question about Layer 3. Both halves of this sentence come from the
        // SAME run, which is the whole reason ProbeRun exists.
        ...defectDetectability.probes.flatMap((p) =>
          p.runs
            .filter((r) => r.caughtBy.length > 0 && !r.publicationBlocked)
            .map(
              (r) =>
                `LEDGER DISAGREES WITH HEADLINE — ${p.label} (${r.world}): ${r.caughtBy.map((m) => `\`${m}\``).join(", ")} reported \`failed\` while THAT SAME estimate's overall status stayed \`${r.validationStatus}\` with codes ${formatFailureCodes(r.failureCodes)}. Whether a failing scale method should block publication is an open decision.`,
            ),
        ),
        `Forecast agent-hours have NO prediction interval, so the one quantity the whole forecast is proportional to has no coverage reading at all (N=${overall.agentHours.coverage.n} for coverage).`,
        bandWidthStatement,
        "Repository scale — the largest single term in the forecast — is unmeasurable from any input this system has. No fixture can close it.",
        "The cache-read-under-retry convention, worth about 27% of the token total, needs per-request usage records that neither the fixtures nor the product's actuals surface carry.",
        ...largeProjectGuard.byFamily
          .filter((f) => f.materialDivergence)
          .map((f) => `UNRESOLVED SCALE DEPENDENCE — ${f.statement}`),
        // Every link of the chain that no record can currently speak to. These
        // are open questions about the DATA, not results: each names the field
        // that would close it, and none of them is filled in by inference.
        ...errorAttribution.bySource
          .filter((row) => row.comparedOn === 0)
          .map(
            (row) =>
              `ERROR SOURCE NOT SEPARABLE — ${row.label}: ${row.comparedOn} of ${row.n} record(s) supply a comparison. ` +
              `${row.unavailableReasons.join(" ")} Until a record carries ${row.requiredFields.join(", ") || "an outcome field that does not yet exist"}, an error at this link is indistinguishable from an error at the link below it.`,
          ),
        `THE SPLIT ABOVE AI EFFORT-HOURS IS UNRESOLVED. Total delivered engineering effort times AI-addressable share equals the AI effort-hours the chain starts from; the PRODUCT is recorded and the SPLIT is not, so a scope error and a share error are the same number in this report. Inferring one from the plan's own forecast total would make the term a restatement of the forecast and is refused.`,
      ],
    },
  ];

  return {
    fixturesVersion,
    corpus: {
      total: corpus.length,
      reference: corpus.filter((f) => !f.holdout).length,
      holdout: corpus.filter((f) => f.holdout).length,
      scored: evaluations.length,
      byOrigin,
      byCategory: countByCategory(corpus),
      allSynthetic,
      originStatement,
    },
    sections,
    datasetSeparation,
    evaluations,
    overall,
    grouped,
    arithmeticReconciliation,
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
    errorAttribution,
    largeProjectGuard,
    defectDetectability,
    benchmarkLedger: buildBenchmarkLedger(corpus, evaluations),
    limitations,
  };
}
