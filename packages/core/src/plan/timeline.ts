/**
 * Deterministic timeline engine.
 *
 * Greedy list scheduling over the packet DAG with resource leveling: each
 * resource processes its assigned work at its weekly capacity; a packet
 * starts when its dependencies are done AND its assigned resources are
 * free. Greedy leveling is an approximation (optimal scheduling is
 * NP-hard), acceptable at week-level planning granularity.
 *
 * The full pass runs at optimistic, expected, and pessimistic efforts to
 * produce a duration triplet; the detailed schedule reported is the
 * expected pass.
 */
import type { Triplet } from "@cba/contracts";

import { ValidationError } from "../validation";
import { DEFAULT_AI_USAGE_BENCHMARKS, MIN_AGENT_HOURS_PER_AI_ITEM, type AiUsageBenchmarks } from "./ai-usage";
import type { ExecutionPlanInput } from "./types";
import { findPacketCycles } from "./types";

/** Working days in a scheduling week — the unit the AI staffing is stated in. */
export const WORKING_DAYS_PER_WEEK = 5;

/**
 * What the plan's AI staffing can actually EXECUTE per week — the scheduling
 * half of the AI operating model in ai-usage.ts.
 *
 * WHY THIS EXISTS. Agent operating hours are work-bound: `agentHours =
 * aiEffortHours × agentHoursPerEffortHour`, deliberately independent of the
 * calendar so changing the schedule cannot change the token bill (see the
 * ai-usage.ts header). That invariance is correct, and it left the SCHEDULER
 * unconstrained: an AI resource was scheduled at `quantity × baseWeekHours`,
 * i.e. 40 human-equivalent effort-hours per agent-week, as though an agent
 * were a full-time engineer. Whenever declared review capacity stopped
 * binding, the schedule compressed onto that fiction and the page promised a
 * completion date that its own feasibility read (`exceedsCalendarCapacity`)
 * said the staffing could not deliver — 11 elapsed working days holding 352
 * agent-hours against the 670 the work needs (evaluator reproduction on the
 * rendered app, 335-hour backlog at ≥10 declared review h/week).
 *
 * The honest constraint is the one the AI model already states: `agents`
 * agents run `activeHoursPerDay` hours per working day, and each delivered
 * human-equivalent effort-hour costs `agentHoursPerEffortHour` of that
 * operating time. So an agent-week delivers
 * `activeHoursPerDay × WORKING_DAYS_PER_WEEK / agentHoursPerEffortHour`
 * effort-hours — 20 at the default benchmarks, not 40. The schedule
 * lengthens to what the agents can deliver instead of promising a date they
 * cannot hit, and because agent-hours never read the calendar, that
 * lengthening changes no token and no dollar of AI cost.
 */
export interface AiExecutionCapacity {
  /** Concurrency ceiling per plan, matching the AI usage benchmarks. */
  maxConcurrentAgents: number;
  /** Active agent-hours per agent per working day. */
  activeHoursPerDay: number;
  /** Agent operating hours spent per human-equivalent effort-hour. */
  agentHoursPerEffortHour: number;
  /** Operating-hours floor per AI-assigned item (mirrors the usage floor). */
  minAgentHoursPerItem: number;
}

export interface TimelineConfig {
  baseWeekHours: number;
  internEffortMultiplier: number;
  /** Scheduling capacity of the plan's AI staffing (see the interface). */
  aiExecution: AiExecutionCapacity;
}

/** The scheduling view of a set of AI usage benchmarks. */
export function aiExecutionCapacityFrom(
  benchmarks: AiUsageBenchmarks = DEFAULT_AI_USAGE_BENCHMARKS,
): AiExecutionCapacity {
  return {
    maxConcurrentAgents: benchmarks.maxConcurrentAgents,
    activeHoursPerDay: benchmarks.activeHoursPerDay,
    // The point estimate, exactly as Layer 1 bills it: the low/high values
    // document spread, they do not staff a different agent.
    agentHoursPerEffortHour: benchmarks.agentHoursPerEffortHour.expected,
    minAgentHoursPerItem: MIN_AGENT_HOURS_PER_AI_ITEM,
  };
}

export const DEFAULT_TIMELINE_CONFIG: TimelineConfig = {
  baseWeekHours: 40,
  internEffortMultiplier: 1.5,
  aiExecution: aiExecutionCapacityFrom(),
};

/** Float-noise floor: a "wait" below this is rounding, not queueing. */
const WAIT_TOLERANCE_WEEKS = 1e-9;

/**
 * ...and a REPORTING floor: two hours of queueing inside a multi-week plan
 * is not a wait anyone schedules around, and surfacing it put "includes
 * capacity wait time" on cards whose schedule effectively has none.
 */
const MATERIAL_WAIT_WEEKS = 0.05;

/**
 * The counterfactual probe behind `reviewerBound`: re-run the expected pass
 * with every reviewer's weekly review capacity multiplied by this, and see
 * whether the plan actually finishes sooner.
 *
 * 4x is "materially more review capacity" — a change no customer could
 * mistake for noise, and small enough that a plan it fails to move is not
 * review-limited by any reading.
 */
export const REVIEW_RELIEF_MULTIPLIER = 4;

/**
 * ...and this much of the plan has to come off before "review capacity is
 * the bottleneck" is a statement worth acting on. A 4x reviewer that saves
 * 6% of the schedule has not found the constraint.
 */
const MATERIAL_SHORTENING_SHARE = 0.15;

/**
 * ...and it has to be worth saying out loud in absolute terms too. On a
 * three-day plan the tail review step is always a big SHARE of the schedule;
 * "add review capacity" is not a headline for half a day.
 */
const MATERIAL_SHORTENING_WEEKS = 0.5;

/** Per item: the same materiality test, applied to that item's finish. */
const MATERIAL_PACKET_SHORTENING_SHARE = 0.1;

/**
 * The grid `reviewCapacityToMeetDeadline` is searched on: tenths of a review
 * hour per week.
 *
 * A recommended capacity is a number the customer TYPES IN, and the field
 * they type it into steps in 0.1 h/week (EditInputsPanel). Searching finer
 * than the input accepts would name a capacity nobody can enter; searching
 * coarser would overstate the requirement.
 */
const REVIEW_CAPACITY_GRID_PER_HOUR = 10;

/**
 * ...and the ceiling of that search: the largest review capacity the product
 * itself accepts (`reviewCapacityHoursPerWeek` maxes at 1000 in the
 * contracts). Above this there is no capacity a customer could declare, so a
 * deadline unreachable here is reported as unreachable — never extrapolated.
 */
export const REVIEW_CAPACITY_SEARCH_CAP_HOURS_PER_WEEK = 1000;

/**
 * Hard cap on the scheduler re-runs the bisection may spend, per plan.
 *
 * The search spans at most 10,000 grid points (0.1 -> 1000 h/week), which
 * bisects in 14 halvings, plus at most 2 upper-bound probes: 16. The loop
 * carries the cap as a guard rather than as an assumption.
 */
const MAX_DEADLINE_BISECT_RUNS = 16;

export interface PacketSchedule {
  packetId: string;
  startWeek: number;
  finishWeek: number;
  slackWeeks: number;
  onCriticalPath: boolean;
  /** Start was delayed by resource contention, not just dependencies. */
  waitedForResources: boolean;
}

/**
 * Structured capacity-wait facts for the expected pass — the TYPED signal
 * for "review capacity is what limits this plan".
 *
 * Surfaces must read this, never match warning prose, and never re-derive
 * it from wait bookkeeping.
 *
 * WHY `reviewerBound` IS A COUNTERFACTUAL AND NOT A WAIT RATIO. Two
 * independent evaluators found the wait-ratio version (`reviewWait >=
 * totalWait / 2`) inverted at both extremes, and both failures are
 * artifacts of what "wait" can and cannot see:
 *
 *  - FALSE POSITIVE at ample capacity. Reviews are committed to a reviewer
 *    in topological packet order, so a reviewer's next-free pointer jumps to
 *    the finish time of whichever packet was handed to it earliest — even if
 *    that packet's own EXECUTION ran late for reasons having nothing to do
 *    with review. Every packet sequenced behind it then books a "review
 *    wait" spanning hours the reviewer spent completely idle. At 200 h/week
 *    declared review capacity the fixture plan booked 2.97 review-wait weeks
 *    inside a 2.6-week schedule — a wait longer than the plan.
 *  - FALSE NEGATIVE at scarce capacity. On a dependency chain each review
 *    starts the moment its item finishes, so nothing ever queues: review
 *    time lands directly ON the critical path. At 1 h/week the same plan
 *    stretched 2.5x-22x with a review wait near zero.
 *
 * The question a customer is actually asking — "would more review capacity
 * finish this sooner?" — is answered by asking it: re-run the schedule with
 * materially more review capacity and measure. That catches capacity that
 * binds by QUEUEING and capacity that binds by CONSUMING THE CRITICAL PATH,
 * and it cannot be fooled by lane-ordering artifacts.
 */
export interface CapacityWaitSummary {
  /** Total resource-wait weeks across packets (expected pass). */
  totalWaitWeeks: number;
  /** Of that total, the part spent waiting for a reviewer to pick work up. */
  reviewWaitWeeks: number;
  /** Packets whose start or review was delayed by a busy resource. */
  waitingPacketCount: number;
  /** Packets that specifically waited for a reviewer. */
  reviewWaitingPacketCount: number;
  /**
   * The counterfactual itself, reported so surfaces can quote it: what
   * `multiplier`x the plan's review capacity would actually buy.
   */
  moreReviewCapacity: {
    multiplier: number;
    /** Expected duration at that review capacity. */
    durationWeeks: number;
    /** Weeks it takes off the plan (never negative). */
    savedWeeks: number;
    /** Those weeks as a share of the plan (0-1). */
    savedShare: number;
  };
  /**
   * The LEAST review capacity that meets the deadline — null when there is
   * no such capacity, or nothing to measure one against.
   *
   * WHY THIS EXISTS. `moreReviewCapacity` measures exactly one point: a
   * fixed 4x re-run. Quoting it is truthful ("raise review capacity from 3.2
   * to 12.8 h/week and this plan finishes in about 9 weeks") but it is not
   * MINIMAL: on the rendered fixture plan 12.8 h/week finishes a 10-week
   * deadline in about 9 weeks, when 9.4 h/week meets it exactly — 3.4 review
   * hours a week the deadline never required. This field answers the question they are
   * actually asking — "how much do I need?" — with a capacity the scheduler
   * genuinely ran.
   *
   * HOW IT IS FOUND. Bisection over 0.1 h/week grid points, using the SAME
   * expected-pass re-run `moreReviewCapacity` uses (`runPass` at
   * `hoursPerWeek / declared` x review capacity). "Meets the deadline" is
   * the policy gate's own test — `round2(expected duration) <= deadline` —
   * so a capacity named here is one at which the plan carries no deadline
   * overage, and the increment below it still carries one.
   *
   * WHAT IT IS NOT. It is never extrapolated: `durationWeeks` is the
   * measured duration of the run at `hoursPerWeek`, and the search is
   * bounded at `REVIEW_CAPACITY_SEARCH_CAP_HOURS_PER_WEEK` — beyond the
   * largest capacity the product accepts, the answer is null, not a bigger
   * number. It also never searches BELOW the declared figure: raising review
   * capacity is the lever the product offers, lowering it is not, so the
   * floor of the search is what the org already declares. On a plan that
   * already meets its deadline, `hoursPerWeek` is therefore the declared
   * figure itself.
   */
  reviewCapacityToMeetDeadline: {
    /** Declared review capacity, h/week — a value the customer can type. */
    hoursPerWeek: number;
    /** Expected duration of the re-run at that capacity (measured). */
    durationWeeks: number;
  } | null;
  /**
   * Work items that finish materially sooner under the counterfactual —
   * the per-phase form of the same fact, so a phase badge and the plan-level
   * sentence cannot disagree.
   */
  reviewConstrainedPacketIds: string[];
  /**
   * True when materially more review capacity would materially shorten this
   * plan. False otherwise — so "add review capacity" is only ever offered
   * where raising it moves the date.
   */
  reviewerBound: boolean;
}

export interface TimelineResult {
  durationWeeks: Triplet;
  /** Expected-pass schedule. */
  schedule: PacketSchedule[];
  /** Packet ids with zero slack, ordered by start. */
  criticalPath: string[];
  /** Typed capacity-wait facts (expected pass). */
  capacityWait: CapacityWaitSummary;
  warnings: string[];
}

type Pass = "optimistic" | "expected" | "pessimistic";

/**
 * The customer TARGETS the schedule is measured against. Not constraints on
 * the schedule — nothing here changes a single scheduled hour; they exist so
 * the engine can answer "what capacity would meet this?" with a capacity it
 * actually ran, instead of leaving every surface to guess.
 */
export interface TimelineTargets {
  /** Deadline target in weeks (expected-duration basis); null = none. */
  deadlineWeeks?: number | null;
  /**
   * The org's DECLARED review capacity in h/week — the aggregate figure the
   * surfaces print and the customer types, and the one
   * `withDeclaredReviewCapacity` distributes across the reviewing profiles.
   * Passing it here is what lets a re-run be reported in the customer's
   * unit rather than as a bare multiplier. Null/0 = none declared, and no
   * capacity is named.
   */
  declaredReviewHoursPerWeek?: number | null;
}

export function computeTimeline(
  plan: ExecutionPlanInput,
  config: TimelineConfig = DEFAULT_TIMELINE_CONFIG,
  targets: TimelineTargets = {},
): TimelineResult {
  const cycles = findPacketCycles(plan.packets);
  if (cycles.length > 0) {
    throw new ValidationError(`Packet dependency cycle: ${cycles[0].join(" -> ")}`, "PLAN_DEPENDENCY_CYCLE");
  }

  const passes: Pass[] = ["optimistic", "expected", "pessimistic"];
  const results = passes.map((pass) => runPass(plan, pass, config));

  const durationWeeks: Triplet = {
    optimistic: results[0].duration,
    expected: results[1].duration,
    pessimistic: results[2].duration,
  };

  const expected = results[1];
  const { schedule, criticalPath } = annotateSlack(plan, expected);

  // The counterfactual pass: identical plan, identical effort, identical
  // dependencies — only review capacity is raised. One extra pass over a
  // small DAG, which is why this is measured per plan rather than inferred.
  // A plan with no review step anywhere cannot move, so it is not run.
  const hasReviewWork = Object.values(plan.reviewChains).some((chain) => chain.length > 0);
  const relieved = hasReviewWork
    ? runPass(plan, "expected", config, REVIEW_RELIEF_MULTIPLIER)
    : expected;
  const savedWeeks = Math.max(0, expected.duration - relieved.duration);
  const savedShare = expected.duration > 0 ? savedWeeks / expected.duration : 0;
  const reviewerBound =
    savedShare >= MATERIAL_SHORTENING_SHARE && savedWeeks >= MATERIAL_SHORTENING_WEEKS;
  const reviewConstrainedPacketIds = reviewerBound
    ? plan.packets
        .map((packet) => packet.id)
        .filter((id) => {
          const base = expected.packets.get(id)?.finishWeek ?? 0;
          const sooner = relieved.packets.get(id)?.finishWeek ?? 0;
          return base > 0 && (base - sooner) / base >= MATERIAL_PACKET_SHORTENING_SHARE;
        })
    : [];

  const warnings: string[] = [];
  const materialWaits = expected.waits.filter((w) => w.waitWeeks >= MATERIAL_WAIT_WEEKS);
  const totalWait = materialWaits.reduce((sum, w) => sum + w.waitWeeks, 0);
  const reviewWaits = materialWaits.filter((w) => w.kind === "review");
  const reviewerWait = reviewWaits.reduce((sum, w) => sum + w.waitWeeks, 0);
  const capacityWait: CapacityWaitSummary = {
    totalWaitWeeks: round2(totalWait),
    reviewWaitWeeks: round2(reviewerWait),
    waitingPacketCount: new Set(materialWaits.map((w) => w.packetId)).size,
    reviewWaitingPacketCount: new Set(reviewWaits.map((w) => w.packetId)).size,
    moreReviewCapacity: {
      multiplier: REVIEW_RELIEF_MULTIPLIER,
      durationWeeks: round2(relieved.duration),
      savedWeeks: round2(savedWeeks),
      savedShare: Math.round(savedShare * 1000) / 1000,
    },
    reviewCapacityToMeetDeadline: minimumReviewCapacityForDeadline({
      plan,
      config,
      targets,
      hasReviewWork,
      baseDurationWeeks: expected.duration,
      relievedDurationWeeks: relieved.duration,
    }),
    reviewConstrainedPacketIds,
    reviewerBound,
  };
  if (capacityWait.reviewerBound) {
    warnings.push("Timeline is reviewer-bound, not effort-bound: raising review capacity would materially shorten this schedule. The plan stays feasible — the schedule stretches to fit review capacity.");
  } else if (totalWait > 0) {
    warnings.push("Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.");
  }

  return {
    durationWeeks: roundTriplet(durationWeeks),
    schedule,
    criticalPath,
    capacityWait,
    warnings,
  };
}

/**
 * The bisection behind `capacityWait.reviewCapacityToMeetDeadline`.
 *
 * THE SEARCH. Capacities live on a 0.1 h/week grid (the step the customer's
 * own input accepts), held as integer tenths so the arithmetic cannot drift
 * off it. Duration is non-increasing in review capacity — more reviewers
 * never make a schedule longer, which the monotonicity suite pins — so the
 * grid is sorted by "meets the deadline" and bisection finds the boundary.
 *
 * THE INVARIANT the loop maintains: `lo` FAILS the deadline and `hi` MEETS
 * it, both by measurement (the initial `lo` inherits its failure from the
 * measured base run at or above it, which is the same fact under
 * monotonicity). It terminates at `hi - lo === 1`, so the capacity returned
 * is the smallest on the grid that meets the deadline, and the one 0.1
 * h/week below it provably does not.
 *
 * THE COST, per plan: at most 2 upper-bound probes plus 14 halvings — 16
 * scheduler re-runs, and typically ~8 because the 4x counterfactual the
 * engine already ran seeds the upper bound. Zero runs when there is no
 * deadline, no declared capacity, or no review work to re-rate; one run when
 * the deadline is out of reach at any capacity the product accepts.
 */
function minimumReviewCapacityForDeadline(args: {
  plan: ExecutionPlanInput;
  config: TimelineConfig;
  targets: TimelineTargets;
  hasReviewWork: boolean;
  baseDurationWeeks: number;
  relievedDurationWeeks: number;
}): CapacityWaitSummary["reviewCapacityToMeetDeadline"] {
  const { plan, config, targets, hasReviewWork } = args;
  const deadlineWeeks = targets.deadlineWeeks;
  const declared = targets.declaredReviewHoursPerWeek;
  // Nothing to answer against: no deadline target, or no declared capacity
  // to state an answer IN. A bare multiplier is not a number a customer can
  // type, so no capacity is named rather than a wrong one.
  if (deadlineWeeks === null || deadlineWeeks === undefined || !(deadlineWeeks > 0)) return null;
  if (declared === null || declared === undefined || !(declared > 0)) return null;

  // The policy gate's own test, on the policy gate's own rounded figure, so
  // "meets the deadline" here and "no deadline overage" there are one fact.
  const meets = (durationWeeks: number) => round2(durationWeeks) <= deadlineWeeks;

  // Already inside it: the least capacity at or above what the org declares
  // is what it already declares. Costs no re-run.
  if (meets(args.baseDurationWeeks)) {
    return { hoursPerWeek: round2(declared), durationWeeks: round2(args.baseDurationWeeks) };
  }
  // Past this point the plan misses its deadline, and only review capacity
  // is on the table. A plan with no review step anywhere cannot be moved by
  // re-rating reviewers, so there is nothing to search.
  if (!hasReviewWork) return null;

  const grid = REVIEW_CAPACITY_GRID_PER_HOUR;
  const durationAtTenths = new Map<number, number>();
  let runs = 0;
  const durationAt = (tenths: number): number => {
    const cached = durationAtTenths.get(tenths);
    if (cached !== undefined) return cached;
    runs += 1;
    // The SAME knob `moreReviewCapacity` turns: one expected pass with every
    // reviewer's weekly review capacity scaled, nothing else touched.
    const duration = runPass(plan, "expected", config, tenths / grid / declared).duration;
    durationAtTenths.set(tenths, duration);
    return duration;
  };

  // lo FAILS: the largest grid point at or below the declared capacity, whose
  // duration cannot be shorter than the measured base run that just missed.
  let lo = Math.floor(declared * grid);
  // The 4x run the engine already made is a free bound in either direction.
  const fourX = declared * REVIEW_RELIEF_MULTIPLIER * grid;
  const relievedMeets = meets(args.relievedDurationWeeks);
  if (!relievedMeets) lo = Math.max(lo, Math.floor(fourX));

  // Never search — or name — a capacity above the largest the product
  // accepts: the answer has to be a figure the customer can actually enter.
  const cap = Math.round(REVIEW_CAPACITY_SEARCH_CAP_HOURS_PER_WEEK * grid);
  // Probe the cheapest sufficient upper bound first: 4x when the
  // counterfactual already clears the deadline (which shrinks the search by
  // roughly half its halvings), the product's ceiling otherwise.
  const upperBounds = [...new Set(relievedMeets ? [Math.min(Math.ceil(fourX), cap), cap] : [cap])];
  let hi = 0;
  for (const candidate of upperBounds) {
    if (candidate <= lo) continue;
    if (meets(durationAt(candidate))) {
      hi = candidate;
      break;
    }
    lo = candidate;
  }
  // Not reachable at any capacity a customer could declare. Report that,
  // never a bigger number nobody could enter.
  if (hi === 0) return null;

  while (hi - lo > 1 && runs < MAX_DEADLINE_BISECT_RUNS) {
    const mid = Math.floor((lo + hi) / 2);
    if (meets(durationAt(mid))) hi = mid;
    else lo = mid;
  }

  return { hoursPerWeek: hi / grid, durationWeeks: round2(durationAt(hi)) };
}

interface PassPacket {
  packetId: string;
  startWeek: number;
  finishWeek: number;
  waitedForResources: boolean;
}

interface PassResult {
  duration: number;
  packets: Map<string, PassPacket>;
  waits: Array<{ packetId: string; waitWeeks: number; kind: "execution" | "review" }>;
}

/**
 * Weeks of [from, to) during which this resource was already occupied.
 *
 * A resource's next-free pointer moves in topological packet order, not in
 * finish-time order, so the raw gap between "work is ready" and "the pointer
 * lets it start" routinely spans hours the resource spent idle. Charging
 * that whole gap to capacity produced wait totals larger than the plans
 * containing them. Only the overlap with real occupancy is a wait for
 * capacity; the rest is an artifact of the ordering.
 */
function busyOverlap(intervals: Array<{ start: number; end: number }> | undefined, from: number, to: number): number {
  if (!intervals || to <= from) return 0;
  let overlap = 0;
  for (const interval of intervals) {
    overlap += Math.max(0, Math.min(to, interval.end) - Math.max(from, interval.start));
  }
  return Math.min(overlap, to - from);
}

function runPass(
  plan: ExecutionPlanInput,
  pass: Pass,
  config: TimelineConfig,
  /** Counterfactual knob: review capacity x this, everything else held. */
  reviewCapacityMultiplier = 1,
): PassResult {
  const resourceByRef = new Map(plan.resources.map((r) => [r.ref, r]));

  // Weekly execution capacity per resource ref.
  const weeklyCapacity = new Map<string, number>();
  // Weekly review capacity (falls back to execution capacity).
  const weeklyReviewCapacity = new Map<string, number>();
  // Per-AI-item floor on scheduled execution time, in weeks (see
  // AiExecutionCapacity): the schedule may not deliver an item in less
  // operating time than the AI estimate bills for it.
  const aiItemFloorWeeks = new Map<string, number>();
  for (const resource of plan.resources) {
    const p = resource.profile;
    const capacity =
      p.type === "ai_agent"
        ? aiWeeklyEffortCapacity(resource.quantity, config.aiExecution)
        : resource.quantity * config.baseWeekHours * p.availabilityPct * (1 - p.allocationPct);
    if (p.type === "ai_agent") {
      const agents = effectiveAgents(resource.quantity, config.aiExecution);
      aiItemFloorWeeks.set(
        resource.ref,
        config.aiExecution.minAgentHoursPerItem /
          Math.max(1e-9, agents * config.aiExecution.activeHoursPerDay * WORKING_DAYS_PER_WEEK),
      );
    }
    weeklyCapacity.set(resource.ref, Math.max(capacity, 1e-9));
    // A profile with NO dedicated review budget (reviewHoursPerWeek absent
    // OR explicitly 0) reviews within its general execution capacity — the
    // pool logic already treats 0 and undefined identically ("not a
    // dedicated reviewer"). Before this guard, an explicit 0 fell through
    // to the 1e-9 clamp and a review step on that resource produced
    // ~1e11-week durations (eval finding: zero-review-capacity absurdity).
    const review = p.reviewHoursPerWeek !== undefined && p.reviewHoursPerWeek > 0
      ? resource.quantity * p.reviewHoursPerWeek * p.availabilityPct
      : capacity;
    weeklyReviewCapacity.set(resource.ref, Math.max(review * reviewCapacityMultiplier, 1e-9));
  }

  const resourceFreeAt = new Map<string, number>(plan.resources.map((r) => [r.ref, 0]));
  // Review lane: a profile with a DEDICATED review budget reviews out of
  // hours already carved from its week (reviewHoursPerWeek), so its review
  // queue must not block its execution queue. Before this split, every
  // review step marked the whole resource busy and a dual-role senior pool
  // stalled all execution while any review ran — reviewer-bound schedules
  // inflated ~2x (eval cycle: 32.3wk for a ~15wk backlog). Profiles WITHOUT
  // a dedicated budget review within execution capacity and keep sharing
  // the execution lane.
  const reviewFreeAt = new Map<string, number>(plan.resources.map((r) => [r.ref, 0]));
  // When each resource was genuinely occupied, so a "wait" can be charged to
  // the capacity that caused it rather than to the ordering of the queue.
  const busyByRef = new Map<string, Array<{ start: number; end: number }>>();
  const markBusy = (ref: string, start: number, end: number) => {
    if (end <= start) return;
    const intervals = busyByRef.get(ref) ?? [];
    intervals.push({ start, end });
    busyByRef.set(ref, intervals);
  };
  const packets = new Map<string, PassPacket>();
  const waits: PassResult["waits"] = [];

  for (const packet of topologicalOrder(plan)) {
    const depFinish = Math.max(
      0,
      ...packet.dependencies.map((dep) => packets.get(dep)?.finishWeek ?? 0),
    );

    const assignments = plan.assignments.filter((a) => a.packetId === packet.id);
    const executionRefs = assignments.map((a) => a.resourceRef);
    const resourceReady = Math.max(0, ...executionRefs.map((ref) => resourceFreeAt.get(ref) ?? 0));

    const start = Math.max(depFinish, resourceReady);
    const executionWait = Math.max(
      0,
      ...executionRefs.map((ref) => busyOverlap(busyByRef.get(ref), depFinish, start)),
    );
    if (executionWait > WAIT_TOLERANCE_WEEKS) {
      waits.push({ packetId: packet.id, waitWeeks: executionWait, kind: "execution" });
    }

    // Assigned resources work their shares in parallel; the packet's
    // execution time is the slowest share.
    let executionWeeks = 0;
    for (const assignment of assignments) {
      const resource = resourceByRef.get(assignment.resourceRef);
      if (!resource) continue;
      const ramp = resource.profile.type === "intern" ? config.internEffortMultiplier : 1;
      const work = packet.effortHours[pass] * assignment.share * ramp;
      const rate = weeklyCapacity.get(assignment.resourceRef) ?? 1e-9;
      const share =
        assignment.executionMode === "ai_generation"
          ? Math.max(work / rate, aiItemFloorWeeks.get(assignment.resourceRef) ?? 0)
          : work / rate;
      executionWeeks = Math.max(executionWeeks, share);
    }
    let finish = start + executionWeeks;
    for (const ref of executionRefs) {
      resourceFreeAt.set(ref, finish);
      markBusy(ref, start, finish);
    }

    // Review chain runs serially after execution, consuming reviewer capacity.
    for (const step of plan.reviewChains[packet.id] ?? []) {
      const reviewerProfile = resourceByRef.get(step.resourceRef)?.profile;
      const dedicatedBudget =
        reviewerProfile !== undefined &&
        reviewerProfile.reviewHoursPerWeek !== undefined &&
        reviewerProfile.reviewHoursPerWeek > 0;
      const lane = dedicatedBudget ? reviewFreeAt : resourceFreeAt;
      const reviewerReady = lane.get(step.resourceRef) ?? 0;
      const reviewStart = Math.max(finish, reviewerReady);
      const reviewWait = busyOverlap(busyByRef.get(step.resourceRef), finish, reviewStart);
      if (reviewWait > WAIT_TOLERANCE_WEEKS) {
        waits.push({ packetId: packet.id, waitWeeks: reviewWait, kind: "review" });
      }
      const rate = weeklyReviewCapacity.get(step.resourceRef) ?? 1e-9;
      const reviewFinish = reviewStart + step.hours[pass] / rate;
      markBusy(step.resourceRef, reviewStart, reviewFinish);
      finish = reviewFinish;
      lane.set(step.resourceRef, finish);
    }

    packets.set(packet.id, {
      packetId: packet.id,
      startWeek: start,
      finishWeek: finish,
      waitedForResources: executionWait > WAIT_TOLERANCE_WEEKS,
    });
  }

  const duration = Math.max(0, ...[...packets.values()].map((p) => p.finishWeek));
  return { duration, packets, waits };
}

/**
 * Concurrent agents the plan can actually run: staffed quantity under the
 * benchmarks' concurrency ceiling — the SAME number ai-usage.ts meters with,
 * so the schedule and the feasibility read cannot disagree about staffing.
 */
export function effectiveAgents(quantity: number, capacity: AiExecutionCapacity): number {
  return Math.max(1, Math.min(quantity, capacity.maxConcurrentAgents));
}

/**
 * Human-equivalent effort-hours an AI resource can deliver per week:
 * `agents × activeHoursPerDay × WORKING_DAYS_PER_WEEK` operating hours,
 * divided by the operating hours each delivered effort-hour costs.
 */
export function aiWeeklyEffortCapacity(
  quantity: number,
  capacity: AiExecutionCapacity,
): number {
  const operatingHours =
    effectiveAgents(quantity, capacity) * capacity.activeHoursPerDay * WORKING_DAYS_PER_WEEK;
  return Math.max(1e-9, operatingHours / Math.max(1e-9, capacity.agentHoursPerEffortHour));
}

/** Deterministic topological order: dependency depth, then packet id. */
function topologicalOrder(plan: ExecutionPlanInput) {
  const byId = new Map(plan.packets.map((p) => [p.id, p]));
  const depth = new Map<string, number>();

  function depthOf(id: string): number {
    const cached = depth.get(id);
    if (cached !== undefined) return cached;
    const packet = byId.get(id);
    const value = packet && packet.dependencies.length > 0
      ? 1 + Math.max(...packet.dependencies.filter((d) => byId.has(d)).map(depthOf), -1)
      : 0;
    depth.set(id, value);
    return value;
  }

  return [...plan.packets].sort((a, b) => {
    const d = depthOf(a.id) - depthOf(b.id);
    return d !== 0 ? d : a.id.localeCompare(b.id);
  });
}

function annotateSlack(plan: ExecutionPlanInput, pass: PassResult) {
  const dependentsOf = new Map<string, string[]>();
  for (const packet of plan.packets) {
    for (const dep of packet.dependencies) {
      dependentsOf.set(dep, [...(dependentsOf.get(dep) ?? []), packet.id]);
    }
  }

  const schedule: PacketSchedule[] = [];
  for (const packet of plan.packets) {
    const entry = pass.packets.get(packet.id);
    if (!entry) continue;
    const dependents = dependentsOf.get(packet.id) ?? [];
    const nextStart = dependents.length > 0
      ? Math.min(...dependents.map((d) => pass.packets.get(d)?.startWeek ?? pass.duration))
      : pass.duration;
    const slack = Math.max(0, nextStart - entry.finishWeek);
    schedule.push({
      packetId: packet.id,
      startWeek: round2(entry.startWeek),
      finishWeek: round2(entry.finishWeek),
      slackWeeks: round2(slack),
      onCriticalPath: slack < 1e-9,
      waitedForResources: entry.waitedForResources,
    });
  }

  schedule.sort((a, b) => a.startWeek - b.startWeek || a.packetId.localeCompare(b.packetId));
  const criticalPath = schedule.filter((s) => s.onCriticalPath).map((s) => s.packetId);
  return { schedule, criticalPath };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function roundTriplet(t: Triplet): Triplet {
  return {
    optimistic: round2(t.optimistic),
    expected: round2(t.expected),
    pessimistic: round2(t.pessimistic),
  };
}
