/**
 * Three-layer AI-usage estimation (pass-3 architecture):
 *
 *   Layer 1  inferAiWorkload    — infer the agent OPERATING workload from
 *                                 the plan context (strategy, packets,
 *                                 duration, staffed agents, benchmarks).
 *   Layer 2  calculateAiCost    — deterministic token-type × rate pricing
 *                                 against a company AI-cost profile.
 *   Layer 3  validateAiEstimate — independent plausibility checks with a
 *                                 bounded revision loop back to Layer 1.
 *
 * This replaces the retired tokens-per-EFFORT-HOUR formula (~45k tokens
 * per human-equivalent hour ⇒ ~$0.35/effort-hour ⇒ the "$17 AI-heavy
 * project"), which modeled AI as a single call-stream per task: no loops,
 * no repeated repository context, no cache/tool/reasoning tokens, no
 * concurrency, and no coupling to project duration.
 *
 * Everything here is pure and deterministic. Benchmarks are explicit,
 * labeled assumptions — never presented as company history. Company
 * history, when provided, calibrates the burn rate and is labeled as such.
 */
import type { Triplet } from "@cba/contracts";

import { T } from "./triplet";
import type { Assignment, WorkPacket } from "./types";
import type { AiModelPricing } from "./cost";

// ---------------------------------------------------------------------------
// Benchmarks (Layer 1 defaults — labeled, overridable, never "history")
// ---------------------------------------------------------------------------

export interface AiUsageBenchmarks {
  /** Concurrency cap per plan regardless of staffed agent quantity. */
  maxConcurrentAgents: number;
  /** Active agent-hours per working day in sustained execution. */
  activeHoursPerDay: number;
  /** Agentic loops (edit/test/inspect cycles) per active hour by complexity. */
  loopsPerHourByComplexity: { simple: number; medium: number; complex: number };
  /** Tokens consumed per loop, by billed token type (low/expected/high). */
  perLoopTokens: {
    /** Fresh, uncached prompt input per loop. */
    uncachedInput: Triplet;
    /** Repository/history context re-read per loop (cache-read billed). */
    cachedRead: Triplet;
    /** Tool definitions + tool results, billed at input rates. */
    tool: Triplet;
    /** Completion + billed reasoning tokens. */
    output: Triplet;
  };
  /** Cache writes as a fraction of cached reads (new context entering cache). */
  cacheWriteFractionOfCachedRead: number;
  /**
   * Retry/debugging multiplier applied to the NON-CACHED per-loop
   * components (uncached input, tool, output): retries extend a session
   * with incremental turns against already-cached context, so cached
   * re-reads scale with loops, not with retries.
   */
  retryDebugMultiplier: Triplet;
  /** Review-response iterations (addressing human review feedback). */
  reviewIterationMultiplier: Triplet;
  /**
   * Layer-3 INDEPENDENT top-down anchor: sustained tokens per active
   * agent-hour. Deliberately not derived from the per-loop model above so
   * bottom-up and top-down estimates can genuinely disagree.
   */
  topDownBurnPerAgentHour: Triplet;
}

export const DEFAULT_AI_USAGE_BENCHMARKS: AiUsageBenchmarks = {
  maxConcurrentAgents: 4,
  activeHoursPerDay: 8,
  loopsPerHourByComplexity: { simple: 10, medium: 8, complex: 6 },
  perLoopTokens: {
    uncachedInput: { optimistic: 4_000, expected: 6_000, pessimistic: 10_000 },
    cachedRead: { optimistic: 30_000, expected: 50_000, pessimistic: 80_000 },
    tool: { optimistic: 6_000, expected: 10_000, pessimistic: 18_000 },
    output: { optimistic: 1_500, expected: 2_500, pessimistic: 4_000 },
  },
  cacheWriteFractionOfCachedRead: 0.12,
  retryDebugMultiplier: { optimistic: 1.15, expected: 1.3, pessimistic: 1.55 },
  reviewIterationMultiplier: { optimistic: 1.05, expected: 1.12, pessimistic: 1.25 },
  topDownBurnPerAgentHour: { optimistic: 300_000, expected: 500_000, pessimistic: 900_000 },
};

/** Hard plausibility bounds used by Layer 3 (independent of benchmarks). */
const BURN_FLOOR_TOKENS_PER_AGENT_HOUR = 50_000;
const BURN_CEIL_TOKENS_PER_AGENT_HOUR = 5_000_000;
const COST_FLOOR_USD_PER_AGENT_HOUR = 0.05;
const COST_CEIL_USD_PER_AGENT_HOUR = 50;
const TOP_DOWN_BAND = 5;
const MAX_SAFE_TOKENS = 2 ** 50;
const MAX_REVISIONS = 3;

// ---------------------------------------------------------------------------
// Cost profile (Layer 2 input)
// ---------------------------------------------------------------------------

/** Optional customer/company override (mirrors contracts AiCostProfile). */
export interface AiCostProfileInput {
  source?: "customer_input" | "pricing_snapshot_default";
  rates?: {
    inputPer1M?: number;
    outputPer1M?: number;
    cacheReadPer1M?: number;
    cacheWritePer1M?: number;
  };
  /** 0-1 enterprise discount applied to provider token spend. */
  discountPct?: number;
  /** $/active agent-hour for internally hosted inference, when used. */
  internalComputePerAgentHourUsd?: number;
  /** Fixed monthly platform/seat subscription attributable to AI delivery. */
  subscriptionMonthlyUsd?: number;
  /** Share of the subscription attributed to this project (0-1). */
  subscriptionAttributionPct?: number;
  /** Provider tokens ride an existing committed-spend agreement. */
  committedSpend?: boolean;
}

export interface AiCostProfileResolved {
  source: "customer_input" | "pricing_snapshot_default" | "fallback_default";
  rates: {
    inputPer1M: number;
    outputPer1M: number;
    cacheReadPer1M: number;
    cacheWritePer1M: number;
  };
  /** True when cache rates were derived from the input rate, not provided. */
  cacheRatesDerived: boolean;
  discountPct: number;
  internalComputePerAgentHourUsd: number | null;
  subscriptionMonthlyUsd: number | null;
  subscriptionAttributionPct: number;
  committedSpend: boolean;
}

/** Blended public-ish anchor when no pricing snapshot exists at all. */
const FALLBACK_RATES = { inputPer1M: 3, outputPer1M: 15 };

export function resolveAiCostProfile(
  aiPricing: AiModelPricing | null,
  override?: AiCostProfileInput,
): AiCostProfileResolved {
  const baseInput = override?.rates?.inputPer1M ?? aiPricing?.inputPer1M ?? FALLBACK_RATES.inputPer1M;
  const baseOutput = override?.rates?.outputPer1M ?? aiPricing?.outputPer1M ?? FALLBACK_RATES.outputPer1M;
  const cacheProvided =
    override?.rates?.cacheReadPer1M !== undefined || override?.rates?.cacheWritePer1M !== undefined;
  return {
    source: override
      ? "customer_input"
      : aiPricing
        ? "pricing_snapshot_default"
        : "fallback_default",
    rates: {
      inputPer1M: baseInput,
      outputPer1M: baseOutput,
      // Anthropic-shaped defaults: cache reads ≈ 10% of input, writes ≈ 125%.
      cacheReadPer1M: override?.rates?.cacheReadPer1M ?? baseInput * 0.1,
      cacheWritePer1M: override?.rates?.cacheWritePer1M ?? baseInput * 1.25,
    },
    cacheRatesDerived: !cacheProvided,
    discountPct: override?.discountPct ?? 0,
    internalComputePerAgentHourUsd: override?.internalComputePerAgentHourUsd ?? null,
    subscriptionMonthlyUsd: override?.subscriptionMonthlyUsd ?? null,
    subscriptionAttributionPct: override?.subscriptionAttributionPct ?? 1,
    committedSpend: override?.committedSpend ?? false,
  };
}

// ---------------------------------------------------------------------------
// Layer 1 — operating-workload inference
// ---------------------------------------------------------------------------

export type AiUsageAssumptionSource =
  | "benchmark"
  | "company_history"
  | "customer_input"
  | "derived"
  | "pricing_snapshot";

export interface AssumptionWithSource {
  text: string;
  source: AiUsageAssumptionSource;
}

export interface AiWorkloadInputs {
  /** Composition template id — determines the operating strategy. */
  templateId: string;
  packets: WorkPacket[];
  assignments: Assignment[];
  durationWeeks: Triplet;
  /** Agents STAFFED on the plan (resource quantity), pre-cap. */
  agentQuantity: number;
  modelId?: string;
  benchmarks?: AiUsageBenchmarks;
  /** Company-history calibration: measured sustained burn per agent-hour. */
  calibration?: { tokensPerAgentHour: number };
  /** Layer-3 revision knobs; never set by callers directly. */
  revision?: {
    /** Uniform scale on the per-loop token components. */
    burnScale?: number;
    /** Floor on execution loops (one-call-per-task correction). */
    minLoops?: number;
  };
}

export interface AiWorkload {
  /** ai_heavy runs sustained; hybrids scale agent-days by the AI share. */
  strategy: "sustained" | "scaled";
  agents: number;
  activeHoursPerDay: number;
  workingDays: number;
  agentHours: number;
  loopsPerHour: number;
  loops: number;
  /** Share of total plan effort assigned to AI (0-1). */
  aiEffortShare: number;
  tokensByType: {
    uncachedInput: Triplet;
    cachedRead: Triplet;
    cacheWrite: Triplet;
    tool: Triplet;
    output: Triplet;
  };
  totalTokens: Triplet;
  modelMix: Array<{ modelId: string; share: number }>;
  assumptions: AssumptionWithSource[];
  drivers: string[];
}

function meanComplexityBand(
  packets: WorkPacket[],
  aiPacketIds: Set<string>,
): "simple" | "medium" | "complex" {
  const relevant = packets.filter((p) => aiPacketIds.has(p.id));
  if (relevant.length === 0) return "medium";
  // Proxy: reviewIntensity (0-1) tracks how demanding the work is; the
  // engine default (1/3) lands in "medium". Complexity is not stored on
  // packets, so this is a labeled derivation, not a measurement.
  const mean =
    relevant.reduce((sum, p) => sum + (p.reviewIntensity ?? 1 / 3), 0) / relevant.length;
  if (mean < 0.25) return "simple";
  if (mean < 0.5) return "medium";
  return "complex";
}

/**
 * Expected per-loop tokens INCLUDING the retry/review multipliers on the
 * non-cached components — the burn a calibration target or a Layer-3
 * revision must reproduce.
 */
function expectedPerLoopTokens(benchmarks: AiUsageBenchmarks): number {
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

export function inferAiWorkload(inputs: AiWorkloadInputs): AiWorkload | null {
  const benchmarks = inputs.benchmarks ?? DEFAULT_AI_USAGE_BENCHMARKS;
  const aiAssignments = inputs.assignments.filter((a) => a.executionMode === "ai_generation");
  if (aiAssignments.length === 0 || inputs.agentQuantity <= 0) return null;

  const packetById = new Map(inputs.packets.map((p) => [p.id, p]));
  const aiPacketIds = new Set(aiAssignments.map((a) => a.packetId));

  let aiEffortHours = 0;
  let totalEffortHours = 0;
  for (const assignment of inputs.assignments) {
    const packet = packetById.get(assignment.packetId);
    if (!packet) continue;
    const hours = packet.effortHours.expected * assignment.share;
    totalEffortHours += hours;
    if (assignment.executionMode === "ai_generation") aiEffortHours += hours;
  }
  const aiEffortShare = totalEffortHours > 0 ? aiEffortHours / totalEffortHours : 0;

  const agents = Math.max(1, Math.min(inputs.agentQuantity, benchmarks.maxConcurrentAgents));
  const sustained = inputs.templateId === "ai_heavy";
  const fullWorkingDays = Math.max(1, Math.ceil(inputs.durationWeeks.expected * 5));
  const workingDays = sustained
    ? fullWorkingDays
    : Math.max(1, Math.ceil(fullWorkingDays * aiEffortShare));
  const agentHours = agents * benchmarks.activeHoursPerDay * workingDays;

  const band = meanComplexityBand(inputs.packets, aiPacketIds);
  const loopsPerHour = benchmarks.loopsPerHourByComplexity[band];
  const rawLoops = agentHours * loopsPerHour;
  const minLoops = inputs.revision?.minLoops ?? 0;
  const loops = Math.max(rawLoops, minLoops);

  const assumptions: AssumptionWithSource[] = [];

  // Company-history calibration scales the per-loop token components
  // uniformly so the FINAL expected burn (multipliers included) matches
  // the measured rate; labeled accordingly. A Layer-3 revision multiplies
  // on top (its factor is computed from the calibrated burn).
  let scale = 1;
  if (inputs.calibration?.tokensPerAgentHour !== undefined) {
    const baselineBurn = expectedPerLoopTokens(benchmarks) * loopsPerHour;
    if (baselineBurn > 0 && inputs.calibration.tokensPerAgentHour > 0) {
      scale = inputs.calibration.tokensPerAgentHour / baselineBurn;
      assumptions.push({
        text: `Per-loop token sizes calibrated to measured company burn of ${Math.round(inputs.calibration.tokensPerAgentHour / 1000)}k tokens per active agent-hour.`,
        source: "company_history",
      });
    }
  }
  scale *= inputs.revision?.burnScale ?? 1;

  const per = benchmarks.perLoopTokens;
  const retry = benchmarks.retryDebugMultiplier;
  const review = benchmarks.reviewIterationMultiplier;
  const iterations = T.mul(retry, review);

  // Cached components scale with loops; non-cached components also scale
  // with retry/review iterations (incremental turns re-bill fresh input,
  // tool traffic, and output, but re-read context from cache).
  const cachedRead = T.scale(per.cachedRead, loops * scale);
  const cacheWrite = T.scale(cachedRead, benchmarks.cacheWriteFractionOfCachedRead);
  const uncachedInput = T.mul(T.scale(per.uncachedInput, loops * scale), iterations);
  const tool = T.mul(T.scale(per.tool, loops * scale), iterations);
  const output = T.mul(T.scale(per.output, loops * scale), iterations);

  const tokensByType = { uncachedInput, cachedRead, cacheWrite, tool, output };
  const totalTokens = T.sum([uncachedInput, cachedRead, cacheWrite, tool, output]);

  assumptions.push(
    {
      text: `${agents} concurrent agent${agents === 1 ? "" : "s"} × ${benchmarks.activeHoursPerDay} active hours × ${workingDays} working days = ${agentHours.toLocaleString("en-US")} active agent-hours (${sustained ? "sustained execution across the plan" : `scaled to the ${Math.round(aiEffortShare * 100)}% AI share of plan effort`}).`,
      source: "benchmark",
    },
    {
      text: `${loopsPerHour} execution loops per active hour, ~${Math.round(totalTokens.expected / Math.max(1, loops) / 1000)}k tokens per loop across context re-reads, tool traffic, and output.`,
      source: "benchmark",
    },
    {
      text: `Work complexity read as "${band}" from the profiled review intensity of the AI-assigned items.`,
      source: "derived",
    },
    {
      text: `Retry/debugging ×${retry.expected} and review-response ×${review.expected} applied to non-cached tokens; repository context is re-read from cache each loop.`,
      source: "benchmark",
    },
  );
  if (inputs.revision?.burnScale !== undefined && inputs.revision.burnScale !== 1) {
    assumptions.push({
      text: `Burn rate revised ×${inputs.revision.burnScale.toFixed(2)} by estimate validation to stay within plausible sustained-agent bounds.`,
      source: "derived",
    });
  }
  if (minLoops > 0 && loops > rawLoops) {
    assumptions.push({
      text: `Execution loops floored to ${Math.round(loops)} by estimate validation (the inferred rate fell below one loop per AI-assigned item).`,
      source: "derived",
    });
  }

  return {
    strategy: sustained ? "sustained" : "scaled",
    agents,
    activeHoursPerDay: benchmarks.activeHoursPerDay,
    workingDays,
    agentHours,
    loopsPerHour,
    loops,
    aiEffortShare: Math.round(aiEffortShare * 1000) / 1000,
    tokensByType,
    totalTokens,
    modelMix: [{ modelId: inputs.modelId ?? "unknown-model", share: 1 }],
    assumptions,
    drivers: [
      "repository context re-read per loop (largest share, cache-priced)",
      "execution loops per active agent-hour",
      "retry, debugging, and review-response iterations",
      "concurrent agents and project duration",
    ],
  };
}

// ---------------------------------------------------------------------------
// Layer 2 — deterministic cost
// ---------------------------------------------------------------------------

export interface AiCostResult {
  byType: {
    uncachedInput: Triplet;
    cachedRead: Triplet;
    cacheWrite: Triplet;
    tool: Triplet;
    output: Triplet;
  };
  providerTotal: Triplet;
  internalComputeUsd: Triplet;
  subscriptionAllocationUsd: Triplet;
  /** Everything this project consumes: provider + internal + subscription. */
  attributedTotal: Triplet;
  /** New spend the plan causes (committed spend absorbs provider tokens). */
  incrementalTotal: Triplet;
  assumptions: AssumptionWithSource[];
}

export function calculateAiCost(
  workload: AiWorkload,
  profile: AiCostProfileResolved,
): AiCostResult {
  const discount = 1 - Math.min(Math.max(profile.discountPct, 0), 1);
  const price = (tokens: Triplet, per1M: number): Triplet =>
    T.scale(tokens, (per1M / 1_000_000) * discount);

  const byType = {
    uncachedInput: price(workload.tokensByType.uncachedInput, profile.rates.inputPer1M),
    cachedRead: price(workload.tokensByType.cachedRead, profile.rates.cacheReadPer1M),
    cacheWrite: price(workload.tokensByType.cacheWrite, profile.rates.cacheWritePer1M),
    tool: price(workload.tokensByType.tool, profile.rates.inputPer1M),
    output: price(workload.tokensByType.output, profile.rates.outputPer1M),
  };
  const providerTotal = T.sum(Object.values(byType));

  const internalComputeUsd =
    profile.internalComputePerAgentHourUsd !== null
      ? T.fromNumber(workload.agentHours * profile.internalComputePerAgentHourUsd, 1)
      : T.zero();

  // Months ≈ working days / 21 (average working days per month).
  const months = workload.workingDays / 21;
  const subscriptionAllocationUsd =
    profile.subscriptionMonthlyUsd !== null
      ? T.fromNumber(
          profile.subscriptionMonthlyUsd * months * profile.subscriptionAttributionPct,
          1,
        )
      : T.zero();

  const attributedTotal = T.sum([providerTotal, internalComputeUsd, subscriptionAllocationUsd]);
  const incrementalTotal = profile.committedSpend
    ? T.sum([internalComputeUsd, subscriptionAllocationUsd])
    : attributedTotal;

  const rateSource: AiUsageAssumptionSource =
    profile.source === "customer_input"
      ? "customer_input"
      : profile.source === "pricing_snapshot_default"
        ? "pricing_snapshot"
        : "benchmark";
  const assumptions: AssumptionWithSource[] = [
    {
      text: `Token rates $${profile.rates.inputPer1M}/M input, $${profile.rates.outputPer1M}/M output, $${profile.rates.cacheReadPer1M.toFixed(2)}/M cache read, $${profile.rates.cacheWritePer1M.toFixed(2)}/M cache write${profile.discountPct > 0 ? `, ${Math.round(profile.discountPct * 100)}% contract discount` : ""} (${profile.source === "customer_input" ? "your AI cost profile" : profile.source === "pricing_snapshot_default" ? "pricing snapshot" : "fallback public rates"}).`,
      source: rateSource,
    },
  ];
  if (profile.cacheRatesDerived) {
    assumptions.push({
      text: "Cache-read and cache-write rates (10% and 125% of the input rate) derived from pricing snapshot; provide them in the AI cost profile to override.",
      source: "derived",
    });
  }
  if (profile.committedSpend) {
    assumptions.push({
      text: "Provider tokens ride an existing committed-spend agreement, so incremental spend excludes them (attributed spend still counts them).",
      source: "customer_input",
    });
  }
  if (profile.internalComputePerAgentHourUsd !== null) {
    assumptions.push({
      text: `Internal inference priced at $${profile.internalComputePerAgentHourUsd}/active agent-hour from your AI cost profile.`,
      source: "customer_input",
    });
  }
  if (profile.subscriptionMonthlyUsd !== null) {
    assumptions.push({
      text: `Seat/platform subscription $${profile.subscriptionMonthlyUsd}/month × ${months.toFixed(1)} months × ${Math.round(profile.subscriptionAttributionPct * 100)}% attribution allocated to this project.`,
      source: "customer_input",
    });
  }

  return {
    byType,
    providerTotal,
    internalComputeUsd,
    subscriptionAllocationUsd,
    attributedTotal,
    incrementalTotal,
    assumptions,
  };
}

// ---------------------------------------------------------------------------
// Layer 3 — independent validation + bounded revision
// ---------------------------------------------------------------------------

export type AiRevisionHint =
  | { kind: "target_burn"; tokensPerAgentHour: number; description: string }
  | { kind: "floor_loops"; minLoops: number; description: string };

export interface AiValidationFailure {
  layer: 1 | 2;
  code:
    | "NON_FINITE"
    | "TOKEN_OVERFLOW"
    | "NEGATIVE_COST"
    | "TRIPLET_ORDER"
    | "BURN_OUT_OF_RANGE"
    | "COST_PER_HOUR_OUT_OF_RANGE"
    | "TOP_DOWN_MISMATCH"
    | "ONE_CALL_PER_TASK"
    | "SCALE_IMPLAUSIBLY_SMALL"
    | "MONOTONICITY";
  detail: string;
  /** How a Layer-1 revision should respond; absent = not revisable. */
  revisionHint?: AiRevisionHint;
}

export interface AiAuditEntry {
  step: number;
  failures: AiValidationFailure[];
  change: string;
}

export interface AiValidationResult {
  status: "passed" | "revised" | "unresolved";
  revisions: number;
  failures: AiValidationFailure[];
  unresolved: string[];
}

function burnHint(tokensPerAgentHour: number): AiRevisionHint {
  return {
    kind: "target_burn",
    tokensPerAgentHour,
    description: `re-scale per-loop context sizes toward ${Math.round(tokensPerAgentHour / 1000)}k tokens per agent-hour (benchmark)`,
  };
}

/**
 * Independent validators over a finished workload + cost. Each check
 * re-derives its claim from raw outputs and independent constants — never
 * from Layer 1/2 intermediates (a validator that reuses the model under
 * test proves nothing).
 */
export function validateAiEstimate(
  workload: AiWorkload,
  cost: AiCostResult,
  profile: AiCostProfileResolved,
  benchmarks: AiUsageBenchmarks = DEFAULT_AI_USAGE_BENCHMARKS,
): AiValidationFailure[] {
  const failures: AiValidationFailure[] = [];
  const tokens = workload.totalTokens;
  const allNumbers = [
    ...Object.values(workload.tokensByType).flatMap((t) => [t.optimistic, t.expected, t.pessimistic]),
    ...Object.values(cost.byType).flatMap((t) => [t.optimistic, t.expected, t.pessimistic]),
    tokens.optimistic,
    tokens.expected,
    tokens.pessimistic,
    cost.providerTotal.expected,
    cost.attributedTotal.expected,
    cost.incrementalTotal.expected,
  ];

  // Finiteness/NaN guard first: everything downstream would be noise.
  if (allNumbers.some((n) => !Number.isFinite(n))) {
    failures.push({ layer: 2, code: "NON_FINITE", detail: "A token or cost value is not finite." });
    return failures;
  }
  if (tokens.pessimistic > MAX_SAFE_TOKENS) {
    failures.push({
      layer: 1,
      code: "TOKEN_OVERFLOW",
      detail: `Pessimistic tokens ${tokens.pessimistic.toExponential(2)} exceed the safe numeric range.`,
    });
  }
  if (
    cost.providerTotal.optimistic < 0 ||
    cost.attributedTotal.optimistic < 0 ||
    cost.incrementalTotal.optimistic < 0
  ) {
    failures.push({ layer: 2, code: "NEGATIVE_COST", detail: "A cost value is negative." });
  }
  for (const [name, t] of [
    ["totalTokens", tokens],
    ["providerTotal", cost.providerTotal],
    ["attributedTotal", cost.attributedTotal],
    ["incrementalTotal", cost.incrementalTotal],
  ] as const) {
    if (!T.isValid(t)) {
      failures.push({ layer: 2, code: "TRIPLET_ORDER", detail: `${name} range is out of order.` });
    }
  }

  // Unit/scale sanity: sustained tokens per active agent-hour.
  const burn = tokens.expected / Math.max(1, workload.agentHours);
  if (burn < BURN_FLOOR_TOKENS_PER_AGENT_HOUR || burn > BURN_CEIL_TOKENS_PER_AGENT_HOUR) {
    failures.push({
      layer: 1,
      code: "BURN_OUT_OF_RANGE",
      detail: `Expected burn ${Math.round(burn / 1000)}k tokens/agent-hour is outside the plausible sustained range [${BURN_FLOOR_TOKENS_PER_AGENT_HOUR / 1000}k, ${BURN_CEIL_TOKENS_PER_AGENT_HOUR / 1000}k].`,
      revisionHint: burnHint(
        burn < BURN_FLOOR_TOKENS_PER_AGENT_HOUR
          ? benchmarks.topDownBurnPerAgentHour.optimistic
          : benchmarks.topDownBurnPerAgentHour.pessimistic,
      ),
    });
  }

  // Cost per agent-hour (skip when custom economics legitimately move it).
  const customEconomics =
    profile.source === "customer_input" ||
    profile.discountPct > 0 ||
    profile.internalComputePerAgentHourUsd !== null;
  const costPerHour = cost.providerTotal.expected / Math.max(1, workload.agentHours);
  if (
    !customEconomics &&
    (costPerHour < COST_FLOOR_USD_PER_AGENT_HOUR || costPerHour > COST_CEIL_USD_PER_AGENT_HOUR)
  ) {
    failures.push({
      layer: costPerHour < COST_FLOOR_USD_PER_AGENT_HOUR ? 1 : 2,
      code: "COST_PER_HOUR_OUT_OF_RANGE",
      detail: `Provider cost $${costPerHour.toFixed(2)}/agent-hour is outside [$${COST_FLOOR_USD_PER_AGENT_HOUR}, $${COST_CEIL_USD_PER_AGENT_HOUR}] at standard rates.`,
      revisionHint:
        costPerHour < COST_FLOOR_USD_PER_AGENT_HOUR
          ? burnHint(benchmarks.topDownBurnPerAgentHour.expected)
          : undefined,
    });
  }

  // Bottom-up vs top-down: recompute the total from agent-hours × the
  // INDEPENDENT sustained-burn anchor and require agreement within 5×.
  const topDown = workload.agentHours * benchmarks.topDownBurnPerAgentHour.expected;
  if (tokens.expected < topDown / TOP_DOWN_BAND || tokens.expected > topDown * TOP_DOWN_BAND) {
    failures.push({
      layer: 1,
      code: "TOP_DOWN_MISMATCH",
      detail: `Bottom-up ${Math.round(tokens.expected / 1e6)}M tokens vs top-down ${Math.round(topDown / 1e6)}M (agent-hours × sustained burn) differ by more than ${TOP_DOWN_BAND}×.`,
      revisionHint: burnHint(benchmarks.topDownBurnPerAgentHour.expected),
    });
  }

  // Reasonableness: a sustained multi-week agent plan with trivial provider
  // cost is the retired formula's failure mode.
  if (
    workload.strategy === "sustained" &&
    workload.workingDays >= 10 &&
    cost.providerTotal.expected < 50 &&
    !customEconomics
  ) {
    failures.push({
      layer: 1,
      code: "SCALE_IMPLAUSIBLY_SMALL",
      detail: `A sustained ${workload.workingDays}-working-day agent plan priced at $${cost.providerTotal.expected.toFixed(2)} of provider usage is implausible at standard rates.`,
      revisionHint: burnHint(benchmarks.topDownBurnPerAgentHour.expected),
    });
  }

  return failures;
}

/**
 * One-call-per-task detection: fewer loops than AI-assigned items means the
 * workload model collapsed to single calls (the retired formula's shape).
 * Needs packet context, so it runs from estimateAiUsage.
 */
function validateLoopCoverage(workload: AiWorkload, aiPacketCount: number): AiValidationFailure[] {
  if (aiPacketCount > 0 && workload.loops < aiPacketCount) {
    return [
      {
        layer: 1,
        code: "ONE_CALL_PER_TASK",
        detail: `${Math.round(workload.loops * 100) / 100} execution loops for ${aiPacketCount} AI-assigned items — fewer than one loop per task means the workload model collapsed to single calls.`,
        revisionHint: {
          kind: "floor_loops",
          minLoops: aiPacketCount * 4,
          description: `floor execution loops to ${aiPacketCount * 4} (several per AI-assigned item)`,
        },
      },
    ];
  }
  return [];
}

/**
 * Monotonicity probes: re-run Layer 1/2 with a bumped retry multiplier,
 * extended duration (more agent-hours), and one more concurrent agent —
 * none may DECREASE expected tokens or provider cost.
 */
function monotonicityFailures(
  inputs: AiWorkloadInputs,
  profile: AiCostProfileResolved,
  baseline: { tokens: number; cost: number },
): AiValidationFailure[] {
  const failures: AiValidationFailure[] = [];
  const benchmarks = inputs.benchmarks ?? DEFAULT_AI_USAGE_BENCHMARKS;

  const probe = (label: string, probeInputs: AiWorkloadInputs) => {
    const w = inferAiWorkload(probeInputs);
    if (!w) return;
    const c = calculateAiCost(w, profile);
    if (w.totalTokens.expected + 1e-6 < baseline.tokens) {
      failures.push({
        layer: 2,
        code: "MONOTONICITY",
        detail: `${label} reduced expected tokens (${Math.round(w.totalTokens.expected / 1e6)}M < ${Math.round(baseline.tokens / 1e6)}M).`,
      });
    }
    if (c.providerTotal.expected + 1e-6 < baseline.cost) {
      failures.push({
        layer: 2,
        code: "MONOTONICITY",
        detail: `${label} reduced expected provider cost.`,
      });
    }
  };

  probe("Raising the retry multiplier", {
    ...inputs,
    benchmarks: {
      ...benchmarks,
      retryDebugMultiplier: T.scale(benchmarks.retryDebugMultiplier, 1.2),
    },
  });
  probe("Extending the duration (more agent-hours)", {
    ...inputs,
    durationWeeks: T.scale(inputs.durationWeeks, 1.5),
  });
  probe("Adding a concurrent agent", { ...inputs, agentQuantity: inputs.agentQuantity + 1 });
  return failures;
}

// ---------------------------------------------------------------------------
// Orchestrated estimate (infer → calculate → validate → revise, bounded)
// ---------------------------------------------------------------------------

export interface AiUsageEstimate {
  workload: AiWorkload;
  cost: AiCostResult;
  validation: AiValidationResult;
  audit: AiAuditEntry[];
  assumptions: AssumptionWithSource[];
}

export interface EstimateAiUsageInputs extends AiWorkloadInputs {
  costProfile?: AiCostProfileInput;
  aiPricing: AiModelPricing | null;
}

/**
 * Single entry point: Layer 1 → Layer 2 → Layer 3. On a revisable Layer-1
 * failure the failure's revisionHint is applied and the pipeline re-runs,
 * at most MAX_REVISIONS times; when failures remain the estimate returns
 * the best-supported range with status "unresolved" and explicit notes.
 * Returns null when the plan has no AI-executed work (nothing to meter).
 */
export function estimateAiUsage(inputs: EstimateAiUsageInputs): AiUsageEstimate | null {
  const benchmarks = inputs.benchmarks ?? DEFAULT_AI_USAGE_BENCHMARKS;
  const profile = resolveAiCostProfile(inputs.aiPricing, inputs.costProfile);
  const aiPacketCount = new Set(
    inputs.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  ).size;

  let workingInputs: AiWorkloadInputs = { ...inputs };
  let workload = inferAiWorkload(workingInputs);
  if (!workload) return null;
  let cost = calculateAiCost(workload, profile);

  const audit: AiAuditEntry[] = [];
  let revisions = 0;
  let failures: AiValidationFailure[] = [];

  for (let step = 0; step <= MAX_REVISIONS; step += 1) {
    failures = [
      ...validateAiEstimate(workload, cost, profile, benchmarks),
      ...validateLoopCoverage(workload, aiPacketCount),
    ];
    if (step === 0) {
      failures.push(
        ...monotonicityFailures(workingInputs, profile, {
          tokens: workload.totalTokens.expected,
          cost: cost.providerTotal.expected,
        }),
      );
    }

    const revisable = failures.find((f) => f.revisionHint !== undefined);
    if (failures.length === 0 || !revisable || step === MAX_REVISIONS) {
      audit.push({
        step,
        failures,
        change:
          failures.length === 0
            ? "validation passed"
            : !revisable
              ? "no revision available for the remaining failures"
              : "revision budget exhausted",
      });
      break;
    }

    const hint = revisable.revisionHint!;
    if (hint.kind === "target_burn") {
      const currentBurn = workload.totalTokens.expected / Math.max(1, workload.agentHours);
      const factor = hint.tokensPerAgentHour / Math.max(1, currentBurn);
      workingInputs = {
        ...workingInputs,
        revision: {
          ...workingInputs.revision,
          burnScale: (workingInputs.revision?.burnScale ?? 1) * factor,
        },
      };
      audit.push({
        step,
        failures,
        change: `revised Layer-1 burn ×${factor.toFixed(2)} toward ${Math.round(hint.tokensPerAgentHour / 1000)}k tokens/agent-hour (${revisable.code})`,
      });
    } else {
      workingInputs = {
        ...workingInputs,
        revision: {
          ...workingInputs.revision,
          minLoops: Math.max(workingInputs.revision?.minLoops ?? 0, hint.minLoops),
        },
      };
      audit.push({
        step,
        failures,
        change: `floored Layer-1 execution loops to ${hint.minLoops} (${revisable.code})`,
      });
    }
    revisions += 1;
    workload = inferAiWorkload(workingInputs)!;
    cost = calculateAiCost(workload, profile);
  }

  const unresolved = failures.map(
    (f) => `${f.code}: ${f.detail} Provide measured provider usage or an AI cost profile to resolve.`,
  );
  const validation: AiValidationResult = {
    status: failures.length === 0 ? (revisions > 0 ? "revised" : "passed") : "unresolved",
    revisions,
    failures,
    unresolved,
  };

  return {
    workload,
    cost,
    validation,
    audit,
    assumptions: [...workload.assumptions, ...cost.assumptions],
  };
}
