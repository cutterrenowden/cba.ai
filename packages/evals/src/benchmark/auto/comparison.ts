/**
 * PREDICTED AGAINST ACTUAL, FOR A BENCHMARK RECORD.
 *
 * ===========================================================================
 * WHY THIS EXISTS SEPARATELY FROM ai-accuracy/attribution.ts
 * ===========================================================================
 *
 * The existing attribution module decomposes forecast error over the
 * COMPLETED-PROJECT fixture corpus. Its inputs are `CompletedProjectFixture`
 * and a live estimate; it cannot read a benchmark record, and pointing it at
 * one would mean inventing the fields a project fixture has and a single agent
 * run does not — delivered engineering effort, AI-addressable share, review
 * hours.
 *
 * A benchmark record supports a SHORTER chain, and stating it honestly is
 * better than borrowing a longer one and filling the gaps:
 *
 *     tokens = activeAgentHours x (tokens / activeAgentHour)
 *     cost   = tokens x (usd / token)
 *
 * Both brackets are quotients of two adjacent levels on the SAME side of the
 * comparison, so in log space the decomposition is an exact algebraic identity
 * and not a fit:
 *
 *     ln(tokens_pred / tokens_actual) = ln(hours_pred / hours_actual)
 *                                     + ln(burn_pred  / burn_actual)
 *
 * The suite asserts the residual is zero to floating-point tolerance.
 *
 * ===========================================================================
 * A TURN IS NOT A LOOP, AND THE REPORT SAYS SO
 * ===========================================================================
 *
 * The estimator's `loops` and the agent runtime's `num_turns` are tempting to
 * equate and are not the same quantity: a loop is the estimator's unit of
 * agent iteration, a turn is the runtime's unit of conversation. The deeper
 * decomposition through loops is computed when a turn count exists, is
 * reported as a SECONDARY reading, and carries the mismatch in its `basis`
 * string. It is deliberately not folded into the primary chain, where it would
 * quietly convert a definitional mismatch into an accuracy result.
 *
 * ===========================================================================
 * INTERVAL COVERAGE IS REPORTED ALONGSIDE POINT ERROR
 * ===========================================================================
 *
 * The forecast is a triplet. "The expected value was 1.6x high" and "the
 * actual landed inside the stated range" are different facts and both matter:
 * a forecast that is always inside its own band and always 1.6x high at the
 * midpoint has a calibration problem the point error alone would report as a
 * modest one.
 */
import {
  isBenchmarkEvidence,
  type BenchmarkExecutionRecord,
  type BenchmarkMeasuredOutcome,
  type Triplet,
} from "@cba/contracts";

// ---------------------------------------------------------------------------
// Readings
// ---------------------------------------------------------------------------

export const BENCHMARK_METRICS = [
  "active_agent_hours",
  "tokens_per_agent_hour",
  "total_tokens",
  "cost_usd",
  "duration_hours",
] as const;
export type BenchmarkMetric = (typeof BENCHMARK_METRICS)[number];

export const BENCHMARK_METRIC_LABELS: Record<BenchmarkMetric, string> = {
  active_agent_hours: "Active agent-hours",
  tokens_per_agent_hour: "Tokens per active agent-hour",
  total_tokens: "Total tokens",
  cost_usd: "Provider cost (USD)",
  duration_hours: "Elapsed duration (hours)",
};

export interface MetricComparison {
  metric: BenchmarkMetric;
  label: string;
  predicted: number | null;
  actual: number | null;
  /** ln(predicted / actual). Null unless both sides are positive. */
  logRatio: number | null;
  /** exp(|logRatio|) — "wrong by a factor of". */
  fold: number | null;
  direction: "high" | "low" | "exact" | null;
  /** The forecast band, when the forecast carried one for this metric. */
  band: { optimistic: number; pessimistic: number } | null;
  /** Did the actual land inside the band? Null when there is no band. */
  insideBand: boolean | null;
  status: "measured" | "unavailable";
  unavailableReason: string | null;
  /** What the actual side IS. Rendered next to the number. */
  basis: string;
}

export const BENCHMARK_CHAIN_FACTORS = ["active_agent_hours", "tokens_per_agent_hour"] as const;
export type BenchmarkChainFactor = (typeof BENCHMARK_CHAIN_FACTORS)[number];

export interface ChainFactorShare {
  factor: BenchmarkChainFactor;
  label: string;
  logRatio: number | null;
  /** |logRatio| / summed |logRatio| of the measured factors. */
  shareOfExplainedMagnitude: number | null;
  /** logRatio / total. Signed and unclamped; a factor pushing back reads negative. */
  signedShareOfTotal: number | null;
}

export interface BenchmarkChain {
  terminal: "tokens" | "cost";
  predicted: number;
  actual: number;
  totalLogRatio: number;
  fold: number;
  direction: "high" | "low" | "exact";
  factors: ChainFactorShare[];
  explainedLogRatio: number;
  residualLogRatio: number;
  closes: boolean;
  dominant: { factor: string; label: string; share: number } | null;
}

export interface SecondaryLoopReading {
  status: "measured" | "unavailable";
  /** Predicted loops from the frozen forecast. */
  predictedLoops: number | null;
  /** Agent turns, used as the observed analogue of a loop. */
  observedTurns: number | null;
  loopsLogRatio: number | null;
  tokensPerLoopLogRatio: number | null;
  basis: string;
  unavailableReason: string | null;
}

export interface BenchmarkComparison {
  runId: string;
  recordId: string;
  /** False for anything that is not both `measured` and carrying an outcome. */
  isEvidence: boolean;
  evidenceTier: string | null;
  metrics: MetricComparison[];
  chains: BenchmarkChain[];
  loops: SecondaryLoopReading;
  /** Sentences derived from the numbers above. Never selected from a list. */
  statements: string[];
  /** What this comparison may be used to claim. Always present. */
  standing: string;
}

/** Residual above which the chain is reported as not closing. Floating point only. */
export const BENCHMARK_CHAIN_CLOSURE_TOLERANCE = 1e-9;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function positive(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

function round4(value: number): number {
  return Math.round(value * 1e4) / 1e4;
}

function logRatioOf(predicted: number | null, actual: number | null): number | null {
  if (!positive(predicted) || !positive(actual)) return null;
  return round6(Math.log(predicted / actual));
}

function directionOf(logRatio: number | null): "high" | "low" | "exact" | null {
  if (logRatio === null) return null;
  if (logRatio > 0) return "high";
  if (logRatio < 0) return "low";
  return "exact";
}

function describe(logRatio: number | null): string {
  if (logRatio === null) return "unavailable";
  if (logRatio === 0) return "exact";
  return `${logRatio > 0 ? "HIGH" : "LOW"} by ${Math.exp(Math.abs(logRatio)).toFixed(2)}x`;
}

function bandOf(triplet: Triplet | undefined): { optimistic: number; pessimistic: number } | null {
  if (!triplet) return null;
  return { optimistic: triplet.optimistic, pessimistic: triplet.pessimistic };
}

function reading(options: {
  metric: BenchmarkMetric;
  predicted: number | null;
  actual: number | null;
  band: { optimistic: number; pessimistic: number } | null;
  basis: string;
  unavailableReason: string;
}): MetricComparison {
  const logRatio = logRatioOf(options.predicted, options.actual);
  const measured = logRatio !== null;
  return {
    metric: options.metric,
    label: BENCHMARK_METRIC_LABELS[options.metric],
    predicted: options.predicted === null ? null : round4(options.predicted),
    actual: options.actual === null ? null : round4(options.actual),
    logRatio,
    fold: logRatio === null ? null : round4(Math.exp(Math.abs(logRatio))),
    direction: directionOf(logRatio),
    band: options.band,
    insideBand:
      options.band === null || !positive(options.actual)
        ? null
        : (options.actual as number) >= options.band.optimistic &&
          (options.actual as number) <= options.band.pessimistic,
    status: measured ? "measured" : "unavailable",
    unavailableReason: measured ? null : options.unavailableReason,
    basis: options.basis,
  };
}

// ---------------------------------------------------------------------------
// The comparison
// ---------------------------------------------------------------------------

export function compareBenchmarkRecord(record: BenchmarkExecutionRecord): BenchmarkComparison {
  const forecast = record.preExecution.forecast;
  const outcome = record.outcome.status === "measured" ? (record.outcome as BenchmarkMeasuredOutcome) : null;
  const evidence = isBenchmarkEvidence(record);

  const predictedHours = forecast.agentHours.expected;
  const predictedTokens = forecast.totalTokens.expected;
  const predictedCost = forecast.costUsd.expected;
  const predictedBurn = positive(predictedHours) ? predictedTokens / predictedHours : null;
  const predictedDurationHours = forecast.durationDays
    ? forecast.durationDays.expected * 24
    : null;

  const actualHours = outcome && positive(outcome.actualActiveAgentHours) ? outcome.actualActiveAgentHours : null;
  const actualTokens = outcome && positive(outcome.actualTotalTokens) ? outcome.actualTotalTokens : null;
  const actualCost = outcome && positive(outcome.actualAiCostUsd) ? outcome.actualAiCostUsd : null;
  const actualDuration = outcome && positive(outcome.actualDurationHours) ? outcome.actualDurationHours : null;
  const actualBurn = actualHours !== null && actualTokens !== null ? actualTokens / actualHours : null;

  const noOutcome = outcome === null ? "this record carries no measured outcome" : null;

  const metrics: MetricComparison[] = [
    reading({
      metric: "active_agent_hours",
      predicted: predictedHours,
      actual: actualHours,
      band: bandOf(forecast.agentHours),
      basis:
        "`outcome.actualActiveAgentHours` — summed session wall-clock, per the harness definition in agent-hours.ts.",
      unavailableReason: noOutcome ?? "`actualActiveAgentHours` is not positive on this record",
    }),
    reading({
      metric: "tokens_per_agent_hour",
      predicted: predictedBurn,
      actual: actualBurn,
      band: null,
      basis:
        "`actualTotalTokens / actualActiveAgentHours` — a ratio of two RECORDED quantities, not an inference from a total.",
      unavailableReason:
        noOutcome ?? "needs both `actualTotalTokens` and a positive `actualActiveAgentHours`",
    }),
    reading({
      metric: "total_tokens",
      predicted: predictedTokens,
      actual: actualTokens,
      band: bandOf(forecast.totalTokens),
      basis: "`outcome.actualTotalTokens` — the reconciled token total for this run.",
      unavailableReason: noOutcome ?? "`actualTotalTokens` is not positive on this record",
    }),
    reading({
      metric: "cost_usd",
      predicted: predictedCost,
      actual: actualCost,
      band: bandOf(forecast.costUsd),
      basis: "`outcome.actualAiCostUsd`.",
      unavailableReason: noOutcome ?? "`actualAiCostUsd` is not positive on this record",
    }),
    reading({
      metric: "duration_hours",
      predicted: predictedDurationHours,
      actual: actualDuration,
      band: forecast.durationDays
        ? { optimistic: forecast.durationDays.optimistic * 24, pessimistic: forecast.durationDays.pessimistic * 24 }
        : null,
      basis:
        "`outcome.actualDurationHours` against the forecast's duration in days, converted at 24 hours per day. Elapsed time, NOT agent-hours: the two differ by exactly the concurrency the plan assumed.",
      unavailableReason:
        noOutcome ??
        (forecast.durationDays === undefined
          ? "the frozen forecast carries no duration triplet, so there is nothing to compare against"
          : "`actualDurationHours` is not positive on this record"),
    }),
  ];

  // ---- chains ------------------------------------------------------------
  const chains: BenchmarkChain[] = [];
  if (actualTokens !== null && positive(predictedTokens)) {
    chains.push(
      buildChain("tokens", predictedTokens, actualTokens, [
        { factor: "active_agent_hours", logRatio: logRatioOf(predictedHours, actualHours) },
        { factor: "tokens_per_agent_hour", logRatio: logRatioOf(predictedBurn, actualBurn) },
      ]),
    );
  }
  if (actualCost !== null && positive(predictedCost) && actualTokens !== null) {
    // Cost adds one factor to the token chain: USD per token. Reported as its
    // own chain so a pricing error is never confused with a volume error.
    const predictedPrice = positive(predictedTokens) ? predictedCost / predictedTokens : null;
    const actualPrice = actualCost / actualTokens;
    chains.push(
      buildChain("cost", predictedCost, actualCost, [
        { factor: "active_agent_hours", logRatio: logRatioOf(predictedHours, actualHours) },
        { factor: "tokens_per_agent_hour", logRatio: logRatioOf(predictedBurn, actualBurn) },
        {
          factor: "usd_per_token" as BenchmarkChainFactor,
          logRatio: logRatioOf(predictedPrice, actualPrice),
        },
      ]),
    );
  }

  // ---- the secondary loop reading ----------------------------------------
  const turns = record.execution?.session?.turnCount ?? null;
  const predictedLoops = forecast.loops.expected;
  const loops: SecondaryLoopReading =
    positive(turns) && actualHours !== null && actualTokens !== null && positive(predictedLoops)
      ? {
          status: "measured",
          predictedLoops: round4(predictedLoops),
          observedTurns: turns,
          loopsLogRatio: logRatioOf(predictedLoops, turns),
          tokensPerLoopLogRatio: logRatioOf(
            predictedTokens / predictedLoops,
            actualTokens / (turns as number),
          ),
          basis:
            "SECONDARY. The runtime's `num_turns` is used as the observed analogue of the estimator's `loops`. They are NOT the same quantity — a loop is the estimator's unit of agent iteration, a turn is the runtime's unit of conversation — so this reading sizes a definitional gap as much as a forecast error, and is excluded from the primary chain for that reason.",
          unavailableReason: null,
        }
      : {
          status: "unavailable",
          predictedLoops: positive(predictedLoops) ? round4(predictedLoops) : null,
          observedTurns: positive(turns) ? turns : null,
          loopsLogRatio: null,
          tokensPerLoopLogRatio: null,
          basis: "SECONDARY, and unavailable on this record.",
          unavailableReason: positive(turns)
            ? "needs a positive token total and agent-hours alongside the turn count"
            : "no turn count was captured; the agent runtime reports it only under structured output",
        };

  const standing = evidence
    ? `Measured execution record${record.evidenceTier ? ` in tier "${record.evidenceTier}"` : " (tier unclassified)"}. Sample size 1 unless pooled with others of the same tier.`
    : record.outcome.status === "unavailable"
      ? "NOT EVIDENCE: this record has no measured outcome. Every comparison below is unavailable, and the forecast side is shown only so a reader can see what was predicted."
      : "NOT EVIDENCE: this record's numbers were authored, not measured. Nothing below is an accuracy reading at any sample size.";

  return {
    runId: record.runId,
    recordId: record.recordId,
    isEvidence: evidence,
    evidenceTier: record.evidenceTier ?? null,
    metrics,
    chains,
    loops,
    statements: buildStatements({ metrics, chains, loops, evidence, standing }),
    standing,
  };
}

function buildChain(
  terminal: "tokens" | "cost",
  predicted: number,
  actual: number,
  rows: Array<{ factor: BenchmarkChainFactor | "usd_per_token"; logRatio: number | null }>,
): BenchmarkChain {
  const totalLogRatio = round6(Math.log(predicted / actual));
  const magnitude = rows
    .filter((row) => row.logRatio !== null)
    .reduce((sum, row) => sum + Math.abs(row.logRatio as number), 0);

  const labels: Record<string, string> = {
    active_agent_hours: "active agent-hours",
    tokens_per_agent_hour: "tokens per active agent-hour",
    usd_per_token: "USD per token",
  };

  const factors: ChainFactorShare[] = rows.map((row) => ({
    factor: row.factor as BenchmarkChainFactor,
    label: labels[row.factor] ?? row.factor,
    logRatio: row.logRatio,
    shareOfExplainedMagnitude:
      row.logRatio === null || magnitude === 0 ? null : round4(Math.abs(row.logRatio) / magnitude),
    signedShareOfTotal:
      row.logRatio === null || totalLogRatio === 0 ? null : round4(row.logRatio / totalLogRatio),
  }));

  const explained = factors
    .filter((f) => f.logRatio !== null)
    .reduce((sum, f) => sum + (f.logRatio as number), 0);
  const residual = round6(totalLogRatio - explained);
  const measured = factors.filter((f) => f.logRatio !== null);
  const ranked = [...measured].sort((a, b) => {
    const byMagnitude = Math.abs(b.logRatio as number) - Math.abs(a.logRatio as number);
    return byMagnitude !== 0 ? byMagnitude : a.factor < b.factor ? -1 : 1;
  });

  return {
    terminal,
    predicted: round4(predicted),
    actual: round4(actual),
    totalLogRatio,
    fold: round4(Math.exp(Math.abs(totalLogRatio))),
    direction: directionOf(totalLogRatio) ?? "exact",
    factors,
    explainedLogRatio: round6(explained),
    residualLogRatio: residual,
    closes:
      measured.length === factors.length && Math.abs(residual) <= BENCHMARK_CHAIN_CLOSURE_TOLERANCE,
    dominant:
      ranked[0] === undefined
        ? null
        : {
            factor: ranked[0].factor,
            label: ranked[0].label,
            share: ranked[0].shareOfExplainedMagnitude ?? 0,
          },
  };
}

function buildStatements(input: {
  metrics: MetricComparison[];
  chains: BenchmarkChain[];
  loops: SecondaryLoopReading;
  evidence: boolean;
  standing: string;
}): string[] {
  const out: string[] = [input.standing];

  for (const metric of input.metrics) {
    if (metric.status === "unavailable") {
      out.push(`${metric.label}: UNAVAILABLE — ${metric.unavailableReason}.`);
      continue;
    }
    const band =
      metric.insideBand === null
        ? "no band was forecast for this metric"
        : metric.insideBand
          ? `inside the forecast band [${metric.band?.optimistic.toLocaleString("en-US")}, ${metric.band?.pessimistic.toLocaleString("en-US")}]`
          : `OUTSIDE the forecast band [${metric.band?.optimistic.toLocaleString("en-US")}, ${metric.band?.pessimistic.toLocaleString("en-US")}]`;
    out.push(
      `${metric.label}: predicted ${(metric.predicted ?? 0).toLocaleString("en-US")} against an actual ${(metric.actual ?? 0).toLocaleString("en-US")} — ${describe(metric.logRatio)}, ${band}.`,
    );
  }

  for (const chain of input.chains) {
    const named = chain.terminal === "tokens" ? "Total tokens" : "Provider cost";
    if (chain.dominant === null) {
      out.push(`${named} ran ${describe(chain.totalLogRatio)}, and no link could be measured.`);
      continue;
    }
    const clauses = chain.factors
      .filter((f) => f.logRatio !== null)
      .sort((a, b) => (b.shareOfExplainedMagnitude ?? 0) - (a.shareOfExplainedMagnitude ?? 0))
      .map(
        (f) =>
          `${f.label} ${describe(f.logRatio)} (${((f.shareOfExplainedMagnitude ?? 0) * 100).toFixed(1)}%)`,
      );
    out.push(
      `${named} ran ${describe(chain.totalLogRatio)}; the link that carried it is ${chain.dominant.label} at ${(chain.dominant.share * 100).toFixed(1)}% of the log-space magnitude. Contributions: ${clauses.join("; ")}.`,
    );
    out.push(
      chain.closes
        ? `${named}: the measured links close the total exactly (log-space residual ${chain.residualLogRatio.toFixed(9)}), so the shares are an algebraic accounting rather than an approximation.`
        : `${named}: ${chain.factors.filter((f) => f.logRatio === null).length} link(s) could not be measured, so the shares describe the measured links only and the remainder is NOT inferred.`,
    );
  }

  out.push(
    input.loops.status === "measured"
      ? `Loops (secondary): forecast ${input.loops.predictedLoops} against ${input.loops.observedTurns} runtime turns — ${describe(input.loops.loopsLogRatio)}. ${input.loops.basis}`
      : `Loops (secondary): UNAVAILABLE — ${input.loops.unavailableReason}.`,
  );

  if (!input.evidence) {
    out.push(
      "No figure above may be reported as forecast accuracy. This record is not measured evidence.",
    );
  }

  return out;
}

// ---------------------------------------------------------------------------
// Across a corpus
// ---------------------------------------------------------------------------

export interface BenchmarkComparisonSummary {
  evidenceCount: number;
  nonEvidenceCount: number;
  /** Per metric, over EVIDENCE records only. */
  byMetric: Array<{
    metric: BenchmarkMetric;
    label: string;
    comparableCount: number;
    /** Median |logRatio|, as a fold. Null when nothing is comparable. */
    medianFold: number | null;
    /** How many actuals landed inside their forecast band. */
    insideBandCount: number;
    bandedCount: number;
  }>;
  claim: string;
}

/**
 * Roll comparisons up.
 *
 * EVIDENCE ONLY. A synthetic record in this summary would be a fixture author's
 * arithmetic reported as a forecast-accuracy figure, which is the single
 * failure the whole evidence-class machinery exists to prevent — so the filter
 * is `isEvidence`, applied here rather than left to each caller.
 */
export function summarizeComparisons(
  comparisons: BenchmarkComparison[],
): BenchmarkComparisonSummary {
  const evidence = comparisons.filter((c) => c.isEvidence);

  const byMetric = BENCHMARK_METRICS.map((metric) => {
    const rows = evidence
      .map((c) => c.metrics.find((m) => m.metric === metric))
      .filter((row): row is MetricComparison => row !== undefined && row.status === "measured");
    const folds = rows
      .map((row) => row.fold)
      .filter((fold): fold is number => typeof fold === "number")
      .sort((a, b) => a - b);
    const banded = rows.filter((row) => row.insideBand !== null);
    return {
      metric,
      label: BENCHMARK_METRIC_LABELS[metric],
      comparableCount: rows.length,
      medianFold:
        folds.length === 0
          ? null
          : folds.length % 2 === 1
            ? folds[(folds.length - 1) / 2]
            : round4((folds[folds.length / 2 - 1] + folds[folds.length / 2]) / 2),
      insideBandCount: banded.filter((row) => row.insideBand === true).length,
      bandedCount: banded.length,
    };
  });

  return {
    evidenceCount: evidence.length,
    nonEvidenceCount: comparisons.length - evidence.length,
    byMetric,
    claim:
      evidence.length === 0
        ? "No measured execution record exists in this corpus. No forecast-accuracy claim may be made from it, at any sample size."
        : `Derived from ${evidence.length} measured execution record(s). Any figure taken from this summary must be reported with that sample size beside it.`,
  };
}
