/**
 * STAGE 7 — What does an hour of agent operation cost in tokens?
 *
 * The last link in Layer 2's chain:
 *
 *   tokens = agent-hours x burn per active agent-hour
 *
 * and the place that burn is finally separated into the five things it is
 * made of: fresh input, cached reads, cache writes, output, and tool/test
 * context. Those five are a PARTITION — disjoint sets whose union is the
 * total — and the reason tool traffic is its own category rather than folded
 * into fresh input is set out at length in the `ai-usage.ts` header.
 *
 * HOW BURN IS BUILT, IN ORDER
 *
 *   1. The complexity band from stage 1 selects the LOOP RATE: how many
 *      edit/test/inspect cycles an operating hour contains.
 *   2. The repository reading from stage 2 SIZES the cached-read term — the
 *      codebase context an agent re-reads each loop, and the largest single
 *      term in every forecast this system makes. With no repository known the
 *      engine benchmark stands and is labeled as a benchmark.
 *   3. A measured company burn, when one is supplied, RESCALES all five
 *      per-loop sizes uniformly so the final expected burn reproduces the
 *      measurement. Sizing first and calibrating after keeps both: the
 *      repository sets the SHAPE of a loop and the measurement sets its LEVEL.
 *   4. Retry/debugging and review-response multipliers apply to the
 *      NON-CACHED components only. That asymmetry is a stated convention with
 *      a documented alternative reading, pinned by test so it cannot change
 *      silently; the alternative moves the headline 27% and is not adopted
 *      because nothing here settles it.
 *
 * Every one of those steps is the step `inferAiWorkload` already took, in the
 * same order, with the same expressions.
 *
 * WHAT THIS STAGE STILL CANNOT SEE
 *
 * Nothing here varies with the MODEL. A frontier model and a small one produce
 * identical per-loop token sizes, and only the RATE differs downstream — so a
 * team routing cheap work to a smaller model gets a cheaper bill and an
 * identical token count. Nothing varies with test verbosity either: test
 * output is inside the flat tool-traffic benchmark, which is why stage 2's
 * test-density reading is reported and not applied.
 */
import type { Triplet } from "@cba/contracts";

import { T } from "../triplet";
import type { AiUsageBenchmarks } from "../ai-usage";
import type { RepositoryContextEstimate } from "../repo-signals";
import {
  fact,
  lazyFacts,
  pointRange,
  type Layer1Fact,
  type Layer1StageBase,
} from "./provenance";

export interface PerLoopTokens {
  uncachedInput: Triplet;
  cachedRead: Triplet;
  cacheWrite: Triplet;
  tool: Triplet;
  output: Triplet;
}

/** Expected tokens per ACTIVE AGENT-HOUR, by category. The stage's headline. */
export interface BurnPerAgentHour {
  /** This loop's fresh prompt turn, not served from cache. */
  freshInput: number;
  /** The conversation and repository prefix re-read from cache. */
  cachedRead: number;
  /** New context entering the cache. */
  cacheWrite: number;
  /** Tool definitions, tool results and ingested test output. */
  tool: number;
  /** Completion tokens, including reasoning where a model bills it inside. */
  output: number;
  total: number;
}

export interface TokenBurn extends Layer1StageBase {
  stage: "token_burn";
  /** Edit/test/inspect cycles per active agent-hour. */
  loopsPerHour: number;
  complexityBand: "simple" | "medium" | "complex";
  /** Per-loop sizes actually used, after repository sizing and calibration. */
  perLoopTokens: PerLoopTokens;
  retryDebugMultiplier: Triplet;
  reviewIterationMultiplier: Triplet;
  /** Effective retry x review multiplier on the non-cached components. */
  iterationMultiplier: Triplet;
  iterationsFloored: boolean;
  /** Uniform scale applied to the per-loop sizes: calibration x revision. */
  burnScale: number;
  calibration: {
    applied: boolean;
    measuredTokensPerAgentHour: number | null;
    sampleSize: number | null;
    /** The calibration factor alone, without any Layer-3 revision. */
    scale: number;
  };
  /** True when repository metadata sized the cached-read term. */
  repositorySized: boolean;
  burnPerAgentHour: BurnPerAgentHour;
}

export interface TokenBurnInput {
  benchmarks: AiUsageBenchmarks;
  /** From stage 1: selects the loop rate. */
  complexityBand: "simple" | "medium" | "complex";
  /** From stage 2: sizes the cached-read term, or null to keep the benchmark. */
  repositoryContext: RepositoryContextEstimate | null;
  /** Company-history calibration: measured sustained burn per agent-hour. */
  calibration?: { tokensPerAgentHour: number; sampleSize?: number };
  /** Layer-3 revision knobs; never set by callers directly. */
  revision?: { burnScale?: number; minIterationMultiplier?: number };
  /** ISO date the repository signals were captured, for provenance. */
  repositoryAsOf?: string;
}

/**
 * Expected per-loop tokens INCLUDING the retry/review multipliers on the
 * non-cached components — the burn a calibration target or a Layer-3 revision
 * must reproduce. Moved here from `ai-usage.ts` unchanged.
 */
export function expectedPerLoopTokens(benchmarks: AiUsageBenchmarks): number {
  const per = benchmarks.perLoopTokens;
  const iterations =
    benchmarks.retryDebugMultiplier.expected * benchmarks.reviewIterationMultiplier.expected;
  return (
    per.uncachedInput.expected * iterations +
    per.cachedRead.expected * (1 + benchmarks.cacheWriteFractionOfCachedRead) +
    per.tool.expected * iterations +
    per.output.expected * iterations
  );
}

export function deriveTokenBurn(input: TokenBurnInput): TokenBurn {
  const { benchmarks, complexityBand, repositoryContext } = input;

  // MOVED, NOT REWRITTEN. Everything from here to `perLoopOutput` is the block
  // `inferAiWorkload` ran, in the same order.
  const loopsPerHour = benchmarks.loopsPerHourByComplexity[complexityBand];

  const benchmarkPerLoop = benchmarks.perLoopTokens;
  const per = repositoryContext
    ? { ...benchmarkPerLoop, cachedRead: repositoryContext.perLoopCachedRead }
    : benchmarkPerLoop;

  let scale = 1;
  let calibrationScale = 1;
  let calibrationApplied = false;
  if (input.calibration?.tokensPerAgentHour !== undefined) {
    const baselineBurn =
      expectedPerLoopTokens({ ...benchmarks, perLoopTokens: per }) * loopsPerHour;
    if (baselineBurn > 0 && input.calibration.tokensPerAgentHour > 0) {
      scale = input.calibration.tokensPerAgentHour / baselineBurn;
      calibrationScale = scale;
      calibrationApplied = true;
    }
  }
  scale *= input.revision?.burnScale ?? 1;

  const retry = benchmarks.retryDebugMultiplier;
  const review = benchmarks.reviewIterationMultiplier;
  let iterations = T.mul(retry, review);
  const minIterations = input.revision?.minIterationMultiplier;
  let iterationsFloored = false;
  if (
    minIterations !== undefined &&
    iterations.expected > 0 &&
    iterations.expected < minIterations
  ) {
    iterations = T.scale(iterations, minIterations / iterations.expected);
    iterationsFloored = true;
  }

  const perLoopUncachedInput = T.scale(per.uncachedInput, scale);
  const perLoopCachedRead = T.scale(per.cachedRead, scale);
  const perLoopCacheWrite = T.scale(perLoopCachedRead, benchmarks.cacheWriteFractionOfCachedRead);
  const perLoopTool = T.scale(per.tool, scale);
  const perLoopOutput = T.scale(per.output, scale);

  const perLoopTokens: PerLoopTokens = {
    uncachedInput: perLoopUncachedInput,
    cachedRead: perLoopCachedRead,
    cacheWrite: perLoopCacheWrite,
    tool: perLoopTool,
    output: perLoopOutput,
  };

  // The stage's headline, and a NEW report over the same arithmetic: tokens
  // per active agent-hour, separated into the five billed categories. It is a
  // decomposition of what the workload already produces — expected total
  // tokens are `agentHours x total` by construction — not a second model.
  const burnPerAgentHour = readBurn(perLoopTokens, iterations.expected, loopsPerHour);

  const calibrationSampleSize =
    typeof input.calibration?.sampleSize === "number" && input.calibration.sampleSize > 0
      ? input.calibration.sampleSize
      : null;

  // Built on first read (see `lazyFacts`): the values above are cheap, and
  // these sentences are not.
  const facts = (): Layer1Fact[] => {
    const out: Layer1Fact[] = [
      fact({
        key: "burn.loopsPerHour",
        label: "Execution loops per agent operating hour",
        unit: "loops per hour",
        range: {
          optimistic: benchmarks.loopsPerHourByComplexity.complex,
          expected: loopsPerHour,
          pessimistic: benchmarks.loopsPerHourByComplexity.simple,
        },
        provenance: "benchmark",
        source: "engine benchmark, selected by profiled review intensity",
        basis: `Work reads as "${complexityBand}" complexity, giving ${loopsPerHour} edit/test/inspect cycles per operating hour. Complex work runs fewer, longer loops; simple work runs more, shorter ones. The rate is one of three bucketed values, not a continuous reading.`,
      }),
      fact({
        key: "burn.cachedContextPerLoop",
        label: "Codebase context re-read per loop",
        unit: "tokens",
        range: T.round(perLoopCachedRead, 0),
        provenance: repositoryContext ? "repository_metadata" : "benchmark",
        source: repositoryContext
          ? "the connected repository's measured size, mapped by an engine benchmark"
          : "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
        basis: repositoryContext
          ? repositoryContext.basis
          : "No repository is connected, so this is the engine's flat benchmark — the same value a five-thousand-line service and a five-million-line monorepo would both get. It is the largest single term in this forecast.",
        ...(repositoryContext && input.repositoryAsOf ? { asOf: input.repositoryAsOf } : {}),
      }),
      fact({
        key: "burn.freshContextPerLoop",
        label: "Fresh input per loop",
        unit: "tokens",
        range: T.round(perLoopUncachedInput, 0),
        provenance: "benchmark",
        source: calibrationApplied
          ? "engine benchmark, rescaled to this company's measured burn per agent-hour"
          : "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
        basis:
          "The part of each turn's prompt that is not served from cache — the instruction, the diff, newly-read content. Scales with retries, because a retry is another turn.",
      }),
      fact({
        key: "burn.toolAndTestPerLoop",
        label: "Tool calls, tool results and test output per loop",
        unit: "tokens",
        range: T.round(perLoopTool, 0),
        provenance: "benchmark",
        source: calibrationApplied
          ? "engine benchmark, rescaled to this company's measured burn per agent-hour"
          : "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
        basis:
          "Tool definitions, tool results and ingested test output, measured together. They are not split further because nothing this system records distinguishes them — a provider bills them on one line, and inventing a split would be a number with no source.",
      }),
      fact({
        key: "burn.cacheWritePerLoop",
        label: "Cache writes per loop",
        unit: "tokens",
        range: T.round(perLoopCacheWrite, 0),
        provenance: "benchmark",
        source: "engine benchmark, as a fraction of what is read back",
        basis: `New context entering the cache, modeled at ${Math.round(benchmarks.cacheWriteFractionOfCachedRead * 100)}% of what is read back from it. Writes price at a premium over reads, and a cache written more often than it is read would never amortize.`,
      }),
      fact({
        key: "burn.outputPerLoop",
        label: "Generated output per loop",
        unit: "tokens",
        range: T.round(perLoopOutput, 0),
        provenance: "benchmark",
        source: calibrationApplied
          ? "engine benchmark, rescaled to this company's measured burn per agent-hour"
          : "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
        basis:
          "Completion tokens the model produces each loop, including reasoning where a model bills it inside output. Every model in this project's pricing snapshot does, so there is no separable reasoning line.",
      }),
      fact({
        key: "burn.iterationMultiplier",
        label: "Retries, debugging and review-response iterations",
        unit: "multiplier on non-cached tokens",
        range: iterations,
        provenance: "benchmark",
        source: "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
        basis: `Failed attempts and debugging add x${retry.expected}; responding to human review adds x${review.expected}; together x${iterations.expected.toFixed(2)}, i.e. about ${Math.round((iterations.expected - 1) * 100)}% of the non-cached work is done more than once.${iterationsFloored ? " Floored by estimate validation, because the supplied multipliers modeled no failed attempts or review rework at all." : ""} Cached re-reads deliberately do NOT scale with iterations — a stated convention with a documented alternative reading worth 27% of the headline, pinned by test so it cannot change silently.`,
      }),
      fact({
        key: "burn.perAgentHour",
        label: "Tokens per active agent-hour",
        unit: "tokens per agent-hour",
        range: pointRange(Math.round(burnPerAgentHour.total)),
        provenance: "layer1_inference",
        source: "the loop rate and the per-loop sizes above, multiplied out",
        basis: `${Math.round(burnPerAgentHour.total / 1000)}k tokens per active agent-hour: ${Math.round(burnPerAgentHour.cachedRead / 1000)}k cached context, ${Math.round(burnPerAgentHour.freshInput / 1000)}k fresh input, ${Math.round(burnPerAgentHour.tool / 1000)}k tool and test output, ${Math.round(burnPerAgentHour.cacheWrite / 1000)}k cache writes, ${Math.round(burnPerAgentHour.output / 1000)}k generated output. The five are disjoint and sum to the total; total tokens are this figure times the operating hours from stage 6.`,
      }),
    ];

    if (input.calibration?.tokensPerAgentHour !== undefined) {
      out.push(
        calibrationSampleSize !== null
          ? fact({
              key: "burn.calibrationTarget",
              label: "Measured burn this estimate is calibrated to",
              unit: "tokens per agent-hour",
              range: pointRange(input.calibration.tokensPerAgentHour),
              provenance: "company_history",
              source: "this company's recorded outcomes",
              sampleSize: calibrationSampleSize,
              basis: `Per-loop token sizes were rescaled by x${calibrationScale.toFixed(2)} so the expected burn reproduces ${Math.round(input.calibration.tokensPerAgentHour / 1000)}k tokens per active agent-hour, measured across ${calibrationSampleSize} recorded outcome${calibrationSampleSize === 1 ? "" : "s"}.`,
            })
          : fact({
              key: "burn.calibrationTarget",
              label: "Measured burn this estimate is calibrated to",
              unit: "tokens per agent-hour",
              range: pointRange(input.calibration.tokensPerAgentHour),
              provenance: "customer_data",
              source: "a burn rate supplied to this estimate for this workspace",
              basis: `Per-loop token sizes were rescaled by x${calibrationScale.toFixed(2)} so the expected burn reproduces ${Math.round(input.calibration.tokensPerAgentHour / 1000)}k tokens per active agent-hour. Layer 1 is handed the rate without the number of recorded outcomes behind it, so it cannot show this is measured history rather than a figure someone typed — it is labeled as this workspace's data, not as measured history.`,
            }),
      );
    }
    return out;
  };

  return lazyFacts<Omit<TokenBurn, "facts">>({
    stage: "token_burn",
    order: 7,
    title:
      "What an hour of agent operation costs in tokens, split into fresh input, cached reads, cache writes, tool/test output and generated output.",
    loopsPerHour,
    complexityBand,
    perLoopTokens,
    retryDebugMultiplier: retry,
    reviewIterationMultiplier: review,
    iterationMultiplier: iterations,
    iterationsFloored,
    burnScale: scale,
    calibration: {
      applied: calibrationApplied,
      measuredTokensPerAgentHour: input.calibration?.tokensPerAgentHour ?? null,
      sampleSize: calibrationSampleSize,
      scale: calibrationScale,
    },
    repositorySized: repositoryContext !== null,
    burnPerAgentHour,
  }, facts);
}

/**
 * Tokens per active agent-hour by category. Cached components scale with
 * loops; non-cached components also scale with retry/review iterations, which
 * is the same asymmetry the token totals apply.
 */
function readBurn(
  perLoop: PerLoopTokens,
  iterations: number,
  loopsPerHour: number,
): BurnPerAgentHour {
  const freshInput = perLoop.uncachedInput.expected * iterations * loopsPerHour;
  const cachedRead = perLoop.cachedRead.expected * loopsPerHour;
  const cacheWrite = perLoop.cacheWrite.expected * loopsPerHour;
  const tool = perLoop.tool.expected * iterations * loopsPerHour;
  const output = perLoop.output.expected * iterations * loopsPerHour;
  return {
    freshInput,
    cachedRead,
    cacheWrite,
    tool,
    output,
    total: freshInput + cachedRead + cacheWrite + tool + output,
  };
}
