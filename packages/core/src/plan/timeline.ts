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
import type { ExecutionPlanInput } from "./types";
import { findPacketCycles } from "./types";

export interface TimelineConfig {
  baseWeekHours: number;
  internEffortMultiplier: number;
}

export const DEFAULT_TIMELINE_CONFIG: TimelineConfig = {
  baseWeekHours: 40,
  internEffortMultiplier: 1.5,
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

export function computeTimeline(
  plan: ExecutionPlanInput,
  config: TimelineConfig = DEFAULT_TIMELINE_CONFIG,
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
  for (const resource of plan.resources) {
    const p = resource.profile;
    const capacity =
      p.type === "ai_agent"
        ? resource.quantity * config.baseWeekHours
        : resource.quantity * config.baseWeekHours * p.availabilityPct * (1 - p.allocationPct);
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
      executionWeeks = Math.max(executionWeeks, work / rate);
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
