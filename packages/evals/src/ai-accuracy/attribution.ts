/**
 * ERROR-SOURCE ATTRIBUTION — which link in the forecast chain carried the error.
 *
 * Pure and deterministic: no clock, no randomness, no I/O. Every function here
 * is a fold over one fixture's recorded outcome and one estimate, and returns
 * the same value for the same input on every machine.
 *
 * ---------------------------------------------------------------------------
 * THE PROBLEM THIS EXISTS TO FIX
 * ---------------------------------------------------------------------------
 *
 * The rest of this framework reports one error number per metric family. When
 * a forecast is wrong, one number cannot say WHY: a token total that is 2x too
 * high because the agent-hours were doubled and a token total that is 2x too
 * high because the per-loop context was doubled are the same 100% error and
 * two completely different defects, with two completely different fixes.
 *
 * So EIGHT quantities are evaluated separately, at the level where each is
 * predicted:
 *
 *   1. project classification            (operating strategy, complexity band,
 *                                         repository scale class)
 *   2. phase and task decomposition      (phase count, AI item count)
 *   3. engineering-effort prediction     (AI-assigned human-equivalent hours)
 *   4. AI-addressable-share prediction   (share of plan effort assigned to AI)
 *   5. active-agent-hour prediction      (billed agent operating hours)
 *   6. token-burn-per-agent-hour         (tokens / agent-hour)
 *   7. final token prediction
 *   8. final cost prediction
 *
 * ---------------------------------------------------------------------------
 * WHY LOG SPACE, AND WHY THAT IS NOT A STYLE CHOICE
 * ---------------------------------------------------------------------------
 *
 * The forecast is a PRODUCT, not a sum:
 *
 *     tokens = aiEffortHours
 *            x (agentHours / aiEffortHours)      <- operating hours per effort-hour
 *            x (loops / agentHours)              <- loop rate
 *            x (tokens / loops)                  <- context per loop
 *
 *     cost   = tokens x (cost / tokens)          <- blended price per token
 *
 * Each bracket is a ratio the estimator predicts and the record can measure,
 * and the identity holds EXACTLY on both sides — predicted and recorded — by
 * construction, because each factor is defined as the quotient of two adjacent
 * levels.
 *
 * Take logs and a product becomes a sum:
 *
 *     ln(tokens_pred / tokens_actual) = SUM over factors of ln(f_pred / f_actual)
 *
 * That is an EXACT, ADDITIVE decomposition of the final error into one share
 * per factor. Nothing is regressed, nothing is fitted, no constant is chosen:
 * the shares are an algebraic identity, and the suite asserts the residual is
 * zero to floating-point tolerance. Percentage errors do not have this
 * property — +100% and -50% are the same multiplicative mistake and do not
 * cancel when added — which is exactly why the attribution is done in log
 * space and the report says so.
 *
 * ---------------------------------------------------------------------------
 * `unavailable` IS A RESULT, NOT A GAP TO FILL
 * ---------------------------------------------------------------------------
 *
 * Two links of the causal chain have no recorded actual anywhere in the
 * completed-project contract:
 *
 *     total delivered engineering effort  x  AI-addressable share  =  aiEffortHours
 *
 * Their PRODUCT is recorded (`actual.aiEffortHours`); the SPLIT is not. The
 * obvious move — infer the share from the product and the plan's own total —
 * is refused here. Inferring an intermediate actual from a total guarantees
 * the attribution sums to 100% while telling the reader nothing, because the
 * inferred term absorbs whatever the measured terms left over. Every such link
 * is reported `unavailable` with the exact field that would close it.
 *
 * ---------------------------------------------------------------------------
 * SYNTHETIC RECORDS
 * ---------------------------------------------------------------------------
 *
 * Every fixture in this repository is hand-authored. An attribution computed
 * on one measures the FIXTURE AUTHORING — which link the author chose to move
 * — and not the estimator. That label is attached to each statement as it is
 * generated (see `withAuthoringLabel`), not printed once in a banner, and the
 * records that may be counted in an accuracy CLAIM are selected by a filter
 * (`attributionEvidenceRecords`) rather than by a boolean somebody could
 * forget to check.
 */
import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  type AiCostResult,
  type AiUsageBenchmarks,
  type AiWorkload,
} from "@cba/core";

import {
  isMarketAccuracyEvidence,
  isSyntheticOrigin,
  type CompletedProjectFixture,
} from "./fixtures";

// ---------------------------------------------------------------------------
// The eight quantities
// ---------------------------------------------------------------------------

export const ERROR_SOURCES = [
  "project_classification",
  "phase_task_decomposition",
  "engineering_effort",
  "ai_addressable_share",
  "active_agent_hours",
  "token_burn_per_agent_hour",
  "final_tokens",
  "final_cost",
] as const;

export type ErrorSource = (typeof ERROR_SOURCES)[number];

export const ERROR_SOURCE_LABELS: Record<ErrorSource, string> = {
  project_classification: "1. Project classification",
  phase_task_decomposition: "2. Phase and task decomposition",
  engineering_effort: "3. Engineering effort (AI-assigned)",
  ai_addressable_share: "4. AI-addressable share",
  active_agent_hours: "5. Active agent operating hours",
  token_burn_per_agent_hour: "6. Token burn per agent-hour",
  final_tokens: "7. Final token total",
  final_cost: "8. Final provider cost",
};

export const ERROR_SOURCE_QUESTIONS: Record<ErrorSource, string> = {
  project_classification:
    "Did the estimator put this project in the right operating regime, complexity band and repository scale class?",
  phase_task_decomposition:
    "Did it break the work into the right number of phases and AI-executed items?",
  engineering_effort:
    "Were the human-equivalent effort-hours of the AI-assigned work right?",
  ai_addressable_share: "Was the fraction of the plan handed to AI right?",
  active_agent_hours: "Were the billed agent operating hours right?",
  token_burn_per_agent_hour: "Were the tokens consumed per operating hour right?",
  final_tokens: "Was the token total right?",
  final_cost: "Was the money right — the token total priced at this model's rate card?",
};

// ---------------------------------------------------------------------------
// The multiplicative chain
// ---------------------------------------------------------------------------

/**
 * The factors whose logs sum EXACTLY to the final error. Ordered from the top
 * of the chain (scope) to the bottom (price), so the rendered attribution
 * reads in the direction the forecast is computed.
 */
export const CHAIN_FACTORS = [
  "ai_effort_hours",
  "agent_hours_per_effort_hour",
  "loops_per_agent_hour",
  "tokens_per_loop",
  "usd_per_token",
] as const;

export type ChainFactor = (typeof CHAIN_FACTORS)[number];

export const CHAIN_FACTOR_LABELS: Record<ChainFactor, string> = {
  ai_effort_hours: "AI-assigned effort-hours",
  agent_hours_per_effort_hour: "operating hours per effort-hour",
  loops_per_agent_hour: "loops per agent-hour",
  tokens_per_loop: "tokens per loop",
  usd_per_token: "USD per token",
};

/** Which of the eight quantities each factor is the MECHANISM of. */
export const CHAIN_FACTOR_SOURCE: Record<ChainFactor, ErrorSource> = {
  ai_effort_hours: "engineering_effort",
  agent_hours_per_effort_hour: "active_agent_hours",
  loops_per_agent_hour: "token_burn_per_agent_hour",
  tokens_per_loop: "token_burn_per_agent_hour",
  usd_per_token: "final_cost",
};

/** Factors whose product is the token total, in chain order. */
export const TOKEN_CHAIN: readonly ChainFactor[] = [
  "ai_effort_hours",
  "agent_hours_per_effort_hour",
  "loops_per_agent_hour",
  "tokens_per_loop",
];

/** Factors whose product is the provider cost, in chain order. */
export const COST_CHAIN: readonly ChainFactor[] = [...TOKEN_CHAIN, "usd_per_token"];

export type ChainTerminal = "tokens" | "cost";

/**
 * Tolerance on the log-space residual before the chain is reported as NOT
 * closing. This is a FLOATING-POINT tolerance and nothing else: the identity
 * is exact in real arithmetic, so the only thing it absorbs is the last few
 * bits of a double. It is deliberately not a "close enough" band — a residual
 * larger than this is reported as an unexplained remainder, never rounded away.
 */
export const CHAIN_CLOSURE_TOLERANCE = 1e-5;

/** Decimal places log-space quantities are stored at. */
const LOG_DECIMALS = 6;

/**
 * The clause every statement derived from an authored outcome carries, in the
 * same sentence as its numbers. Not a banner: a banner is three sections away
 * by the time a reader reaches a number, and a number that has travelled out
 * of this report into a slide has left the banner behind entirely.
 */
export const FIXTURE_AUTHORING_LABEL =
  "MEASURES FIXTURE AUTHORING, NOT THE ESTIMATOR — at least one outcome behind this sentence was chosen by a fixture author rather than measured";

/**
 * @param drawsOnAuthoredOutcome true when ANY outcome behind the sentence was
 * authored. Deliberately "any", not "all": a rollup over a mixed corpus is
 * still contaminated by one authored record, and a label that only appears
 * when every record is authored would switch itself off at exactly the moment
 * the mixture becomes hard to see.
 */
export function withAuthoringLabel(sentence: string, drawsOnAuthoredOutcome: boolean): string {
  return drawsOnAuthoredOutcome ? `${sentence} [${FIXTURE_AUTHORING_LABEL}.]` : sentence;
}

// ---------------------------------------------------------------------------
// Readings
// ---------------------------------------------------------------------------

/**
 * How a level's "actual" side came to exist. The three are NOT interchangeable
 * and the report never merges them.
 */
export type ComparisonStatus =
  /** A recorded outcome field supplied the actual. */
  | "measured"
  /**
   * The comparison is against an INPUT that existed at forecast time (a
   * declared backlog, a template choice), not against an outcome. It checks
   * internal consistency — did the estimator's derivation reproduce what it
   * was told — and can never be an accuracy reading.
   */
  | "compared_against_input"
  /** No actual exists. Never inferred from a total. */
  | "unavailable";

/** One comparable component of a level that has more than one. */
export interface ComparisonPart {
  part: string;
  predicted: number | string | null;
  actual: number | string | null;
  agrees: boolean | null;
  status: ComparisonStatus;
  /** What the actual side IS, in one clause. Printed, not stored. */
  basis: string;
  /** Fields a record would have to carry for this to become `measured`. */
  requiredFields: string[];
}

export interface LevelReading {
  source: ErrorSource;
  label: string;
  question: string;
  status: ComparisonStatus;
  predicted: number | null;
  actual: number | null;
  /** ln(predicted / actual). Null unless both sides are positive numbers. */
  logRatio: number | null;
  /** (predicted - actual) / actual. Null on the same condition. */
  signedError: number | null;
  /** exp(|logRatio|) — "wrong by a factor of". */
  fold: number | null;
  /** What the actual side IS. Always rendered next to the number. */
  basis: string;
  /** Non-null when the comparison is trivially satisfied by how the record was authored. */
  authoringCaveat: string | null;
  /** Non-null exactly when `status` is `unavailable`. */
  unavailableReason: string | null;
  requiredFields: string[];
  /** Sub-comparisons, for levels that have more than one (classification, decomposition). */
  parts: ComparisonPart[];
}

export interface FactorReading {
  factor: ChainFactor;
  label: string;
  /** Which of the eight quantities this factor is the mechanism of. */
  source: ErrorSource;
  predicted: number | null;
  actual: number | null;
  logRatio: number | null;
  fold: number | null;
  direction: "high" | "low" | "exact" | null;
  /**
   * |logRatio| as a fraction of the summed |logRatio| of the MEASURED factors.
   * A magnitude share: bounded [0,1], and it does not pretend the unavailable
   * factors contributed nothing — `unexplainedFactors` says which are missing.
   */
  shareOfExplainedMagnitude: number | null;
  /**
   * logRatio / total logRatio. The SIGNED share: exact, and deliberately not
   * clamped — a factor that pushed the opposite way reads negative, and one
   * that over-explains a partially-cancelled total reads above 1. Null when
   * the total is zero.
   */
  signedShareOfTotal: number | null;
  status: ComparisonStatus;
  unavailableReason: string | null;
  requiredFields: string[];
  /**
   * Links BELOW this factor that would refine it but have no recorded actual.
   * Present on `ai_effort_hours`, whose two sub-links (total delivered effort
   * and AI-addressable share) multiply to it and are individually unrecorded.
   */
  unresolvedSplit: ComparisonPart[];
}

export interface ChainAttribution {
  terminal: ChainTerminal;
  label: string;
  predicted: number;
  actual: number;
  totalLogRatio: number;
  fold: number;
  direction: "high" | "low" | "exact";
  factors: FactorReading[];
  /** Sum of the measured factors' log-ratios. */
  explainedLogRatio: number;
  /** totalLogRatio - explainedLogRatio. Zero when every factor is measured. */
  residualLogRatio: number;
  /** Every factor measured AND |residual| within floating-point tolerance. */
  closes: boolean;
  unexplainedFactors: ChainFactor[];
  /** The measured factor with the largest |logRatio|. Null when none is measured. */
  dominant: { factor: ChainFactor; label: string; share: number } | null;
  /** True when the terminal itself is wrong by more than the framework's material threshold. */
  materiallyWrong: boolean;
}

// ---------------------------------------------------------------------------
// Sub-diagnostics under `tokens_per_loop`
// ---------------------------------------------------------------------------

export const PER_LOOP_COMPONENTS = [
  "repository_context",
  "uncached_input",
  "tool_context",
  "output",
] as const;

export type PerLoopComponent = (typeof PER_LOOP_COMPONENTS)[number];

export const PER_LOOP_COMPONENT_LABELS: Record<PerLoopComponent, string> = {
  repository_context: "repository context (cached read + cache write)",
  uncached_input: "uncached input",
  tool_context: "tool and test output",
  output: "model output",
};

export interface PerLoopComponentReading {
  component: PerLoopComponent;
  label: string;
  predictedPerLoop: number;
  actualPerLoop: number | null;
  logRatio: number | null;
  fold: number | null;
  direction: "high" | "low" | "exact" | null;
  /** predicted - actual, in tokens per loop. Signed, linear space. */
  deltaPerLoop: number | null;
  /**
   * |delta| as a share of the summed |delta| over comparable components.
   *
   * LINEAR space, deliberately: tokens-per-loop is a SUM of categories, and a
   * log decomposition is additive over PRODUCTS, not sums. Mixing the two
   * would produce shares that do not add up to anything.
   */
  shareOfPerLoopDiscrepancy: number | null;
  status: ComparisonStatus;
  unavailableReason: string | null;
  requiredFields: string[];
}

/**
 * The retry term, isolated by counterfactual rather than by assertion.
 *
 * The estimator applies `retryDebugMultiplier x reviewIterationMultiplier` to
 * the NON-cached per-loop components only, so retry volume is not a factor of
 * tokens-per-loop and cannot be divided out of it. What CAN be done exactly is
 * to recompose tokens-per-loop with the RECORDED retry factor substituted for
 * the modeled one, holding every other term fixed, and read off the difference.
 * That is the retry term's contribution to the tokens-per-loop error under the
 * estimator's own composition rule — an exact counterfactual, not a fit.
 *
 * The recorded retry factor is `1 + retriesObserved / loops`, which is core's
 * own definition (`AiCalibrationFromOutcomes.retryFactor`, "the shape of the
 * estimator's retryDebugMultiplier"), not an interpretation invented here.
 *
 * `reviewIterationMultiplier` has NO recorded counterpart in the contract, so
 * the counterfactual holds it at its modeled value. The retry term is the only
 * half of the iteration multiplier a completed-project record can speak to,
 * and the statement says so.
 */
export interface RetryCounterfactual {
  status: ComparisonStatus;
  predictedRetryFactor: number;
  recordedRetryFactor: number | null;
  modeledReviewMultiplier: number;
  predictedTokensPerLoop: number;
  /** Tokens per loop recomposed with the recorded retry factor. */
  counterfactualTokensPerLoop: number | null;
  /** ln(predicted / counterfactual): the retry term's own contribution. */
  logRatioContribution: number | null;
  /** Contribution as a signed share of the whole token error. */
  signedShareOfTokenError: number | null;
  /** Strictly more than half the token error, same direction. */
  majorityOfTokenError: boolean;
  /**
   * Does recomposing per-loop tokens from the estimate's OWN resolved
   * components reproduce the estimate? When it does not, every number above is
   * withheld rather than reported against a composition rule that has drifted.
   */
  recompositionCheck: {
    recomposed: number;
    reference: number;
    relativeDifference: number;
    reproduces: boolean;
  };
  unavailableReason: string | null;
  requiredFields: string[];
}

export interface PerLoopDiagnostic {
  predictedTokensPerLoop: number;
  actualTokensPerLoop: number | null;
  components: PerLoopComponentReading[];
  retry: RetryCounterfactual;
  comparableComponents: number;
}

// ---------------------------------------------------------------------------
// Per-fixture attribution
// ---------------------------------------------------------------------------

export interface FixtureAttribution {
  fixtureId: string;
  /** The record's outcome was authored, not measured. Carried on every reading. */
  syntheticAuthoring: boolean;
  /** Whether any figure here may be counted in an accuracy claim. False when authored. */
  evidenceEligible: boolean;
  /** What this record's attribution measures, in one noun phrase. Rendered per row. */
  standing: string;
  levels: LevelReading[];
  chains: ChainAttribution[];
  perLoop: PerLoopDiagnostic;
  /** Sentences DERIVED from the numbers above — never selected from a phrase list. */
  statements: string[];
}

export interface AttributionOptions {
  /**
   * |ln(pred/actual)| above which a terminal counts as materially wrong.
   * Supplied by the caller so this module does not own a second copy of the
   * framework's material-error threshold — the same discipline skew-metrics.ts
   * applies to the sample gates.
   */
  materialLogRatio: number;
}

// ---------------------------------------------------------------------------
// Small deterministic numeric helpers
// ---------------------------------------------------------------------------

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function round4(value: number): number {
  return roundTo(value, 4);
}

function roundLog(value: number): number {
  return roundTo(value, LOG_DECIMALS);
}

function positive(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function logRatioOf(predicted: number | null, actual: number | null): number | null {
  if (!positive(predicted) || !positive(actual)) return null;
  return roundLog(Math.log(predicted / actual));
}

function foldOf(logRatio: number | null): number | null {
  return logRatio === null ? null : round4(Math.exp(Math.abs(logRatio)));
}

function directionOf(logRatio: number | null): "high" | "low" | "exact" | null {
  if (logRatio === null) return null;
  if (logRatio > 0) return "high";
  if (logRatio < 0) return "low";
  return "exact";
}

/** "HIGH by 1.42x" / "LOW by 1.42x" / "exact". Never a bare signed percentage. */
function describeRatio(logRatio: number | null): string {
  if (logRatio === null) return "unavailable";
  const fold = Math.exp(Math.abs(logRatio));
  if (logRatio === 0) return "exact";
  return `${logRatio > 0 ? "HIGH" : "LOW"} by ${fold.toFixed(2)}x`;
}

/**
 * A share as a percentage, to ONE decimal.
 *
 * Not decoration: two factors can hold 34.7% and 35.2% of the magnitude, and
 * at zero decimals both print "35%" while one of them is named as the link
 * that carried the error. The extra digit is what makes the named winner
 * checkable against the row it came from.
 */
function pctOf(share: number | null): string {
  return share === null ? "n/a" : `${(share * 100).toFixed(1)}%`;
}

/** Median over a non-empty array. Deterministic: a total order, always. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// ---------------------------------------------------------------------------
// Building one fixture's attribution
// ---------------------------------------------------------------------------

/** The dominant declared complexity of a backlog: most items wins, ties go to the more complex band. */
function dominantDeclaredComplexity(
  fixture: CompletedProjectFixture,
): "simple" | "medium" | "complex" | null {
  const mix = fixture.backlog?.complexityMix;
  if (!mix || mix.length === 0) return null;
  const order: Array<"simple" | "medium" | "complex"> = ["simple", "medium", "complex"];
  let best: "simple" | "medium" | "complex" | null = null;
  let bestItems = -1;
  for (const band of order) {
    const items = mix
      .filter((row) => row.complexity === band)
      .reduce((sum, row) => sum + row.items, 0);
    // `>=` walks simple -> complex, so a tie resolves to the MORE complex band:
    // an even split is not evidence that the work is easy.
    if (items > 0 && items >= bestItems) {
      best = band;
      bestItems = items;
    }
  }
  return best;
}

function buildClassificationLevel(
  fixture: CompletedProjectFixture,
  workload: AiWorkload,
): LevelReading {
  const bands = [...new Set(workload.phases.map((p) => p.complexityBand))].sort();
  const predictedBand = bands.length === 1 ? bands[0] : bands.join("+");
  const declaredBand = dominantDeclaredComplexity(fixture);

  const parts: ComparisonPart[] = [
    {
      part: "operating_strategy",
      predicted: workload.strategy,
      actual: null,
      agrees: null,
      status: "unavailable",
      basis:
        "No outcome field records how the agents were actually operated (sustained against scaled), so the template's operating intent is never checked.",
      requiredFields: ["actual.operatingStrategy"],
    },
    {
      part: "complexity_band",
      predicted: predictedBand,
      actual: declaredBand,
      agrees: declaredBand === null ? null : predictedBand === declaredBand,
      status: declaredBand === null ? "unavailable" : "compared_against_input",
      basis:
        declaredBand === null
          ? "This record carries no declared backlog complexity mix, so the estimator's complexity proxy is compared against nothing."
          : "The dominant band of the backlog DECLARED at forecast time. An input, not an outcome: agreement means the estimator's reviewIntensity proxy reproduced what it was told, not that the work turned out that way.",
      requiredFields: declaredBand === null ? ["backlog.complexityMix"] : [],
    },
    {
      part: "repository_scale_class",
      predicted: workload.repository.scale,
      actual: null,
      agrees: null,
      status: "unavailable",
      basis: workload.repository.sizedTheContext
        ? "Repository metadata sized the per-loop context, but no outcome field records the codebase the agents actually read."
        : "The scored forecast is the bare one and receives no repository signals, so the class is `unknown` before any record is consulted. Nothing about repository classification is exercised.",
      requiredFields: ["repositorySignals (into the scored forecast)", "actual.repositoryScale"],
    },
  ];

  const compared = parts.filter((p) => p.status === "compared_against_input");
  const status: ComparisonStatus = compared.length > 0 ? "compared_against_input" : "unavailable";

  return {
    source: "project_classification",
    label: ERROR_SOURCE_LABELS.project_classification,
    question: ERROR_SOURCE_QUESTIONS.project_classification,
    status,
    predicted: null,
    actual: null,
    logRatio: null,
    signedError: null,
    fold: null,
    basis:
      "Classification is categorical, so it has no ratio and never enters the multiplicative attribution. It is reported as agreement or `unavailable`.",
    authoringCaveat: null,
    unavailableReason:
      status === "unavailable"
        ? "No recorded outcome states what the project turned out to be on any classification axis."
        : null,
    requiredFields: ["actual.operatingStrategy", "actual.repositoryScale"],
    parts,
  };
}

function buildDecompositionLevel(
  fixture: CompletedProjectFixture,
  workload: AiWorkload,
): LevelReading {
  const predictedItems = workload.aiItemCount;
  const actualItems = fixture.actual.aiItems;
  const itemsComparable = positive(predictedItems) && positive(actualItems);
  const logRatio = itemsComparable ? logRatioOf(predictedItems, actualItems) : null;

  const parts: ComparisonPart[] = [
    {
      part: "ai_item_count",
      predicted: predictedItems,
      actual: positive(actualItems) ? actualItems : null,
      agrees: itemsComparable ? predictedItems === actualItems : null,
      status: itemsComparable ? "measured" : "unavailable",
      basis: itemsComparable
        ? "`actual.aiItems` — the AI-assigned work items the recorded usage covered."
        : "This record does not carry `actual.aiItems`.",
      requiredFields: itemsComparable ? [] : ["actual.aiItems"],
    },
    {
      part: "phase_count",
      predicted: workload.phases.length,
      actual: null,
      agrees: null,
      status: "unavailable",
      basis:
        "No outcome field records the phases the project actually ran in. This corpus additionally supplies no phase bands to the estimator, so the forecast emits a single default band and there is nothing to score even in principle.",
      requiredFields: ["actual.phases", "plan phase bands on the fixture"],
    },
  ];

  return {
    source: "phase_task_decomposition",
    label: ERROR_SOURCE_LABELS.phase_task_decomposition,
    question: ERROR_SOURCE_QUESTIONS.phase_task_decomposition,
    status: itemsComparable ? "measured" : "unavailable",
    predicted: predictedItems,
    actual: positive(actualItems) ? actualItems : null,
    logRatio,
    signedError:
      itemsComparable && positive(actualItems)
        ? round4((predictedItems - actualItems) / actualItems)
        : null,
    fold: foldOf(logRatio),
    basis:
      "AI-executed item count, predicted against `actual.aiItems`. Off the multiplicative token chain — tokens are driven by effort and burn, not by item count — so it is reported as its own reading and never folded into the attribution shares.",
    authoringCaveat:
      itemsComparable && predictedItems === actualItems
        ? "Predicted and recorded item counts are IDENTICAL on this record because the fixture author set the recorded item count from the same packet list the estimator counts. This comparison cannot distinguish a correct decomposition from a copied one."
        : null,
    unavailableReason: itemsComparable ? null : "`actual.aiItems` is not recorded on this record.",
    requiredFields: ["actual.aiItems", "actual.phases"],
    parts,
  };
}

function buildAiShareLevel(workload: AiWorkload): LevelReading {
  return {
    source: "ai_addressable_share",
    label: ERROR_SOURCE_LABELS.ai_addressable_share,
    question: ERROR_SOURCE_QUESTIONS.ai_addressable_share,
    status: "unavailable",
    predicted: round4(workload.aiEffortShare),
    actual: null,
    logRatio: null,
    signedError: null,
    fold: null,
    basis:
      "Predicted share of total plan effort assigned to AI. The recorded counterpart needs total DELIVERED engineering effort, which no field carries.",
    authoringCaveat: null,
    unavailableReason:
      "No recorded actual. `actual.aiEffortHours` records the numerator only; the denominator — total delivered engineering effort — is absent. It is NOT inferred from the plan's own total, because dividing a recorded numerator by a forecast denominator produces a ratio that moves with the forecast and would then be scored against it. `actual.reviewHours` and `actual.reworkHours` are human hours of a different kind (checking and repairing AI output, not delivering the plan) and substituting them would be the same mistake wearing a better field name.",
    requiredFields: ["actual.totalEffortHours (or actual.humanEffortHours alongside actual.aiEffortHours)"],
    parts: [],
  };
}

function ratioLevel(
  source: ErrorSource,
  predicted: number | null,
  actual: number | null,
  basis: string,
  requiredFields: string[],
  unavailableReason: string,
): LevelReading {
  const comparable = positive(predicted) && positive(actual);
  const logRatio = comparable ? logRatioOf(predicted, actual) : null;
  return {
    source,
    label: ERROR_SOURCE_LABELS[source],
    question: ERROR_SOURCE_QUESTIONS[source],
    status: comparable ? "measured" : "unavailable",
    predicted: predicted === null ? null : round4(predicted),
    actual: actual === null ? null : round4(actual),
    logRatio,
    signedError:
      comparable && positive(actual) ? round4(((predicted as number) - actual) / actual) : null,
    fold: foldOf(logRatio),
    basis,
    authoringCaveat: null,
    unavailableReason: comparable ? null : unavailableReason,
    requiredFields,
    parts: [],
  };
}

/**
 * The chain factors, predicted and recorded.
 *
 * Every ratio is defined as the quotient of two adjacent LEVELS on the same
 * side of the comparison, which is what makes the product identity exact on
 * both sides rather than approximately true.
 */
function buildFactors(
  fixture: CompletedProjectFixture,
  workload: AiWorkload,
  cost: AiCostResult,
): FactorReading[] {
  const a = fixture.actual;
  const predTokens = workload.totalTokens.expected;
  const predCost = cost.providerTotal.expected;

  const rows: Array<{
    factor: ChainFactor;
    predicted: number | null;
    actual: number | null;
    unavailableReason: string | null;
    requiredFields: string[];
    unresolvedSplit: ComparisonPart[];
  }> = [
    {
      factor: "ai_effort_hours",
      predicted: workload.aiEffortHours,
      actual: positive(a.aiEffortHours) ? a.aiEffortHours : null,
      unavailableReason: positive(a.aiEffortHours)
        ? null
        : "`actual.aiEffortHours` is not recorded on this record.",
      requiredFields: ["actual.aiEffortHours"],
      unresolvedSplit: [
        {
          part: "total_delivered_engineering_effort",
          predicted: round4(
            workload.aiEffortShare > 0 ? workload.aiEffortHours / workload.aiEffortShare : 0,
          ),
          actual: null,
          agrees: null,
          status: "unavailable",
          basis:
            "Total human-equivalent effort of the plan as delivered. Multiplied by the AI-addressable share it gives this factor; the product is recorded and the split is not.",
          requiredFields: ["actual.totalEffortHours"],
        },
        {
          part: "ai_addressable_share",
          predicted: round4(workload.aiEffortShare),
          actual: null,
          agrees: null,
          status: "unavailable",
          basis:
            "Share of that total handed to AI. Deliberately NOT inferred as `actual.aiEffortHours / forecast total`, which would make this term a restatement of the forecast.",
          requiredFields: ["actual.totalEffortHours"],
        },
      ],
    },
    {
      factor: "agent_hours_per_effort_hour",
      predicted: positive(workload.aiEffortHours)
        ? workload.agentHours / workload.aiEffortHours
        : null,
      actual:
        positive(a.agentHours) && positive(a.aiEffortHours) ? a.agentHours / a.aiEffortHours : null,
      unavailableReason:
        positive(a.agentHours) && positive(a.aiEffortHours)
          ? null
          : "Needs both `actual.agentHours` and `actual.aiEffortHours`.",
      requiredFields: ["actual.agentHours", "actual.aiEffortHours"],
      unresolvedSplit: [],
    },
    {
      factor: "loops_per_agent_hour",
      predicted: positive(workload.agentHours) ? workload.loops / workload.agentHours : null,
      actual: positive(a.loops) && positive(a.agentHours) ? a.loops / a.agentHours : null,
      unavailableReason:
        positive(a.loops) && positive(a.agentHours)
          ? null
          : "Needs both `actual.loops` and `actual.agentHours`.",
      requiredFields: ["actual.loops", "actual.agentHours"],
      unresolvedSplit: [],
    },
    {
      factor: "tokens_per_loop",
      predicted: positive(workload.loops) ? predTokens / workload.loops : null,
      actual: positive(a.totalTokens) && positive(a.loops) ? a.totalTokens / a.loops : null,
      unavailableReason:
        positive(a.totalTokens) && positive(a.loops)
          ? null
          : "Needs both `actual.totalTokens` and `actual.loops`.",
      requiredFields: ["actual.totalTokens", "actual.loops"],
      unresolvedSplit: [],
    },
    {
      factor: "usd_per_token",
      predicted: positive(predTokens) ? predCost / predTokens : null,
      actual:
        positive(a.providerSpendUsd) && positive(a.totalTokens)
          ? a.providerSpendUsd / a.totalTokens
          : null,
      unavailableReason:
        positive(a.providerSpendUsd) && positive(a.totalTokens)
          ? null
          : "Needs both `actual.providerSpendUsd` and `actual.totalTokens`.",
      requiredFields: ["actual.providerSpendUsd", "actual.totalTokens"],
      unresolvedSplit: [],
    },
  ];

  return rows.map((row) => {
    const logRatio = logRatioOf(row.predicted, row.actual);
    const measured = logRatio !== null;
    return {
      factor: row.factor,
      label: CHAIN_FACTOR_LABELS[row.factor],
      source: CHAIN_FACTOR_SOURCE[row.factor],
      predicted: row.predicted === null ? null : round4(row.predicted),
      actual: row.actual === null ? null : round4(row.actual),
      logRatio,
      fold: foldOf(logRatio),
      direction: directionOf(logRatio),
      shareOfExplainedMagnitude: null,
      signedShareOfTotal: null,
      status: measured ? ("measured" as const) : ("unavailable" as const),
      unavailableReason: measured ? null : row.unavailableReason,
      requiredFields: row.requiredFields,
      unresolvedSplit: row.unresolvedSplit,
    };
  });
}

function buildChain(
  terminal: ChainTerminal,
  predicted: number,
  actual: number,
  allFactors: FactorReading[],
  materialLogRatio: number,
): ChainAttribution {
  const wanted = terminal === "tokens" ? TOKEN_CHAIN : COST_CHAIN;
  const totalLogRatio = roundLog(Math.log(predicted / actual));

  const measuredMagnitude = wanted
    .map((f) => allFactors.find((row) => row.factor === f))
    .filter((row): row is FactorReading => row !== undefined && row.logRatio !== null)
    .reduce((sum, row) => sum + Math.abs(row.logRatio as number), 0);

  const factors: FactorReading[] = wanted.map((wantedFactor) => {
    const row = allFactors.find((candidate) => candidate.factor === wantedFactor) as FactorReading;
    const logRatio = row.logRatio;
    return {
      ...row,
      shareOfExplainedMagnitude:
        logRatio === null || measuredMagnitude === 0
          ? null
          : round4(Math.abs(logRatio) / measuredMagnitude),
      signedShareOfTotal:
        logRatio === null || totalLogRatio === 0 ? null : round4(logRatio / totalLogRatio),
    };
  });

  const explained = factors
    .filter((row) => row.logRatio !== null)
    .reduce((sum, row) => sum + (row.logRatio as number), 0);
  const residual = roundLog(totalLogRatio - explained);
  const unexplained = factors.filter((row) => row.logRatio === null).map((row) => row.factor);

  const ranked = factors
    .filter((row) => row.logRatio !== null)
    .sort((a, b) => {
      const byMagnitude = Math.abs(b.logRatio as number) - Math.abs(a.logRatio as number);
      // Total order, so two equal magnitudes cannot swap between runs.
      return byMagnitude !== 0 ? byMagnitude : a.factor < b.factor ? -1 : 1;
    });
  const top = ranked[0];

  return {
    terminal,
    label: terminal === "tokens" ? "Final token total" : "Final provider cost",
    predicted: round4(predicted),
    actual: round4(actual),
    totalLogRatio,
    fold: round4(Math.exp(Math.abs(totalLogRatio))),
    direction: directionOf(totalLogRatio) ?? "exact",
    factors,
    explainedLogRatio: roundLog(explained),
    residualLogRatio: residual,
    closes: unexplained.length === 0 && Math.abs(residual) <= CHAIN_CLOSURE_TOLERANCE,
    unexplainedFactors: unexplained,
    dominant:
      top === undefined
        ? null
        : {
            factor: top.factor,
            label: top.label,
            share: top.shareOfExplainedMagnitude ?? 0,
          },
    materiallyWrong: Math.abs(totalLogRatio) > materialLogRatio,
  };
}

function buildPerLoopDiagnostic(
  fixture: CompletedProjectFixture,
  workload: AiWorkload,
  tokenChain: ChainAttribution,
): PerLoopDiagnostic {
  const benchmarks: AiUsageBenchmarks = fixture.benchmarks ?? DEFAULT_AI_USAGE_BENCHMARKS;
  const per = workload.perLoopTokens;
  const iterations = workload.iterationMultiplier.expected;
  const a = fixture.actual;
  const loops = a.loops;
  const byType = a.tokensByType;

  const predictedTokensPerLoop = positive(workload.loops)
    ? workload.totalTokens.expected / workload.loops
    : 0;
  const actualTokensPerLoop =
    positive(a.totalTokens) && positive(loops) ? a.totalTokens / loops : null;

  // The estimator's own composition, restated from the estimate's RESOLVED
  // per-loop components: cached traffic is not re-run on a retry, everything
  // else is. Verified below rather than trusted.
  const predictedComponents: Record<PerLoopComponent, number> = {
    repository_context: per.cachedRead.expected + per.cacheWrite.expected,
    uncached_input: per.uncachedInput.expected * iterations,
    tool_context: per.tool.expected * iterations,
    output: per.output.expected * iterations,
  };
  const recomposed = PER_LOOP_COMPONENTS.reduce(
    (sum, component) => sum + predictedComponents[component],
    0,
  );
  const relativeDifference =
    predictedTokensPerLoop > 0
      ? Math.abs(recomposed - predictedTokensPerLoop) / predictedTokensPerLoop
      : 1;
  const reproduces = relativeDifference <= CHAIN_CLOSURE_TOLERANCE;

  const actualComponent = (component: PerLoopComponent): number | null => {
    if (!byType || !positive(loops)) return null;
    const value =
      component === "repository_context"
        ? byType.cachedRead === null ||
          byType.cachedRead === undefined ||
          byType.cacheWrite === null ||
          byType.cacheWrite === undefined
          ? null
          : byType.cachedRead + byType.cacheWrite
        : component === "uncached_input"
          ? (byType.uncachedInput ?? null)
          : component === "tool_context"
            ? (byType.tool ?? null)
            : (byType.output ?? null);
    return value === null || !Number.isFinite(value) ? null : value / loops;
  };

  const raw = PER_LOOP_COMPONENTS.map((component) => {
    const predictedPerLoop = predictedComponents[component];
    const actualPerLoop = actualComponent(component);
    const delta = actualPerLoop === null ? null : predictedPerLoop - actualPerLoop;
    return { component, predictedPerLoop, actualPerLoop, delta };
  });
  const absSum = raw.reduce((sum, row) => sum + (row.delta === null ? 0 : Math.abs(row.delta)), 0);

  const components: PerLoopComponentReading[] = raw.map((row) => {
    const logRatio = logRatioOf(row.predictedPerLoop, row.actualPerLoop);
    return {
      component: row.component,
      label: PER_LOOP_COMPONENT_LABELS[row.component],
      predictedPerLoop: round4(row.predictedPerLoop),
      actualPerLoop: row.actualPerLoop === null ? null : round4(row.actualPerLoop),
      logRatio,
      fold: foldOf(logRatio),
      direction: directionOf(logRatio),
      deltaPerLoop: row.delta === null ? null : round4(row.delta),
      shareOfPerLoopDiscrepancy:
        row.delta === null || absSum === 0 ? null : round4(Math.abs(row.delta) / absSum),
      status: row.actualPerLoop === null ? "unavailable" : "measured",
      unavailableReason:
        row.actualPerLoop === null
          ? "`actual.tokensByType` does not carry this category on this record, so the per-loop split cannot be checked against the invoice."
          : null,
      requiredFields: ["actual.tokensByType", "actual.loops"],
    };
  });

  const recordedRetryFactor =
    positive(loops) && typeof a.retriesObserved === "number" && a.retriesObserved >= 0
      ? 1 + a.retriesObserved / loops
      : null;
  const predictedRetryFactor = benchmarks.retryDebugMultiplier.expected;
  const reviewMultiplier = benchmarks.reviewIterationMultiplier.expected;

  const counterfactualTokensPerLoop =
    reproduces && recordedRetryFactor !== null
      ? predictedComponents.repository_context +
        ((predictedComponents.uncached_input +
          predictedComponents.tool_context +
          predictedComponents.output) /
          iterations) *
          (recordedRetryFactor * reviewMultiplier)
      : null;
  const retryContribution =
    counterfactualTokensPerLoop === null
      ? null
      : logRatioOf(predictedTokensPerLoop, counterfactualTokensPerLoop);
  const signedShare =
    retryContribution === null || tokenChain.totalLogRatio === 0
      ? null
      : round4(retryContribution / tokenChain.totalLogRatio);

  const retry: RetryCounterfactual = {
    status: retryContribution === null ? "unavailable" : "measured",
    predictedRetryFactor: round4(predictedRetryFactor),
    recordedRetryFactor: recordedRetryFactor === null ? null : round4(recordedRetryFactor),
    modeledReviewMultiplier: round4(reviewMultiplier),
    predictedTokensPerLoop: round4(predictedTokensPerLoop),
    counterfactualTokensPerLoop:
      counterfactualTokensPerLoop === null ? null : round4(counterfactualTokensPerLoop),
    logRatioContribution: retryContribution,
    signedShareOfTokenError: signedShare,
    majorityOfTokenError: signedShare !== null && signedShare > 0.5,
    recompositionCheck: {
      recomposed: round4(recomposed),
      reference: round4(predictedTokensPerLoop),
      relativeDifference: roundLog(relativeDifference),
      reproduces,
    },
    unavailableReason:
      retryContribution !== null
        ? null
        : !reproduces
          ? "The estimate's resolved per-loop components no longer recompose to its tokens-per-loop, so the counterfactual would be evaluated against a composition rule that has drifted from the estimator. Withheld rather than reported."
          : "Needs `actual.loops` and `actual.retriesObserved`.",
    requiredFields: ["actual.loops", "actual.retriesObserved"],
  };

  return {
    predictedTokensPerLoop: round4(predictedTokensPerLoop),
    actualTokensPerLoop: actualTokensPerLoop === null ? null : round4(actualTokensPerLoop),
    components,
    retry,
    comparableComponents: components.filter((c) => c.status === "measured").length,
  };
}

// ---------------------------------------------------------------------------
// Derived statements
// ---------------------------------------------------------------------------

/**
 * The sentences the report can quote, COMPUTED from the readings above.
 *
 * There is deliberately no list of candidate phrases to select from. Each
 * sentence is assembled from the numbers it describes — the direction from the
 * sign of a log-ratio, the magnitude from its exponential, the culprit from
 * whichever factor holds the largest share — so a corpus in which a different
 * link carried the error produces a different sentence without anything here
 * changing.
 */
function buildStatements(
  attribution: Omit<FixtureAttribution, "statements">,
  levels: LevelReading[],
  chains: ChainAttribution[],
  perLoop: PerLoopDiagnostic,
): string[] {
  const synthetic = attribution.syntheticAuthoring;
  const say = (sentence: string) => withAuthoringLabel(sentence, synthetic);
  const out: string[] = [];

  for (const chain of chains) {
    const named = chain.terminal === "tokens" ? "Final tokens" : "Final provider cost";
    if (chain.direction === "exact") {
      out.push(say(`${named} matched the recorded outcome exactly.`));
    } else {
      const parts = chain.factors
        .filter((f) => f.logRatio !== null)
        .sort((a, b) => {
          const byShare =
            (b.shareOfExplainedMagnitude ?? 0) - (a.shareOfExplainedMagnitude ?? 0);
          return byShare !== 0 ? byShare : a.factor < b.factor ? -1 : 1;
        });
      const clauses = parts.map(
        (f) => `${f.label} ${describeRatio(f.logRatio)} (${pctOf(f.shareOfExplainedMagnitude)})`,
      );
      const lead = chain.dominant
        ? `${named} ran ${chain.direction === "high" ? "HIGH" : "LOW"} by ${chain.fold.toFixed(2)}x, and the link that carried it is ${chain.dominant.label} at ${pctOf(chain.dominant.share)} of the log-space magnitude`
        : `${named} ran ${chain.direction === "high" ? "HIGH" : "LOW"} by ${chain.fold.toFixed(2)}x, and no link could be measured`;
      out.push(say(`${lead}. Contributions: ${clauses.join("; ")}.`));
    }

    if (chain.unexplainedFactors.length > 0) {
      out.push(
        say(
          `${named}: ${chain.unexplainedFactors.length} link(s) could not be measured — ${chain.unexplainedFactors.join(", ")}. Their contribution is NOT inferred from the remainder, so the shares above describe the measured links only.`,
        ),
      );
    } else {
      out.push(
        say(
          `${named}: the measured links close the total exactly (log-space residual ${chain.residualLogRatio.toFixed(6)}), so the shares are an algebraic accounting rather than an approximation.`,
        ),
      );
    }
  }

  // The hours-against-burn comparison, stated as a comparison rather than
  // against an invented "accurate" threshold.
  const hours = levels.find((l) => l.source === "active_agent_hours");
  const burn = levels.find((l) => l.source === "token_burn_per_agent_hour");
  const tokenChain = chains.find((c) => c.terminal === "tokens");
  if (
    hours !== undefined &&
    hours.logRatio !== null &&
    burn !== undefined &&
    burn.logRatio !== null &&
    tokenChain !== undefined
  ) {
    const hoursMagnitude = Math.abs(hours.logRatio);
    const burnMagnitude = Math.abs(burn.logRatio);
    const combined = hoursMagnitude + burnMagnitude;
    const hoursShare = combined === 0 ? null : round4(hoursMagnitude / combined);
    const carrier =
      combined === 0
        ? "neither — both were exact"
        : hoursMagnitude === burnMagnitude
          ? "neither — they contributed equally"
          : hoursMagnitude > burnMagnitude
            ? "agent operating hours"
            : "token burn per agent-hour";
    out.push(
      say(
        `Agent operating hours were ${describeRatio(hours.logRatio)} and token burn per agent-hour was ${describeRatio(burn.logRatio)}; of the two, ${carrier} carried the token error (hours hold ${pctOf(hoursShare)} of the combined magnitude).`,
      ),
    );
  }

  // Repository context and the other per-loop categories, where an invoice-shaped
  // split exists to check them against.
  const measuredComponents = perLoop.components.filter((c) => c.status === "measured");
  if (measuredComponents.length > 0) {
    const ranked = [...measuredComponents].sort((a, b) => {
      const byShare = (b.shareOfPerLoopDiscrepancy ?? 0) - (a.shareOfPerLoopDiscrepancy ?? 0);
      return byShare !== 0 ? byShare : a.component < b.component ? -1 : 1;
    });
    for (const component of ranked) {
      out.push(
        say(
          `Per-loop ${component.label} was ${describeRatio(component.logRatio)} against the recorded split (${component.predictedPerLoop.toLocaleString("en-US")} predicted against ${(component.actualPerLoop ?? 0).toLocaleString("en-US")} recorded tokens per loop), holding ${pctOf(component.shareOfPerLoopDiscrepancy)} of the per-loop discrepancy.`,
        ),
      );
    }
  } else {
    out.push(
      say(
        "Per-loop category split: UNAVAILABLE — this record carries no `actual.tokensByType`, so nothing can be said about repository context, tool ingestion or output volume individually.",
      ),
    );
  }

  // Retry volume, isolated by counterfactual.
  const retry = perLoop.retry;
  if (retry.status === "measured" && retry.logRatioContribution !== null) {
    const majority = retry.majorityOfTokenError
      ? "Retry volume caused the MAJORITY of the token error"
      : "Retry volume did not cause the majority of the token error";
    out.push(
      say(
        `${majority}: the modeled retry factor ${retry.predictedRetryFactor.toFixed(3)} against a recorded ${(retry.recordedRetryFactor ?? 0).toFixed(3)} moves tokens per loop ${describeRatio(retry.logRatioContribution)}, which is ${pctOf(retry.signedShareOfTokenError)} of the total token error. The review-iteration multiplier has no recorded counterpart and is held at its modeled value, so this isolates the retry half of the iteration term only.`,
      ),
    );
  } else {
    out.push(say(`Retry volume: UNAVAILABLE — ${retry.unavailableReason ?? "no reason recorded."}`));
  }

  // Every level with no actual, named with the field that would close it.
  const unavailableLevels = levels.filter((l) => l.status === "unavailable");
  if (unavailableLevels.length > 0) {
    out.push(
      say(
        `Levels with no recorded actual on this record: ${unavailableLevels
          .map((l) => `${l.label} (needs ${l.requiredFields.join(", ") || "an outcome field that does not exist"})`)
          .join("; ")}. Reported \`unavailable\`, never inferred from the total.`,
      ),
    );
  }

  const caveated = levels.filter((l) => l.authoringCaveat !== null);
  for (const level of caveated) {
    out.push(say(`${level.label}: ${level.authoringCaveat as string}`));
  }

  return out;
}

// ---------------------------------------------------------------------------
// Entry point: one fixture
// ---------------------------------------------------------------------------

export function buildFixtureAttribution(
  fixture: CompletedProjectFixture,
  estimate: { workload: AiWorkload; cost: AiCostResult },
  options: AttributionOptions,
): FixtureAttribution {
  const { workload, cost } = estimate;
  const a = fixture.actual;
  const synthetic = isSyntheticOrigin(a.origin);

  const factors = buildFactors(fixture, workload, cost);

  const tokenChain = buildChain(
    "tokens",
    workload.totalTokens.expected,
    a.totalTokens,
    factors,
    options.materialLogRatio,
  );
  const costChain = buildChain(
    "cost",
    cost.providerTotal.expected,
    a.providerSpendUsd,
    factors,
    options.materialLogRatio,
  );

  const predictedBurn = positive(workload.agentHours)
    ? workload.totalTokens.expected / workload.agentHours
    : null;
  const actualBurn = positive(a.agentHours) ? a.totalTokens / a.agentHours : null;

  const levels: LevelReading[] = [
    buildClassificationLevel(fixture, workload),
    buildDecompositionLevel(fixture, workload),
    ratioLevel(
      "engineering_effort",
      workload.aiEffortHours,
      positive(a.aiEffortHours) ? a.aiEffortHours : null,
      "`actual.aiEffortHours` — human-equivalent effort-hours of the AI-assigned work as delivered. The top measured link of the token chain.",
      ["actual.aiEffortHours"],
      "`actual.aiEffortHours` is not recorded on this record. No product surface captures it.",
    ),
    buildAiShareLevel(workload),
    ratioLevel(
      "active_agent_hours",
      workload.agentHours,
      positive(a.agentHours) ? a.agentHours : null,
      "`actual.agentHours` — active agent operating hours. Equals AI effort-hours times operating hours per effort-hour, so its log-ratio is the sum of those two factors'.",
      ["actual.agentHours"],
      "`actual.agentHours` is not recorded on this record.",
    ),
    ratioLevel(
      "token_burn_per_agent_hour",
      predictedBurn,
      actualBurn,
      "`actual.totalTokens / actual.agentHours` — a ratio of two RECORDED quantities, not an inference from the total. Equals loops per agent-hour times tokens per loop, so its log-ratio is the sum of those two factors'.",
      ["actual.totalTokens", "actual.agentHours"],
      "Needs both `actual.totalTokens` and `actual.agentHours`.",
    ),
    ratioLevel(
      "final_tokens",
      workload.totalTokens.expected,
      a.totalTokens,
      "`actual.totalTokens`. The product of the four token-chain factors.",
      ["actual.totalTokens"],
      "`actual.totalTokens` is not recorded on this record.",
    ),
    ratioLevel(
      "final_cost",
      cost.providerTotal.expected,
      a.providerSpendUsd,
      "`actual.providerSpendUsd`. The token total times the blended price per token.",
      ["actual.providerSpendUsd"],
      "`actual.providerSpendUsd` is not recorded on this record.",
    ),
  ];

  const perLoop = buildPerLoopDiagnostic(fixture, workload, tokenChain);

  const shell: Omit<FixtureAttribution, "statements"> = {
    fixtureId: fixture.id,
    syntheticAuthoring: synthetic,
    evidenceEligible: isMarketAccuracyEvidence(fixture),
    standing: synthetic
      ? "fixture authoring (the outcome was chosen, not measured)"
      : "recorded outcome",
    levels,
    chains: [tokenChain, costChain],
    perLoop,
  };

  return { ...shell, statements: buildStatements(shell, levels, [tokenChain, costChain], perLoop) };
}

// ---------------------------------------------------------------------------
// Corpus rollup
// ---------------------------------------------------------------------------

export interface SourceRollup {
  source: ErrorSource;
  label: string;
  question: string;
  n: number;
  comparedOn: number;
  unavailableOn: number;
  comparedAgainstInputOn: number;
  medianLogRatio: number | null;
  medianAbsLogRatio: number | null;
  /** exp(median |log-ratio|). "Typically wrong by a factor of". */
  foldError: number | null;
  over: number;
  under: number;
  /** Distinct reasons this level was unavailable, sorted. */
  unavailableReasons: string[];
  requiredFields: string[];
  statement: string;
}

export interface SourceAnswerability {
  source: ErrorSource;
  label: string;
  /** Can THIS corpus supply the comparison at all, mechanically? */
  comparability:
    | "compared_on_every_record"
    | "compared_on_some_records"
    | "compared_against_input_only"
    | "never_comparable";
  comparedOn: number;
  n: number;
  /** Can any of it be presented as evidence about the world? */
  evidentialStanding: "none_every_record_authored" | "eligible_records_exist";
  canAnswer: string;
  cannotAnswer: string;
  requiredFields: string[];
}

export type AttributionClaim =
  | { emitted: true; claim: string }
  | { emitted: false; reason: string };

export interface AttributionSummary {
  /** Diagnostic rollup over EVERY record. Never an accuracy claim — see `claim`. */
  bySource: SourceRollup[];
  /** How often each chain factor held the largest share of the token error. */
  dominantFactorCounts: Array<{ factor: ChainFactor; label: string; records: number }>;
  /** Records whose attribution may be counted in an accuracy claim. */
  evidenceRecords: number;
  evidenceRecordIds: string[];
  claim: AttributionClaim;
  answerability: SourceAnswerability[];
  /** Token chains that failed to close. Non-empty is a defect in this module. */
  chainsThatDoNotClose: string[];
  /**
   * How the decomposition works. METHODOLOGY, carrying no measurement — kept
   * apart from `statements` so that "every sentence with a number in it carries
   * the fixture-authoring label" is a property the suite can assert literally,
   * rather than one with an exemption list attached.
   */
  method: string[];
  /** READINGS: sentences that contain measurements, each carrying its label. */
  statements: string[];
}

/**
 * The records an intermediate accuracy CLAIM may be computed from.
 *
 * A FILTER, not a flag. The claim path receives an array from which every
 * authored record has already been removed, so a synthetic record cannot enter
 * a claim by way of a forgotten boolean — there is no boolean, and there is no
 * record. `isMarketAccuracyEvidence` requires BOTH axes to agree: the dataset
 * category must permit evidence and the outcome origin must be recorded.
 */
export function attributionEvidenceRecords(
  attributions: FixtureAttribution[],
): FixtureAttribution[] {
  return attributions.filter((row) => row.evidenceEligible && !row.syntheticAuthoring);
}

function rollupSource(
  source: ErrorSource,
  attributions: FixtureAttribution[],
  drawsOnAuthoredOutcome: boolean,
): SourceRollup {
  const readings = attributions
    .map((row) => row.levels.find((level) => level.source === source))
    .filter((level): level is LevelReading => level !== undefined);
  const withRatio = readings.filter((level) => level.logRatio !== null);
  const logs = withRatio.map((level) => level.logRatio as number);
  const medianLog = logs.length > 0 ? roundLog(median(logs)) : null;
  const medianAbs = logs.length > 0 ? roundLog(median(logs.map(Math.abs))) : null;

  const unavailable = readings.filter((level) => level.status === "unavailable");
  const againstInput = readings.filter((level) => level.status === "compared_against_input");
  const reasons = [
    ...new Set(
      unavailable
        .map((level) => level.unavailableReason)
        .filter((reason): reason is string => reason !== null),
    ),
  ].sort();
  const requiredFields = [...new Set(readings.flatMap((level) => level.requiredFields))].sort();

  const body =
    logs.length > 0
      ? `${ERROR_SOURCE_LABELS[source]}: compared on ${withRatio.length} of ${readings.length} record(s); median ${describeRatio(medianLog)}, typically wrong by ${(Math.exp(medianAbs ?? 0)).toFixed(2)}x; ${logs.filter((l) => l > 0).length} ran high, ${logs.filter((l) => l < 0).length} ran low.`
      : againstInput.length > 0
        ? `${ERROR_SOURCE_LABELS[source]}: no ratio exists — compared against a forecast-time INPUT on ${againstInput.length} of ${readings.length} record(s), which checks internal consistency and can never be an accuracy reading.`
        : `${ERROR_SOURCE_LABELS[source]}: UNAVAILABLE on all ${readings.length} record(s). ${reasons.join(" ")}`;

  return {
    source,
    label: ERROR_SOURCE_LABELS[source],
    question: ERROR_SOURCE_QUESTIONS[source],
    n: readings.length,
    comparedOn: withRatio.length,
    unavailableOn: unavailable.length,
    comparedAgainstInputOn: againstInput.length,
    medianLogRatio: medianLog,
    medianAbsLogRatio: medianAbs,
    foldError: medianAbs === null ? null : round4(Math.exp(medianAbs)),
    over: logs.filter((l) => l > 0).length,
    under: logs.filter((l) => l < 0).length,
    unavailableReasons: reasons,
    requiredFields,
    statement: withAuthoringLabel(body, drawsOnAuthoredOutcome),
  };
}

function answerabilityFor(
  rollup: SourceRollup,
  anyEvidence: boolean,
  drawsOnAuthoredOutcome: boolean,
): SourceAnswerability {
  const comparability: SourceAnswerability["comparability"] =
    rollup.comparedOn === rollup.n && rollup.n > 0
      ? "compared_on_every_record"
      : rollup.comparedOn > 0
        ? "compared_on_some_records"
        : rollup.comparedAgainstInputOn > 0
          ? "compared_against_input_only"
          : "never_comparable";

  const canAnswer =
    comparability === "compared_on_every_record"
      ? `Whether the framework can SEPARATE this quantity's error from its neighbours', and in which direction it moved on each record. Compared on ${rollup.comparedOn} of ${rollup.n}.`
      : comparability === "compared_on_some_records"
        ? `The same separation, but only on the ${rollup.comparedOn} of ${rollup.n} record(s) that carry the field. The other ${rollup.n - rollup.comparedOn} are reported \`unavailable\`, not estimated.`
        : comparability === "compared_against_input_only"
          ? `Only whether the estimator's derivation reproduces the input it was given. That is an internal-consistency check on ${rollup.comparedAgainstInputOn} of ${rollup.n} record(s), not an accuracy reading.`
          : "Nothing. No record supplies a comparison on this quantity at any level.";

  const cannotAnswer = anyEvidence
    ? "Nothing about records outside the evidence-eligible set."
    : `Anything about real-world accuracy. Every record in this corpus is authored, so the numbers describe which link a fixture author moved.${
        rollup.requiredFields.length > 0
          ? ` Becoming answerable at all needs: ${rollup.requiredFields.join(", ")}.`
          : ""
      }`;

  return {
    source: rollup.source,
    label: rollup.label,
    comparability,
    comparedOn: rollup.comparedOn,
    n: rollup.n,
    evidentialStanding: anyEvidence ? "eligible_records_exist" : "none_every_record_authored",
    canAnswer: withAuthoringLabel(canAnswer, drawsOnAuthoredOutcome),
    cannotAnswer,
    requiredFields: rollup.requiredFields,
  };
}

export function buildAttributionSummary(
  attributions: FixtureAttribution[],
  minSamplesForClaim: number,
): AttributionSummary {
  // The CLAIM path never sees an authored record: it is handed a filtered
  // array, not the corpus plus a condition.
  const evidence = attributionEvidenceRecords(attributions);
  // ANY, not EVERY: the diagnostic rollups below run over the whole corpus, so
  // one authored record is enough to make every figure in them a statement
  // about authoring in part.
  const drawsOnAuthoredOutcome = attributions.some((row) => row.syntheticAuthoring);

  const bySource = ERROR_SOURCES.map((source) =>
    rollupSource(source, attributions, drawsOnAuthoredOutcome),
  );

  const dominantCounts = new Map<ChainFactor, number>();
  for (const row of attributions) {
    const tokenChain = row.chains.find((chain) => chain.terminal === "tokens");
    const dominant = tokenChain?.dominant;
    if (dominant) dominantCounts.set(dominant.factor, (dominantCounts.get(dominant.factor) ?? 0) + 1);
  }
  const dominantFactorCounts = CHAIN_FACTORS.filter((factor) => dominantCounts.has(factor)).map(
    (factor) => ({
      factor,
      label: CHAIN_FACTOR_LABELS[factor],
      records: dominantCounts.get(factor) as number,
    }),
  );

  const chainsThatDoNotClose = attributions
    .flatMap((row) =>
      row.chains
        .filter((chain) => !chain.closes)
        .map(
          (chain) =>
            `${row.fixtureId} (${chain.terminal}): residual ${chain.residualLogRatio}, unmeasured ${chain.unexplainedFactors.join(", ") || "none"}`,
        ),
    )
    .sort();

  const claim: AttributionClaim =
    evidence.length === 0
      ? {
          emitted: false,
          reason:
            "No record in this corpus is evidence-eligible: every outcome is authored. Intermediate error attribution is therefore a reading of the FIXTURE AUTHORING at every sample size, and no attribution claim is emitted.",
        }
      : evidence.length < minSamplesForClaim
        ? {
            emitted: false,
            reason: `${evidence.length} of ${minSamplesForClaim} evidence-eligible records required before an intermediate attribution claim is emitted.`,
          }
        : {
            emitted: true,
            claim: `Across ${evidence.length} evidence-eligible record(s), the token error decomposes as: ${bySource
              .filter((row) => row.comparedOn > 0)
              .map((row) => `${row.label} ${describeRatio(row.medianLogRatio)}`)
              .join("; ")}.`,
          };

  const anyEvidence = evidence.length > 0;
  const answerability = bySource.map((rollup) =>
    answerabilityFor(rollup, anyEvidence, drawsOnAuthoredOutcome),
  );

  const say = (sentence: string) => withAuthoringLabel(sentence, drawsOnAuthoredOutcome);
  const method = [
    "The final error is decomposed in LOG SPACE. The forecast is a product — AI effort-hours times operating hours per effort-hour times loops per agent-hour times tokens per loop, then times price per token — so `ln(predicted/actual)` of the total is exactly the SUM of the `ln(predicted/actual)` of its factors. Each factor's share of that sum is an algebraic identity, not a regression, and the residual is asserted to be zero.",
    "Percentage error cannot do this: a forecast twice too high and one twice too low are the same multiplicative mistake and do not cancel when added, so a percentage decomposition of a product does not sum to the whole.",
    "A link with no recorded actual is reported `unavailable` and its contribution is left out of the shares. It is deliberately NOT inferred from the remainder: an inferred link makes the attribution close by construction while carrying no information, because it absorbs whatever the measured links left over.",
  ];
  const statements = [
    say(
      `Records with a token chain that closes on measured links alone: ${attributions.filter((row) => row.chains.find((c) => c.terminal === "tokens")?.closes).length} of ${attributions.length}.`,
    ),
    dominantFactorCounts.length > 0
      ? say(
          `Link carrying the largest share of the token error, by record: ${dominantFactorCounts
            .map((row) => `${row.label} on ${row.records}`)
            .join(", ")}.`,
        )
      : say("No record produced a measurable dominant link."),
    claim.emitted
      ? claim.claim
      : `NO INTERMEDIATE ATTRIBUTION CLAIM IS EMITTED. ${claim.reason}`,
    chainsThatDoNotClose.length === 0
      ? "Every chain closes: on every record, the measured factors' log-ratios sum to the terminal's within floating-point tolerance."
      : `CHAINS THAT DO NOT CLOSE: ${chainsThatDoNotClose.join("; ")}. A non-empty list here is a defect in the decomposition, not a finding about the estimator.`,
  ];

  return {
    method,
    bySource,
    dominantFactorCounts,
    evidenceRecords: evidence.length,
    evidenceRecordIds: evidence.map((row) => row.fixtureId).sort(),
    claim,
    answerability,
    chainsThatDoNotClose,
    statements,
  };
}
