/**
 * Execution-phase derivation: bands a plan's scheduled packets into a small
 * number of contiguous, named phases for the execution-timeline UI (pass-3
 * result hierarchy, section 2).
 *
 * Pure presentation over already-computed numbers: phases are derived FROM
 * the schedule and the per-packet cost rollup and never feed back into any
 * engine formula — adding them changes no engine output, so
 * PLAN_ENGINE_VERSION stays put. Everything here is deterministic (no LLM,
 * no randomness): identical inputs band, name, and price identically.
 *
 * Cost reconciliation is EXACT at cent precision: the plan-level overhead
 * buckets (coordination, mentor, optional subscription) are allocated
 * across phases proportionally to each phase's packet-cost share using
 * largest-remainder rounding on cents, independently per band — so the
 * phase costs re-add to the plan total to the cent, never "roughly".
 */
import type { Triplet } from "@cba/contracts";

import { T } from "./triplet";
import type { PacketSchedule } from "./timeline";
import type { ExecutionPlanInput } from "./types";

export interface PlanPhase {
  /** 0-based position; phases are ordered by schedule start. */
  index: number;
  /** Deterministic display name ("Foundation", "Build — frontend", ...). */
  name: string;
  /** Raw weeks (expected pass); the client formats working durations. */
  startWeek: number;
  finishWeek: number;
  /** Schedule-ordered packet ids in this phase. */
  packetIds: string[];
  /** Earlier phases containing any dependency of this phase's packets. */
  dependsOnPhaseIndexes: number[];
  /** Labels of the human resources executing or reviewing in this phase. */
  humanRoles: string[];
  aiAssisted: boolean;
  aiNote?: string;
  reviewNote?: string;
  /**
   * Packet costs + the phase's allocated share of plan overheads.
   * Sum over phases === the plan total, exactly, at cent precision per band.
   */
  cost: Triplet;
  /**
   * True only when this phase genuinely runs ALONGSIDE its predecessor:
   * their windows overlap for at least half of the shorter phase AND no
   * work here is dependency-downstream of the previous phase.
   *
   * A bare "starts before the previous one finishes" test flagged phases
   * that are plainly sequential — resource leveling pipelines items, so a
   * later wave routinely starts a few days before the earlier wave's last
   * item lands. That printed "Runs in parallel with the previous phase" on
   * every phase of a plan the summary described as "A, then B, then C", and
   * on phases sitting directly downstream of a declared dependency
   * (evaluator panel: designer, VP).
   */
  parallelWithPrevious: boolean;
  risks: string[];
}

/**
 * A phase before any cost or presentation is attached: which work items fall
 * in it, and the schedule window they occupy. The shared partition behind both
 * `PlanPhase` and the AI estimate's per-phase workload.
 */
export interface PhaseBand {
  index: number;
  packetIds: string[];
  startWeek: number;
  finishWeek: number;
}

export interface DerivePlanPhasesInput {
  plan: ExecutionPlanInput;
  /** Expected-pass schedule (timeline.schedule). */
  schedule: PacketSchedule[];
  /** Per-packet cost rollup (cost.packetCosts). */
  packetCosts: Record<string, Triplet>;
  /** Plan-level overhead buckets to allocate across phases. */
  overheads: { coordination: Triplet; mentor: Triplet; subscription?: Triplet };
  /**
   * Work items that finish materially sooner with materially more review
   * capacity (`timeline.capacityWait.reviewConstrainedPacketIds`) — the ONLY
   * basis for the per-phase review-capacity badge.
   *
   * The badge used to fire on `waitedForResources`, which flags a packet
   * whose START waited for an EXECUTION resource: on the fixture plan the
   * item that triggered it had queued for a free coding agent, and the phase
   * announced a review-capacity risk on a plan with 200 declared review
   * h/week (evaluator panel, both reviewers). Reading the same counterfactual
   * the plan-level sentence reads keeps the two from ever disagreeing.
   */
  reviewConstrainedPacketIds?: readonly string[];
  /**
   * The plan's rounded cost total, when the caller has one. Per-packet
   * costs and buckets round to cents independently, so
   * sum(packetCosts) + overheads can sit a few cents off cost.total; when
   * provided, the largest-remainder allocation reconciles the phases to
   * THIS number exactly instead of to the re-added parts.
   */
  total?: Triplet;
  /**
   * Reserved for per-phase AI attribution once the workload model carries
   * per-phase shares. Currently unused: aiAssisted/aiNote derive from the
   * plan's assignments (rule 7), which are already per-packet.
   */
  aiUsage?: { perPhaseShare?: number[] } | undefined;
}

/** A new band opens on a depth increase only this far into the previous one. */
const DEPTH_BREAK_START_FRACTION = 0.6;
/** A "natural schedule gap": start within this of the band's max finish. */
const GAP_TOLERANCE_WEEKS = 0.25;
/** Overlap smaller than this does not count as parallel work. */
const PARALLEL_TOLERANCE_WEEKS = 0.05;
/**
 * ...and neither does a sliver: two phases "run in parallel" only when they
 * share at least this much of the SHORTER phase's window. Below it the
 * overlap is the tail of one wave brushing the head of the next, which the
 * customer correctly reads as sequential.
 */
const PARALLEL_MIN_OVERLAP_SHARE = 0.5;
const MAX_PHASES = 6;

// --- Flat-backlog rescue (see splitFlatBand) -------------------------------
//
// Depth-based banding splits only where the dependency graph deepens, so a
// backlog of largely independent items produces ONE band however long or
// large the plan is ("1. Foundation, Weeks 1–33"). That is not a simplified
// answer to "what happens next", it is a non-answer: no sequence, no
// handoffs, nothing to staff in order. These thresholds decide when a
// single band owes the customer a sequence.
//
/**
 * One item cannot have a sequence. Two items that complete at materially
 * different times over a long plan can: they ARE the milestones.
 */
const MIN_PACKETS_TO_SPLIT = 2;
/**
 * A single band spanning less than ~6 weeks is an honest description of one
 * short push. Both reported cases (9 weeks and 33 weeks in one phase) sit
 * above it.
 */
const MIN_SPAN_WEEKS_TO_SPLIT = 6;
/**
 * "Materially large" independent of span: eight or more items is a queue the
 * customer has to staff in order even when the calendar is short. Still
 * requires a couple of weeks of span, so a genuinely concurrent burst stays
 * one phase.
 */
const LARGE_PLAN_PACKETS = 8;
const LARGE_PLAN_MIN_SPAN_WEEKS = 3;
/** Aim for phases of roughly this length when deciding how many to cut. */
const TARGET_PHASE_SPAN_WEEKS = 6;
/**
 * A phase boundary must sit on a real completion gap: consecutive items
 * whose finishes are within a quarter-week (about one working day) complete
 * together, and splitting between them would be calendar slicing.
 */
const CUT_MIN_FINISH_GAP_WEEKS = 0.25;

const FOUNDATION_CATEGORY = /infra|backend|auth|data/i;
const VERIFICATION_CATEGORY = /test|qa|doc|rollout|release|deploy|verif/i;

const BANDS = ["optimistic", "expected", "pessimistic"] as const;

interface Band {
  entries: PacketSchedule[];
  maxDepth: number;
  maxFinish: number;
}

export function derivePlanPhases(input: DerivePlanPhasesInput): PlanPhase[] {
  const { bands, depthOf } = computeBands(input.plan, input.schedule);
  if (bands.length === 0) return [];
  return assemblePhases(bands, input, depthOf);
}

/**
 * The schedule-ordered bands, WITHOUT the cost allocation and presentation
 * that `derivePlanPhases` layers on top.
 *
 * Extracted because the AI-usage estimate needs the same partition and cannot
 * wait for `derivePlanPhases`: costs depend on the AI estimate, and phases
 * depend on costs, so a phase-aware Layer 1 that consumed `PlanPhase[]` would
 * close a cycle. Banding needs only the plan and its schedule, so both
 * callers derive from one function and the AI phases can never disagree with
 * the timeline the customer reads beside them.
 */
export function derivePhaseBands(
  plan: ExecutionPlanInput,
  schedule: PacketSchedule[],
): PhaseBand[] {
  const { bands } = computeBands(plan, schedule);
  return bands.map((band, index) => ({
    index,
    packetIds: band.entries.map((e) => e.packetId),
    startWeek: Math.min(...band.entries.map((e) => e.startWeek)),
    finishWeek: Math.max(...band.entries.map((e) => e.finishWeek)),
  }));
}

function computeBands(
  plan: ExecutionPlanInput,
  schedule: PacketSchedule[],
): { bands: Band[]; depthOf: (id: string) => number } {
  const packetById = new Map(plan.packets.map((p) => [p.id, p]));
  const depthOf = buildDepthIndex(plan);

  // Only the plan's own packets: deferred packets are absent from
  // plan.packets and must never appear, even if a caller hands a schedule
  // containing strays.
  const scheduled = schedule.filter((s) => packetById.has(s.packetId));
  const scheduledIds = new Set(scheduled.map((s) => s.packetId));
  // Defensive completeness: a plan packet missing from the schedule (the
  // engine never produces this) is appended at the end so the phase
  // partition always covers plan.packets exactly.
  const maxFinishAll = Math.max(0, ...scheduled.map((s) => s.finishWeek));
  const missing = plan.packets
    .filter((p) => !scheduledIds.has(p.id))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map<PacketSchedule>((p) => ({
      packetId: p.id,
      startWeek: maxFinishAll,
      finishWeek: maxFinishAll,
      slackWeeks: 0,
      onCriticalPath: false,
      waitedForResources: false,
    }));

  const entries = [...scheduled, ...missing].sort(
    (a, b) => a.startWeek - b.startWeek || a.packetId.localeCompare(b.packetId),
  );
  if (entries.length === 0) return { bands: [], depthOf };

  let bands = bandEntries(entries, depthOf);
  // A single band over a materially long or large plan hides the sequence
  // the customer needs; re-cut it on the schedule's own completion order.
  if (bands.length === 1) bands = splitFlatBand(bands[0], depthOf);
  return { bands, depthOf };
}

/** Longest dependency chain per packet over the plan's own packets. */
function buildDepthIndex(plan: ExecutionPlanInput): (id: string) => number {
  const byId = new Map(plan.packets.map((p) => [p.id, p]));
  const depth = new Map<string, number>();
  const visiting = new Set<string>();

  function compute(id: string): number {
    const cached = depth.get(id);
    if (cached !== undefined) return cached;
    // Plans are validated acyclic before evaluation; the guard keeps this
    // total on malformed input instead of recursing forever.
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const packet = byId.get(id);
    const inPlanDeps = (packet?.dependencies ?? []).filter((d) => byId.has(d));
    const value = inPlanDeps.length > 0 ? 1 + Math.max(...inPlanDeps.map(compute)) : 0;
    visiting.delete(id);
    depth.set(id, value);
    return value;
  }

  return compute;
}

function bandEntries(entries: PacketSchedule[], depthOf: (id: string) => number): Band[] {
  const minBandSize = Math.ceil(entries.length / 4);
  const bands: Band[] = [];
  let current: Band | null = null;

  for (const entry of entries) {
    const d = depthOf(entry.packetId);
    if (current) {
      const depthBreak =
        d > current.maxDepth &&
        entry.startWeek >= DEPTH_BREAK_START_FRACTION * current.maxFinish;
      const gapBreak =
        current.entries.length >= minBandSize &&
        entry.startWeek >= current.maxFinish - GAP_TOLERANCE_WEEKS;
      if (depthBreak || gapBreak) {
        bands.push(current);
        current = null;
      }
    }
    if (!current) current = { entries: [], maxDepth: d, maxFinish: entry.finishWeek };
    current.entries.push(entry);
    current.maxDepth = Math.max(current.maxDepth, d);
    current.maxFinish = Math.max(current.maxFinish, entry.finishWeek);
  }
  if (current) bands.push(current);

  // Merge trailing 1-packet bands into the previous phase unless the
  // straggler sits at a different dependency depth (a genuinely later
  // stage keeps its own phase; a same-depth tail is just scheduling).
  while (bands.length > 1) {
    const last = bands[bands.length - 1];
    if (last.entries.length !== 1) break;
    const prev = bands[bands.length - 2];
    if (depthOf(last.entries[0].packetId) !== prev.maxDepth) break;
    prev.entries.push(...last.entries);
    prev.maxDepth = Math.max(prev.maxDepth, last.maxDepth);
    prev.maxFinish = Math.max(prev.maxFinish, last.maxFinish);
    bands.pop();
  }

  // Hard cap: merge the adjacent pair with the fewest combined packets
  // (tie: earliest pair) until at most MAX_PHASES remain. Bands are
  // contiguous in schedule order, so merging neighbors preserves order.
  while (bands.length > MAX_PHASES) {
    let bestIndex = 0;
    let bestSize = Number.POSITIVE_INFINITY;
    for (let i = 0; i + 1 < bands.length; i += 1) {
      const size = bands[i].entries.length + bands[i + 1].entries.length;
      if (size < bestSize) {
        bestSize = size;
        bestIndex = i;
      }
    }
    const absorbed = bands[bestIndex + 1];
    bands[bestIndex].entries.push(...absorbed.entries);
    bands[bestIndex].maxDepth = Math.max(bands[bestIndex].maxDepth, absorbed.maxDepth);
    bands[bestIndex].maxFinish = Math.max(bands[bestIndex].maxFinish, absorbed.maxFinish);
    bands.splice(bestIndex + 1, 1);
  }

  return bands;
}

/**
 * Rescue for flat backlogs: turn ONE band over a materially long or large
 * plan into a sequence of phases, using the schedule that already exists.
 *
 * Why completion order. Depth banding asks "what unblocks what", and a
 * backlog of independent items answers "nothing", so it yields one band. The
 * customer's question — what happens next, what hands off when — is answered
 * by the order work COMPLETES: resource leveling has already serialized these
 * items, and their finishes are the real milestones. Ordering by finishWeek
 * also keeps dependencies flowing forward (a dependency finishes no later
 * than its dependent starts, so it never lands in a later group), which is
 * what makes phase ordering and dependsOnPhaseIndexes stay truthful.
 *
 * Where the cuts land. Ideal boundaries are evenly spaced by item count (so
 * no phase is a stub), then each is SNAPPED to the largest real completion
 * gap nearby — a point where one item finishes and the next finishes
 * materially later. A boundary with no real gap near it is not taken, so a
 * genuinely concurrent block is never sliced by the calendar. If no boundary
 * qualifies, the band is returned unsplit.
 *
 * Everything downstream (windows, dependsOn, costs, names, risks) is
 * recomputed from the resulting bands, so cost reconciliation and dependency
 * ordering hold exactly as before.
 */
function splitFlatBand(band: Band, depthOf: (id: string) => number): Band[] {
  const ordered = [...band.entries].sort(
    (a, b) =>
      a.finishWeek - b.finishWeek ||
      a.startWeek - b.startWeek ||
      a.packetId.localeCompare(b.packetId),
  );
  const n = ordered.length;
  const span =
    Math.max(...ordered.map((e) => e.finishWeek)) - Math.min(...ordered.map((e) => e.startWeek));

  const materiallyLong = span >= MIN_SPAN_WEEKS_TO_SPLIT;
  const materiallyLarge = n >= LARGE_PLAN_PACKETS && span >= LARGE_PLAN_MIN_SPAN_WEEKS;
  if (n < MIN_PACKETS_TO_SPLIT || (!materiallyLong && !materiallyLarge)) return [band];

  // How many phases the plan earns: enough to keep each roughly
  // TARGET_PHASE_SPAN_WEEKS long, never more than one per two items, and
  // never past the hard cap.
  const target = Math.min(
    MAX_PHASES,
    1 + Math.floor(span / TARGET_PHASE_SPAN_WEEKS),
    Math.max(2, Math.floor(n / 2)),
  );
  if (target < 2) return [band];

  const radius = Math.max(1, Math.floor(n / (2 * target)));
  const cuts: number[] = [];
  for (let j = 1; j < target; j += 1) {
    const ideal = Math.round((j * n) / target);
    let best = -1;
    let bestGap = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (
      let i = Math.max(1, ideal - radius);
      i <= Math.min(n - 1, ideal + radius);
      i += 1
    ) {
      if (cuts.includes(i)) continue;
      const gap = ordered[i].finishWeek - ordered[i - 1].finishWeek;
      if (gap <= CUT_MIN_FINISH_GAP_WEEKS) continue;
      const distance = Math.abs(i - ideal);
      // Largest real completion gap; ties go to the boundary closest to the
      // even split, then to the earlier position — fully deterministic.
      const better =
        gap > bestGap + 1e-9 ||
        (gap > bestGap - 1e-9 && (distance < bestDistance || (distance === bestDistance && i < best)));
      if (better) {
        best = i;
        bestGap = gap;
        bestDistance = distance;
      }
    }
    if (best >= 0) cuts.push(best);
  }
  if (cuts.length === 0) return [band];

  cuts.sort((a, b) => a - b);
  const groups: PacketSchedule[][] = [];
  let from = 0;
  for (const cut of [...cuts, n]) {
    if (cut > from) groups.push(ordered.slice(from, cut));
    from = cut;
  }

  return groups.map((entries) => ({
    // Within a phase, list items in schedule (start) order as everywhere else.
    entries: [...entries].sort(
      (a, b) => a.startWeek - b.startWeek || a.packetId.localeCompare(b.packetId),
    ),
    maxDepth: Math.max(...entries.map((e) => depthOf(e.packetId))),
    maxFinish: Math.max(...entries.map((e) => e.finishWeek)),
  }));
}

function assemblePhases(
  bands: Band[],
  input: DerivePlanPhasesInput,
  depthOf: (id: string) => number,
): PlanPhase[] {
  const { plan, packetCosts, overheads } = input;
  const packetById = new Map(plan.packets.map((p) => [p.id, p]));
  const reviewConstrained = new Set(input.reviewConstrainedPacketIds ?? []);
  const resourceByRef = new Map(plan.resources.map((r) => [r.ref, r]));
  const assignmentsByPacket = new Map<string, ExecutionPlanInput["assignments"]>();
  for (const assignment of plan.assignments) {
    const list = assignmentsByPacket.get(assignment.packetId) ?? [];
    list.push(assignment);
    assignmentsByPacket.set(assignment.packetId, list);
  }

  const phaseIndexByPacket = new Map<string, number>();
  bands.forEach((band, index) => {
    for (const entry of band.entries) phaseIndexByPacket.set(entry.packetId, index);
  });

  const costs = allocatePhaseCosts(bands, packetCosts, overheads, input.total);
  const usedNames = new Set<string>();

  const windows = bands.map((band) => ({
    startWeek: Math.min(...band.entries.map((e) => e.startWeek)),
    finishWeek: Math.max(...band.entries.map((e) => e.finishWeek)),
  }));

  // Earlier phases containing any dependency of each phase's packets, then
  // the transitive closure of that relation: "downstream of phase i" must
  // include work reached through an intervening phase, or a chain A -> B ->
  // C would let C claim to run alongside B.
  const directDependsOn = bands.map((band, index) => {
    const set = new Set<number>();
    for (const entry of band.entries) {
      const packet = packetById.get(entry.packetId);
      for (const dep of packet?.dependencies ?? []) {
        const depPhase = phaseIndexByPacket.get(dep);
        if (depPhase !== undefined && depPhase !== index) set.add(depPhase);
      }
    }
    return set;
  });
  const dependsOnClosure = directDependsOn.map((set) => new Set(set));
  for (let index = 0; index < dependsOnClosure.length; index += 1) {
    for (const ancestor of [...dependsOnClosure[index]]) {
      // Dependencies only point at earlier phases, so ancestors are already
      // closed by the time this index is reached.
      for (const deeper of dependsOnClosure[ancestor] ?? []) dependsOnClosure[index].add(deeper);
    }
  }

  return bands.map((band, index) => {
    const packetIds = band.entries.map((e) => e.packetId);
    const packets = packetIds
      .map((id) => packetById.get(id))
      .filter((p): p is NonNullable<typeof p> => p !== undefined);

    const { startWeek, finishWeek } = windows[index];
    const dependsOn = directDependsOn[index];

    // Human roles: labels of non-AI resources executing or reviewing here.
    const humanRoles = new Set<string>();
    for (const packetId of packetIds) {
      for (const assignment of assignmentsByPacket.get(packetId) ?? []) {
        const profile = resourceByRef.get(assignment.resourceRef)?.profile;
        if (profile && profile.type !== "ai_agent" && assignment.executionMode === "human") {
          humanRoles.add(profile.label);
        }
      }
      for (const step of plan.reviewChains[packetId] ?? []) {
        const profile = resourceByRef.get(step.resourceRef)?.profile;
        if (profile && profile.type !== "ai_agent") humanRoles.add(profile.label);
      }
    }

    // AI assistance from the plan's own assignments (rule 7).
    const aiPacketCount = packetIds.filter((id) =>
      (assignmentsByPacket.get(id) ?? []).some((a) => a.executionMode === "ai_generation"),
    ).length;
    const aiAssisted = aiPacketCount > 0;
    const aiNote = aiAssisted
      ? `AI-assisted: implementation and tests for ${aiPacketCount} ${aiPacketCount === 1 ? "item" : "items"} (human review required)`
      : undefined;

    // Review note from the review chains' resource labels, first-seen order.
    const reviewerLabels: string[] = [];
    for (const packetId of packetIds) {
      for (const step of plan.reviewChains[packetId] ?? []) {
        const label = resourceByRef.get(step.resourceRef)?.profile.label;
        if (label && !reviewerLabels.includes(label)) reviewerLabels.push(label);
      }
    }
    const reviewNote =
      reviewerLabels.length > 0 ? `Review by ${reviewerLabels.join(", ")}` : undefined;

    // Risks, re-derived from the phase's packets and schedule entries.
    const risks: string[] = [];
    if (packets.some((p) => p.securitySensitivity === "medium" || p.securitySensitivity === "high")) {
      risks.push("Security-sensitive work — human-owned, staff review required");
    }
    if (packetIds.some((id) => reviewConstrained.has(id))) {
      risks.push("Limited by review capacity — more review time would finish this sooner");
    } else if (band.entries.some((e) => e.waitedForResources)) {
      // Still worth disclosing, but named for what it is: these items queue
      // for a free person or agent to START, which is a different fact from
      // review capacity and used to be printed as if it were the same one.
      risks.push("May wait for a free person or agent before starting");
    }
    // ANY critical-path item makes the phase critical-path work. The badge
    // used to need a MAJORITY of the phase's items to be critical, which
    // silenced it on every mixed phase — including, on the reported plan,
    // the longest phase in the schedule (8 weeks) and, on the fixture plan,
    // the 9-week "Foundation" phase the hero simultaneously named as the
    // bottleneck ("it carries the critical path, so delays there move the
    // end date"). Slack is a property of an ITEM, not of a majority vote:
    // one zero-slack item in a phase means a delay there moves the end
    // date, whatever its neighbours do, so a mixed phase that read as
    // having slack was telling the customer the opposite of the truth.
    const criticalCount = band.entries.filter((e) => e.onCriticalPath).length;
    if (criticalCount > 0) {
      risks.push("On the critical path — delays here move the end date");
    }

    const name = phaseName(index, bands.length, packets, depthOf, usedNames);
    usedNames.add(name);

    return {
      index,
      name,
      startWeek,
      finishWeek,
      packetIds,
      dependsOnPhaseIndexes: [...dependsOn].sort((a, b) => a - b),
      humanRoles: [...humanRoles].sort((a, b) => a.localeCompare(b)),
      aiAssisted,
      ...(aiNote !== undefined ? { aiNote } : {}),
      ...(reviewNote !== undefined ? { reviewNote } : {}),
      cost: costs[index],
      parallelWithPrevious: runsAlongsidePrevious(index, windows, dependsOnClosure),
      risks,
    };
  });
}

/**
 * Does this phase genuinely run alongside the one before it?
 *
 * Two conditions, both required:
 *  - it is not dependency-downstream of the previous phase (transitively) —
 *    work that waits on the previous phase's output is sequenced by it, not
 *    concurrent with it; and
 *  - the two windows share at least half of the shorter phase, so a wave
 *    that merely starts a couple of days before the last item of the
 *    previous wave lands still reads as "then", which is how the plan
 *    summary describes it.
 */
function runsAlongsidePrevious(
  index: number,
  windows: Array<{ startWeek: number; finishWeek: number }>,
  dependsOnClosure: Array<Set<number>>,
): boolean {
  if (index === 0) return false;
  if (dependsOnClosure[index].has(index - 1)) return false;
  const here = windows[index];
  const previous = windows[index - 1];
  const overlap =
    Math.min(here.finishWeek, previous.finishWeek) - Math.max(here.startWeek, previous.startWeek);
  if (overlap <= PARALLEL_TOLERANCE_WEEKS) return false;
  const shorterSpan = Math.min(
    here.finishWeek - here.startWeek,
    previous.finishWeek - previous.startWeek,
  );
  // Two instantaneous phases at the same point are concurrent by definition.
  if (shorterSpan <= PARALLEL_TOLERANCE_WEEKS) return true;
  return overlap >= PARALLEL_MIN_OVERLAP_SHARE * shorterSpan;
}

/**
 * Deterministic phase names (rule 3):
 * - the opening phase (depth-0 packets): "Foundation" when any category is
 *   infra/backend/auth/data-shaped, else "First build";
 * - a final band dominated by testing/docs/rollout categories:
 *   "Verification & rollout";
 * - otherwise "Build — <dominant category>"; when that name repeats (a flat
 *   backlog split into sequential waves of the same kind of work) the later
 *   phases are numbered "(part 2)", "(part 3)", … — the phases really are
 *   consecutive parts of one body of work, and the number says so.
 */
function phaseName(
  index: number,
  phaseCount: number,
  packets: Array<{ id: string; category: string }>,
  depthOf: (id: string) => number,
  usedNames: Set<string>,
): string {
  if (index === 0 && packets.some((p) => depthOf(p.id) === 0)) {
    return packets.some((p) => FOUNDATION_CATEGORY.test(p.category))
      ? "Foundation"
      : "First build";
  }
  if (index === phaseCount - 1 && packets.length > 0) {
    const verificationCount = packets.filter((p) => VERIFICATION_CATEGORY.test(p.category)).length;
    if (verificationCount > packets.length / 2) return "Verification & rollout";
  }
  const dominant = dominantCategory(packets);
  const base = `Build — ${dominant}`;
  if (!usedNames.has(base)) return base;
  for (let part = 2; ; part += 1) {
    const candidate = `${base} (part ${part})`;
    if (!usedNames.has(candidate)) return candidate;
  }
}

/** Most frequent category; ties break alphabetically. */
function dominantCategory(packets: Array<{ category: string }>): string {
  const counts = new Map<string, number>();
  for (const packet of packets) {
    counts.set(packet.category, (counts.get(packet.category) ?? 0) + 1);
  }
  let best = "";
  let bestCount = -1;
  for (const [category, count] of [...counts.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (count > bestCount) {
      best = category;
      bestCount = count;
    }
  }
  return best;
}

/**
 * Phase costs = the phase's packet costs + a proportional share of the
 * plan-level overheads, reconciled with LARGEST-REMAINDER rounding on
 * cents so the phases re-add to the plan total EXACTLY, independently per
 * band. When `total` is provided (the engine's rounded cost.total), the
 * per-packet/bucket rounding residue — a few cents at most — is absorbed
 * into the distribution so phases match the number the customer sees.
 */
function allocatePhaseCosts(
  bands: Band[],
  packetCosts: Record<string, Triplet>,
  overheads: { coordination: Triplet; mentor: Triplet; subscription?: Triplet },
  total?: Triplet,
): Triplet[] {
  const overheadTotal = T.sum([
    overheads.coordination,
    overheads.mentor,
    overheads.subscription ?? T.zero(),
  ]);

  const phaseBase = bands.map((band) =>
    T.sum(band.entries.map((e) => packetCosts[e.packetId] ?? T.zero())),
  );
  const grandBase = T.sum(phaseBase);

  const costs: Triplet[] = bands.map(() => T.zero());

  for (const band of BANDS) {
    const target = total ? total[band] : grandBase[band] + overheadTotal[band];
    const targetCents = Math.round(target * 100);

    const rawCents = phaseBase.map((base) => {
      const weight = grandBase[band] > 0 ? base[band] / grandBase[band] : 1 / bands.length;
      return (base[band] + overheadTotal[band] * weight) * 100;
    });

    // Largest remainder on cents: floor everything, then hand out the
    // missing cents to the largest fractional remainders (tie: earlier
    // phase). A negative residue (float noise or a total a hair below the
    // parts) takes cents back from the smallest remainders instead.
    const floors = rawCents.map((c) => Math.floor(c + 1e-7));
    let residue = targetCents - floors.reduce((sum, c) => sum + c, 0);
    const order = rawCents
      .map((c, i) => ({ i, frac: c - Math.floor(c + 1e-7) }))
      .sort((a, b) => b.frac - a.frac || a.i - b.i);
    let cursor = 0;
    while (residue > 0) {
      floors[order[cursor % order.length].i] += 1;
      residue -= 1;
      cursor += 1;
    }
    cursor = order.length - 1;
    while (residue < 0) {
      const at = order[((cursor % order.length) + order.length) % order.length].i;
      floors[at] -= 1;
      residue += 1;
      cursor -= 1;
    }

    for (let i = 0; i < bands.length; i += 1) {
      costs[i][band] = floors[i] / 100;
    }
  }

  return costs;
}
