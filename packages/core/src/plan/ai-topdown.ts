/**
 * Layer 3's INDEPENDENT top-down forecast.
 *
 * THE PROBLEM THIS EXISTS TO FIX
 *
 * Measured on the committed engine, at the spec's own anchor fixture, varying
 * only the per-item effort estimate:
 *
 *   truth (50h/item)      800 agent-h    530.8M tokens    all 13 checks pass
 *   10x inflated          8,000          5,307.9M         all 13 checks pass
 *   10x deflated             80             53.1M         all 13 checks pass
 *
 * A hundredfold span of forecast, and not one validation row changed. The
 * cause is structural rather than an oversight: every bound the validator had
 * was a RATIO with `agentHours` on both sides — tokens per agent-hour, cost
 * per agent-hour, bottom-up against a top-down that multiplies the same hours,
 * operating hours per effort-hour. Scaling the effort estimate cancels out of
 * every one of them.
 *
 * The one bound advertised as an exception, `tokens_per_work_item`, is keyed
 * on the backlog and does move — but its envelope spans 100k to 1e9 tokens, a
 * ten-thousandfold window, so it stayed silent from 0.005x to 15x. Below that
 * it can never fire at all: `MIN_AGENT_HOURS_PER_AI_ITEM` floors operating
 * hours at one per item, which pins tokens-per-item near 0.66M whatever the
 * effort estimate says. The guard against a collapsed workload also blinded
 * the only backlog-keyed check to every under-estimate.
 *
 * WHAT AN INDEPENDENT ROUTE HAS TO BE
 *
 * A quantity the effort estimate cannot move. There are exactly four in this
 * system, and this module uses all of them:
 *
 *   1. the COUNT of AI-assigned work items          (the customer's backlog)
 *   2. the profiled COMPLEXITY of that work         (review intensity, not effort)
 *   3. the SIZE OF THE CODEBASE                     (repository metadata)
 *   4. this company's own MEASURED consumption      (recorded outcomes)
 *
 * Duration and staffing are deliberately NOT treated as independent: the
 * schedule is computed from the same effort estimate, so a tenfold effort
 * error stretches the calendar with it and the ratio survives. That route is
 * still run, because a plan whose schedule is pinned by a deadline does expose
 * the contradiction — but it is labeled dependent, and the honesty of that
 * label is the whole point of the ledger it feeds.
 *
 * WHAT THIS STILL CANNOT DO
 *
 * Catch an under-estimate from the backlog alone. Ten items at 5 hours each is
 * a perfectly ordinary small project; ten items at 50 hours each is a
 * perfectly ordinary larger one. Nothing about the item count distinguishes
 * them. Only a size signal can — the repository, or measured history — which
 * is precisely why those two routes exist and why the surfaces say plainly
 * when they are unavailable.
 */
import type { Triplet } from "@cba/contracts";

import { T } from "./triplet";
import { checkRepositoryContext, type RepositorySignals } from "./repo-signals";

/**
 * Agent OPERATING HOURS one AI-executed backlog item consumes, by profiled
 * complexity. A labeled benchmark, and an order-of-magnitude one — but three
 * orders of magnitude tighter than the token-per-item envelope it supplements,
 * which is what makes it able to fire.
 *
 * The ceilings are the load-bearing half. They are set where a tracked item
 * stops being a tracked item: 500 operating hours on one backlog entry is
 * around twelve agent-weeks, or roughly six person-weeks of human-equivalent
 * work, on a single ticket. Past that it is an epic and the decomposition is
 * what needs checking, not the token model — the same reasoning the existing
 * per-item token ceiling uses, at a scale that can actually discriminate.
 *
 * They key on ITEM SIZE, not on project size. A 500-item programme whose items
 * are ordinarily sized passes cleanly; a 40-item programme whose items are ten
 * person-weeks each does not, and should not.
 *
 * The floors sit just above `MIN_AGENT_HOURS_PER_AI_ITEM` (1 hour), which is
 * where a collapsed workload lands. That placement is deliberate: the per-item
 * floor is what made the old backlog-keyed bound unable to fire downward at
 * all, because it pinned tokens-per-item near 0.66M however small the effort
 * estimate got. A floor of 3 catches an estimate that has collapsed onto that
 * floor while staying quiet on genuinely small work — a two-hour item is real,
 * and flagging it would make the validator fire on exactly the projects it
 * should stay silent on.
 */
export const OPERATING_HOURS_PER_ITEM: Record<
  "simple" | "medium" | "complex",
  Triplet
> = {
  simple: { optimistic: 2, expected: 8, pessimistic: 250 },
  medium: { optimistic: 3, expected: 24, pessimistic: 500 },
  complex: { optimistic: 4, expected: 64, pessimistic: 900 },
};

/**
 * How far the plan's operating hours may exceed what its own schedule can hold
 * before that is evidence of an error rather than a staffing note.
 *
 * `exceedsCalendarCapacity` has existed since v8 and is reported as pure
 * information, on the correct reasoning that a short calendar must never
 * discount the bill. That stays true — this threshold does not change any
 * number. It says that being 3x past what the schedule can physically hold
 * is no longer a note about concurrency; something upstream is wrong.
 */
export const SCHEDULE_CAPACITY_BAND = 3;

/** How far a forecast may sit from this company's measured tokens per item. */
export const COMPANY_HISTORY_PER_ITEM_BAND = 3;

export type TopDownMethod =
  | "backlog_operating_hours"
  | "repository_context"
  | "company_history_per_item"
  | "schedule_capacity"
  | "comparable_completed_projects";

export interface TopDownRoute {
  method: TopDownMethod;
  status: "passed" | "failed" | "unavailable";
  /**
   * Whether a tenfold error in the AI effort estimate would move this route.
   * The single most important field here: a ledger of checks that all report
   * `passed` means nothing if none of them could have reported otherwise.
   */
  independentOfEffortEstimate: boolean;
  /** The token band this route implies on its own, when it can produce one. */
  impliedTokens: Triplet | null;
  /** How far the bottom-up expected sits from this route's expected. */
  ratio: number | null;
  detail: string;
  /**
   * Which direction the disagreement runs, when the route failed. `over` means
   * the bottom-up forecast is larger than this route supports.
   */
  direction?: "over" | "under";
}

export interface TopDownInputs {
  /** Bottom-up expected tokens — the number under test. */
  bottomUpTokens: Triplet;
  agentHours: number;
  aiItemCount: number;
  /** Profiled complexity of the AI-assigned work. Not derived from effort. */
  complexityBand: "simple" | "medium" | "complex";
  /** Per-loop cached-read context the forecast assumed. */
  perLoopCachedRead: number;
  /** Sustained burn band used to turn operating hours into tokens. */
  burnPerAgentHour: Triplet;
  calendarCapacityHours: number;
  repositorySignals?: RepositorySignals;
  measured?: {
    tokensPerAiItem?: number | null;
    sampleSize: number;
  };
}

export interface TopDownResult {
  routes: TopDownRoute[];
  /**
   * The consensus band across every route that could run and is genuinely
   * independent of the effort estimate. Null when none could run — which is
   * the honest state of most workspaces today, and must be shown as such
   * rather than as agreement.
   */
  independentBand: Triplet | null;
  /** Independent routes that produced a band. */
  independentRouteCount: number;
  /** True when the bottom-up expected falls inside the consensus band. */
  agrees: boolean | null;
}

export function computeTopDown(inputs: TopDownInputs): TopDownResult {
  const routes: TopDownRoute[] = [
    backlogOperatingHoursRoute(inputs),
    repositoryContextRoute(inputs),
    companyHistoryPerItemRoute(inputs),
    scheduleCapacityRoute(inputs),
    {
      method: "comparable_completed_projects",
      status: "unavailable",
      independentOfEffortEstimate: true,
      impliedTokens: null,
      ratio: null,
      detail:
        "No corpus of completed projects with recorded AI usage exists, so this forecast was not compared with a delivered project of similar shape.",
    },
  ];

  const independent = routes.filter(
    (route) => route.independentOfEffortEstimate && route.impliedTokens !== null,
  );
  const independentBand =
    independent.length === 0
      ? null
      : {
          optimistic: Math.min(...independent.map((r) => r.impliedTokens!.optimistic)),
          expected:
            independent.reduce((sum, r) => sum + r.impliedTokens!.expected, 0) / independent.length,
          pessimistic: Math.max(...independent.map((r) => r.impliedTokens!.pessimistic)),
        };

  return {
    routes,
    independentBand,
    independentRouteCount: independent.length,
    agrees:
      independentBand === null
        ? null
        : inputs.bottomUpTokens.expected >= independentBand.optimistic &&
          inputs.bottomUpTokens.expected <= independentBand.pessimistic,
  };
}

/**
 * THE route that closes the reported gap. Both inputs — how many items the
 * backlog has, and how demanding they were profiled to be — come from the
 * customer's own work tracker, so multiplying every effort estimate by ten
 * moves the forecast and does not move this bound.
 */
function backlogOperatingHoursRoute(inputs: TopDownInputs): TopDownRoute {
  if (inputs.aiItemCount <= 0) {
    return {
      method: "backlog_operating_hours",
      status: "unavailable",
      independentOfEffortEstimate: true,
      impliedTokens: null,
      ratio: null,
      detail: "This plan assigns no tracked work items to AI, so there is no backlog to key on.",
    };
  }

  const envelope = OPERATING_HOURS_PER_ITEM[inputs.complexityBand];
  const hoursPerItem = inputs.agentHours / inputs.aiItemCount;
  const impliedTokens = T.mul(
    T.scale(envelope, inputs.aiItemCount),
    inputs.burnPerAgentHour,
  );
  const ratio = hoursPerItem / envelope.expected;

  const shared = {
    method: "backlog_operating_hours" as const,
    independentOfEffortEstimate: true,
    impliedTokens,
    ratio,
  };

  if (hoursPerItem > envelope.pessimistic) {
    return {
      ...shared,
      status: "failed",
      direction: "over",
      detail: `${Math.round(hoursPerItem).toLocaleString("en-US")} agent operating hours per work item across ${inputs.aiItemCount} item${inputs.aiItemCount === 1 ? "" : "s"}, against an upper bound of ${envelope.pessimistic} for ${inputs.complexityBand} work. That is roughly ${Math.round(hoursPerItem / 40)} agent-weeks on a single tracked item — past that, the backlog decomposition or the effort estimate behind it is what needs checking, not the token model.`,
    };
  }
  if (hoursPerItem < envelope.optimistic) {
    return {
      ...shared,
      status: "failed",
      direction: "under",
      detail: `${hoursPerItem.toFixed(2)} agent operating hours per work item is below the ${envelope.optimistic} floor for ${inputs.complexityBand} work — less than one short agent session to deliver, verify and revise a tracked item.`,
    };
  }
  return {
    ...shared,
    status: "passed",
    detail: `${Math.round(hoursPerItem).toLocaleString("en-US")} agent operating hours per work item, inside the ${envelope.optimistic}–${envelope.pessimistic} range for ${inputs.complexityBand} work. Keyed on the item count and profiled complexity from your backlog, so an error in the effort estimate moves the forecast without moving this bound. The range is a benchmark, not measured history.`,
  };
}

/**
 * Does the assumed codebase context match the codebase? Independent because
 * both sides are per-LOOP quantities: scaling every effort-hour changes how
 * many loops there are and not what one loop carries.
 */
function repositoryContextRoute(inputs: TopDownInputs): TopDownRoute {
  const verdict = checkRepositoryContext(inputs.repositorySignals, inputs.perLoopCachedRead);
  if (verdict.status === "unavailable") {
    return {
      method: "repository_context",
      status: "unavailable",
      independentOfEffortEstimate: true,
      impliedTokens: null,
      ratio: null,
      detail: verdict.detail,
    };
  }
  // The implied band rescales the bottom-up forecast by how far its context
  // assumption sits from the repository's — the one thing this route can say
  // about a total, and only about the part of it the repository governs.
  const contextRatio = (verdict.implied ?? inputs.perLoopCachedRead) / Math.max(1, inputs.perLoopCachedRead);
  return {
    method: "repository_context",
    status: verdict.status,
    independentOfEffortEstimate: true,
    impliedTokens: T.scale(inputs.bottomUpTokens, contextRatio),
    ratio: verdict.ratio ?? null,
    detail: verdict.detail,
    ...(verdict.status === "failed"
      ? { direction: contextRatio < 1 ? ("over" as const) : ("under" as const) }
      : {}),
  };
}

/** The only route backed by measurement rather than by another benchmark. */
function companyHistoryPerItemRoute(inputs: TopDownInputs): TopDownRoute {
  const measured = inputs.measured?.tokensPerAiItem;
  if (
    measured === undefined ||
    measured === null ||
    measured <= 0 ||
    inputs.aiItemCount <= 0 ||
    (inputs.measured?.sampleSize ?? 0) <= 0
  ) {
    return {
      method: "company_history_per_item",
      status: "unavailable",
      independentOfEffortEstimate: true,
      impliedTokens: null,
      ratio: null,
      detail:
        "No completed analysis in this workspace has recorded both its AI-assigned item count and its actual token usage, so the forecast could not be checked against what this company's own delivered work consumed per item. This is the one check that would be backed by measurement rather than by another benchmark, and it is the one that catches an under-estimate as readily as an over-estimate.",
    };
  }

  const implied = T.scale(
    { optimistic: 1 / COMPANY_HISTORY_PER_ITEM_BAND, expected: 1, pessimistic: COMPANY_HISTORY_PER_ITEM_BAND },
    measured * inputs.aiItemCount,
  );
  const ratio = inputs.bottomUpTokens.expected / (measured * inputs.aiItemCount);
  const failed = ratio > COMPANY_HISTORY_PER_ITEM_BAND || ratio < 1 / COMPANY_HISTORY_PER_ITEM_BAND;
  return {
    method: "company_history_per_item",
    status: failed ? "failed" : "passed",
    independentOfEffortEstimate: true,
    impliedTokens: implied,
    ratio,
    detail: failed
      ? `This forecast is ${ratio.toFixed(1)}x what this company's own completed work consumed per item (${Math.round(measured / 1e6)}M tokens per item across ${inputs.measured?.sampleSize} recorded outcome(s)), beyond the ${COMPANY_HISTORY_PER_ITEM_BAND}x band.`
      : `${Math.round(inputs.bottomUpTokens.expected / inputs.aiItemCount / 1e6)}M tokens per item against the ${Math.round(measured / 1e6)}M this company's completed work actually consumed (${inputs.measured?.sampleSize} recorded outcome(s)), within ${COMPANY_HISTORY_PER_ITEM_BAND}x. Measured, and keyed on the item count, so it moves in both directions when the effort estimate is wrong.`,
    ...(failed ? { direction: ratio > 1 ? ("over" as const) : ("under" as const) } : {}),
  };
}

/**
 * Agent-hours against what the schedule can physically hold.
 *
 * MARKED INDEPENDENT, after being marked otherwise and corrected. The first
 * version reasoned that the schedule is computed from the same effort
 * estimate, so a tenfold error stretches the calendar with it and the ratio
 * survives. That is true of the DIRECTION but not of the magnitude, and the
 * accuracy framework caught the contradiction generically: under an
 * effort-only injection this route goes passed -> failed, which a route
 * declaring `independentOfEffortEstimate: false` is not supposed to be able
 * to do.
 *
 * The flag's documented meaning is "can this move when the effort estimate is
 * wrong by an order of magnitude", not "does it always move". It can, so it
 * says so. Under-selling a working check is the worse error here: the flag
 * exists so a reader knows which `passed` rows could have said otherwise, and
 * a check wrongly marked blind makes the independent-route count read lower
 * than it is.
 *
 * What it genuinely cannot do is stand alone. The schedule stretches with the
 * work, sub-proportionally and bounded by dependencies, staffing and review
 * capacity, so this fires reliably only when the calendar is pinned by
 * something external — a customer's deadline, most often. It contributes no
 * token band for that reason, and the detail line says so rather than leaving
 * a reader to assume a clean independent confirmation.
 *
 * It changes no number. `exceedsCalendarCapacity` has always been reported as
 * information, on the correct reasoning that a short calendar must never
 * discount the bill; this only says when the size of that gap stops being a
 * staffing note. It is deliberately excluded from producing validation
 * failures for the same reason.
 */
function scheduleCapacityRoute(inputs: TopDownInputs): TopDownRoute {
  if (inputs.calendarCapacityHours <= 0) {
    return {
      method: "schedule_capacity",
      status: "unavailable",
      independentOfEffortEstimate: true,
      impliedTokens: null,
      ratio: null,
      detail: "This plan has no scheduled working days to compare against.",
    };
  }
  const ratio = inputs.agentHours / inputs.calendarCapacityHours;
  const failed = ratio > SCHEDULE_CAPACITY_BAND;
  return {
    method: "schedule_capacity",
    status: failed ? "failed" : "passed",
    independentOfEffortEstimate: true,
    impliedTokens: null,
    ratio,
    detail: failed
      ? `The AI work needs ${Math.round(inputs.agentHours).toLocaleString("en-US")} agent operating hours, ${ratio.toFixed(1)}x what this schedule can hold at the staffed concurrency (${Math.round(inputs.calendarCapacityHours).toLocaleString("en-US")} hours). Being somewhat over is a staffing note; being ${ratio.toFixed(1)}x over means the effort estimate and the schedule cannot both be right. Reported, not treated as a fault in the estimate: elapsed calendar time never changes what agents consume.`
      : `${Math.round(inputs.agentHours).toLocaleString("en-US")} agent operating hours against the ${Math.round(inputs.calendarCapacityHours).toLocaleString("en-US")} this schedule can hold at the staffed concurrency. The schedule stretches with the work, so this only exposes a contradiction when the calendar is pinned by something external, such as a deadline.`,
    ...(failed ? { direction: "over" as const } : {}),
  };
}
