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
 * for "this schedule queues for review capacity".
 *
 * Surfaces must read this, never match warning prose. The previous
 * client-side detection matched /review capacity/ against the warning list,
 * which fires on any sentence MENTIONING review capacity — including ones
 * saying capacity is ample — so the page claimed a reviewer bottleneck on
 * plans whose schedule had no review queueing at all (evaluator panel: all
 * four reviewers).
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
   * True when review queueing dominates this plan's waits: the schedule is
   * throttled by review capacity rather than by effort. False whenever the
   * schedule never queues at review — so "add review capacity" can only be
   * offered as a lever where raising it would actually move the schedule.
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

  const warnings: string[] = [];
  const materialWaits = expected.waits.filter((w) => w.waitWeeks > WAIT_TOLERANCE_WEEKS);
  const totalWait = materialWaits.reduce((sum, w) => sum + w.waitWeeks, 0);
  const reviewWaits = materialWaits.filter((w) => w.kind === "review");
  const reviewerWait = reviewWaits.reduce((sum, w) => sum + w.waitWeeks, 0);
  const capacityWait: CapacityWaitSummary = {
    totalWaitWeeks: round2(totalWait),
    reviewWaitWeeks: round2(reviewerWait),
    waitingPacketCount: new Set(materialWaits.map((w) => w.packetId)).size,
    reviewWaitingPacketCount: new Set(reviewWaits.map((w) => w.packetId)).size,
    // Reviewer-bound means review queueing DOMINATES the waits — never
    // merely "some review happened" and never "a warning mentioned review".
    reviewerBound: reviewerWait > 0 && reviewerWait >= totalWait / 2,
  };
  if (capacityWait.reviewerBound) {
    warnings.push("Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.");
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

function runPass(plan: ExecutionPlanInput, pass: Pass, config: TimelineConfig): PassResult {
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
    weeklyReviewCapacity.set(resource.ref, Math.max(review, 1e-9));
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
    if (start > depFinish) {
      waits.push({ packetId: packet.id, waitWeeks: start - depFinish, kind: "execution" });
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
    for (const ref of executionRefs) resourceFreeAt.set(ref, finish);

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
      if (reviewStart > finish) {
        waits.push({ packetId: packet.id, waitWeeks: reviewStart - finish, kind: "review" });
      }
      const rate = weeklyReviewCapacity.get(step.resourceRef) ?? 1e-9;
      finish = reviewStart + step.hours[pass] / rate;
      lane.set(step.resourceRef, finish);
    }

    packets.set(packet.id, {
      packetId: packet.id,
      startWeek: start,
      finishWeek: finish,
      waitedForResources: start > depFinish,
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
