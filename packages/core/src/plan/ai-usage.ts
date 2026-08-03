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
 * Floor on work-driven operating hours: no AI-assigned item is delivered,
 * verified, and revised in under an hour of agent operating time. Keeps
 * zero/near-zero effort estimates from collapsing the workload to nothing.
 *
 * Exported because the SCHEDULER honors the same floor (timeline.ts): a
 * plan may not schedule an AI item in less operating time than the estimate
 * bills for it, or the schedule and the feasibility read disagree.
 */
export const MIN_AGENT_HOURS_PER_AI_ITEM = 1;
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
  /** Company-history calibration: measured sustained burn per agent-hour. */
  calibration?: { tokensPerAgentHour: number };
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
  const workingDays = Math.max(1, Math.ceil(inputs.durationWeeks.expected * 5));

  // Agent operating hours come from the WORK, in both directions.
  //
  // Only the work term enters the billed figure. The calendar term is
  // computed alongside it as information: it says whether the plan's
  // elapsed days can hold those hours at this concurrency. Using it as a
  // cap made consumption a function of elapsed time whenever the schedule
  // compressed (raising declared review capacity cut the token bill for
  // unchanged work), exactly as using it as the sole driver did whenever
  // the schedule stretched. Idle calendar time is not agent operating
  // time; neither is a short calendar a discount on the work.
  const calendarCapacityHours = agents * benchmarks.activeHoursPerDay * workingDays;
  const workDrivenAgentHours = Math.max(
    aiEffortHours * benchmarks.agentHoursPerEffortHour.expected,
    aiPacketIds.size * MIN_AGENT_HOURS_PER_AI_ITEM,
  );
  const agentHours = Math.min(workDrivenAgentHours, inputs.revision?.maxAgentHours ?? Infinity);
  const exceedsCalendarCapacity = agentHours > calendarCapacityHours + 1e-9;
  const executionDays = agentHours / Math.max(1e-9, agents * benchmarks.activeHoursPerDay);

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
  let iterations = T.mul(retry, review);
  // A Layer-3 `floor_iterations` revision raises an estimate that models no
  // rework at all to an independent minimum, preserving the benchmark's
  // optimistic/pessimistic spread.
  const minIterations = inputs.revision?.minIterationMultiplier;
  if (minIterations !== undefined && iterations.expected > 0 && iterations.expected < minIterations) {
    iterations = T.scale(iterations, minIterations / iterations.expected);
  }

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
  const perLoopUncachedInput = T.scale(per.uncachedInput, scale);
  const perLoopCachedRead = T.scale(per.cachedRead, scale);
  const perLoopCacheWrite = T.scale(perLoopCachedRead, benchmarks.cacheWriteFractionOfCachedRead);
  const perLoopTool = T.scale(per.tool, scale);
  const perLoopOutput = T.scale(per.output, scale);

  const cachedRead = T.scale(perLoopCachedRead, loops);
  const cacheWrite = T.scale(perLoopCacheWrite, loops);
  const uncachedInput = T.mul(T.scale(perLoopUncachedInput, loops), iterations);
  const tool = T.mul(T.scale(perLoopTool, loops), iterations);
  const output = T.mul(T.scale(perLoopOutput, loops), iterations);

  const tokensByType = { uncachedInput, cachedRead, cacheWrite, tool, output };
  const totalTokens = T.sum([uncachedInput, cachedRead, cacheWrite, tool, output]);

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
    aiEffortHours,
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
    modelMix: [{ modelId: inputs.modelId ?? "unknown-model", share: 1 }],
    assumptions,
    drivers: [
      "repository context re-read per loop (largest share, cache-priced)",
      "execution loops per active agent-hour",
      "retry, debugging, and review-response iterations",
      "human-equivalent effort of the AI-assigned work (agent-hours are work-bound, not calendar-bound)",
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
  | "COMPANY_HISTORY_MISMATCH";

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
    | "repository_scale";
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

  return failures;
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
          ? `${(perItem / 1e6).toFixed(1)}M tokens per AI-assigned item across ${workload.aiItemCount} item(s), against the [${TOKENS_PER_AI_ITEM_FLOOR / 1000}k, ${TOKENS_PER_AI_ITEM_CEIL / 1e6}M] envelope (benchmark, order-of-magnitude). Keyed on the backlog's item count, so it moves when the effort estimate is wrong by an order of magnitude.`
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

  checks.push(
    {
      method: "comparable_completed_projects",
      status: "unavailable",
      independentOfEffortEstimate: true,
      detail:
        (evidence?.tokensPerAiItem ?? null) !== null
          ? `Measured tokens per AI item exist (${evidence?.sampleSize ?? 0} outcome(s)) but no comparable-project corpus is assembled yet, so no like-for-like comparison was run.`
          : "No corpus of completed projects with recorded AI usage exists, so the estimate could not be compared with a comparable delivered project.",
    },
    {
      method: "repository_scale",
      status: "unavailable",
      independentOfEffortEstimate: true,
      detail:
        "No repository signal exists anywhere in this system (no VCS integration, no lines-of-code, file-count or codebase-size input). The per-loop cached-read benchmark is described as repository context and carries the largest share of the tokens, but no repository is measured — the largest unvalidated term in the estimate.",
    },
  );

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
      ...validateAiEstimate(workload, cost, profile, benchmarks, inputs.evidence),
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

  const unresolved = failures.map(
    (f) => `${f.code}: ${f.detail} Provide measured provider usage or an AI cost profile to resolve.`,
  );
  const validation: AiValidationResult = {
    status: failures.length === 0 ? (revisions > 0 ? "revised" : "passed") : "unresolved",
    revisions,
    failures,
    unresolved,
    scaleChecks: buildScaleChecks(workload, failures, inputs.evidence),
  };

  return {
    workload,
    cost,
    validation,
    audit,
    assumptions: [...workload.assumptions, ...cost.assumptions],
  };
}
