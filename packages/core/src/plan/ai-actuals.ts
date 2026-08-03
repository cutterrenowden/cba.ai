/**
 * Feedback interface from RECORDED AI-usage actuals to the three-layer
 * estimator (ai-usage.ts).
 *
 * `deriveAiCalibrationFromOutcomes` aggregates the AI-usage actuals logged
 * on outcomes into the `companyCalibration` shape `inferAiWorkload`
 * already accepts ({ tokensPerAgentHour }). Pure and deterministic; no
 * I/O, no LLM.
 *
 * Honesty rules (each mirrors the effort-calibration discipline in
 * calibration.ts):
 * - Minimum-sample gate: below AI_ACTUALS_MIN_SAMPLES qualifying samples a
 *   metric stays null and the note says "insufficient history". A single
 *   recorded project is an anecdote, not a burn rate.
 * - Outlier damping: MEDIAN across per-sample rates — the same choice, for
 *   the same measured reason, as computeCalibration (one mis-logged 10×
 *   export must not own the estimate; medians match the mean on clean
 *   samples and ignore a lone outlier). Winsorizing was considered and
 *   rejected: at the tiny sample sizes this gate allows (3-10), a winsor
 *   quantile is itself set by one sample, so it adds a knob without adding
 *   robustness over the median.
 * - Everything derived here is company_history BY CONSTRUCTION: the inputs
 *   are recorded actuals a human logged (or a parsed export fixture),
 *   never benchmarks. When the result is fed to `inferAiWorkload` via
 *   `calibration`, the estimator already labels the resulting assumption
 *   "company_history".
 * - Plausibility: a derived burn outside the sustained-agent range is
 *   still REPORTED (it is what the records say) but never offered as
 *   `companyCalibration` — feeding an implausible rate into Layer 1 would
 *   trade a labeled benchmark for garbage.
 * - Aggregation level: samples are workspace/analysis-level totals. This
 *   module has no concept of a person and must never gain one.
 *
 * `deriveAiScaleEvidence` additionally packages these medians as the
 * MEASURED input to Layer 3's independent scale check (`AiScaleEvidence` in
 * ai-usage.ts). That is the only route by which the AI-usage estimator can
 * check its scale against something other than another benchmark — every
 * other check it runs is a benchmark validating a benchmark.
 *
 * Two of the three measures it can produce need fields recorded actuals do
 * not carry yet (`aiItems`, `aiEffortHours`). They are optional here so a
 * workspace that starts recording them gets the check immediately, and so
 * the gap is visible in the type rather than only in prose. In particular
 * `agentHoursPerEffortHour` is the estimator's most load-bearing and least
 * evidenced benchmark (expected 2.0, pure assumption): it sets how long
 * agents run, and the whole forecast is proportional to it.
 */

import type { AiScaleEvidence } from "./ai-usage";

/** Qualifying samples required before any metric is derived. */
export const AI_ACTUALS_MIN_SAMPLES = 3;

/**
 * Plausible sustained burn per active agent-hour. Mirrors the Layer-3
 * bounds in ai-usage.ts (kept private there on purpose: Layer 3 must stay
 * independent of Layer-1 inputs, so these are restated, not imported).
 */
export const PLAUSIBLE_BURN_PER_AGENT_HOUR = { min: 50_000, max: 5_000_000 };

/** Tokens-by-type shape shared with the contracts AiUsageActuals schema. */
export interface AiActualsTokensByType {
  uncachedInput?: number | null;
  cachedRead?: number | null;
  cacheWrite?: number | null;
  tool?: number | null;
  output?: number | null;
}

/**
 * One recorded AI-usage actual (structurally compatible with the contracts
 * `AiUsageActuals` / `AiUsageActualsRecordView` shapes). All fields
 * optional: partial actuals are the normal case.
 */
export interface AiActualsSample {
  source?: "manual" | "provider_export_fixture" | string;
  totalTokens?: number | null;
  tokensByType?: AiActualsTokensByType | null;
  /** ACTIVE agent-hours operated over the recorded period. */
  agentHours?: number | null;
  loops?: number | null;
  retriesObserved?: number | null;
  providerSpendUsd?: number | null;
  /**
   * AI-assigned work items the recorded usage covered. Enables the measured
   * form of Layer 3's tokens-per-item scale bound, which today runs against
   * a labeled benchmark envelope. Not recorded by any current surface.
   */
  aiItems?: number | null;
  /**
   * Human-equivalent effort-hours of the AI-assigned work the recorded usage
   * covered. Enables a MEASURED `agentHoursPerEffortHour` — the estimator's
   * most load-bearing unevidenced benchmark. Not recorded by any current
   * surface.
   */
  aiEffortHours?: number | null;
}

export interface AiCalibrationFromOutcomes {
  /**
   * Median observed sustained burn (tokens per active agent-hour), or null
   * below the sample gate. Reported even when implausible — see
   * companyCalibration for the applied-safe version.
   */
  tokensPerAgentHour: number | null;
  /**
   * Median observed retry factor (1 + retriesObserved / loops), the shape
   * of the estimator's retryDebugMultiplier. Null below the gate. Not yet
   * consumed by Layer 1 — recorded for the benchmark-override follow-up.
   */
  retryFactor: number | null;
  /** Median observed loops per active agent-hour. Null below the gate. */
  loopsPerHour: number | null;
  /** Samples that contributed to the PRIMARY (burn) statistic. */
  sampleSize: number;
  /** Always present: what was derived, from how many samples, and why not. */
  confidenceNote: string;
  /**
   * Plugs directly into `AiWorkloadInputs.calibration`. Non-null ONLY when
   * the burn statistic cleared the sample gate AND sits inside the
   * plausible sustained range — genuine company history, never a guess.
   */
  companyCalibration: { tokensPerAgentHour: number } | null;
}

function finitePositive(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * Total tokens for one sample: the explicit total when recorded, else the
 * sum of whatever token types were recorded (a LOWER BOUND when the
 * breakdown is partial — acceptable for calibration, which under-corrects
 * rather than over-corrects when data is thin).
 */
export function actualsTotalTokens(sample: AiActualsSample): number | null {
  if (finitePositive(sample.totalTokens)) return sample.totalTokens;
  const byType = sample.tokensByType;
  if (!byType) return null;
  const parts = [
    byType.uncachedInput,
    byType.cachedRead,
    byType.cacheWrite,
    byType.tool,
    byType.output,
  ].filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0);
  if (parts.length === 0) return null;
  const sum = parts.reduce((a, b) => a + b, 0);
  return sum > 0 ? sum : null;
}

/** Median. See module doc for why median over mean/winsorized mean. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function deriveAiCalibrationFromOutcomes(
  actuals: AiActualsSample[],
): AiCalibrationFromOutcomes {
  const burnRates: number[] = [];
  const loopRates: number[] = [];
  const retryFactors: number[] = [];

  for (const sample of actuals) {
    const totalTokens = actualsTotalTokens(sample);
    if (totalTokens !== null && finitePositive(sample.agentHours)) {
      burnRates.push(totalTokens / sample.agentHours);
    }
    if (finitePositive(sample.loops) && finitePositive(sample.agentHours)) {
      loopRates.push(sample.loops / sample.agentHours);
    }
    if (
      finitePositive(sample.loops) &&
      typeof sample.retriesObserved === "number" &&
      Number.isFinite(sample.retriesObserved) &&
      sample.retriesObserved >= 0
    ) {
      retryFactors.push(1 + sample.retriesObserved / sample.loops);
    }
  }

  const tokensPerAgentHour =
    burnRates.length >= AI_ACTUALS_MIN_SAMPLES ? Math.round(median(burnRates)) : null;
  const loopsPerHour =
    loopRates.length >= AI_ACTUALS_MIN_SAMPLES
      ? Math.round(median(loopRates) * 10) / 10
      : null;
  const retryFactor =
    retryFactors.length >= AI_ACTUALS_MIN_SAMPLES
      ? Math.round(median(retryFactors) * 100) / 100
      : null;

  const plausible =
    tokensPerAgentHour !== null &&
    tokensPerAgentHour >= PLAUSIBLE_BURN_PER_AGENT_HOUR.min &&
    tokensPerAgentHour <= PLAUSIBLE_BURN_PER_AGENT_HOUR.max;

  const notes: string[] = [];
  if (tokensPerAgentHour === null) {
    notes.push(
      `Insufficient history: ${burnRates.length} of ${AI_ACTUALS_MIN_SAMPLES} required recorded outcome(s) pair total tokens with agent-hours. Nothing is derived; estimates continue to use labeled benchmarks.`,
    );
  } else if (!plausible) {
    notes.push(
      `Median recorded burn ${Math.round(tokensPerAgentHour / 1000)}k tokens/agent-hour (${burnRates.length} outcome(s)) is outside the plausible sustained range [${PLAUSIBLE_BURN_PER_AGENT_HOUR.min / 1000}k, ${PLAUSIBLE_BURN_PER_AGENT_HOUR.max / 1000}k] — reported but NOT offered as calibration; check the recorded actuals for unit errors.`,
    );
  } else {
    notes.push(
      `Derived from ${burnRates.length} recorded outcome(s): median ${Math.round(tokensPerAgentHour / 1000)}k tokens per active agent-hour (median damps mis-logged outliers). Labeled company_history when applied.`,
    );
  }
  if (loopsPerHour !== null) {
    notes.push(`Median ${loopsPerHour} loops/agent-hour from ${loopRates.length} outcome(s).`);
  }
  if (retryFactor !== null) {
    notes.push(`Median retry factor ${retryFactor}x from ${retryFactors.length} outcome(s).`);
  }

  return {
    tokensPerAgentHour,
    retryFactor,
    loopsPerHour,
    sampleSize: burnRates.length,
    confidenceNote: notes.join(" "),
    companyCalibration: plausible ? { tokensPerAgentHour: tokensPerAgentHour as number } : null,
  };
}

/**
 * Package recorded actuals as MEASURED evidence for Layer 3's independent
 * scale check (`estimateAiUsage({ evidence })`).
 *
 * Distinct from `deriveAiCalibrationFromOutcomes` on purpose. Calibration
 * feeds Layer 1 — it CHANGES the estimate, so it is gated on plausibility
 * (a mis-logged rate must never become the forecast). Evidence feeds Layer 3
 * — it CHECKS the estimate, so an implausible measurement is still reported
 * as what the records say. A validator that silently drops inconvenient
 * measurements is not a validator.
 *
 * Every metric obeys the same minimum-sample gate and returns null below it:
 * one recorded project is an anecdote, not a rate.
 */
export function deriveAiScaleEvidence(actuals: AiActualsSample[]): AiScaleEvidence {
  const burnRates: number[] = [];
  const perItem: number[] = [];
  const hoursPerEffortHour: number[] = [];

  for (const sample of actuals) {
    const totalTokens = actualsTotalTokens(sample);
    if (totalTokens !== null && finitePositive(sample.agentHours)) {
      burnRates.push(totalTokens / sample.agentHours);
    }
    if (totalTokens !== null && finitePositive(sample.aiItems)) {
      perItem.push(totalTokens / sample.aiItems);
    }
    if (finitePositive(sample.agentHours) && finitePositive(sample.aiEffortHours)) {
      hoursPerEffortHour.push(sample.agentHours / sample.aiEffortHours);
    }
  }

  const gated = (values: number[], round: (n: number) => number): number | null =>
    values.length >= AI_ACTUALS_MIN_SAMPLES ? round(median(values)) : null;

  return {
    tokensPerAgentHour: gated(burnRates, Math.round),
    tokensPerAiItem: gated(perItem, Math.round),
    agentHoursPerEffortHour: gated(hoursPerEffortHour, (n) => Math.round(n * 100) / 100),
    sampleSize: Math.max(burnRates.length, perItem.length, hoursPerEffortHour.length),
  };
}
