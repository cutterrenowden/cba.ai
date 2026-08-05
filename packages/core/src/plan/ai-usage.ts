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
 * ---------------------------------------------------------------------------
 * LAYER 1'S INTERIOR — SEVEN STAGES, NOT ONE FUNCTION (plan/layer1/)
 * ---------------------------------------------------------------------------
 *
 * Layer 1 is still ONE layer. Inside it, `inferAiWorkload` used to be ~900
 * interleaved lines making seven distinct predictions in one scope, sharing
 * local variables, with no way to test one without running all seven. They are
 * now seven named functions, each returning a structured result:
 *
 *   1 classifyProject          archetype, task mix, complexity, dependency
 *                              structure, security/policy sensitivity
 *   2 classifyRepository       size, file count, language mix, package and
 *                              service count, test density, dependency count,
 *                              monorepo complexity, expected change surface
 *   3 deriveEngineeringEffort  the backlog's hours, and WHICH route produced
 *                              them (declared, story points, engine default)
 *   4 classifyAiSuitability    per TASK: what AI can perform, assist with, or
 *                              cannot take — and the AI-addressable share
 *   5 planAiExecution          agents, concurrency, model mix, workflow type,
 *                              active hours, review/handoff pattern
 *   6 deriveAgentIntensity     active agent-hours per AI-supported hour
 *   7 deriveTokenBurn          tokens per active agent-hour, split into fresh
 *                              input, cached reads, cache writes, tool/test
 *                              context and output
 *
 * and Layer 2 multiplies the last four out, deterministically and visibly:
 *
 *   AI-supported effort = effort x AI-addressable share       (3 x 4)
 *   agent-hours         = AI-supported effort x intensity      (x 6)
 *   tokens              = agent-hours x burn per agent-hour    (x 7)
 *
 * Every predicted quantity in those stages records where it came from, from
 * one closed set: repository_metadata, customer_data, company_history,
 * benchmark, project_class_default, layer1_inference, unavailable. A benchmark
 * cannot be labeled company history — the guard requires a measurement to name
 * its sample size and forbids a benchmark from quoting one — and stage defects
 * join `driverProblems`, which Layer 3 raises as `DRIVER_INTEGRITY`.
 *
 * THE SPLIT MOVED NO NUMBER. Every load-bearing expression in the stages is
 * the expression this function already evaluated, in the same order, so the
 * results are identical rather than equivalent. `layer1.invariance.test.ts`
 * pins each stage output against the finished workload on a matrix of shapes,
 * with exact equality rather than a tolerance, so a clarification that quietly
 * became a retune fails a test instead of shipping.
 *
 * Several readings the stages now produce — task type, test density,
 * dependency structure, change surface, language mix — are REPORTED and not
 * multiplied, each with the reason stated on the fact itself. Wiring any of
 * them in would move published numbers on evidence this system does not hold.
 *
 * WORK-BOUND OPERATING HOURS (plan-engine-v8). Agent-hours are a function
 * of the AI WORK and nothing else:
 *
 *   agentHours = max(aiEffortHours × agentHoursPerEffortHour,
 *                    aiAssignedItems × MIN_AGENT_HOURS_PER_AI_ITEM)
 *
 * `aiEffortHours` is the share-weighted human-equivalent effort of
 * AI-ASSIGNED packets, so the hybrid strategies need no ad-hoc "scale
 * working days by the AI share" haircut — the work term expresses that
 * directly, and correctly, for every strategy.
 *
 * Why the calendar is NOT in that formula. v5 billed
 * `agents × activeHoursPerDay × workingDays` alone, so a plan stretched
 * from 41 to 98 working days by human review waits billed proportionally
 * more AI tokens for identical work. v7 corrected that with
 * `min(calendarCapacity, workDrivenNeed)` — which fixed the stretch
 * direction and broke the COMPRESSED one: raising declared review capacity
 * from 3.2 to 80 h/week squeezed the same backlog into 14 working days,
 * pushed the calendar term below the work requirement, and cut the forecast
 * from 418M tokens / $540 to 297M / $390 for work that never changed
 * (evaluator reproduction on the rendered app). A cap is the same error
 * with the opposite sign: it makes consumption a function of elapsed time
 * in one direction instead of both.
 *
 * Tokens are consumed by doing the work, so the estimate follows the work
 * in BOTH directions. `calendarCapacityHours` is still computed and
 * reported, but as INFORMATION — a feasibility read on whether the
 * schedule's elapsed days can hold the operating hours the work needs. When
 * it cannot, that is a fact about the SCHEDULE (it assumes more concurrency
 * or longer agent days than the plan staffs), and the estimate says so
 * instead of quietly discounting the bill.
 *
 * This is NOT a return of the retired effort→tokens shortcut. Effort only
 * decides how LONG agents operate; tokens still come from loops × per-loop
 * context, so burn per agent-hour stays in the validated 300k–900k band
 * (~1.3M tokens per AI effort-hour at the default benchmarks — ~30× the
 * retired 45k/effort-hour rig, which Layer 3 still rejects).
 *
 * Everything here is pure and deterministic. Benchmarks are explicit,
 * labeled assumptions — never presented as company history. Company
 * history, when provided, calibrates the burn rate and is labeled as such.
 *
 * ---------------------------------------------------------------------------
 * TOKEN CATEGORY PARTITION — are tool tokens double-counted? (the verdict)
 * ---------------------------------------------------------------------------
 *
 * The five categories in `tokensByType` are a PARTITION: disjoint sets whose
 * union is `totalTokens`. Nothing is counted twice, and nothing is folded
 * silently into something else. `AI_TOKEN_CATEGORIES` states this as data and
 * `reconcileAiUsage` renders it as a ledger; `ai-usage.partition.test.ts`
 * pins it by perturbing one benchmark knob at a time and requiring that
 * exactly one output category moves.
 *
 * Specifically on tool traffic — the category most at risk of being counted
 * twice, because providers do NOT bill it separately:
 *
 *   `tool` is a SEPARATE, DISJOINT category from `uncachedInput` and
 *   `cachedRead`, and it is BILLED AT THE INPUT RATE.
 *
 * That is a partition of the provider's single `input_tokens` figure into two
 * modeled parts, not an extra charge on top of it:
 *
 *   provider input_tokens (billed at inputPer1M) = uncachedInput + tool
 *   provider cache_read_input_tokens             = cachedRead
 *   provider cache_creation_input_tokens         = cacheWrite
 *   provider output_tokens (incl. billed reasoning) = output
 *
 * `reconcileAiUsage(...).billedInputTokens` is exactly `uncachedInput + tool`
 * and is the figure that would appear on an invoice line for input.
 *
 * The categories are disjoint because they cover different content in
 * different loops:
 *   - `uncachedInput` is THIS loop's fresh prompt turn (instruction, diff,
 *     newly-read file content) that is not served from cache.
 *   - `tool` is THIS loop's tool DEFINITIONS plus tool RESULTS.
 *   - `cachedRead` is the conversation/repository PREFIX re-read from cache.
 *     Earlier loops' tool results have by then become part of that prefix,
 *     so they are billed once as `tool` when they arrive and thereafter as
 *     `cachedRead` — a different, cheaper category, for a different loop.
 *
 * Getting this wrong is expensive in both directions and the standard treats
 * it as a correctness bug either way: counting tool traffic in BOTH
 * `uncachedInput` and `tool` would inflate every estimate (here, +18% tokens
 * and +27% of the input line), while folding it silently into fresh input
 * would deflate the visible driver breakdown and hide the second-largest
 * cost line ($242 of $898 in the reconciled reference case).
 *
 * ---------------------------------------------------------------------------
 * STATED CONVENTION — retries and cache reads (reviewable, not settled)
 * ---------------------------------------------------------------------------
 *
 * `retryDebugMultiplier` and `reviewIterationMultiplier` scale the NON-CACHED
 * components only. The convention this encodes is that `perLoopTokens.cachedRead`
 * is an ALL-IN per-loop cache-read budget: a loop's retry turns re-read the
 * same prefix that the loop's 50k already covers.
 *
 * The alternative reading is that every additional turn is an additional
 * REQUEST and providers bill `cache_read_input_tokens` per request, so cache
 * reads should scale with iterations too. On the reconciled reference case
 * that alternative gives 879.7M tokens / $936.44 instead of 690.0M / $898.49:
 * +27.5% tokens, +4.2% cost (cache reads are the cheapest input line, so the
 * dollar impact is small). Both readings keep burn inside the validated
 * 300k–900k tokens/agent-hour band (663k now, 846k under the alternative).
 *
 * It is left as-is deliberately: the choice is not settled by any evidence
 * this system holds, and moving the headline token figure 27% on an
 * unevidenced reading would be exactly the kind of unsupported adjustment
 * the accuracy standard forbids. `ai-usage.partition.test.ts` PINS the
 * current asymmetry so it cannot change silently, and `scaleChecks` reports
 * it as an open modeling question. Recorded per-request actuals
 * (`ai-actuals.ts`) would settle it.
 *
 * ---------------------------------------------------------------------------
 * WHAT LAYER 3 CAN AND CANNOT CHECK (read this before trusting a number)
 * ---------------------------------------------------------------------------
 *
 * Arithmetic reconciliation is not forecast validation. Layer 3 answers both
 * questions separately and reports, per method, whether it could answer at
 * all — see `AiValidationResult.scaleChecks`.
 *
 * The honest limits today:
 *
 *  - `bottom_up_vs_top_down` (agentHours × sustained burn vs loops × per-loop
 *    context) SHARES `agentHours` with Layer 1. It validates the per-hour
 *    TOKEN MODEL and is blind to an error in the operating-hours driver
 *    itself. Same for `burn_per_agent_hour`, `cost_per_agent_hour` and
 *    `agent_hours_proportionate`: every one of them is invariant under
 *    scaling `aiEffortHours`. A 10× error in the upstream effort estimate
 *    propagates 10× into the forecast and NONE of those checks move.
 *  - `tokens_per_work_item` is the one bounds check that does not share that
 *    driver: it is keyed on the AI-assigned ITEM COUNT, which comes from the
 *    customer's backlog rather than from any estimate, so an order-of-magnitude
 *    effort error does move it. Its band is deliberately order-of-magnitude
 *    wide, and it is a benchmark, not measured history.
 *  - `repository_scale` is NOT AVAILABLE. `perLoopTokens.cachedRead` is
 *    described as "repository context re-read per loop" and carries ~60% of
 *    the tokens, but no repository signal exists anywhere in this system
 *    (no VCS integration, no lines-of-code, file-count or codebase-size
 *    input). A 5k-line service and a 5M-line monorepo produce identical
 *    per-loop cached reads. This is the largest unvalidated term in the
 *    model and cannot be closed from inside this module.
 *  - `company_history_burn` runs when `evidence` is supplied (from
 *    `deriveAiScaleEvidence` in ai-actuals.ts). Since plan-engine-v11
 *    `scenario.ts` supplies it from a workspace's recorded AI actuals, so on
 *    a workspace with at least three qualifying outcomes this check IS backed
 *    by measurement. Deliberate asymmetry: the Layer-1 calibration derived
 *    from the same actuals is plausibility-gated (it CHANGES the estimate),
 *    while this evidence is ungated (it only CHECKS it), so an implausible
 *    measurement is still reported rather than suppressed.
 *  - `comparable_completed_projects` reports `unavailable` on every
 *    workspace: no corpus of comparable projects exists to check against.
 */
import type { Triplet } from "@cba/contracts";

import { T } from "./triplet";
import type { Assignment, WorkPacket } from "./types";
import type { AiModelPricing } from "./cost";
import {
  assertDriverIntegrity,
  driver,
  point,
  type AiDriver,
  type DriverOrigin,
} from "./ai-drivers";
import type { RepositoryScaleClass, RepositorySignals } from "./repo-signals";
import { combineIndependentSpreads, relativeSpread } from "./ai-conditioning";
import {
  computeTopDown,
  OPERATING_HOURS_PER_ITEM,
  type TopDownResult,
} from "./ai-topdown";
import { MIN_AGENT_HOURS_PER_AI_ITEM } from "./layer1/constants";
import { meanComplexityBand } from "./layer1/project-classification";
import { runLayer1Pipeline, type Layer1Pipeline } from "./layer1/pipeline";

// ---------------------------------------------------------------------------
// Benchmarks (Layer 1 defaults — labeled, overridable, never "history")
// ---------------------------------------------------------------------------

export interface AiUsageBenchmarks {
  /** Concurrency cap per plan regardless of staffed agent quantity. */
  maxConcurrentAgents: number;
  /** Active agent-hours per working day in sustained execution. */
  activeHoursPerDay: number;
  /**
   * Agent OPERATING hours spent per human-equivalent effort-hour of
   * AI-assigned work — the work-driven bound on how long agents run.
   *
   * A packet's effortHours is the human-equivalent effort to deliver it.
   * Agent operating hours are summed across concurrently running agents
   * and are spent on more than the delivered change: exploration and
   * context re-establishment a human carries in their head, test/verify
   * cycles, failure diagnosis, discarded attempts, parallel agents working
   * the same item, and review-response rework. Sustained agentic delivery
   * therefore spends MORE than one operating hour per delivered
   * human-equivalent hour — expected 2.0, with 1.2 for a disciplined
   * single-agent-per-item setup with high first-pass success and 4.0 for
   * heavy parallel exploration on complex work.
   *
   * Deliberately an OPERATING-TIME benchmark, never a token benchmark:
   * it sets how long agents run, and tokens remain loops × per-loop
   * context. The expected value drives the point estimate (agent-hours is
   * a scalar operating quantity here, like activeHoursPerDay and
   * loopsPerHour; token uncertainty is carried by perLoopTokens); the
   * low/high values document the spread and are overridable per company.
   */
  agentHoursPerEffortHour: Triplet;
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
  agentHoursPerEffortHour: { optimistic: 1.2, expected: 2, pessimistic: 4 },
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
/**
 * Independent ceiling on operating hours per AI effort-hour, used by Layer
 * 3 to catch agent-hours grossly disproportionate to the AI work — the
 * calendar-billing defect this module was corrected for (the originally
 * reported case ran 1,312 agent-hours against 235 AI effort-hours ≈ 5.6).
 * Deliberately ABOVE the labeled benchmark's pessimistic 4.0 so a company
 * that legitimately runs heavy parallel exploration is not flagged, and
 * deliberately NOT read from the benchmarks so a bad benchmark override
 * cannot silence its own validator.
 *
 * Still load-bearing now that the calendar no longer caps agent-hours: it
 * is the guard on the WORK term itself. A benchmark override that claims
 * 40 operating hours per effort-hour, or a per-item floor that dominates a
 * near-zero-effort backlog, trips it exactly as a calendar-driven number
 * used to.
 */
const AGENT_HOURS_PER_EFFORT_HOUR_CEIL = 5;
/**
 * Floor on work-driven operating hours, declared with the intensity stage that
 * applies it (`layer1/constants.ts`) and re-exported here because that is the
 * path the scheduler already imports it from (timeline.ts): a plan may not
 * schedule an AI item in less operating time than the estimate bills for it,
 * or the schedule and the feasibility read disagree.
 */
export { MIN_AGENT_HOURS_PER_AI_ITEM };
const TOP_DOWN_BAND = 5;
const MAX_SAFE_TOKENS = 2 ** 50;
const MAX_REVISIONS = 3;

/**
 * Layer-3 bounds on tokens per AI-ASSIGNED WORK ITEM. The only scale bound in
 * this module that is NOT invariant under a mis-scaled effort estimate: item
 * count comes from the customer's backlog, effort-hours come from an
 * estimate, so an order-of-magnitude effort error moves this ratio and
 * nothing else here.
 *
 * Deliberately order-of-magnitude wide — it is a "this cannot be a work item"
 * test, not a precision test, and it is a labeled BENCHMARK, not measured
 * history:
 *  - floor 100k: `MIN_AGENT_HOURS_PER_AI_ITEM` (1 hour) at the burn floor
 *    (50k/agent-hour) is 50k; a delivered-and-reviewed item runs at least a
 *    couple of loops. Below 100k the model has collapsed to single calls.
 *  - ceiling 1e9: at the validated band's OPTIMISTIC 300k tokens/agent-hour
 *    that is 3,333 agent-hours — roughly 20 agent-months on one tracked
 *    item. Past that the backlog decomposition, not the token model, is what
 *    is wrong, so this failure carries NO revision hint: it is reported, not
 *    silently rescaled.
 */
const TOKENS_PER_AI_ITEM_FLOOR = 100_000;
const TOKENS_PER_AI_ITEM_CEIL = 1_000_000_000;
/**
 * Independent ceiling on the context carried by ONE model request
 * (fresh input + cache read + tool traffic). Not read from the benchmarks, so
 * a benchmark override cannot silence it. 2M is deliberate headroom over the
 * largest context window in this project's own pricing snapshot (1,050,000),
 * so the check catches unit errors — a per-loop context entered in the wrong
 * order of magnitude — rather than a model choice.
 */
const MAX_CONTEXT_TOKENS_PER_REQUEST = 2_000_000;
/**
 * Sustained agentic delivery always includes failed attempts, debugging and
 * review-response turns. An effective iteration multiplier at or below this
 * means retries were not modeled at all — the single easiest way to publish a
 * forecast that is quietly ~30% low.
 */
const MIN_ITERATION_MULTIPLIER = 1.05;
/** Floor a `floor_iterations` revision restores. Independent of benchmarks. */
const REVISED_ITERATION_MULTIPLIER = 1.15;
/**
 * Cache-mix plausibility. Only the HIGH side is bounded: a setup with no
 * prompt caching at all is a real (if expensive) configuration, so a low
 * cached share is not a defect. A share above this means the model claims
 * essentially no fresh input per turn, which fabricates a ~10× discount
 * because cache reads price at ~10% of input.
 */
const MAX_CACHE_SHARE_OF_INPUT = 0.98;
/**
 * Sanity band on published token rates, used to catch a per-1k rate entered
 * as a per-1M rate (and the reverse). Every commercial model in this
 * project's pricing snapshot sits inside it, with output ≥ input on all 87
 * entries.
 */
const RATE_CEIL_INPUT_PER_1M = 100;
const RATE_CEIL_OUTPUT_PER_1M = 1_000;
/** Divergence from MEASURED company burn that Layer 3 will not publish through. */
const COMPANY_HISTORY_BAND = 3;

/**
 * The token categories as DATA: what each covers, which provider line bills
 * it, and the fact that they are mutually exclusive. Exported so surfaces and
 * tests read one declaration instead of restating the partition in prose.
 *
 * See the module header for why `tool` is its own category rather than being
 * folded into `uncachedInput`.
 */
export const AI_TOKEN_CATEGORIES = [
  {
    key: "uncachedInput",
    /** Which rate in `AiCostProfileResolved.rates` prices it. */
    billedAt: "inputPer1M",
    /** The provider usage field this maps onto. */
    providerLine: "input_tokens",
    label: "Fresh input",
    covers: "This loop's fresh prompt turn that is not served from cache.",
  },
  {
    key: "cachedRead",
    billedAt: "cacheReadPer1M",
    providerLine: "cache_read_input_tokens",
    label: "Cached context read",
    covers:
      "The conversation and repository prefix re-read from cache each loop, including earlier loops' tool results once they have entered the prefix.",
  },
  {
    key: "cacheWrite",
    billedAt: "cacheWritePer1M",
    providerLine: "cache_creation_input_tokens",
    label: "Cache write",
    covers: "New context entering the cache, as a fraction of what is read back.",
  },
  {
    key: "tool",
    billedAt: "inputPer1M",
    providerLine: "input_tokens",
    label: "Tool traffic",
    covers:
      "This loop's tool definitions and tool results. Disjoint from fresh input and from cached context; billed at the input rate, on the same provider line as fresh input.",
  },
  {
    key: "output",
    billedAt: "outputPer1M",
    providerLine: "output_tokens",
    label: "Output",
    covers: "Completion tokens, including billed reasoning tokens where a model bills them.",
  },
] as const;

export type AiTokenCategoryKey = (typeof AI_TOKEN_CATEGORIES)[number]["key"];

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
  /**
   * The plan's execution phases, from `derivePhaseBands(plan, schedule)` —
   * the SAME partition the customer's timeline is drawn from, so the
   * per-phase workload and the per-phase costs beside it can never describe
   * different phases.
   *
   * Optional. With none supplied the whole plan is treated as a single band,
   * which reproduces the pre-phase arithmetic exactly — that is what keeps
   * direct callers and the existing scale anchors bit-identical.
   */
  phases?: AiPhaseBandInput[];
  /**
   * Aggregate repository metadata (`repo-signals.ts`). Sizes the codebase
   * context an agent re-reads each loop — the single largest term in the
   * forecast, and until now a constant. Absent means no repository is known,
   * and the benchmark is kept and labeled as one.
   */
  repositorySignals?: RepositorySignals;
  /**
   * Company-history calibration: measured sustained burn per agent-hour.
   *
   * `sampleSize` is optional and is not supplied by `scenario.ts` today. Layer
   * 1 cannot label a rate as measured company history without it — the
   * provenance guard requires a measurement to name the observations behind it
   * — so a calibration that arrives without one is labeled as this
   * workspace's data rather than as measured history. That is a reporting
   * difference only; the rate calibrates the burn either way.
   */
  calibration?: { tokensPerAgentHour: number; sampleSize?: number };
  /** Layer-3 revision knobs; never set by callers directly. */
  revision?: {
    /** Uniform scale on the per-loop token components. */
    burnScale?: number;
    /** Floor on execution loops (one-call-per-task correction). */
    minLoops?: number;
    /** Hard cap on agent operating hours (disproportion correction). */
    maxAgentHours?: number;
    /** Floor on the effective retry × review iteration multiplier. */
    minIterationMultiplier?: number;
  };
}

/**
 * A phase as Layer 1 receives it: which work items, and the schedule window.
 * Structurally `PhaseBand` from phases.ts, restated here so ai-usage.ts does
 * not import the presentation module it is upstream of.
 */
export interface AiPhaseBandInput {
  index: number;
  /** Display name, when the caller already has one. */
  name?: string;
  packetIds: string[];
  startWeek: number;
  finishWeek: number;
}

/**
 * The workload Layer 1 infers FOR ONE PHASE. Plan totals are the sum of these
 * by construction — every quantity below `loops` is linear in `loops`, so the
 * parts reconcile to the whole exactly, in all three bands, with no allocation
 * step and no rounding to reconcile.
 */
export interface AiPhaseWorkload {
  index: number;
  name: string;
  startWeek: number;
  finishWeek: number;
  /** Elapsed working days of THIS phase's window. */
  workingDays: number;
  /** Work items in this phase that AI executes. */
  aiItemCount: number;
  /** Human-equivalent effort-hours of this phase's AI-assigned work. */
  aiEffortHours: number;
  /** Human-equivalent effort-hours this phase keeps with people. */
  humanOwnedEffortHours: number;
  /**
   * Agents that can run concurrently in this phase: never more than the plan
   * staffs, and never more than there are items to work on — one agent cannot
   * be two agents, and two agents cannot both own one tracked item.
   */
  concurrentAgents: number;
  agentHours: number;
  complexityBand: "simple" | "medium" | "complex";
  loopsPerHour: number;
  loops: number;
  tokensByType: {
    uncachedInput: Triplet;
    cachedRead: Triplet;
    cacheWrite: Triplet;
    tool: Triplet;
    output: Triplet;
  };
  totalTokens: Triplet;
  /** The phase-level drivers, each with its own range and provenance. */
  drivers: AiDriver[];
}

export interface AiWorkload {
  /** Operating intent of the template: ai_heavy runs agents sustained. */
  strategy: "sustained" | "scaled";
  agents: number;
  activeHoursPerDay: number;
  /** Elapsed working days of the plan (calendar), NOT agent busy days. */
  workingDays: number;
  /** Billed agent operating hours — the work-driven need (Layer-3 capped). */
  agentHours: number;
  /**
   * INFORMATIONAL: agents × activeHoursPerDay × workingDays. What the
   * plan's elapsed schedule could hold at the staffed concurrency. Never a
   * cap on `agentHours` — see the module header.
   */
  calendarCapacityHours: number;
  /** Work-driven need: aiEffortHours × agentHoursPerEffortHour (floored). */
  workDrivenAgentHours: number;
  /**
   * True when the AI work needs MORE operating hours than the plan's
   * elapsed working days can hold at this concurrency — a schedule
   * feasibility signal (more agents or longer agent days are implied), not
   * a reason to bill less.
   */
  exceedsCalendarCapacity: boolean;
  /** Agent-hours expressed as full execution days (agentHours / (agents × h/day)). */
  executionDays: number;
  loopsPerHour: number;
  loops: number;
  /**
   * The three quantities with declared ranges, AS RANGES — the ones the
   * published band used to pin at their expected value while the page
   * displayed their spread. Expected equals the scalar beside each, so
   * nothing that reads the scalar sees a different number.
   */
  agentHoursRange: Triplet;
  loopsRange: Triplet;
  aiEffortRange: Triplet;
  /** Human-equivalent effort-hours of AI-ASSIGNED work (share-weighted). */
  aiEffortHours: number;
  /** Share of total plan effort assigned to AI (0-1). */
  aiEffortShare: number;
  /**
   * Distinct AI-assigned work packets. Carried on the workload so Layer 3 can
   * bound the estimate against the BACKLOG rather than against the effort
   * estimate — the one scale axis here that is not invariant under a
   * mis-scaled `aiEffortHours` (see the module header).
   */
  aiItemCount: number;
  /**
   * Effective retry × review-response multiplier applied to the non-cached
   * per-loop components. Reported so the number of billed REQUESTS
   * (`loops × iterationMultiplier`) is derivable from outputs alone, and so
   * Layer 3 can detect an estimate that models no rework at all.
   */
  iterationMultiplier: Triplet;
  retryDebugMultiplier: Triplet;
  reviewIterationMultiplier: Triplet;
  /**
   * Resolved per-LOOP token sizes after company calibration and any Layer-3
   * revision, BEFORE the iteration multipliers. This is the per-loop context
   * the estimate actually used, as opposed to the benchmark it started from.
   */
  perLoopTokens: {
    uncachedInput: Triplet;
    cachedRead: Triplet;
    cacheWrite: Triplet;
    tool: Triplet;
    output: Triplet;
  };
  /**
   * Expected context carried by ONE model request: all input-side tokens
   * divided by `loops × iterationMultiplier`. Compared by Layer 3 against an
   * independent per-request ceiling — the check that catches a per-loop
   * context entered in the wrong order of magnitude.
   */
  contextPerRequestTokens: number;
  /** Expected cached share of input-side tokens (cache-hit assumption, 0-1). */
  cacheHitShareOfInput: number;
  tokensByType: {
    uncachedInput: Triplet;
    cachedRead: Triplet;
    cacheWrite: Triplet;
    tool: Triplet;
    output: Triplet;
  };
  totalTokens: Triplet;
  /** Headline band plus scope/operating-hours uncertainty. Evidence only. */
  totalTokensWithScopeUncertainty: Triplet;
  modelMix: Array<{ modelId: string; share: number }>;
  assumptions: AssumptionWithSource[];
  drivers: string[];
  /**
   * Per-phase workload. Always at least one entry; a plan with no phase bands
   * supplied gets a single band covering the whole plan, which is why the
   * pre-phase arithmetic is preserved exactly for direct callers.
   *
   * `sum(phases[i].totalTokens) === totalTokens` in all three bands, and the
   * same holds per token category and for agentHours and loops. Pinned by
   * test rather than asserted here.
   */
  phases: AiPhaseWorkload[];
  /**
   * The structured drivers this workload was inferred FROM, each carrying a
   * range, an origin, a reason, whether it is company-specific, and the factor
   * most likely to move it. This is what Layer 1 emits; the token totals above
   * are what Layer 2 multiplies out of it.
   */
  driverSet: AiDriver[];
  /**
   * Structural defects in `driverSet` OR in the seven Layer-1 stages below.
   * Non-empty is a Layer-1 bug, and Layer 3 raises it as `DRIVER_INTEGRITY`.
   */
  driverProblems: string[];
  /** What the repository said, and whether it was known at all. */
  repository: {
    scale: RepositoryScaleClass;
    linesOfCode: number | null;
    /** True when repository metadata sized the per-loop codebase context. */
    sizedTheContext: boolean;
    basis: string;
  };
  /**
   * THE SEVEN STAGES THIS WORKLOAD WAS INFERRED BY, individually inspectable.
   *
   * Layer 1 is still ONE layer; this is its interior made explicit. Each stage
   * is a separate function in `plan/layer1/` with its own result and its own
   * tests: project classification, repository classification, engineering
   * effort, AI suitability, AI execution plan, agent intensity, token burn.
   * Every predicted quantity in them carries a provenance from one closed
   * vocabulary, and a benchmark cannot be labeled company history — the guard
   * requires a measurement to name its sample size, and forbids a benchmark
   * from quoting one.
   *
   * Purely additive: every field above is computed from these stages, and
   * `layer1.invariance.test.ts` pins the two against each other so the
   * decomposition cannot drift away from the total it decomposes.
   */
  layer1: Layer1Pipeline;
}

export function inferAiWorkload(inputs: AiWorkloadInputs): AiWorkload | null {
  const benchmarks = inputs.benchmarks ?? DEFAULT_AI_USAGE_BENCHMARKS;
  const aiAssignments = inputs.assignments.filter((a) => a.executionMode === "ai_generation");
  if (aiAssignments.length === 0 || inputs.agentQuantity <= 0) return null;

  const aiPacketIds = new Set(aiAssignments.map((a) => a.packetId));

  // -------------------------------------------------------------------------
  // THE SEVEN STAGES (plan/layer1/).
  //
  // Layer 1 is still ONE layer. This runs its interior as seven named,
  // individually testable functions instead of ~900 interleaved lines: what
  // kind of project this is, what kind of codebase it lands in, how much
  // engineering it takes, how much of that an agent can do, how the agents are
  // operated, how hard they run, and what a running hour costs in tokens.
  //
  // Every load-bearing expression in them is the expression this function
  // already evaluated, moved rather than rewritten, so the numbers below are
  // the numbers this function has always produced. What is new is that each
  // one is now attributable: `layer1.facts` carries a provenance from one
  // closed vocabulary for every predicted quantity, and `layer1.problems` is
  // non-empty exactly when a stage claims a strength its evidence cannot
  // support.
  // -------------------------------------------------------------------------
  const layer1 = runLayer1Pipeline({
    templateId: inputs.templateId,
    packets: inputs.packets,
    assignments: inputs.assignments,
    durationWeeks: inputs.durationWeeks,
    agentQuantity: inputs.agentQuantity,
    benchmarks,
    ...(inputs.modelId ? { modelId: inputs.modelId } : {}),
    ...(inputs.repositorySignals ? { repositorySignals: inputs.repositorySignals } : {}),
    ...(inputs.calibration ? { calibration: inputs.calibration } : {}),
    ...(inputs.revision ? { revision: inputs.revision } : {}),
  });

  // -------------------------------------------------------------------------
  // THE BAND HAS TO CONTAIN THE UNCERTAINTY THE PAGE ADMITS TO.
  //
  // This used to read `.expected` only, and so did the operating-hours and
  // loop-rate terms below. The published range therefore varied the per-loop
  // token sizes and the retry multiplier and PINNED everything else — while
  // the page rendered "2 agent operating hours per human-equivalent
  // effort-hour of AI work (range 1.2-4)" three inches under the headline.
  //
  // A FinOps evaluator propagated the product's own declared ranges and got
  // roughly 69M-1.79B tokens against a published 179M-572M: about eight times
  // wider. An interval that excludes the uncertainty its own page displays is
  // worse than no interval, because it reads as precision.
  //
  // So the three quantities with declared ranges now all enter the band:
  // AI effort (from the packets' OWN optimistic/pessimistic effort, which the
  // backlog already carries — not an invented spread), operating hours per
  // effort-hour, and loops per hour. Expected values are untouched.
  //
  // Stage 3 accumulates it, and stage 4 divides it by the plan total to get
  // the AI-addressable share — the first multiplier in Layer 2's chain.
  const aiEffort = layer1.effort.aiAssignedEffort;
  const totalEffortHours = layer1.effort.totalEffortHours;
  const aiEffortHours = aiEffort.expected;
  const aiEffortShare = layer1.suitability.addressableShare;

  // Stage 5: how the agents are operated. Concurrency capped by the engine
  // benchmark; working days are the schedule's elapsed days and are
  // INFORMATION only — nothing below scales with them.
  const agents = layer1.execution.concurrentAgents;
  const sustained = layer1.execution.strategy === "sustained";
  const workingDays = layer1.execution.workingDays;

  // -------------------------------------------------------------------------
  // PHASE DECOMPOSITION
  //
  // Layer 1 emits a per-phase workload, and the phases sum to the plan totals
  // EXACTLY, in all three bands and per token category.
  //
  // WHY THE PHASES DECOMPOSE THE TOTAL RATHER THAN DETERMINE IT. The first
  // build of this computed each phase's loop rate from its own items and made
  // the plan total the sum. It was better modeling and it was wrong, for a
  // reason worth recording: phase bands come from the SCHEDULE, so a plan
  // stretched by review waits re-bands into different phases, with a different
  // complexity mix, and the token forecast moves. That is the calendar driving
  // consumption — the defect v5 shipped, v7 half-fixed in one direction, and
  // v8 finally closed. It was caught here by the pinned duration-independence
  // test, which is exactly what that test is for.
  //
  // So the plan's operating hours and loop rate are computed from the WHOLE
  // AI-assigned work, precisely as before, and each phase takes the share its
  // own work earns. Per-phase complexity is still measured and reported —
  // it tells a reader which phase is the demanding one — but it does not set
  // that phase's rate, because nothing derived from the schedule may.
  //
  // With no bands supplied the whole plan is one phase and every line below
  // reduces to the pre-phase arithmetic, which is what keeps direct callers
  // and the scale anchors bit-identical.
  // -------------------------------------------------------------------------
  const bands: AiPhaseBandInput[] =
    inputs.phases && inputs.phases.length > 0
      ? inputs.phases
      : [
          {
            index: 0,
            name: "Whole plan",
            packetIds: [...aiPacketIds],
            startWeek: 0,
            finishWeek: inputs.durationWeeks.expected,
          },
        ];

  // Per-packet effort, split by who executes it. Stage 3 accumulates it; the
  // phase decomposition below reads it.
  const effortByPacket = layer1.effort.effortByPacket;

  interface PhaseShape {
    band: AiPhaseBandInput;
    aiItemCount: number;
    aiEffortHours: number;
    humanOwnedEffortHours: number;
    workingDays: number;
    concurrentAgents: number;
    complexityBand: "simple" | "medium" | "complex";
    /** This phase's share of the plan's operating hours, before normalising. */
    weight: number;
    loopsPerHour: number;
    agentHours: number;
    loops: number;
  }

  // Every AI-assigned item must land in exactly one phase. Bands come from
  // the plan's own schedule so they already partition the packets; an item a
  // caller left out (never produced by the engine) is folded into the last
  // band rather than silently dropped from the bill.
  const assignedToBand = new Set<string>();
  const shapes: PhaseShape[] = bands.map((band, position) => {
    const ids = band.packetIds.filter((id) => aiPacketIds.has(id));
    for (const id of ids) assignedToBand.add(id);
    return buildPhaseShape(band, ids, position);
  });
  const orphans = [...aiPacketIds].filter((id) => !assignedToBand.has(id));
  if (orphans.length > 0 && shapes.length > 0) {
    const last = shapes[shapes.length - 1];
    const merged = buildPhaseShape(
      last.band,
      [...last.band.packetIds.filter((id) => aiPacketIds.has(id)), ...orphans],
      shapes.length - 1,
    );
    shapes[shapes.length - 1] = merged;
  }

  function buildPhaseShape(
    band: AiPhaseBandInput,
    ids: string[],
    position: number,
  ): PhaseShape {
    const idSet = new Set(ids);
    let phaseAiEffort = 0;
    let phaseHumanEffort = 0;
    for (const id of band.packetIds) {
      const entry = effortByPacket.get(id);
      if (!entry) continue;
      if (idSet.has(id)) phaseAiEffort += entry.ai;
      phaseHumanEffort += entry.human;
    }
    for (const id of ids) {
      if (band.packetIds.includes(id)) continue;
      phaseAiEffort += effortByPacket.get(id)?.ai ?? 0;
    }
    const spanWeeks = Math.max(0, band.finishWeek - band.startWeek);
    const phaseWorkingDays = Math.max(1, Math.ceil(spanWeeks * 5));
    // Concurrency is bounded by the work as well as the staffing: an agent
    // cannot be two agents, and two agents cannot both own one tracked item.
    const concurrentAgents = Math.max(1, Math.min(agents, Math.max(1, idSet.size)));
    // Measured and reported so a reader can see which phase is the demanding
    // one. Deliberately NOT this phase's loop rate — see the header above.
    const complexityBand = meanComplexityBand(inputs.packets, idSet);
    // The share of the plan's operating hours this phase's work earns.
    const phaseWeight = Math.max(
      phaseAiEffort * benchmarks.agentHoursPerEffortHour.expected,
      idSet.size * MIN_AGENT_HOURS_PER_AI_ITEM,
    );
    return {
      band: { ...band, index: position },
      aiItemCount: idSet.size,
      aiEffortHours: phaseAiEffort,
      humanOwnedEffortHours: phaseHumanEffort,
      workingDays: phaseWorkingDays,
      concurrentAgents,
      complexityBand,
      weight: phaseWeight,
      loopsPerHour: 0,
      agentHours: 0,
      loops: 0,
    };
  }

  // Agent operating hours come from the WORK, in both directions (stage 6).
  //
  // Only the work term enters the billed figure. The calendar term is
  // computed alongside it as information: it says whether the plan's
  // elapsed days can hold those hours at this concurrency. Using it as a
  // cap made consumption a function of elapsed time whenever the schedule
  // compressed (raising declared review capacity cut the token bill for
  // unchanged work), exactly as using it as the sole driver did whenever
  // the schedule stretched. Idle calendar time is not agent operating
  // time; neither is a short calendar a discount on the work.
  const calendarCapacityHours = layer1.execution.calendarCapacityHours;
  const workDrivenAgentHours = layer1.intensity.workDrivenAgentHours;
  const agentHours = layer1.intensity.agentHours;
  const exceedsCalendarCapacity = layer1.intensity.exceedsCalendarCapacity;
  const executionDays = layer1.intensity.executionDays;

  // Stage 1 reads the complexity; stage 7 turns it into a loop rate.
  const band = layer1.project.complexity.aiAssignedBand;
  const loopsPerHour = layer1.burn.loopsPerHour;
  const rawLoops = agentHours * loopsPerHour;
  const minLoops = inputs.revision?.minLoops ?? 0;
  const loops = Math.max(rawLoops, minLoops);

  // The same three quantities as a BAND, for the published range. Expected is
  // the scalar computed above, so nothing that reads `agentHours` or `loops`
  // sees a different number than before.
  //
  // Direction matters: more operating hours and a faster loop rate both mean
  // MORE tokens, so the optimistic end takes the low operating-hours
  // multiplier and the slow (complex-work) loop rate, and the pessimistic end
  // takes the high multiplier and the fast (simple-work) rate.
  // The operating-hours band is the POPULATION band. Project-specific
  // conditioning of that value was implemented, measured once against the
  // evaluation corpus, and did NOT reduce forecast error — see the report. It
  // is not applied, and stage 6 says so on the driver itself.
  const loopRates = benchmarks.loopsPerHourByComplexity;
  // Stage 6 combines the backlog's effort uncertainty and the operating-hours
  // multiplier in quadrature rather than by chaining extremes, on the same
  // rule the token band uses: they are independent sources of error.
  const agentHoursRange: Triplet = layer1.intensity.agentHoursRange;
  const loopsRange: Triplet = {
    optimistic: Math.max(agentHoursRange.optimistic * loopRates.complex, minLoops),
    expected: loops,
    pessimistic: Math.max(agentHoursRange.pessimistic * loopRates.simple, minLoops),
  };

  // Each phase takes the share of the plan's hours and loops that its own
  // work earns. The last phase absorbs the rounding residue so the parts sum
  // to the whole EXACTLY rather than to within a float — the same
  // largest-remainder discipline `allocatePhaseCosts` uses for money.
  const totalWeight = shapes.reduce((sum, s) => sum + s.weight, 0);
  let hoursAssigned = 0;
  let loopsAssigned = 0;
  shapes.forEach((shape, index) => {
    shape.loopsPerHour = loopsPerHour;
    if (index === shapes.length - 1) {
      shape.agentHours = agentHours - hoursAssigned;
      shape.loops = loops - loopsAssigned;
      return;
    }
    const share = totalWeight > 0 ? shape.weight / totalWeight : 1 / shapes.length;
    shape.agentHours = agentHours * share;
    shape.loops = loops * share;
    hoursAssigned += shape.agentHours;
    loopsAssigned += shape.loops;
  });

  const assumptions: AssumptionWithSource[] = [];

  // -------------------------------------------------------------------------
  // REPOSITORY-SIZED CODEBASE CONTEXT
  //
  // `cachedRead` is documented as the repository context re-read each loop and
  // carries the largest share of every forecast. When repository metadata
  // exists it SIZES that term; when it does not, the benchmark stands and is
  // labeled as a benchmark. Nothing is defaulted: an unknown repository
  // produces the constant it always produced, and says so.
  // -------------------------------------------------------------------------
  const repositoryContext = layer1.repository.contextPerLoop;
  if (repositoryContext) {
    assumptions.push({
      text: `${repositoryContext.basis} Codebase size comes from the connected repository; how that size maps to context per loop is still a benchmark.`,
      source: "derived",
    });
  }

  // Company-history calibration scales the per-loop token components
  // uniformly so the FINAL expected burn (multipliers included) matches
  // the measured rate; labeled accordingly. A Layer-3 revision multiplies
  // on top (its factor is computed from the calibrated burn).
  //
  // Deliberate ordering with the repository term above: the repository sets
  // the SHAPE of a loop (how much of it is codebase context rather than fresh
  // input or tool traffic) and a measured burn sets its LEVEL. Calibrating
  // first and sizing after would have thrown away the measurement; sizing
  // first and calibrating after keeps both, and the baseline burn below is
  // computed from the repository-adjusted sizes so the measured rate is still
  // reproduced exactly.
  const scale = layer1.burn.burnScale;
  if (layer1.burn.calibration.applied) {
    assumptions.push({
      text: `Per-loop token sizes calibrated to measured company burn of ${Math.round(layer1.burn.calibration.measuredTokensPerAgentHour! / 1000)}k tokens per active agent-hour.`,
      source: "company_history",
    });
  }

  const retry = layer1.burn.retryDebugMultiplier;
  const review = layer1.burn.reviewIterationMultiplier;
  // A Layer-3 `floor_iterations` revision raises an estimate that models no
  // rework at all to an independent minimum, preserving the benchmark's
  // optimistic/pessimistic spread.
  const iterations = layer1.burn.iterationMultiplier;
  const minIterations = inputs.revision?.minIterationMultiplier;

  // The five categories are a PARTITION (see the module header): each output
  // below is produced by exactly one benchmark knob, and no benchmark
  // contributes to two of them. `cacheWrite` is defined as a fraction OF
  // `cachedRead` and moves with it by construction — that is a stated
  // derivation, not an overlap: the two are billed on different provider
  // lines at different rates and neither contains the other's tokens.
  //
  // Cached components scale with loops; non-cached components also scale
  // with retry/review iterations (see the stated convention in the module
  // header, and the alternative reading it documents).
  const perLoopUncachedInput = layer1.burn.perLoopTokens.uncachedInput;
  const perLoopCachedRead = layer1.burn.perLoopTokens.cachedRead;
  const perLoopCacheWrite = layer1.burn.perLoopTokens.cacheWrite;
  const perLoopTool = layer1.burn.perLoopTokens.tool;
  const perLoopOutput = layer1.burn.perLoopTokens.output;

  /**
   * Tokens for a given loop count. Every category is LINEAR in loops, which is
   * what makes the phase parts sum to the plan whole exactly rather than
   * approximately — there is no allocation step to round.
   */
  /**
   * Loops as a BAND for a given expected loop count, scaled from the plan's
   * own band so each phase's share carries the same relative uncertainty.
   */
  const loopBandFor = (loopCount: number): Triplet =>
    loops > 0
      ? T.scale(loopsRange, loopCount / loops)
      : { optimistic: loopCount, expected: loopCount, pessimistic: loopCount };

  // The spread on the loop count, once (it is the same relative spread for
  // every phase because each phase takes a share of the plan's loops).
  const loopSpread = relativeSpread(loopsRange);
  // The wider, internal-only spread: the published per-loop band plus the
  // loop-count uncertainty (backlog effort x operating-hours population).
  const scopeSpread = combineIndependentSpreads([loopSpread]);
  const iterationSpread = relativeSpread(iterations);

  /**
   * Expected tokens times a band combined IN QUADRATURE, not by chaining
   * triplet endpoints. See `combineIndependentSpreads`: the loop count, the
   * per-loop context and the retry multiplier are independent, and
   * multiplying their extremes together compounds a worst case that does not
   * occur. Expected values are unchanged.
   */
  // WHAT THE PUBLISHED BAND CONTAINS, AND WHAT IT DELIBERATELY DOES NOT.
  //
  // The headline band is the PER-LOOP model's own uncertainty: how much
  // context a loop carries and how much rework it takes. It does NOT carry
  // the uncertainty in how many loops there are, which is the backlog's own
  // effort spread multiplied by the operating-hours population band.
  //
  // Including those was tried and published, and it is wrong to ship: end to
  // end they give a band around 9x wide on a real backlog and 35x when
  // chained at their extremes. A planning range that spans an order of
  // magnitude is not a planning range, and the effort spread is already
  // reported — the plan's own cost range carries it — so putting it here
  // shows the same uncertainty twice and calls the second one AI risk.
  //
  // The wider figure is kept, as `totalTokensWithScopeUncertainty`, for the
  // evidence view and for Layer 3. Broad bounds stay internal; the headline
  // stays usable. Neither number is pinned to a target width: the published
  // one narrows when a repository is connected (a measured codebase has a
  // tighter context spread than a benchmark), and the internal one narrows
  // further when a backlog carries tighter estimates.
  const banded = (perLoop: Triplet, loopCount: number, withIterations: boolean): Triplet => {
    const expected =
      perLoop.expected * loopCount * (withIterations ? iterations.expected : 1);
    const spread = combineIndependentSpreads([
      relativeSpread(perLoop),
      ...(withIterations ? [iterationSpread] : []),
    ]);
    return {
      optimistic: expected * spread.low,
      expected,
      pessimistic: expected * spread.high,
    };
  };

  const tokensForLoops = (loopCount: number) => {
    const cachedRead = banded(perLoopCachedRead, loopCount, false);
    const cacheWrite = banded(perLoopCacheWrite, loopCount, false);
    const uncachedInput = banded(perLoopUncachedInput, loopCount, true);
    const tool = banded(perLoopTool, loopCount, true);
    const output = banded(perLoopOutput, loopCount, true);
    return {
      byType: { uncachedInput, cachedRead, cacheWrite, tool, output },
      total: T.sum([uncachedInput, cachedRead, cacheWrite, tool, output]),
    };
  };

  const plan = tokensForLoops(loops);
  const tokensByType = plan.byType;
  const { uncachedInput, cachedRead, cacheWrite, tool, output } = tokensByType;
  const totalTokens = plan.total;

  // Phase tokens follow each phase's loops, with the last phase taking the
  // residue so the five categories sum to the plan's categories exactly in
  // every band. Computing the plan total as a sum of phases instead would
  // have left a float's worth of disagreement between the phase table and the
  // headline it is supposed to add up to.
  const phaseTokens = shapes.map((shape, index) => {
    if (index < shapes.length - 1) return tokensForLoops(shape.loops);
    const others = shapes.slice(0, -1).map((s) => tokensForLoops(s.loops));
    const remainder = (key: keyof typeof tokensByType): Triplet => ({
      optimistic:
        tokensByType[key].optimistic - others.reduce((s, o) => s + o.byType[key].optimistic, 0),
      expected:
        tokensByType[key].expected - others.reduce((s, o) => s + o.byType[key].expected, 0),
      pessimistic:
        tokensByType[key].pessimistic - others.reduce((s, o) => s + o.byType[key].pessimistic, 0),
    });
    const byType = {
      uncachedInput: remainder("uncachedInput"),
      cachedRead: remainder("cachedRead"),
      cacheWrite: remainder("cacheWrite"),
      tool: remainder("tool"),
      output: remainder("output"),
    };
    return { byType, total: T.sum(Object.values(byType)) };
  });

  // Input-side facts derived once, from the outputs, so Layer 3 never has to
  // re-enter Layer 1's formula to check the cache mix or the per-request
  // context. Requests = loops × iterations (each iteration is its own call).
  const inputSideExpected =
    uncachedInput.expected + cachedRead.expected + tool.expected;
  const requests = loops * iterations.expected;
  const contextPerRequestTokens = requests > 0 ? inputSideExpected / requests : 0;
  const cacheHitShareOfInput =
    inputSideExpected > 0 ? cachedRead.expected / inputSideExpected : 0;

  const round1 = (n: number) => Math.round(n * 10) / 10;
  // The per-item floor can dominate when AI-assigned items carry almost no
  // estimated effort; say so rather than quoting a multiplier that did not
  // produce the number.
  const workNeedPhrase =
    aiEffortHours * benchmarks.agentHoursPerEffortHour.expected <
    aiPacketIds.size * MIN_AGENT_HOURS_PER_AI_ITEM
      ? `a floor of ${MIN_AGENT_HOURS_PER_AI_ITEM} agent operating hour per AI-assigned item across ${aiPacketIds.size} item${aiPacketIds.size === 1 ? "" : "s"} (their ${round1(aiEffortHours).toLocaleString("en-US")} human-equivalent effort-hours would imply less)`
      : `${round1(aiEffortHours).toLocaleString("en-US")} human-equivalent effort-hours of AI-assigned work at ${benchmarks.agentHoursPerEffortHour.expected} agent operating hours each`;
  const scheduleHoldsPhrase = `${agents} agent${agents === 1 ? "" : "s"} × ${benchmarks.activeHoursPerDay} active hours × ${workingDays} working days`;
  assumptions.push(
    {
      text: `${round1(agentHours).toLocaleString("en-US")} active agent-hours from ${workNeedPhrase}. Agents are metered on the work, not on elapsed calendar time, so changing the schedule — review waits that stretch it, extra review capacity that compresses it — does not change these tokens or their cost.`,
      source: "benchmark",
    },
    {
      text: `${benchmarks.agentHoursPerEffortHour.expected} agent operating hours per human-equivalent effort-hour of AI work (range ${benchmarks.agentHoursPerEffortHour.optimistic}–${benchmarks.agentHoursPerEffortHour.pessimistic}): operating time covers exploration, test/verify cycles, failed attempts, and parallel agents on the same item, summed across concurrent agents.`,
      source: "benchmark",
    },
    {
      text: `${round1(loopsPerHour)} execution loops per active hour, ~${Math.round(totalTokens.expected / Math.max(1, loops) / 1000)}k tokens per loop across context re-reads, tool traffic, and output.`,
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
    // The calendar, reported as what it is: context on whether the schedule
    // can absorb the operating hours the work needs — never a discount on
    // them. Stated in both directions so nobody re-reads the old "whichever
    // is smaller" rule into the numbers.
    exceedsCalendarCapacity
      ? {
          text: `Schedule check: the plan's ${workingDays} elapsed working days hold ${Math.round(calendarCapacityHours).toLocaleString("en-US")} agent-hours at this staffing (${scheduleHoldsPhrase}), fewer than the ${round1(agentHours).toLocaleString("en-US")} the AI work needs — delivering it on this timeline needs more concurrent agents or longer agent days than the plan staffs. The token estimate follows the work either way; a shorter calendar does not make the work cheaper.`,
          source: "derived",
        }
      : {
          text: `Schedule check: the plan's ${workingDays} elapsed working days could hold ${Math.round(calendarCapacityHours).toLocaleString("en-US")} agent-hours at this staffing (${scheduleHoldsPhrase}), comfortably above the ${round1(agentHours).toLocaleString("en-US")} the AI work needs — the spare calendar is idle time, and idle time bills nothing.`,
          source: "derived",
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
  if (inputs.revision?.maxAgentHours !== undefined && agentHours < workDrivenAgentHours) {
    assumptions.push({
      text: `Agent operating hours capped at ${round1(agentHours).toLocaleString("en-US")} by estimate validation (the inferred hours were disproportionate to the AI-assigned work).`,
      source: "derived",
    });
  }
  if (minIterations !== undefined && iterations.expected > retry.expected * review.expected + 1e-9) {
    assumptions.push({
      text: `Retry and review-response iterations floored to ×${iterations.expected.toFixed(2)} by estimate validation (the supplied multipliers modeled no failed attempts or review rework at all).`,
      source: "derived",
    });
  }

  // -------------------------------------------------------------------------
  // STRUCTURED DRIVERS
  //
  // What Layer 1 actually emits. The token totals above are what Layer 2
  // multiplies out of these; the drivers are the claim, the totals are the
  // arithmetic. Every one carries a range, an origin, why this value for this
  // project, whether it says anything about THIS company, and the one factor
  // most likely to move it.
  // -------------------------------------------------------------------------
  const effectiveLoopsPerHour = agentHours > 0 ? loops / agentHours : loopsPerHour;
  const contextOrigin: DriverOrigin = repositoryContext
    ? "connected_repository"
    : "generic_benchmark";
  const calibrated = scale !== (inputs.revision?.burnScale ?? 1);
  const tokenSizeOrigin: DriverOrigin = calibrated ? "calibrated_benchmark" : "generic_benchmark";
  const tokenSizeSource = calibrated
    ? "engine benchmark, rescaled to this company's measured burn per agent-hour"
    : "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)";

  const driverSet: AiDriver[] = [
    driver({
      key: "aiEligibleEffortHours",
      label: "Work assigned to AI",
      unit: "human-equivalent hours",
      range: T.round(T.scale({ optimistic: 0.85, expected: 1, pessimistic: 1.25 }, aiEffortHours), 1),
      origin: "customer_input",
      source: "your backlog, after the plan decided what AI executes",
      reason: `${round1(aiEffortHours).toLocaleString("en-US")} of the plan's ${round1(totalEffortHours).toLocaleString("en-US")} estimated hours are assigned to AI across ${aiPacketIds.size} item${aiPacketIds.size === 1 ? "" : "s"}.`,
      swingFactor: "the effort estimates on your backlog items — this is the quantity the whole forecast is proportional to",
    }),
    driver({
      key: "humanOwnedEffortHours",
      label: "Work that stays with people",
      unit: "human-equivalent hours",
      range: point(Math.round((totalEffortHours - aiEffortHours) * 10) / 10),
      origin: "customer_input",
      source: "your backlog, after policy and suitability routing",
      reason: `${round1(totalEffortHours - aiEffortHours).toLocaleString("en-US")} hours stay human-owned, either because policy requires it or because the work is a poor fit for an agent.`,
      swingFactor: "security-sensitive or restricted items, which move work back to people",
    }),
    driver({
      key: "aiAssignedItems",
      label: "Work items AI executes",
      unit: "items",
      range: point(aiPacketIds.size),
      origin: "customer_input",
      source: "your backlog",
      reason: `${aiPacketIds.size} tracked item${aiPacketIds.size === 1 ? " is" : "s are"} assigned to AI. A count from your own backlog, not an estimate.`,
      swingFactor: "how finely the backlog is decomposed — the same work in twice as many items reads as twice as many items",
    }),
    driver({
      key: "assignedAgents",
      label: "Agents staffed",
      unit: "agents",
      range: point(inputs.agentQuantity),
      origin: "workspace_configuration",
      source: "the AI resource profile on this plan",
      reason: `${inputs.agentQuantity} agent${inputs.agentQuantity === 1 ? "" : "s"} staffed on the plan.`,
      swingFactor: "your team profile — staffing more agents shortens the schedule but does not change the work",
    }),
    driver({
      key: "concurrentAgents",
      label: "Agents running at once",
      unit: "agents",
      range: point(agents),
      origin: agents < inputs.agentQuantity ? "generic_benchmark" : "workspace_configuration",
      source:
        agents < inputs.agentQuantity
          ? `engine concurrency cap of ${benchmarks.maxConcurrentAgents}`
          : "the AI resource profile on this plan",
      reason: `${agents} agent${agents === 1 ? "" : "s"} can run concurrently${agents < inputs.agentQuantity ? `, capped below the ${inputs.agentQuantity} staffed because coordination overhead outweighs added parallelism past ${benchmarks.maxConcurrentAgents}` : ""}. Concurrency changes the calendar, not the consumption.`,
      swingFactor: "how much of the backlog can genuinely proceed in parallel",
    }),
    driver({
      key: "activeAgentHoursPerDay",
      label: "Active hours per agent per working day",
      unit: "hours",
      range: point(benchmarks.activeHoursPerDay),
      origin: "generic_benchmark",
      source: "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
      reason: `Sustained execution is modeled at ${benchmarks.activeHoursPerDay} active hours per agent per working day. Used to check whether the schedule can hold the work, never to bill for it.`,
      swingFactor: "whether agents run unattended overnight or only alongside their reviewers",
    }),
    driver({
      key: "workingDays",
      label: "Project working days",
      unit: "days",
      range: point(workingDays),
      origin: "workspace_configuration",
      source: "the computed schedule",
      reason: `${workingDays} elapsed working days across ${shapes.length} phase${shapes.length === 1 ? "" : "s"}. Elapsed time does not change token consumption in either direction.`,
      swingFactor: "review capacity and dependencies, which stretch the calendar without changing the work",
    }),
    driver({
      key: "loopsPerAgentHour",
      label: "Execution loops per agent operating hour",
      unit: "loops per hour",
      // The EFFECTIVE rate — loops actually forecast per operating hour — not
      // the benchmark that was looked up. A Layer-3 loop floor moves the two
      // apart, and the driver has to report what the estimate used. The band
      // widens to contain it, because a range that excludes its own expected
      // value is not a range. Unrounded, for the same reason: rounding an
      // expected value of 0.001 to one decimal place put it below its own
      // lower bound.
      range: {
        optimistic: Math.min(benchmarks.loopsPerHourByComplexity.complex, effectiveLoopsPerHour),
        expected: effectiveLoopsPerHour,
        pessimistic: Math.max(benchmarks.loopsPerHourByComplexity.simple, effectiveLoopsPerHour),
      },
      origin: "generic_benchmark",
      source: "engine benchmark, selected by profiled review intensity",
      reason: `Work reads as "${band}" complexity, giving ${round1(effectiveLoopsPerHour)} edit/test/inspect cycles per operating hour.`,
      swingFactor: "how much of the work is exploratory — complex work runs fewer, longer loops",
    }),
    driver({
      key: "freshContextPerLoop",
      label: "Fresh input per loop",
      unit: "tokens",
      range: T.round(perLoopUncachedInput, 0),
      origin: tokenSizeOrigin,
      source: tokenSizeSource,
      reason: "The part of each turn's prompt that is not served from cache — the instruction, the diff, newly-read content.",
      swingFactor: "how much new material each turn introduces before caching catches up",
    }),
    driver({
      key: "cachedContextPerLoop",
      label: "Codebase context re-read per loop",
      unit: "tokens",
      range: T.round(perLoopCachedRead, 0),
      origin: contextOrigin,
      source: repositoryContext
        ? "the connected repository's measured size, mapped by an engine benchmark"
        : tokenSizeSource,
      reason: repositoryContext
        ? repositoryContext.basis
        : "No repository is connected, so this is the engine's flat benchmark — the same value a five-thousand-line service and a five-million-line monorepo would both get. It is the largest single term in this forecast.",
      swingFactor: "the size of the codebase agents work in, and how much of it each change touches",
      ...(repositoryContext === null
        ? {}
        : { asOf: inputs.repositorySignals?.capturedAt }),
    }),
    driver({
      key: "cacheWritePerLoop",
      label: "Cache writes per loop",
      unit: "tokens",
      range: T.round(perLoopCacheWrite, 0),
      origin: "generic_benchmark",
      source: "engine benchmark, as a fraction of what is read back",
      reason: `New context entering the cache, modeled at ${Math.round(benchmarks.cacheWriteFractionOfCachedRead * 100)}% of what is read back from it. Writes price at a premium over reads.`,
      swingFactor: "how often the cached prefix is invalidated and rewritten",
    }),
    driver({
      key: "toolAndTestOutputPerLoop",
      label: "Tool calls, tool results and test output per loop",
      unit: "tokens",
      range: T.round(perLoopTool, 0),
      origin: tokenSizeOrigin,
      source: tokenSizeSource,
      reason:
        "Tool definitions, tool results and ingested test output, measured together. They are not split further because nothing this system records distinguishes them — a provider bills them on one line, and inventing a split would be a number with no source.",
      swingFactor: "how verbose the test suite is — a failing suite that prints thousands of lines is read back in full",
    }),
    driver({
      key: "generatedOutputPerLoop",
      label: "Generated output per loop",
      unit: "tokens",
      range: T.round(perLoopOutput, 0),
      origin: tokenSizeOrigin,
      source: tokenSizeSource,
      reason: "Completion tokens the model produces each loop, including reasoning where a model bills it inside output.",
      swingFactor: "how much code each loop writes before stopping to run it",
    }),
    driver({
      key: "reasoningTokensPerLoop",
      label: "Reasoning tokens billed separately",
      unit: "tokens",
      range: point(0),
      origin: "unresolved",
      source: "no provider usage has been recorded for this workspace",
      reason: "",
      unresolvedReason:
        "Every model in this project's pricing snapshot bills reasoning inside its output tokens, so reasoning is already inside the output line above and is not separable from it. A model that billed reasoning on its own line would need its own rate and its own measurement, and neither exists here.",
      swingFactor: "adopting a model that prices reasoning separately",
    }),
    driver({
      key: "retryRate",
      label: "Retries and failed attempts",
      unit: "multiplier on non-cached tokens",
      range: retry,
      origin: "generic_benchmark",
      source: "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
      reason: `Failed attempts, debugging turns and discarded work add ×${retry.expected} to the tokens that are not served from cache.`,
      swingFactor: "first-pass success rate, which falls sharply on unfamiliar or poorly-specified work",
    }),
    driver({
      key: "reviewIterationRate",
      label: "Review-response iterations",
      unit: "multiplier on non-cached tokens",
      range: review,
      origin: "generic_benchmark",
      source: "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
      reason: `Addressing human review feedback adds ×${review.expected}. Every AI-written change in this plan is reviewed by a person.`,
      swingFactor: "how demanding your review standard is — stricter review costs more agent turns, not fewer",
    }),
    driver({
      key: "expectedReworkShare",
      label: "Expected rework",
      unit: "share of AI work redone",
      // Read off the EFFECTIVE multiplier, not the raw benchmarks: when Layer
      // 3 floors an estimate that modeled no rework at all, the floored value
      // is what this project will actually spend, and quoting the raw
      // benchmark spread beside it would put the expected value outside its
      // own range.
      range: T.round(
        {
          optimistic: iterations.optimistic - 1,
          expected: iterations.expected - 1,
          pessimistic: iterations.pessimistic - 1,
        },
        3,
      ),
      origin: "generic_benchmark",
      source: "derived from the retry and review-response multipliers",
      reason: `The combined effect of retries and review responses is ×${iterations.expected.toFixed(2)}, i.e. about ${Math.round((iterations.expected - 1) * 100)}% of the non-cached work is done more than once.`,
      swingFactor: "the same factors that move retries and review iterations",
    }),
    driver({
      key: "cacheHitShare",
      label: "Share of input served from cache",
      unit: "fraction",
      range: point(Math.round(cacheHitShareOfInput * 1000) / 1000),
      origin: "generic_benchmark",
      source: "derived from the per-loop token sizes",
      reason: `${Math.round(cacheHitShareOfInput * 100)}% of input-side tokens are re-reads of an already-cached prefix, priced at roughly a tenth of fresh input.`,
      swingFactor: "whether prompt caching is enabled at all — without it this share is zero and the bill is several times higher",
    }),
    driver({
      key: "modelMix",
      label: "Model and provider mix",
      unit: "share",
      range: point(1),
      origin: inputs.modelId ? "workspace_configuration" : "unresolved",
      source: inputs.modelId ? "the AI resource profile on this plan" : "no model is configured",
      reason: inputs.modelId
        ? `All AI work in this plan runs on ${inputs.modelId}. A genuine multi-model mix is not expressible in this plan's inputs today.`
        : "",
      ...(inputs.modelId
        ? {}
        : {
            unresolvedReason:
              "No model is configured on this plan's AI resource, so rates fall back to published defaults.",
          }),
      swingFactor: "routing cheaper work to a smaller model, which this plan cannot yet express",
    }),
  ];

  // Driver defects AND stage defects, in one list. Both are Layer-1 bugs of
  // the same kind — a claim stronger than its evidence — and Layer 3 raises
  // either as `DRIVER_INTEGRITY`.
  //
  // Computed on first read, and cached. Checking the stages means building
  // their prose, and this function runs several times per published estimate:
  // once for the estimate, four more for Layer 3's monotonicity probes, once
  // per revision. Only the workloads that reach validation are checked, which
  // is every workload anyone can see.
  let driverProblemsCache: string[] | undefined;
  const driverProblems = () =>
    (driverProblemsCache ??= [...assertDriverIntegrity(driverSet), ...layer1.problems]);
  const driverByKey = new Map(driverSet.map((d) => [d.key, d]));

  const phases: AiPhaseWorkload[] = shapes.map((shape, index) => {
    const tokens = phaseTokens[index];
    return {
      index,
      name: shape.band.name ?? `Phase ${index + 1}`,
      startWeek: shape.band.startWeek,
      finishWeek: shape.band.finishWeek,
      workingDays: shape.workingDays,
      aiItemCount: shape.aiItemCount,
      aiEffortHours: Math.round(shape.aiEffortHours * 100) / 100,
      humanOwnedEffortHours: Math.round(shape.humanOwnedEffortHours * 100) / 100,
      concurrentAgents: shape.concurrentAgents,
      agentHours: shape.agentHours,
      complexityBand: shape.complexityBand,
      loopsPerHour: shape.loopsPerHour,
      loops: shape.loops,
      tokensByType: tokens.byType,
      totalTokens: tokens.total,
      // Phase drivers restate the plan drivers that genuinely vary by phase
      // and inherit the rest, so a reader comparing two phases sees exactly
      // what differs between them rather than nineteen repeated rows.
      drivers: [
        driver({
          key: "aiEligibleEffortHours",
          label: "Work assigned to AI in this phase",
          unit: "human-equivalent hours",
          range: T.round(
            T.scale({ optimistic: 0.85, expected: 1, pessimistic: 1.25 }, shape.aiEffortHours),
            1,
          ),
          origin: "customer_input",
          source: "your backlog",
          reason: `${round1(shape.aiEffortHours).toLocaleString("en-US")} hours across ${shape.aiItemCount} item${shape.aiItemCount === 1 ? "" : "s"} in this phase.`,
          swingFactor: "the effort estimates on this phase's items",
        }),
        driver({
          key: "aiAssignedItems",
          label: "Work items AI executes in this phase",
          unit: "items",
          range: point(shape.aiItemCount),
          origin: "customer_input",
          source: "your backlog",
          reason: `${shape.aiItemCount} item${shape.aiItemCount === 1 ? "" : "s"} in this phase.`,
          swingFactor: "how the backlog is decomposed",
        }),
        driver({
          key: "concurrentAgents",
          label: "Agents running at once in this phase",
          unit: "agents",
          range: point(shape.concurrentAgents),
          origin: "workspace_configuration",
          source: "staffing, bounded by this phase's item count",
          reason: `${shape.concurrentAgents} of the ${agents} staffed agents can work this phase at once — no more than there are items to work on.`,
          swingFactor: "how many of this phase's items can proceed independently",
        }),
        driver({
          key: "loopsPerAgentHour",
          label: "Execution loops per agent operating hour in this phase",
          unit: "loops per hour",
          range: point(shape.loopsPerHour),
          origin: "generic_benchmark",
          source: "engine benchmark, selected by this phase's profiled review intensity",
          reason: `This phase's work reads as "${shape.complexityBand}" complexity.`,
          swingFactor: "how exploratory this phase's work is",
        }),
        driverByKey.get("cachedContextPerLoop")!,
        driverByKey.get("retryRate")!,
        driverByKey.get("reviewIterationRate")!,
      ],
    };
  });

  return {
    strategy: sustained ? "sustained" : "scaled",
    agents,
    activeHoursPerDay: benchmarks.activeHoursPerDay,
    workingDays,
    agentHours,
    calendarCapacityHours,
    workDrivenAgentHours,
    exceedsCalendarCapacity,
    executionDays,
    loopsPerHour,
    loops,
    agentHoursRange,
    loopsRange,
    aiEffortHours,
    aiEffortRange: aiEffort,
    aiEffortShare: Math.round(aiEffortShare * 1000) / 1000,
    aiItemCount: aiPacketIds.size,
    iterationMultiplier: iterations,
    retryDebugMultiplier: retry,
    reviewIterationMultiplier: review,
    perLoopTokens: {
      uncachedInput: perLoopUncachedInput,
      cachedRead: perLoopCachedRead,
      cacheWrite: perLoopCacheWrite,
      tool: perLoopTool,
      output: perLoopOutput,
    },
    contextPerRequestTokens,
    cacheHitShareOfInput,
    tokensByType,
    totalTokens,
    // The same figure with the backlog`s effort spread and the operating-hours
    // population band folded in, combined in quadrature. Evidence and Layer 3
    // only — never the headline. See the comment on `banded`.
    totalTokensWithScopeUncertainty: {
      optimistic: totalTokens.expected * scopeSpread.low,
      expected: totalTokens.expected,
      pessimistic: totalTokens.expected * scopeSpread.high,
    },
    modelMix: [{ modelId: inputs.modelId ?? "unknown-model", share: 1 }],
    assumptions,
    drivers: [
      repositoryContext
        ? "codebase context re-read per loop (largest share, cache-priced, sized from the connected repository)"
        : "codebase context re-read per loop (largest share, cache-priced, benchmark — no repository connected)",
      "execution loops per active agent-hour",
      "retry, debugging, and review-response iterations",
      "human-equivalent effort of the AI-assigned work (agent-hours are work-bound, not calendar-bound)",
    ],
    phases,
    driverSet,
    get driverProblems() {
      return driverProblems();
    },
    repository: {
      scale: layer1.repository.scale,
      linesOfCode: repositoryContext?.linesOfCode ?? null,
      sizedTheContext: repositoryContext !== null,
      basis:
        repositoryContext?.basis ??
        "No repository is connected and no codebase size was declared, so the largest term in this forecast is a flat benchmark that no project attribute varies.",
    },
    layer1,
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
// Reconciliation ledger — the partition, made visible
// ---------------------------------------------------------------------------

export interface AiReconciliationLine {
  key: AiTokenCategoryKey;
  label: string;
  /** What this category covers, and why it does not overlap the others. */
  covers: string;
  /** Provider usage field this maps onto. Two categories share `input_tokens`. */
  providerLine: string;
  ratePer1M: number;
  tokensExpected: number;
  usdExpected: number;
}

export interface AiReconciliation {
  lines: AiReconciliationLine[];
  /**
   * The provider's single input line: fresh input PLUS tool traffic. Tool
   * tokens are modeled separately and priced at the input rate, so this is
   * the figure an invoice would show — proof that separating them partitions
   * the input line rather than adding a charge on top of it.
   */
  billedInputTokens: number;
  totalTokens: number;
  providerTotalUsd: number;
  /** Sum of the lines' tokens and dollars equals the reported totals exactly. */
  reconciles: boolean;
  /** Human-readable statement of the tool-token treatment, for the surface. */
  toolTokenTreatment: string;
}

/**
 * Render the token/cost partition as a ledger. Recomputes both totals from
 * the five category lines rather than reading `totalTokens`/`providerTotal`,
 * so `reconciles === false` means the parts genuinely stopped adding up.
 */
export function reconcileAiUsage(
  workload: AiWorkload,
  cost: AiCostResult,
  profile: AiCostProfileResolved,
): AiReconciliation {
  const lines: AiReconciliationLine[] = AI_TOKEN_CATEGORIES.map((category) => ({
    key: category.key,
    label: category.label,
    covers: category.covers,
    providerLine: category.providerLine,
    ratePer1M: profile.rates[category.billedAt],
    tokensExpected: workload.tokensByType[category.key].expected,
    usdExpected: cost.byType[category.key].expected,
  }));
  const tokenSum = lines.reduce((sum, line) => sum + line.tokensExpected, 0);
  const usdSum = lines.reduce((sum, line) => sum + line.usdExpected, 0);
  const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
  return {
    lines,
    billedInputTokens:
      workload.tokensByType.uncachedInput.expected + workload.tokensByType.tool.expected,
    totalTokens: tokenSum,
    providerTotalUsd: usdSum,
    reconciles:
      close(tokenSum, workload.totalTokens.expected) &&
      close(usdSum, cost.providerTotal.expected),
    toolTokenTreatment:
      "Tool definitions and tool results are their own category, billed at the input rate. They are not also counted inside fresh or cached context; the provider's input line is fresh input + tool traffic.",
  };
}

// ---------------------------------------------------------------------------
// Layer 3 — independent validation + bounded revision
// ---------------------------------------------------------------------------

export type AiRevisionHint =
  | { kind: "target_burn"; tokensPerAgentHour: number; description: string }
  | { kind: "floor_loops"; minLoops: number; description: string }
  | { kind: "cap_agent_hours"; maxAgentHours: number; description: string }
  | { kind: "floor_iterations"; minIterationMultiplier: number; description: string };

export type AiValidationCode =
  | "NON_FINITE"
  | "TOKEN_OVERFLOW"
  | "NEGATIVE_COST"
  | "TRIPLET_ORDER"
  | "BURN_OUT_OF_RANGE"
  | "COST_PER_HOUR_OUT_OF_RANGE"
  | "TOP_DOWN_MISMATCH"
  | "ONE_CALL_PER_TASK"
  | "SCALE_IMPLAUSIBLY_SMALL"
  | "AGENT_HOURS_DISPROPORTIONATE"
  | "MONOTONICITY"
  /** Categories stopped adding up to the totals (double-count / omission). */
  | "TOKEN_PARTITION_VIOLATION"
  /** No failed attempts, debugging, or review rework modeled at all. */
  | "RETRIES_UNMODELED"
  /** A cache mix that could not occur: unwritten, over-written, or all-cache. */
  | "CACHE_ASSUMPTION_IMPLAUSIBLE"
  /** Per-request context beyond any shipped model — an order-of-magnitude error. */
  | "CONTEXT_WINDOW_EXCEEDED"
  /** A token rate outside any commercial band, or out of structural order. */
  | "RATE_OUT_OF_RANGE"
  /** Tokens per AI-assigned BACKLOG ITEM outside the plausible envelope. */
  | "TOKENS_PER_ITEM_OUT_OF_RANGE"
  /** The forecast contradicts this company's own MEASURED burn. */
  | "COMPANY_HISTORY_MISMATCH"
  /**
   * An INDEPENDENT top-down route disagrees with the bottom-up forecast.
   * The code that can fire on a mis-scaled effort estimate; every other scale
   * code here is a ratio that the error divides out of.
   */
  | "INDEPENDENT_SCALE_MISMATCH"
  /** A Layer-1 driver is missing, duplicated, unexplained, or mis-labeled. */
  | "DRIVER_INTEGRITY";

export interface AiValidationFailure {
  layer: 1 | 2;
  code: AiValidationCode;
  detail: string;
  /** How a Layer-1 revision should respond; absent = not revisable. */
  revisionHint?: AiRevisionHint;
}

/**
 * MEASURED evidence about this company's own agent operation, derived from
 * recorded outcome actuals (`deriveAiScaleEvidence` in ai-actuals.ts). The
 * only genuinely independent route this module has to the scale question:
 * everything else it can do is a benchmark checking a benchmark.
 *
 * Absent by default. Since plan-engine-v11 `scenario.ts` supplies it from a
 * workspace's recorded AI actuals, so it is present in production wherever a
 * workspace has logged qualifying outcomes and absent where it has not —
 * `scaleChecks` reports which, rather than hiding it.
 */
export interface AiScaleEvidence {
  /** Median measured tokens per active agent-hour. */
  tokensPerAgentHour?: number | null;
  /** Median measured tokens per AI-assigned work item. */
  tokensPerAiItem?: number | null;
  /** Median measured agent operating hours per human-equivalent AI effort-hour. */
  agentHoursPerEffortHour?: number | null;
  /** Qualifying recorded outcomes behind the medians. */
  sampleSize: number;
}

/**
 * One line of the scale-validation honesty ledger: which independent method
 * was attempted, whether the data existed to run it, and what it said.
 * `unavailable` is a first-class outcome — the standard requires saying so
 * rather than approximating a check the system cannot perform.
 */
export interface AiScaleCheck {
  method:
    | "burn_per_agent_hour"
    | "cost_per_agent_hour"
    | "bottom_up_vs_top_down"
    | "agent_hours_proportionate"
    | "tokens_per_work_item"
    | "context_window_fit"
    | "cache_mix"
    | "retry_modeled"
    | "provider_rate_sanity"
    | "token_partition"
    | "company_history_burn"
    | "comparable_completed_projects"
    | "repository_scale"
    /** Operating hours per backlog item against a complexity envelope. */
    | "backlog_operating_hours"
    /** Forecast tokens per item against this company's measured tokens per item. */
    | "company_history_per_item"
    /** Operating hours against what the schedule can physically hold. */
    | "schedule_capacity";
  status: "passed" | "failed" | "unavailable";
  /**
   * Whether this method can move when the upstream AI effort estimate is
   * wrong by an order of magnitude. False means it validates the token model
   * only, and is blind to an error in the operating-hours driver.
   */
  independentOfEffortEstimate: boolean;
  detail: string;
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
  /**
   * Per-method record of the SCALE question — was the inferred consumption
   * itself credible, and could that even be checked? Kept separate from
   * `failures` (which mixes arithmetic and scale) because a reader who only
   * sees "validation passed" would otherwise conclude the scale was
   * independently confirmed. It usually was not.
   */
  scaleChecks: AiScaleCheck[];
  /**
   * The independent top-down forecast and the routes behind it
   * (`ai-topdown.ts`). Carried separately from `scaleChecks` because a reader
   * needs the NUMBER the independent method arrived at, not only whether it
   * agreed: "two independent routes put this between 200M and 900M" is
   * evidence, and "check passed" is not.
   */
  topDown: TopDownResult;
  /**
   * The single most valuable input a customer could supply to settle an
   * unresolved estimate, chosen by what actually failed. Absent when nothing
   * failed. One specific ask rather than the same generic sentence appended
   * to every unresolved entry — which is what it used to be, and which read
   * as "Provide <a whole engine sentence> to tighten it" on the page.
   */
  highestValueMissingInput?: string;
}

/**
 * How much wider an unresolved estimate's band is published at.
 *
 * The standard requires that a validator which cannot converge publishes the
 * widest supported range and says what is unresolved. Half again in each
 * direction is a deliberate, stated amount rather than a modelled one: nothing
 * here knows HOW wrong the estimate is — if it did, it would correct it — so
 * this says "less certain than a validated run", which is the only claim the
 * evidence supports. The expected value is untouched, because widening a band
 * is honesty about confidence and moving the point estimate would be
 * fabrication.
 */
const UNRESOLVED_BAND_WIDENING = 1.5;

/**
 * The single most valuable thing a customer could provide, chosen by what
 * actually failed. One specific ask beats the same generic sentence repeated
 * after every entry.
 */
function missingInputFor(
  failures: AiValidationFailure[],
  inputs: EstimateAiUsageInputs,
): string | null {
  if (failures.length === 0) return null;
  const codes = new Set(failures.map((f) => f.code));

  if (codes.has("INDEPENDENT_SCALE_MISMATCH")) {
    if (!inputs.repositorySignals) {
      return "Connect the repository this work lands in, or declare its size. It sets the largest single term in this forecast and is the check that is missing here.";
    }
    if ((inputs.evidence?.sampleSize ?? 0) < 3) {
      return "Record the agent hours, token usage and AI-assigned item count on three completed analyses. That is what lets this be checked against your own delivery instead of a benchmark.";
    }
    return "Check the effort estimates on the AI-assigned items — the forecast and the size of your backlog disagree, and one of them is wrong.";
  }
  if (codes.has("RATE_OUT_OF_RANGE")) {
    return "Check the token rates in your AI cost profile — one of them is outside any commercial band, which usually means a per-1,000 rate was entered as a per-million rate.";
  }
  if (codes.has("CACHE_ASSUMPTION_IMPLAUSIBLE") || codes.has("TOKEN_PARTITION_VIOLATION")) {
    return "Recompute this analysis. Its token categories no longer describe a configuration that can occur.";
  }
  if (codes.has("TOKENS_PER_ITEM_OUT_OF_RANGE")) {
    return "Check how the backlog is broken down — this forecast implies far more, or far less, work per tracked item than a tracked item usually carries.";
  }
  return "Record measured provider usage against a completed analysis, so this forecast can be checked against your own delivery.";
}

/**
 * Widen every token category's band, leaving expected values alone.
 *
 * Applied to the phases as well as the plan, by the same factor, so the phase
 * table still sums to the plan totals exactly — the widening is linear, so
 * dividing every part and the whole by the same number preserves the equality.
 */
function widenUnresolvedBands(workload: AiWorkload): AiWorkload {
  const widen = (t: Triplet): Triplet => ({
    optimistic: t.optimistic / UNRESOLVED_BAND_WIDENING,
    expected: t.expected,
    pessimistic: t.pessimistic * UNRESOLVED_BAND_WIDENING,
  });
  const widenByType = (byType: AiWorkload["tokensByType"]) => ({
    uncachedInput: widen(byType.uncachedInput),
    cachedRead: widen(byType.cachedRead),
    cacheWrite: widen(byType.cacheWrite),
    tool: widen(byType.tool),
    output: widen(byType.output),
  });

  const tokensByType = widenByType(workload.tokensByType);
  return {
    ...workload,
    tokensByType,
    totalTokens: T.sum(Object.values(tokensByType)),
    phases: workload.phases.map((phase) => {
      const phaseByType = widenByType(phase.tokensByType);
      return {
        ...phase,
        tokensByType: phaseByType,
        totalTokens: T.sum(Object.values(phaseByType)),
      };
    }),
    assumptions: [
      ...workload.assumptions,
      {
        text: `Range widened by half again in each direction because an independent check could not confirm this scale. The expected figure is unchanged — widening the band is what the evidence supports; moving the middle would not be.`,
        source: "derived",
      },
    ],
  };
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
  evidence?: AiScaleEvidence,
  repositorySignals?: RepositorySignals,
): AiValidationFailure[] {
  const failures: AiValidationFailure[] = [];
  const topDown = computeTopDown({
    bottomUpTokens: workload.totalTokens,
    agentHours: workload.agentHours,
    aiItemCount: workload.aiItemCount,
    complexityBand: topDownComplexity(workload),
    perLoopCachedRead: workload.perLoopTokens.cachedRead.expected,
    burnPerAgentHour: benchmarks.topDownBurnPerAgentHour,
    calendarCapacityHours: workload.calendarCapacityHours,
    repositorySignals,
    ...(evidence
      ? { measured: { tokensPerAiItem: evidence.tokensPerAiItem, sampleSize: evidence.sampleSize } }
      : {}),
  });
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

  // Per-agent-hour top-down: recompute the total from agent-hours × the
  // sustained-burn anchor and require agreement within 5×. Validates the
  // per-hour TOKEN MODEL only — both sides multiply the same `agentHours`, so
  // it is blind to an error in the hours themselves. The genuinely
  // independent routes are in `topDown.routes`, above.
  const burnAnchoredTokens = workload.agentHours * benchmarks.topDownBurnPerAgentHour.expected;
  if (
    tokens.expected < burnAnchoredTokens / TOP_DOWN_BAND ||
    tokens.expected > burnAnchoredTokens * TOP_DOWN_BAND
  ) {
    failures.push({
      layer: 1,
      code: "TOP_DOWN_MISMATCH",
      detail: `Bottom-up ${Math.round(tokens.expected / 1e6)}M tokens vs ${Math.round(burnAnchoredTokens / 1e6)}M (agent-hours × sustained burn) differ by more than ${TOP_DOWN_BAND}×.`,
      revisionHint: burnHint(benchmarks.topDownBurnPerAgentHour.expected),
    });
  }

  // Reasonableness: a sustained multi-week agent plan with trivial provider
  // cost is the retired formula's failure mode. Gated on EXECUTION days
  // (agent-hours actually run), not elapsed calendar days: since v5 a plan
  // whose agents are work-bound can legitimately span many calendar weeks
  // while running only a few days' worth of agent time, and that small
  // total is correct rather than implausible.
  if (
    workload.strategy === "sustained" &&
    workload.executionDays >= 10 &&
    cost.providerTotal.expected < 50 &&
    !customEconomics
  ) {
    failures.push({
      layer: 1,
      code: "SCALE_IMPLAUSIBLY_SMALL",
      detail: `A sustained agent plan running ${Math.round(workload.executionDays)} execution days priced at $${cost.providerTotal.expected.toFixed(2)} of provider usage is implausible at standard rates.`,
      revisionHint: burnHint(benchmarks.topDownBurnPerAgentHour.expected),
    });
  }

  // Work-proportionality: agent operating hours grossly out of proportion
  // to the AI-assigned work. Re-derived from raw workload outputs against
  // an INDEPENDENT ceiling, not from the benchmark Layer 1 used — a bad
  // benchmark override must not silence its own validator.
  if (
    workload.aiEffortHours > 0 &&
    workload.agentHours > workload.aiEffortHours * AGENT_HOURS_PER_EFFORT_HOUR_CEIL
  ) {
    const ratio = workload.agentHours / workload.aiEffortHours;
    const maxAgentHours = workload.aiEffortHours * AGENT_HOURS_PER_EFFORT_HOUR_CEIL;
    failures.push({
      layer: 1,
      code: "AGENT_HOURS_DISPROPORTIONATE",
      detail: `${Math.round(workload.agentHours).toLocaleString("en-US")} agent-hours against ${Math.round(workload.aiEffortHours).toLocaleString("en-US")} human-equivalent effort-hours of AI-assigned work is ${ratio.toFixed(1)} operating hours per effort-hour, above the plausible ceiling of ${AGENT_HOURS_PER_EFFORT_HOUR_CEIL} — more agent time is being billed than this work can plausibly consume.`,
      revisionHint: {
        kind: "cap_agent_hours",
        maxAgentHours,
        description: `cap agent operating hours at ${Math.round(maxAgentHours).toLocaleString("en-US")} (${AGENT_HOURS_PER_EFFORT_HOUR_CEIL} per AI effort-hour)`,
      },
    });
  }

  // -------------------------------------------------------------------------
  // Partition integrity: the five categories must still BE the total.
  //
  // Double-counting tool traffic (billing it inside fresh input AND as its own
  // line) or dropping a category are the two ways the ledger breaks, and both
  // show up here as parts that no longer sum to the whole.
  // -------------------------------------------------------------------------
  for (const band of ["optimistic", "expected", "pessimistic"] as const) {
    const partSum = AI_TOKEN_CATEGORIES.reduce(
      (sum, category) => sum + workload.tokensByType[category.key][band],
      0,
    );
    if (Math.abs(partSum - tokens[band]) > 1e-6 * Math.max(1, Math.abs(tokens[band]))) {
      failures.push({
        layer: 2,
        code: "TOKEN_PARTITION_VIOLATION",
        detail: `The ${AI_TOKEN_CATEGORIES.length} token categories sum to ${partSum.toExponential(6)} but the ${band} total reports ${tokens[band].toExponential(6)} — a category is double-counted or missing.`,
      });
    }
    const costPartSum = AI_TOKEN_CATEGORIES.reduce(
      (sum, category) => sum + cost.byType[category.key][band],
      0,
    );
    if (
      Math.abs(costPartSum - cost.providerTotal[band]) >
      1e-6 * Math.max(1, Math.abs(cost.providerTotal[band]))
    ) {
      failures.push({
        layer: 2,
        code: "TOKEN_PARTITION_VIOLATION",
        detail: `Priced token categories sum to $${costPartSum.toFixed(6)} but the ${band} provider total reports $${cost.providerTotal[band].toFixed(6)}.`,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Rework: an estimate that models no failed attempts, no debugging and no
  // review-response turns is understating a sustained agent by roughly a
  // third, silently.
  // -------------------------------------------------------------------------
  if (workload.iterationMultiplier.expected < MIN_ITERATION_MULTIPLIER) {
    failures.push({
      layer: 1,
      code: "RETRIES_UNMODELED",
      detail: `Effective retry × review-response multiplier is ×${workload.iterationMultiplier.expected.toFixed(3)} — below ×${MIN_ITERATION_MULTIPLIER}, i.e. essentially no failed attempts, debugging or review rework is modeled. Sustained agentic delivery always has some.`,
      revisionHint: {
        kind: "floor_iterations",
        minIterationMultiplier: REVISED_ITERATION_MULTIPLIER,
        description: `floor retry and review iterations to ×${REVISED_ITERATION_MULTIPLIER}`,
      },
    });
  }

  // -------------------------------------------------------------------------
  // Cache mix. Only the HIGH side is bounded: running without prompt caching
  // is a real (expensive) configuration, but a cache that is never written,
  // written more than read, or that leaves essentially no fresh input per
  // turn, cannot occur — and each fabricates a large discount, because cache
  // reads price at ~10% of fresh input.
  // -------------------------------------------------------------------------
  const cachedReadExpected = workload.tokensByType.cachedRead.expected;
  const cacheWriteExpected = workload.tokensByType.cacheWrite.expected;
  if (cachedReadExpected > 0 && cacheWriteExpected <= 0) {
    failures.push({
      layer: 1,
      code: "CACHE_ASSUMPTION_IMPLAUSIBLE",
      detail: `${Math.round(cachedReadExpected / 1e6)}M tokens are read from cache with zero cache writes — context must be written before it can be read back, and writes are the premium-priced half.`,
    });
  }
  if (cacheWriteExpected > cachedReadExpected + 1e-9 && cachedReadExpected > 0) {
    failures.push({
      layer: 1,
      code: "CACHE_ASSUMPTION_IMPLAUSIBLE",
      detail: `Cache writes (${Math.round(cacheWriteExpected / 1e6)}M) exceed cache reads (${Math.round(cachedReadExpected / 1e6)}M) — a cache written more often than it is read never amortizes and would not be used.`,
    });
  }
  if (workload.cacheHitShareOfInput > MAX_CACHE_SHARE_OF_INPUT) {
    failures.push({
      layer: 1,
      code: "CACHE_ASSUMPTION_IMPLAUSIBLE",
      detail: `${(workload.cacheHitShareOfInput * 100).toFixed(1)}% of input tokens are assumed to be cache hits, above the ${MAX_CACHE_SHARE_OF_INPUT * 100}% ceiling — every turn carries some fresh input, and pricing the whole prompt at the cache-read rate understates spend by roughly 10×.`,
    });
  }

  // -------------------------------------------------------------------------
  // Per-request context against an INDEPENDENT ceiling (not the benchmarks,
  // so an override cannot silence it). This is the check that catches a
  // per-loop context entered in the wrong order of magnitude.
  // -------------------------------------------------------------------------
  if (workload.contextPerRequestTokens > MAX_CONTEXT_TOKENS_PER_REQUEST) {
    failures.push({
      layer: 1,
      code: "CONTEXT_WINDOW_EXCEEDED",
      detail: `${Math.round(workload.contextPerRequestTokens).toLocaleString("en-US")} input tokens per model request exceeds the ${MAX_CONTEXT_TOKENS_PER_REQUEST.toLocaleString("en-US")} ceiling — larger than any shipped context window, so the per-loop context is off by at least one order of magnitude.`,
    });
  }

  // -------------------------------------------------------------------------
  // Provider rates. Deliberately NOT skipped for customer_input: a rate typed
  // per 1k instead of per 1M is precisely a customer-entry error, and it is
  // the one wrong-rate failure mode that survives every workload check.
  // -------------------------------------------------------------------------
  const { inputPer1M, outputPer1M, cacheReadPer1M, cacheWritePer1M } = profile.rates;
  const rateValues = [inputPer1M, outputPer1M, cacheReadPer1M, cacheWritePer1M];
  const rateFail = (detail: string) =>
    failures.push({ layer: 2, code: "RATE_OUT_OF_RANGE", detail });
  if (rateValues.some((rate) => !Number.isFinite(rate) || rate < 0)) {
    rateFail("A token rate is negative or not a number.");
  } else if (rateValues.every((rate) => rate === 0)) {
    // Legitimate only for internally hosted inference, which prices per hour.
    if (profile.internalComputePerAgentHourUsd === null) {
      rateFail(
        "All four token rates are zero with no internal-compute rate — the estimate would price real agent operation at $0.",
      );
    }
  } else {
    if (inputPer1M > RATE_CEIL_INPUT_PER_1M) {
      rateFail(
        `Input rate $${inputPer1M}/M exceeds $${RATE_CEIL_INPUT_PER_1M}/M — above every commercial model; a per-1k rate entered as per-1M looks exactly like this.`,
      );
    }
    if (outputPer1M > RATE_CEIL_OUTPUT_PER_1M) {
      rateFail(
        `Output rate $${outputPer1M}/M exceeds $${RATE_CEIL_OUTPUT_PER_1M}/M — above every commercial model.`,
      );
    }
    if (outputPer1M < inputPer1M) {
      rateFail(
        `Output rate $${outputPer1M}/M is below the input rate $${inputPer1M}/M — no commercial provider prices output below input, so the two are likely swapped.`,
      );
    }
    if (cacheReadPer1M > inputPer1M) {
      rateFail(
        `Cache-read rate $${cacheReadPer1M}/M exceeds the fresh-input rate $${inputPer1M}/M — cache reads are a discount on input, never a premium.`,
      );
    }
    if (cacheWritePer1M > 0 && cacheWritePer1M < cacheReadPer1M) {
      rateFail(
        `Cache-write rate $${cacheWritePer1M}/M is below the cache-read rate $${cacheReadPer1M}/M — writing the cache costs a premium over reading it.`,
      );
    }
  }

  // -------------------------------------------------------------------------
  // BACKLOG-SCALE check — the one bound here that is NOT invariant under a
  // mis-scaled effort estimate. Keyed on AI-assigned ITEM COUNT, which comes
  // from the customer's backlog rather than from any estimate, so an
  // order-of-magnitude error in `aiEffortHours` moves it and nothing else in
  // this validator does.
  //
  // No revision hint on purpose: an estimate out of scale against its own
  // backlog is an INPUT problem (decomposition or effort estimate), and
  // rescaling it to the nearest bound would be inventing a number.
  // -------------------------------------------------------------------------
  if (workload.aiItemCount > 0) {
    const perItem = tokens.expected / workload.aiItemCount;
    if (perItem < TOKENS_PER_AI_ITEM_FLOOR || perItem > TOKENS_PER_AI_ITEM_CEIL) {
      failures.push({
        layer: 1,
        code: "TOKENS_PER_ITEM_OUT_OF_RANGE",
        detail:
          perItem > TOKENS_PER_AI_ITEM_CEIL
            ? `${(perItem / 1e6).toFixed(0)}M tokens per AI-assigned work item across ${workload.aiItemCount} item(s) is above the ${TOKENS_PER_AI_ITEM_CEIL / 1e6}M ceiling — at the optimistic sustained burn that is over 3,000 agent-hours on a single tracked item, so the backlog decomposition or the AI effort estimate is what needs checking, not the token model.`
            : `${Math.round(perItem / 1000)}k tokens per AI-assigned work item across ${workload.aiItemCount} item(s) is below the ${TOKENS_PER_AI_ITEM_FLOOR / 1000}k floor — less than one agent-hour of work per item, which is the retired single-call shape.`,
      });
    }
  }

  // -------------------------------------------------------------------------
  // MEASURED company history, when it exists: the only check here backed by
  // evidence rather than by another benchmark.
  // -------------------------------------------------------------------------
  const measuredBurn = evidence?.tokensPerAgentHour;
  if (measuredBurn !== undefined && measuredBurn !== null && measuredBurn > 0) {
    const ratio = burn / measuredBurn;
    if (ratio > COMPANY_HISTORY_BAND || ratio < 1 / COMPANY_HISTORY_BAND) {
      failures.push({
        layer: 1,
        code: "COMPANY_HISTORY_MISMATCH",
        detail: `Forecast burn ${Math.round(burn / 1000)}k tokens/agent-hour differs from this company's measured ${Math.round(measuredBurn / 1000)}k (${evidence?.sampleSize ?? 0} recorded outcome(s)) by ${ratio.toFixed(1)}×, beyond the ${COMPANY_HISTORY_BAND}× band.`,
        revisionHint: burnHint(measuredBurn),
      });
    }
  }

  // -------------------------------------------------------------------------
  // A Layer-1 driver set that is internally broken is a Layer-1 bug, not a
  // scale question. Surfaced as a failure so it cannot ship silently.
  // -------------------------------------------------------------------------
  if (workload.driverProblems.length > 0) {
    failures.push({
      layer: 1,
      code: "DRIVER_INTEGRITY",
      detail: `The inferred workload drivers are structurally invalid: ${workload.driverProblems.join(" ")}`,
    });
  }

  // -------------------------------------------------------------------------
  // THE INDEPENDENT SCALE QUESTION (ai-topdown.ts).
  //
  // Everything above this point is a ratio with `agentHours` on both sides, so
  // a tenfold error in the effort estimate divides out of all of it. These
  // routes are keyed on quantities the effort estimate cannot move: the
  // backlog's item count, its profiled complexity, the size of the codebase,
  // and this company's own measured consumption.
  // -------------------------------------------------------------------------
  for (const route of topDown.routes) {
    if (route.status !== "failed") continue;
    // `schedule_capacity` is REPORTED, never a rejection. Since v8 the rule
    // has been that elapsed calendar time does not change what agents
    // consume, in either direction; letting a schedule the work outgrows
    // reject the estimate would be the same mistake wearing a validator's
    // hat. It is a fact about the staffing, it is in the ledger, and the
    // workload's own assumptions already state it in words.
    if (route.method === "schedule_capacity") continue;

    // WHICH FAILURES CARRY A REPAIR, AND WHY ONLY ONE OF THEM DOES.
    //
    // The rule: repair only when the route MEASURED THE SAME QUANTITY the
    // repair would change. Anything looser reaches a plausible total by an
    // implausible route.
    //
    // `repository_context` qualifies. It measures the codebase context carried
    // per loop, which is exactly what a burn revision rescales, so moving the
    // estimate toward it corrects the term that was wrong.
    //
    // `company_history_per_item` does NOT, even though it is the
    // better-evidenced check of the two. A forecast at a tenth of this
    // company's measured tokens-per-item could be a tenfold effort
    // under-estimate or a tenfold burn under-estimate, and this route cannot
    // tell which. Rescaling burn to close the gap was tried and reached the
    // right total with a per-loop context ten times too large — the correct
    // headline resting on a fabricated interior.
    //
    // `backlog_operating_hours` does not qualify either, on the rule
    // `TOKENS_PER_ITEM_OUT_OF_RANGE` already follows: it has measured nothing.
    // It has noticed that the effort estimate and the item count cannot both
    // be right, and capping hours to the nearest bound would publish a number
    // chosen by a benchmark to quiet a validator.
    //
    // Both therefore end `unresolved`, with the range widened, the reason
    // stated, and the input that would settle it named.
    const revisionHint =
      route.method === "repository_context"
        ? burnHint(
            (route.impliedTokens?.expected ?? tokens.expected) /
              Math.max(1, workload.agentHours),
          )
        : undefined;

    failures.push({
      layer: 1,
      code: "INDEPENDENT_SCALE_MISMATCH",
      detail: route.detail,
      ...(revisionHint ? { revisionHint } : {}),
    });
  }

  return failures;
}

/**
 * The complexity band the top-down envelope is read at. Re-derived from the
 * workload's own loop rate rather than taken from Layer 1's band field, so a
 * plan whose phases were banded separately is checked against the envelope its
 * actual loop rate corresponds to.
 */
function topDownComplexity(workload: AiWorkload): "simple" | "medium" | "complex" {
  const rate = workload.loopsPerHour;
  const bands = DEFAULT_AI_USAGE_BENCHMARKS.loopsPerHourByComplexity;
  if (rate >= (bands.simple + bands.medium) / 2) return "simple";
  if (rate >= (bands.medium + bands.complex) / 2) return "medium";
  return "complex";
}

/**
 * The scale-validation honesty ledger. Built from the SAME failures the
 * validator produced, plus explicit `unavailable` rows for the independent
 * methods this system cannot run today — so "validation passed" can never be
 * read as "the scale was independently confirmed".
 */
function buildScaleChecks(
  workload: AiWorkload,
  failures: AiValidationFailure[],
  evidence: AiScaleEvidence | undefined,
  topDown: TopDownResult,
): AiScaleCheck[] {
  const failed = new Set(failures.map((f) => f.code));
  const outcome = (code: AiValidationCode): "passed" | "failed" =>
    failed.has(code) ? "failed" : "passed";
  const burn = workload.totalTokens.expected / Math.max(1, workload.agentHours);
  const perItem =
    workload.aiItemCount > 0 ? workload.totalTokens.expected / workload.aiItemCount : 0;

  const checks: AiScaleCheck[] = [
    {
      method: "burn_per_agent_hour",
      status: outcome("BURN_OUT_OF_RANGE"),
      independentOfEffortEstimate: false,
      detail: `${Math.round(burn / 1000)}k tokens per active agent-hour against the plausible sustained band [${BURN_FLOOR_TOKENS_PER_AGENT_HOUR / 1000}k, ${BURN_CEIL_TOKENS_PER_AGENT_HOUR / 1000}k] (benchmark). Invariant under a mis-scaled effort estimate.`,
    },
    {
      method: "cost_per_agent_hour",
      status: outcome("COST_PER_HOUR_OUT_OF_RANGE"),
      independentOfEffortEstimate: false,
      detail: `Provider spend per agent-hour against [$${COST_FLOOR_USD_PER_AGENT_HOUR}, $${COST_CEIL_USD_PER_AGENT_HOUR}] at standard rates (benchmark). Invariant under a mis-scaled effort estimate.`,
    },
    {
      method: "bottom_up_vs_top_down",
      status: outcome("TOP_DOWN_MISMATCH"),
      independentOfEffortEstimate: false,
      detail: `Loops × per-loop context against agent-hours × sustained burn, within ${TOP_DOWN_BAND}×. Both sides multiply the SAME agent-hours, so this validates the per-hour token model and is blind to an error in the operating-hours driver.`,
    },
    {
      method: "agent_hours_proportionate",
      status: outcome("AGENT_HOURS_DISPROPORTIONATE"),
      independentOfEffortEstimate: false,
      detail: `${workload.aiEffortHours > 0 ? (workload.agentHours / workload.aiEffortHours).toFixed(1) : "n/a"} operating hours per AI effort-hour against an independent ceiling of ${AGENT_HOURS_PER_EFFORT_HOUR_CEIL}. A ratio, so it cannot see an error in the effort estimate itself.`,
    },
    {
      method: "tokens_per_work_item",
      status: outcome("TOKENS_PER_ITEM_OUT_OF_RANGE"),
      independentOfEffortEstimate: true,
      detail:
        workload.aiItemCount > 0
          ? `${(perItem / 1e6).toFixed(1)}M tokens per AI-assigned item across ${workload.aiItemCount} item(s), against the [${TOKENS_PER_AI_ITEM_FLOOR / 1000}k, ${TOKENS_PER_AI_ITEM_CEIL / 1e6}M] envelope (benchmark). Keyed on the backlog's item count, but the envelope spans four orders of magnitude, so it catches gross unit errors rather than scale: it stayed silent across a 3,000x sweep of the effort estimate when it was the only backlog-keyed bound. The running-time-per-work-item check is the one that answers the scale question; this is the unit-error backstop it was always good at.`
          : "No AI-assigned items to key on.",
    },
    {
      method: "context_window_fit",
      status: outcome("CONTEXT_WINDOW_EXCEEDED"),
      independentOfEffortEstimate: true,
      detail: `${Math.round(workload.contextPerRequestTokens).toLocaleString("en-US")} input tokens per model request against an independent ${MAX_CONTEXT_TOKENS_PER_REQUEST.toLocaleString("en-US")} ceiling.`,
    },
    {
      method: "cache_mix",
      status: outcome("CACHE_ASSUMPTION_IMPLAUSIBLE"),
      independentOfEffortEstimate: true,
      detail: `${(workload.cacheHitShareOfInput * 100).toFixed(0)}% of input tokens assumed cached; cache writes ${workload.tokensByType.cachedRead.expected > 0 ? ((workload.tokensByType.cacheWrite.expected / workload.tokensByType.cachedRead.expected) * 100).toFixed(0) : "0"}% of cache reads. Only the high side is bounded — running without caching is a real configuration.`,
    },
    {
      method: "retry_modeled",
      status: outcome("RETRIES_UNMODELED"),
      independentOfEffortEstimate: true,
      detail: `Effective retry × review-response multiplier ×${workload.iterationMultiplier.expected.toFixed(3)} against a ×${MIN_ITERATION_MULTIPLIER} minimum.`,
    },
    {
      method: "provider_rate_sanity",
      status: outcome("RATE_OUT_OF_RANGE"),
      independentOfEffortEstimate: true,
      detail: `Token rates checked for magnitude and structural order (output ≥ input ≥ cache read; cache write ≥ cache read). Applies to customer-entered rates too — a per-1k rate typed as per-1M is a customer-entry error.`,
    },
    {
      method: "token_partition",
      status: outcome("TOKEN_PARTITION_VIOLATION"),
      independentOfEffortEstimate: true,
      detail:
        "The five token categories sum exactly to the reported total, and their prices to the provider total, in all three bands. Tool traffic is its own category billed at the input rate — never also inside fresh or cached context.",
    },
  ];

  if (evidence && evidence.sampleSize > 0 && (evidence.tokensPerAgentHour ?? null) !== null) {
    checks.push({
      method: "company_history_burn",
      status: outcome("COMPANY_HISTORY_MISMATCH"),
      independentOfEffortEstimate: false,
      detail: `Forecast burn against this company's measured median from ${evidence.sampleSize} recorded outcome(s), within ${COMPANY_HISTORY_BAND}×.`,
    });
  } else {
    checks.push({
      method: "company_history_burn",
      status: "unavailable",
      independentOfEffortEstimate: false,
      detail:
        "No measured AI-usage actuals were supplied for this workspace, so no check against this company's own burn was possible. Recording provider usage against completed analyses would enable it.",
    });
  }

  // The INDEPENDENT routes (ai-topdown.ts). Listed with the rest so a reader
  // sees one ledger, but these are the only rows that can move when the
  // effort estimate is wrong by an order of magnitude — which is why each
  // states in its own words what it is keyed on.
  const routeByMethod = new Map(topDown.routes.map((route) => [route.method, route]));
  const fromRoute = (
    method: Parameters<typeof routeByMethod.get>[0],
    ledgerMethod: AiScaleCheck["method"],
  ): AiScaleCheck | null => {
    const route = routeByMethod.get(method);
    if (!route) return null;
    return {
      method: ledgerMethod,
      status: route.status,
      independentOfEffortEstimate: route.independentOfEffortEstimate,
      detail: route.detail,
    };
  };

  for (const [routeMethod, ledgerMethod] of [
    ["backlog_operating_hours", "backlog_operating_hours"],
    ["repository_context", "repository_scale"],
    ["company_history_per_item", "company_history_per_item"],
    ["schedule_capacity", "schedule_capacity"],
    ["comparable_completed_projects", "comparable_completed_projects"],
  ] as const) {
    const check = fromRoute(routeMethod, ledgerMethod);
    if (check) checks.push(check);
  }

  return checks;
}

/**
 * One-call-per-task detection: fewer loops than AI-assigned items means the
 * workload model collapsed to single calls (the retired formula's shape).
 * Needs packet context, so it runs from estimateAiUsage.
 */
function validateLoopCoverage(workload: AiWorkload, aiPacketCount: number): AiValidationFailure[] {
  if (aiPacketCount > 0 && workload.loops < aiPacketCount) {
    // The floor answers BOTH ways the loop count can collapse:
    //  - several loops per AI-assigned item (the per-task shape), and
    //  - at least one loop per agent operating hour — an agent that runs for
    //    an hour without a single edit/test/inspect cycle is not operating.
    //
    // The per-item term alone was scale-blind: on a plan billing hundreds of
    // agent-hours it floored loops to a couple of dozen, and the burn
    // revision then had to inflate per-loop context past any real context
    // window to reach a plausible tokens-per-agent-hour. Layer 3's
    // per-request context check catches that, but the right repair is more
    // loops, not a bigger prompt.
    const minLoops = Math.max(aiPacketCount * 4, Math.ceil(workload.agentHours));
    return [
      {
        layer: 1,
        code: "ONE_CALL_PER_TASK",
        detail: `${Math.round(workload.loops * 100) / 100} execution loops for ${aiPacketCount} AI-assigned items — fewer than one loop per task means the workload model collapsed to single calls.`,
        revisionHint: {
          kind: "floor_loops",
          minLoops,
          description: `floor execution loops to ${minLoops} (several per AI-assigned item, and at least one per agent operating hour)`,
        },
      },
    ];
  }
  return [];
}

/**
 * Monotonicity probes: re-run Layer 1/2 with a bumped retry multiplier, one
 * more concurrent agent, and the same work on a STRETCHED and on a
 * COMPRESSED schedule — none may DECREASE expected tokens or provider cost.
 *
 * The two schedule probes are the regression guard for the defect this
 * module has now been corrected for twice, in opposite directions: a
 * calendar-driven estimate inflates when the schedule stretches, and a
 * calendar-CAPPED one deflates when it compresses. Probing only one
 * direction is what let the second form ship.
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
  probe("Stretching the schedule", {
    ...inputs,
    durationWeeks: T.scale(inputs.durationWeeks, 1.5),
  });
  probe("Compressing the schedule", {
    ...inputs,
    durationWeeks: T.scale(inputs.durationWeeks, 0.25),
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
  /**
   * MEASURED company evidence for the independent scale check. Optional, and
   * absent in production today — see the module header.
   */
  evidence?: AiScaleEvidence;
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
      ...validateAiEstimate(
        workload,
        cost,
        profile,
        benchmarks,
        inputs.evidence,
        inputs.repositorySignals,
      ),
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

    // Repair the workload SHAPE before rescaling the burn rate. A collapsed
    // loop count, unmodeled rework or disproportionate agent-hours are
    // structural defects; scaling per-loop context to hit a plausible
    // tokens-per-agent-hour on top of a broken shape produces a number that
    // passes the per-hour checks by inflating the prompt past any real
    // context window. Shape first, then scale.
    const hintPriority: Record<AiRevisionHint["kind"], number> = {
      floor_loops: 0,
      floor_iterations: 0,
      cap_agent_hours: 0,
      target_burn: 1,
    };
    const revisable = failures
      .filter((f) => f.revisionHint !== undefined)
      .sort((a, b) => hintPriority[a.revisionHint!.kind] - hintPriority[b.revisionHint!.kind])[0];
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
    } else if (hint.kind === "cap_agent_hours") {
      workingInputs = {
        ...workingInputs,
        revision: {
          ...workingInputs.revision,
          maxAgentHours: Math.min(
            workingInputs.revision?.maxAgentHours ?? Infinity,
            hint.maxAgentHours,
          ),
        },
      };
      audit.push({
        step,
        failures,
        change: `capped Layer-1 agent operating hours at ${Math.round(hint.maxAgentHours).toLocaleString("en-US")} (${revisable.code})`,
      });
    } else if (hint.kind === "floor_iterations") {
      workingInputs = {
        ...workingInputs,
        revision: {
          ...workingInputs.revision,
          minIterationMultiplier: Math.max(
            workingInputs.revision?.minIterationMultiplier ?? 0,
            hint.minIterationMultiplier,
          ),
        },
      };
      audit.push({
        step,
        failures,
        change: `floored Layer-1 retry and review iterations to ×${hint.minIterationMultiplier} (${revisable.code})`,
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

  // -------------------------------------------------------------------------
  // WHAT AN UNRESOLVED ESTIMATE PUBLISHES
  //
  // Two things were wrong here and an evaluator found both on the rendered
  // page, which is the only place they were visible.
  //
  // 1. These strings were `${code}: ${detail} Provide measured provider usage
  //    or an AI cost profile to resolve.` — an engine sentence with a raw enum
  //    on the front and a generic ask on the end. The surface, reasonably,
  //    treated an entry as a noun phrase and rendered "Provide
  //    INDEPENDENT_SCALE_MISMATCH: 928 agent operating hours per work item …
  //    Provide measured provider usage … to resolve. to tighten it." Fixing
  //    the splice at the surface would have left the enum; the sentence is
  //    built here, so it is corrected here.
  //
  // 2. The surface said "the widest supported range is shown" and no range was
  //    ever widened — the evaluator measured the relative band and found it
  //    identical to a passing run. That is a claim about a change that was not
  //    made, which is the specific dishonesty this project has already been
  //    corrected for twice. The range is now genuinely widened below.
  //
  // The code still travels on `failures` for the audit trail and the tests;
  // it just stops being customer-facing prose.
  const unresolved = failures.map((f) => f.detail);
  // ONE ask, the highest-value one, rather than the same generic sentence
  // appended to every entry. What would actually settle it depends on which
  // check failed.
  const highestValueMissingInput = missingInputFor(failures, inputs);
  const finalTopDown = computeTopDown({
    bottomUpTokens: workload.totalTokens,
    agentHours: workload.agentHours,
    aiItemCount: workload.aiItemCount,
    complexityBand: topDownComplexity(workload),
    perLoopCachedRead: workload.perLoopTokens.cachedRead.expected,
    burnPerAgentHour: benchmarks.topDownBurnPerAgentHour,
    calendarCapacityHours: workload.calendarCapacityHours,
    repositorySignals: inputs.repositorySignals,
    ...(inputs.evidence
      ? {
          measured: {
            tokensPerAiItem: inputs.evidence.tokensPerAiItem,
            sampleSize: inputs.evidence.sampleSize,
          },
        }
      : {}),
  });

  const validation: AiValidationResult = {
    status: failures.length === 0 ? (revisions > 0 ? "revised" : "passed") : "unresolved",
    revisions,
    failures,
    unresolved,
    scaleChecks: buildScaleChecks(workload, failures, inputs.evidence, finalTopDown),
    topDown: finalTopDown,
    ...(highestValueMissingInput ? { highestValueMissingInput } : {}),
  };

  // An estimate the validator could not confirm is published with a wider
  // band, and the wording that says so is now true. Done AFTER the ledger is
  // built so the checks describe the estimate that was tested, not a
  // post-hoc widening of it.
  const published = failures.length === 0 ? workload : widenUnresolvedBands(workload);
  const publishedCost = failures.length === 0 ? cost : calculateAiCost(published, profile);

  return {
    workload: published,
    cost: publishedCost,
    validation,
    audit,
    assumptions: [...published.assumptions, ...publishedCost.assumptions],
  };
}
