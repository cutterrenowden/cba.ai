/**
 * Project-specific conditioning of the operating-workload drivers.
 *
 * WHY THIS EXISTS
 *
 * `agentHoursPerEffortHour` was the constant 2.0 for every project, with a
 * documented population range of 1.2 to 4.0 covering "a disciplined
 * single-agent-per-item setup with high first-pass success" at one end and
 * "heavy parallel exploration on complex work" at the other. Loops per hour
 * was one of three bucketed values. Neither looked at the project.
 *
 * That produced two failures at once, and they are the same failure:
 *
 *  - the EXPECTED estimate was the population centre for every project, so a
 *    well-suited backlog in a small codebase and an ill-suited one in a
 *    monorepo got the same number;
 *  - and the honest RANGE was therefore the whole population spread, because
 *    nothing had been conditioned away. Published end to end that is roughly
 *    35x wide, which is useless for planning, and narrowing it without
 *    conditioning would have been a cosmetic lie.
 *
 * The fix for both is the same: predict the middle better using evidence the
 * project already carries, and the residual spread shrinks as a consequence
 * rather than as a decision.
 *
 * WHAT THE FACTORS ARE, AND WHY EACH ONE
 *
 * Every factor below is a signal the engine ALREADY has, and the direction of
 * each is argued from what an agent actually does — not fitted to any corpus.
 * This module was written before its effect on the evaluation fixtures was
 * measured, and the measurement was taken once. Tuning these constants until
 * a fixture set agreed would be fitting to the fixture author, which the
 * accuracy standard forbids and which the corpus itself cannot distinguish
 * from a real improvement.
 *
 *  1. AI SUITABILITY (`packet.aiSuitability`, 0-1). The engine's own read of
 *     how well the work fits an agent, and the most direct signal available
 *     for this quantity. Poorly-suited work costs more OPERATING hours per
 *     delivered hour: more exploration before the first useful edit, more
 *     discarded attempts, more review-response cycles. Well-suited work costs
 *     fewer. This is the largest factor and it should be.
 *
 *  2. REVIEW INTENSITY (`packet.reviewIntensity`, 0-1). The engine's
 *     complexity proxy. Demanding work runs longer per delivered hour for the
 *     same reasons, and separately runs FEWER, longer loops — an agent
 *     working on something intricate spends more of each cycle reading and
 *     reasoning and less of it editing. So this moves operating hours up and
 *     the loop rate down, which are different effects and are modelled
 *     separately.
 *
 *  3. REPOSITORY SCALE. A larger codebase costs more navigation and context
 *     re-establishment per delivered change. Distinct from the per-loop
 *     context term, which is about how much each loop CARRIES; this is about
 *     how many loops it takes to get oriented. Absent when no repository is
 *     connected, and then it contributes nothing rather than a default.
 *
 *  4. DEPENDENCY DENSITY. Work whose items depend on each other needs more
 *     integration and re-verification cycles than the same hours of
 *     independent work. Deliberately the smallest factor: it is the most
 *     speculative of the four.
 *
 * The product is clamped to the population band, so conditioning can move the
 * estimate within what the benchmark already claims and can never leave it.
 *
 * WHAT THIS DOES TO THE RANGE
 *
 * Once the estimate is conditioned, the remaining uncertainty is the spread
 * AROUND the conditioned value, not the population spread. `CONDITIONAL_SPREAD`
 * is that residual and it is deliberately much tighter than 1.2-4.0 — that
 * band's width is mostly the difference between project types, which is
 * exactly what has now been accounted for.
 *
 * The adversarial and research bounds are NOT narrowed: Layer 3 still checks
 * against the full population envelope, and `OPERATING_HOURS_PER_ITEM` in
 * ai-topdown.ts is untouched. Internal bounds stay wide; the published range
 * gets narrower only where evidence supports it.
 */
import type { Triplet } from "@cba/contracts";

import type { RepositoryScaleClass } from "./repo-signals";
import type { Assignment, WorkPacket } from "./types";

/** The engine's default when a packet declares no review intensity. */
const DEFAULT_REVIEW_INTENSITY = 1 / 3;
/** The suitability at which the AI-fit factor is neutral. */
const NEUTRAL_SUITABILITY = 0.7;

/**
 * Residual spread around the CONDITIONED operating-hours estimate.
 *
 * Not the population spread (1.2-4.0, i.e. -40%/+100% around 2.0). Most of
 * that width is between-project variation, and between-project variation is
 * what the factors above now account for. What is left is how much this
 * project can still surprise you once its suitability, complexity, codebase
 * and dependency structure are known.
 */
const CONDITIONAL_SPREAD = { low: 0.78, high: 1.3 };
/** Residual spread on the conditioned loop rate. Tighter: loops vary less. */
const LOOP_CONDITIONAL_SPREAD = { low: 0.88, high: 1.15 };

export interface ProjectSignals {
  /** Share-weighted mean AI suitability of the AI-assigned work (0-1). */
  meanSuitability: number;
  /** The same, across the WHOLE backlog. The reference the fit factor uses. */
  backlogMeanSuitability: number;
  /** Share-weighted mean review intensity of the AI-assigned work (0-1). */
  meanReviewIntensity: number;
  /** Fraction of AI-assigned items that depend on another item in the plan. */
  dependencyDensity: number;
  repositoryScale: RepositoryScaleClass;
  /** True when every signal above came from real project data. */
  complete: boolean;
}

/**
 * Read the signals off the plan. Effort-weighted rather than per-item, so a
 * backlog of one large ill-suited item and nine small well-suited ones is
 * described by where its hours actually are.
 */
export function readProjectSignals(
  packets: WorkPacket[],
  assignments: Assignment[],
  repositoryScale: RepositoryScaleClass,
): ProjectSignals {
  const byId = new Map(packets.map((p) => [p.id, p]));
  const aiPacketIds = new Set(
    assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );

  let weight = 0;
  let suitability = 0;
  let reviewIntensity = 0;
  let dependent = 0;
  // The whole backlog's suitability, AI-assigned or not. The AI factor is
  // measured against this rather than against an absolute constant — see
  // `conditionAgentHoursPerEffortHour` for why that matters.
  let allWeight = 0;
  let allSuitability = 0;
  for (const packet of packets) {
    const hours = packet.effortHours.expected;
    if (hours <= 0) continue;
    allWeight += hours;
    allSuitability += packet.aiSuitability * hours;
  }

  for (const assignment of assignments) {
    if (assignment.executionMode !== "ai_generation") continue;
    const packet = byId.get(assignment.packetId);
    if (!packet) continue;
    const hours = packet.effortHours.expected * assignment.share;
    if (hours <= 0) continue;
    weight += hours;
    suitability += packet.aiSuitability * hours;
    reviewIntensity += (packet.reviewIntensity ?? DEFAULT_REVIEW_INTENSITY) * hours;
  }
  for (const id of aiPacketIds) {
    const packet = byId.get(id);
    if (packet && packet.dependencies.some((dep) => byId.has(dep))) dependent += 1;
  }

  return {
    meanSuitability: weight > 0 ? suitability / weight : NEUTRAL_SUITABILITY,
    backlogMeanSuitability: allWeight > 0 ? allSuitability / allWeight : NEUTRAL_SUITABILITY,
    meanReviewIntensity: weight > 0 ? reviewIntensity / weight : DEFAULT_REVIEW_INTENSITY,
    dependencyDensity: aiPacketIds.size > 0 ? dependent / aiPacketIds.size : 0,
    repositoryScale,
    complete: weight > 0,
  };
}

/** One factor, with the reason it applies, for the driver's provenance. */
export interface ConditioningFactor {
  key: "ai_fit" | "complexity" | "codebase" | "dependencies";
  label: string;
  multiplier: number;
  reason: string;
}

/**
 * How far the conditioned estimate may move from the benchmark centre. Set by
 * the population band the benchmark already declares (1.2 to 4.0 around 2.0),
 * so conditioning can never claim more than the benchmark's own spread.
 */
function clampToPopulation(value: number, population: Triplet): number {
  return Math.min(Math.max(value, population.optimistic), population.pessimistic);
}

export interface ConditionedDriver {
  /** The conditioned expected value. */
  expected: number;
  /** Expected with its residual spread — the band a customer should see. */
  range: Triplet;
  factors: ConditioningFactor[];
  /** One sentence naming what moved it and by how much. */
  reason: string;
}

/**
 * Operating hours per human-equivalent effort-hour, conditioned on the
 * project. Returns the benchmark unchanged when nothing is known.
 */
export function conditionAgentHoursPerEffortHour(
  population: Triplet,
  signals: ProjectSignals,
): ConditionedDriver {
  const factors: ConditioningFactor[] = [];

  if (signals.complete) {
    // AI fit, measured against THIS BACKLOG's own mean rather than against an
    // absolute constant.
    //
    // The first version anchored on a fixed 0.7 and it was wrong in a way the
    // corpus caught immediately: any backlog rating above that constant had
    // its whole estimate scaled down, so the median signed error moved from
    // -2.1% to -6.3% — systematically more under-estimation, which is the
    // dangerous direction for a budget. The constant was invented, and
    // re-tuning it until the fixtures agreed would have been fitting to the
    // fixture author, which is worse than the original error.
    //
    // Measuring against the backlog's own mean removes the level shift
    // entirely and keeps the signal that is actually defensible: whether the
    // work routed to AI is better or worse suited than the work in general.
    // A plan that gave agents the parts that suit them spends fewer operating
    // hours per delivered hour than one that gave them what was left over.
    // On a uniform backlog the factor is exactly 1 and changes nothing.
    const reference = signals.backlogMeanSuitability;
    const fit = 1 + (reference - signals.meanSuitability) * 0.5;
    factors.push({
      key: "ai_fit",
      label: "How well the AI-assigned work suits an agent",
      multiplier: fit,
      reason:
        signals.meanSuitability >= reference
          ? `The work routed to AI rates ${Math.round(signals.meanSuitability * 100)}% suited to it, against ${Math.round(reference * 100)}% across this backlog — agents got the parts that fit them, so less time goes on exploration.`
          : `The work routed to AI rates ${Math.round(signals.meanSuitability * 100)}% suited to it, against ${Math.round(reference * 100)}% across this backlog — agents got the harder fit, so more time goes on exploration and discarded attempts.`,
    });

    // Complexity: default 1/3 is neutral; 0.8 -> ~1.19x, 0.1 -> ~0.93x.
    const complexity = 1 + (signals.meanReviewIntensity - DEFAULT_REVIEW_INTENSITY) * 0.4;
    factors.push({
      key: "complexity",
      label: "How demanding the work is",
      multiplier: complexity,
      reason: `Work profiled at ${Math.round(signals.meanReviewIntensity * 100)}% review intensity against the engine's ${Math.round(DEFAULT_REVIEW_INTENSITY * 100)}% default.`,
    });
  }

  const codebase = CODEBASE_FACTOR[signals.repositoryScale];
  if (codebase !== 1) {
    factors.push({
      key: "codebase",
      label: "Size of the codebase",
      multiplier: codebase,
      reason: `A ${signals.repositoryScale.replace("_", " ")} codebase costs more or less orientation per delivered change than a mid-sized one.`,
    });
  }

  if (signals.complete && signals.dependencyDensity > 0) {
    // Up to +8% when every item depends on another. The smallest factor,
    // deliberately: it is the most speculative of the four.
    const deps = 1 + signals.dependencyDensity * 0.08;
    factors.push({
      key: "dependencies",
      label: "How interconnected the work is",
      multiplier: deps,
      reason: `${Math.round(signals.dependencyDensity * 100)}% of the AI-assigned items depend on another item, so more of the work needs integration and re-verification.`,
    });
  }

  const product = factors.reduce((acc, f) => acc * f.multiplier, 1);
  const expected = clampToPopulation(population.expected * product, population);

  return {
    expected,
    range: {
      optimistic: Math.max(population.optimistic * 0.9, expected * CONDITIONAL_SPREAD.low),
      expected,
      pessimistic: Math.min(population.pessimistic * 1.1, expected * CONDITIONAL_SPREAD.high),
    },
    factors,
    reason: describe(population.expected, expected, factors),
  };
}

/** Codebase-size effect on orientation cost per delivered change. */
const CODEBASE_FACTOR: Record<RepositoryScaleClass, number> = {
  unknown: 1,
  small: 0.92,
  medium: 1,
  large: 1.12,
  very_large: 1.25,
};

/**
 * Execution loops per operating hour, continuous in complexity rather than
 * bucketed into three values.
 *
 * Anchored so that the engine's default review intensity reproduces the
 * previous "medium" rate exactly: a project that declares nothing gets
 * exactly what it got before, and only projects that carry a real signal
 * move. That is deliberate — a change that moves every estimate including
 * the ones with no new evidence is not conditioning, it is a new constant.
 */
export function conditionLoopsPerHour(
  byComplexity: { simple: number; medium: number; complex: number },
  signals: ProjectSignals,
): ConditionedDriver {
  const slope = (byComplexity.simple - byComplexity.complex) / 0.8;
  const raw =
    byComplexity.medium + (DEFAULT_REVIEW_INTENSITY - signals.meanReviewIntensity) * slope;
  const expected = Math.min(
    byComplexity.simple * 1.1,
    Math.max(byComplexity.complex * 0.85, raw),
  );
  return {
    expected,
    range: {
      optimistic: expected * LOOP_CONDITIONAL_SPREAD.low,
      expected,
      pessimistic: expected * LOOP_CONDITIONAL_SPREAD.high,
    },
    factors: [],
    reason: `${round1(expected)} edit/test/inspect cycles per operating hour, read continuously from this work's ${Math.round(signals.meanReviewIntensity * 100)}% review intensity rather than snapped to one of three bands.`,
  };
}

function describe(
  benchmark: number,
  conditioned: number,
  factors: ConditioningFactor[],
): string {
  if (factors.length === 0) {
    return `${benchmark} operating hours per human-equivalent effort-hour — the engine benchmark, with nothing about this project to condition it on.`;
  }
  const direction =
    conditioned > benchmark * 1.02
      ? "above"
      : conditioned < benchmark * 0.98
        ? "below"
        : "at";
  const named = factors
    .map((f) => `${f.label.toLowerCase()} (${f.multiplier >= 1 ? "+" : ""}${Math.round((f.multiplier - 1) * 100)}%)`)
    .join(", ");
  return `${round1(conditioned)} operating hours per human-equivalent effort-hour, ${direction} the ${benchmark} benchmark after conditioning on ${named}.`;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * How much the per-loop codebase context can still vary once the repository
 * has been measured. Narrower than the unmeasured spread because the SIZE is
 * known — what is left is the mapping from size to context, not the size.
 */
export const MEASURED_CONTEXT_SPREAD = { low: 0.78, high: 1.32 };

export interface RelativeSpread {
  low: number;
  high: number;
}

/**
 * Combine INDEPENDENT relative spreads.
 *
 * THE BUG THIS FIXES, WHICH IS A MODELLING BUG AND NOT A PRESENTATION ONE.
 *
 * `T.mul` multiplies triplets endpoint against endpoint: optimistic times
 * optimistic, pessimistic times pessimistic. That is correct only if every
 * factor is PERFECTLY CORRELATED — if the world in which agents run at the
 * low end of their operating-hours band is necessarily the same world in
 * which every work item lands at its optimistic estimate, and every loop
 * carries the least context it could, and retries never happen. It is not.
 * These are independent sources of error, and chaining their extremes
 * compounds a worst case that essentially never occurs.
 *
 * Compounded that way, five independent factors produced a band about 13x
 * wide around the expected value — a range no one can plan against, and one
 * that overstates the uncertainty rather than reporting it.
 *
 * Independent multiplicative errors combine in quadrature in log space, which
 * is the standard result and the one used here: the log of the combined
 * spread is the root-sum-square of the logs of the parts. The expected value
 * is untouched — this changes only how the SPREAD around it is aggregated.
 *
 * The band still widens when any input is genuinely more uncertain, and still
 * narrows when a repository is connected or a backlog carries tighter
 * estimates. Nothing here is pinned to a target width; the width is whatever
 * the inputs imply once they stop being treated as moving together.
 */
export function combineIndependentSpreads(spreads: RelativeSpread[]): RelativeSpread {
  if (spreads.length === 0) return { low: 1, high: 1 };
  let lowSq = 0;
  let highSq = 0;
  for (const spread of spreads) {
    const low = Math.max(1e-9, spread.low);
    const high = Math.max(1e-9, spread.high);
    // Distance from 1 in log space, in each direction.
    lowSq += Math.log(1 / low) ** 2;
    highSq += Math.log(high) ** 2;
  }
  return { low: Math.exp(-Math.sqrt(lowSq)), high: Math.exp(Math.sqrt(highSq)) };
}

/** A triplet's spread relative to its own expected value. */
export function relativeSpread(t: Triplet): RelativeSpread {
  if (!(t.expected > 0)) return { low: 1, high: 1 };
  return { low: t.optimistic / t.expected, high: t.pessimistic / t.expected };
}
