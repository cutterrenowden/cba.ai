import type { ResourceProfile, Triplet } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { derivePlanPhases, type DerivePlanPhasesInput } from "./phases";
import type { PacketSchedule } from "./timeline";
import type { ExecutionPlanInput, WorkPacket } from "./types";

const engineers: ResourceProfile = {
  label: "Engineers", type: "engineer", level: "mid", headcount: 3,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 80, expected: 90, pessimistic: 100 },
  skills: ["typescript"],
};

const seniors: ResourceProfile = {
  label: "Senior engineers", type: "engineer", level: "senior", headcount: 2,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 110, expected: 120, pessimistic: 140 },
  skills: ["typescript"], reviewHoursPerWeek: 6,
};

const aiAgents: ResourceProfile = {
  label: "Coding agents", type: "ai_agent", level: "na", headcount: 4,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 4, skills: [],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: [], reliability: 0.9 },
};

function packet(id: string, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id, taskRefs: [id], category: "backend",
    effortHours: { optimistic: 20, expected: 40, pessimistic: 70 },
    aiSuitability: 0.5, requiredSkills: [], securitySensitivity: "none",
    dependencies: [], ...overrides,
  };
}

function entry(packetId: string, startWeek: number, finishWeek: number, overrides: Partial<PacketSchedule> = {}): PacketSchedule {
  return { packetId, startWeek, finishWeek, slackWeeks: 0, onCriticalPath: true, waitedForResources: false, ...overrides };
}

function t(optimistic: number, expected: number, pessimistic: number): Triplet {
  return { optimistic, expected, pessimistic };
}

function humanPlan(packets: WorkPacket[], overrides: Partial<ExecutionPlanInput> = {}): ExecutionPlanInput {
  return {
    id: "engineer_only@1",
    templateId: "engineer_only",
    label: "Engineer-led delivery",
    resources: [
      { ref: "engineers", profile: engineers, quantity: 2 },
      { ref: "senior-engineers", profile: seniors, quantity: 2 },
    ],
    packets,
    assignments: packets.map((p) => ({ packetId: p.id, resourceRef: "engineers", share: 1, executionMode: "human" as const })),
    reviewChains: Object.fromEntries(
      packets.map((p) => [p.id, [{ resourceRef: "senior-engineers", hours: t(1, 2, 4), kind: "code_review" as const }]]),
    ),
    mentorships: [],
    scopePct: 1,
    ...overrides,
  };
}

/** cents-exact sum of phase costs per band. */
function phaseCents(phases: ReturnType<typeof derivePlanPhases>, band: "optimistic" | "expected" | "pessimistic"): number {
  return phases.reduce((sum, p) => sum + Math.round(p.cost[band] * 100), 0);
}

describe("derivePlanPhases — banding", () => {
  const chainPackets = [
    packet("A", { category: "backend", securitySensitivity: "medium" }),
    packet("B", { category: "frontend", dependencies: ["A"] }),
    packet("C", { category: "testing", dependencies: ["B"] }),
    packet("D", { category: "frontend" }),
  ];

  function chainInput(overrides: Partial<DerivePlanPhasesInput> = {}): DerivePlanPhasesInput {
    const plan = humanPlan(chainPackets, {
      resources: [
        { ref: "engineers", profile: engineers, quantity: 2 },
        { ref: "senior-engineers", profile: seniors, quantity: 2 },
        { ref: "coding-agents", profile: aiAgents, quantity: 2 },
      ],
      assignments: [
        { packetId: "A", resourceRef: "engineers", share: 1, executionMode: "human" },
        { packetId: "B", resourceRef: "engineers", share: 1, executionMode: "human" },
        { packetId: "C", resourceRef: "engineers", share: 1, executionMode: "human" },
        { packetId: "D", resourceRef: "coding-agents", share: 1, executionMode: "ai_generation" },
      ],
    });
    return {
      plan,
      schedule: [
        entry("A", 0, 2),
        entry("D", 0, 1.5, { onCriticalPath: false, waitedForResources: true }),
        entry("B", 2, 4),
        entry("C", 4, 6),
      ],
      packetCosts: {
        A: t(1000.33, 2000.47, 3000.59),
        B: t(800.11, 1600.29, 2400.41),
        C: t(500.07, 1000.13, 1500.23),
        D: t(300.01, 600.03, 900.09),
      },
      overheads: { coordination: t(100.01, 200.03, 300.07), mentor: t(0, 0, 0) },
      ...overrides,
    };
  }

  it("bands a chain A→B→C plus an independent D into 3 phases with dependencies and flags", () => {
    const phases = derivePlanPhases(chainInput());
    expect(phases.map((p) => p.packetIds)).toEqual([["A", "D"], ["B"], ["C"]]);
    expect(phases.map((p) => p.dependsOnPhaseIndexes)).toEqual([[], [0], [1]]);
    // B starts exactly when phase 1 finishes; C exactly when B finishes —
    // sequential, not parallel.
    expect(phases.map((p) => p.parallelWithPrevious)).toEqual([false, false, false]);
    expect(phases.map((p) => [p.startWeek, p.finishWeek])).toEqual([[0, 2], [2, 4], [4, 6]]);
    expect(phases.map((p) => p.index)).toEqual([0, 1, 2]);
  });

  it("names phases deterministically: Foundation / Build — category / Verification & rollout", () => {
    const phases = derivePlanPhases(chainInput());
    expect(phases[0].name).toBe("Foundation"); // depth-0 band containing a backend packet
    expect(phases[1].name).toBe("Build — frontend");
    expect(phases[2].name).toBe("Verification & rollout"); // final band dominated by testing
  });

  it("uses 'First build' when no opening packet is infra/backend/auth/data-shaped", () => {
    const packets = [packet("U1", { category: "frontend" }), packet("U2", { category: "frontend", dependencies: ["U1"] })];
    const phases = derivePlanPhases({
      plan: humanPlan(packets),
      schedule: [entry("U1", 0, 2), entry("U2", 2, 4)],
      packetCosts: { U1: t(1, 1, 1), U2: t(1, 1, 1) },
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });
    expect(phases[0].name).toBe("First build");
  });

  it("derives human roles, AI notes, and review notes from assignments and review chains", () => {
    const phases = derivePlanPhases(chainInput());
    // Phase 0 holds AI-executed D: aiAssisted with the human-review note.
    expect(phases[0].aiAssisted).toBe(true);
    expect(phases[0].aiNote).toBe("AI-assisted: implementation and tests for 1 item (human review required)");
    // Human roles never include the AI agent resource.
    expect(phases[0].humanRoles).toEqual(["Engineers", "Senior engineers"]);
    expect(phases[0].reviewNote).toBe("Review by Senior engineers");
    // Later phases are human-executed.
    expect(phases[1].aiAssisted).toBe(false);
    expect(phases[1].aiNote).toBeUndefined();
    expect(phases[1].humanRoles).toEqual(["Engineers", "Senior engineers"]);
  });

  it("derives risks from sensitivity, resource waits, and ANY critical-path work", () => {
    const phases = derivePlanPhases(chainInput());
    // Phase 0: A is security-sensitive; D waited for an EXECUTION resource;
    // and A (1 of the 2 entries) is on the critical path — a MIXED phase,
    // which is exactly the case the badge used to be withheld from.
    //
    // `waitedForResources` flags a packet whose START queued for a person or
    // agent. It was printed as "May queue for review capacity", which is a
    // different fact entirely — the badge said review capacity on phases of
    // plans with 200 declared review h/week (evaluator panel). It now says
    // what it measures, and the review-capacity badge is driven by the
    // counterfactual below.
    expect(phases[0].risks).toEqual([
      "Security-sensitive work — human-owned, staff review required",
      "May wait for a free person or agent before starting",
      "On the critical path — delays here move the end date",
    ]);
    // Phases 1 and 2 are fully on the critical path.
    expect(phases[1].risks).toEqual(["On the critical path — delays here move the end date"]);
    expect(phases[2].risks).toEqual(["On the critical path — delays here move the end date"]);
  });

  /**
   * The reported defect: a phase containing a MIX of critical and
   * non-critical items rendered as if it had slack, because the badge
   * required a majority. On the reported run that silenced it on the plan's
   * longest phase (8 weeks); on the fixture plan it silenced it on the
   * 9-week "Foundation" phase while the hero named that same phase as the
   * bottleneck, "it carries the critical path, so delays there move the end
   * date". A phase with a single zero-slack item is critical-path work.
   */
  it("badges an 8-week phase carrying a minority of critical-path items", () => {
    const packets = [
      packet("CRIT", { category: "backend" }),
      packet("SIDE-1", { category: "frontend" }),
      packet("SIDE-2", { category: "frontend" }),
      packet("SIDE-3", { category: "frontend" }),
      packet("TAIL", { category: "testing", dependencies: ["CRIT"] }),
    ];
    const phases = derivePlanPhases({
      plan: humanPlan(packets),
      schedule: [
        // One 8-week phase: CRIT drives the end date, three siblings have slack.
        entry("CRIT", 0, 8),
        entry("SIDE-1", 0, 3, { onCriticalPath: false, slackWeeks: 5 }),
        entry("SIDE-2", 0.5, 3.5, { onCriticalPath: false, slackWeeks: 4.5 }),
        entry("SIDE-3", 1, 4, { onCriticalPath: false, slackWeeks: 4 }),
        entry("TAIL", 8, 10),
      ],
      packetCosts: {
        CRIT: t(1, 1, 1), "SIDE-1": t(1, 1, 1), "SIDE-2": t(1, 1, 1),
        "SIDE-3": t(1, 1, 1), TAIL: t(1, 1, 1),
      },
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });

    const mixed = phases.find((p) => p.packetIds.includes("CRIT"))!;
    expect(mixed.packetIds).toContain("SIDE-1");
    // The phase really is 8 weeks long and really is mixed (1 of 4 critical).
    expect(mixed.finishWeek - mixed.startWeek).toBeCloseTo(8, 6);
    expect(mixed.risks).toContain("On the critical path — delays here move the end date");

    // …and a phase with NO critical-path item still says nothing.
    const allSlack = derivePlanPhases({
      plan: humanPlan([packet("S1"), packet("S2")]),
      schedule: [
        entry("S1", 0, 3, { onCriticalPath: false, slackWeeks: 2 }),
        entry("S2", 0, 3, { onCriticalPath: false, slackWeeks: 2 }),
      ],
      packetCosts: { S1: t(1, 1, 1), S2: t(1, 1, 1) },
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });
    for (const phase of allSlack) {
      expect(phase.risks).not.toContain("On the critical path — delays here move the end date");
    }
  });

  it("badges review capacity only on phases holding review-constrained items", () => {
    const base = chainInput();
    // The engine's per-item counterfactual verdict (timeline.ts): these are
    // the items that finish materially sooner with materially more review
    // capacity. Phase 0 holds A and D; phase 1 holds B.
    const phases = derivePlanPhases({ ...base, reviewConstrainedPacketIds: ["D"] });
    expect(phases[0].risks).toContain(
      "Limited by review capacity — more review time would finish this sooner",
    );
    // ...and it REPLACES the execution-contention line rather than sitting
    // beside it: one queue, one explanation.
    expect(phases[0].risks).not.toContain("May wait for a free person or agent before starting");
    for (const phase of phases.slice(1)) {
      expect(phase.risks).not.toContain(
        "Limited by review capacity — more review time would finish this sooner",
      );
    }
  });

  it("never badges review capacity when the engine reports no review-constrained items", () => {
    const phases = derivePlanPhases({ ...chainInput(), reviewConstrainedPacketIds: [] });
    for (const phase of phases) {
      expect(phase.risks).not.toContain(
        "Limited by review capacity — more review time would finish this sooner",
      );
    }
  });

  it("never flags parallelWithPrevious on a phase that is dependency-downstream of the previous one", () => {
    const packets = [
      packet("A"),
      packet("B", { dependencies: ["A"], category: "frontend" }),
      packet("E", { category: "frontend" }),
    ];
    const plan = humanPlan(packets);
    const phases = derivePlanPhases({
      plan,
      // B (depth 1) starts at 3 ≥ 0.6×4 while A/E still run to week 4, so
      // the windows overlap — but B waits on A, which sits in phase 0. Work
      // sequenced by a dependency does not "run in parallel" with what it
      // waits for, whatever the calendar overlap (evaluator panel: VP saw
      // the marker on phases downstream of a declared Depends-on edge).
      schedule: [entry("A", 0, 4), entry("E", 0.5, 4), entry("B", 3, 6)],
      packetCosts: { A: t(1, 1, 1), B: t(1, 1, 1), E: t(1, 1, 1) },
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });
    expect(phases.map((p) => p.packetIds)).toEqual([["A", "E"], ["B"]]);
    expect(phases[1].dependsOnPhaseIndexes).toEqual([0]);
    expect(phases[1].parallelWithPrevious).toBe(false);
  });

  it("flags parallelWithPrevious only when independent phases genuinely overlap", () => {
    const packets = [
      packet("A"),
      packet("B", { category: "frontend" }),
      packet("E"),
      packet("F", { category: "frontend" }),
    ];
    const plan = humanPlan(packets);
    const phases = derivePlanPhases({
      plan,
      // Two independent waves running side by side across most of their span.
      schedule: [entry("A", 0, 6), entry("E", 0, 6.2), entry("B", 0.5, 7), entry("F", 0.6, 7.4)],
      packetCosts: { A: t(1, 1, 1), B: t(1, 1, 1), E: t(1, 1, 1), F: t(1, 1, 1) },
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });
    expect(phases.length).toBeGreaterThan(1);
    expect(phases[1].dependsOnPhaseIndexes).toEqual([]);
    expect(phases[1].parallelWithPrevious).toBe(true);
  });

  it("does not call a phase parallel when it merely brushes the previous phase's tail", () => {
    const packets = [packet("A"), packet("E"), packet("B", { category: "frontend" }), packet("F", { category: "frontend" })];
    const plan = humanPlan(packets);
    const phases = derivePlanPhases({
      plan,
      // Wave two starts a few days before wave one's last item lands: a
      // 0.2-week sliver against ~6-week phases. Resource leveling produces
      // this on almost every plan, and the old test (start < prev finish)
      // stamped "Runs in parallel with the previous phase" on all of them
      // while the summary said "then" (evaluator panel: designer).
      schedule: [entry("A", 0, 6), entry("E", 0, 6.2), entry("B", 6, 12), entry("F", 6.1, 12.3)],
      packetCosts: { A: t(1, 1, 1), B: t(1, 1, 1), E: t(1, 1, 1), F: t(1, 1, 1) },
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });
    expect(phases.length).toBeGreaterThan(1);
    expect(phases[1].dependsOnPhaseIndexes).toEqual([]);
    expect(phases[1].parallelWithPrevious).toBe(false);
  });

  it("returns a single phase for a single-packet plan", () => {
    const plan = humanPlan([packet("only")]);
    const phases = derivePlanPhases({
      plan,
      schedule: [entry("only", 0, 3)],
      packetCosts: { only: t(1000.5, 2000.5, 3000.5) },
      overheads: { coordination: t(10.01, 20.02, 30.03), mentor: t(5, 5, 5) },
    });
    expect(phases).toHaveLength(1);
    expect(phases[0].packetIds).toEqual(["only"]);
    expect(phases[0].name).toBe("Foundation");
    expect(phases[0].dependsOnPhaseIndexes).toEqual([]);
    // Everything (packet + all overheads) lands in the one phase.
    expect(phases[0].cost).toEqual(t(1015.51, 2025.52, 3035.53));
  });

  it("merges a trailing same-depth 1-packet band into the previous phase", () => {
    const packets = [packet("E1"), packet("E2")];
    const plan = humanPlan(packets);
    const phases = derivePlanPhases({
      plan,
      // E2 starts exactly when E1 finishes: a gap break, then merged back
      // (same depth 0), so two sequential independent packets = one phase.
      schedule: [entry("E1", 0, 2), entry("E2", 2, 4)],
      packetCosts: { E1: t(1, 1, 1), E2: t(1, 1, 1) },
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });
    expect(phases).toHaveLength(1);
    expect(phases[0].packetIds).toEqual(["E1", "E2"]);
  });

  it("keeps a 12-packet two-layer plan at ≤6 phases covering every packet exactly once", () => {
    const layer0 = Array.from({ length: 6 }, (_, i) => packet(`L0-${i + 1}`));
    const layer1 = Array.from({ length: 6 }, (_, i) =>
      packet(`L1-${i + 1}`, { category: "frontend", dependencies: [`L0-${i + 1}`] }),
    );
    const packets = [...layer0, ...layer1];
    const plan = humanPlan(packets);
    const schedule = [
      // Staggered starts with gaps, to press the banding rules.
      ...layer0.map((p, i) => entry(p.id, i * 1.5, i * 1.5 + 1.4)),
      ...layer1.map((p, i) => entry(p.id, 9 + i * 1.5, 9 + i * 1.5 + 1.4)),
    ];
    const phases = derivePlanPhases({
      plan,
      schedule,
      packetCosts: Object.fromEntries(packets.map((p) => [p.id, t(100.11, 200.22, 300.33)])),
      overheads: { coordination: t(50.05, 100.1, 150.15), mentor: t(25, 50, 75) },
    });
    expect(phases.length).toBeLessThanOrEqual(6);
    expect(phases.length).toBeGreaterThanOrEqual(1);
    const covered = phases.flatMap((p) => p.packetIds).sort();
    expect(covered).toEqual(packets.map((p) => p.id).sort());
  });

  it("never includes deferred packets or stray schedule entries", () => {
    const kept = [packet("K1"), packet("K2", { dependencies: ["K1"], category: "frontend" })];
    const plan = humanPlan(kept, { scopePct: 0.7, deferredPacketIds: ["GONE"] });
    const phases = derivePlanPhases({
      plan,
      // The schedule carries a stray entry for a packet not in the plan.
      schedule: [entry("K1", 0, 2), entry("GONE", 0, 1), entry("K2", 2, 4)],
      packetCosts: { K1: t(10, 20, 30), K2: t(10, 20, 30) },
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });
    const ids = phases.flatMap((p) => p.packetIds);
    expect(ids).not.toContain("GONE");
    expect(ids.sort()).toEqual(["K1", "K2"]);
  });

  it("returns no phases for a plan without packets", () => {
    const plan = humanPlan([]);
    expect(
      derivePlanPhases({ plan, schedule: [], packetCosts: {}, overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) } }),
    ).toEqual([]);
  });
});

/**
 * Flat backlogs: depth banding asks "what unblocks what" and a backlog of
 * independent items answers "nothing", so it used to yield ONE phase however
 * long or large the plan was ("1. Foundation, Weeks 1–33"), which makes the
 * execution timeline unable to answer "what happens next". These cover the
 * rescue split and the thresholds that keep it honest.
 */
describe("derivePlanPhases — flat backlogs", () => {
  /** n independent items, each starting `stagger` weeks after the last. */
  function flatBacklog(n: number, stagger: number, length: number) {
    const packets = Array.from({ length: n }, (_, i) => packet(`F${i + 1}`));
    return {
      packets,
      plan: humanPlan(packets),
      schedule: packets.map((p, i) => entry(p.id, i * stagger, i * stagger + length)),
      packetCosts: Object.fromEntries(packets.map((p) => [p.id, t(100.11, 200.22, 300.33)])),
      overheads: { coordination: t(50.05, 100.1, 150.15), mentor: t(25.03, 50.07, 75.11) },
    };
  }

  it("splits a long flat backlog into ordered phases with distinct windows", () => {
    // 10 independent items, 3 weeks apart, 5.6 weeks each ⇒ a 32.6-week plan
    // that used to render as a single "Weeks 1–33" phase.
    const { plan, schedule, packetCosts, overheads, packets } = flatBacklog(10, 3, 5.6);
    const phases = derivePlanPhases({ plan, schedule, packetCosts, overheads });

    // 32.6 weeks earns ~6-week phases, capped by one phase per two items.
    expect(phases).toHaveLength(5);
    expect(phases.map((p) => p.packetIds)).toEqual([
      ["F1", "F2"],
      ["F3", "F4"],
      ["F5", "F6"],
      ["F7", "F8"],
      ["F9", "F10"],
    ]);
    // Windows are real (min start / max finish of the phase's own items) and
    // strictly ordered in both start and completion.
    expect(phases.map((p) => [p.startWeek, p.finishWeek])).toEqual([
      [0, 8.6],
      [6, 14.6],
      [12, 20.6],
      [18, 26.6],
      [24, 32.6],
    ]);
    for (let i = 1; i < phases.length; i += 1) {
      expect(phases[i].startWeek).toBeGreaterThan(phases[i - 1].startWeek);
      expect(phases[i].finishWeek).toBeGreaterThan(phases[i - 1].finishWeek);
    }
    // The partition is exact: every packet once, no strays.
    expect(phases.flatMap((p) => p.packetIds).sort()).toEqual(packets.map((p) => p.id).sort());
    expect(phases.map((p) => p.index)).toEqual([0, 1, 2, 3, 4]);
    // Names stay deterministic and unique; sequential waves of the same work
    // are numbered rather than disambiguated by packet id.
    expect(phases.map((p) => p.name)).toEqual([
      "Foundation",
      "Build — backend",
      "Build — backend (part 2)",
      "Build — backend (part 3)",
      "Build — backend (part 4)",
    ]);
    expect(new Set(phases.map((p) => p.name)).size).toBe(phases.length);
    // Cost reconciliation survives the split, to the cent, per band.
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      const expectedCents = Math.round(
        (packets.reduce((sum, p) => sum + packetCosts[p.id][band], 0) +
          overheads.coordination[band] +
          overheads.mentor[band]) *
          100,
      );
      expect(phaseCents(phases, band)).toBe(expectedCents);
    }
  });

  it("respects the hard cap and dependency ordering when splitting", () => {
    const { plan, schedule, packetCosts, overheads } = flatBacklog(20, 2, 4);
    const phases = derivePlanPhases({ plan, schedule, packetCosts, overheads });
    expect(phases.length).toBeGreaterThan(1);
    expect(phases.length).toBeLessThanOrEqual(6);
    // Every declared phase dependency points at an EARLIER phase — a phase
    // never depends on itself or on work that comes after it.
    for (const phase of phases) {
      for (const dep of phase.dependsOnPhaseIndexes) {
        expect(dep).toBeLessThan(phase.index);
      }
    }
  });

  it("keeps a dependency in the same phase as its dependent or an earlier one", () => {
    // A long parallel item (L) keeps depth banding from firing, so this stays
    // one band and goes through the split — with a real dependency inside it.
    const packets = [
      packet("A"),
      packet("B", { dependencies: ["A"] }),
      packet("C"),
      packet("D"),
      packet("L"),
    ];
    const phases = derivePlanPhases({
      plan: humanPlan(packets),
      schedule: [
        entry("A", 0, 4),
        entry("L", 2, 20),
        entry("B", 4, 8),
        entry("C", 8, 12),
        entry("D", 12, 16),
      ],
      packetCosts: Object.fromEntries(packets.map((p) => [p.id, t(10, 20, 30)])),
      overheads: { coordination: t(1, 2, 3), mentor: t(0, 0, 0) },
    });
    expect(phases.length).toBeGreaterThan(1);
    const phaseOf = new Map<string, number>();
    phases.forEach((phase) => phase.packetIds.forEach((id) => phaseOf.set(id, phase.index)));
    for (const p of packets) {
      for (const dep of p.dependencies) {
        expect(phaseOf.get(dep)!).toBeLessThanOrEqual(phaseOf.get(p.id)!);
      }
    }
  });

  it("leaves a genuinely small plan as one phase", () => {
    // Two items, three-and-a-bit weeks: one phase is an honest description of
    // a single short push, so the split's span gate (6 weeks) refuses.
    const { plan, schedule, packetCosts, overheads } = flatBacklog(2, 1.5, 2);
    const phases = derivePlanPhases({ plan, schedule, packetCosts, overheads });
    expect(phases).toHaveLength(1);
    expect(phases[0].packetIds).toEqual(["F1", "F2"]);
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      const expectedCents = Math.round(
        (packetCosts.F1[band] + packetCosts.F2[band] + overheads.coordination[band] + overheads.mentor[band]) * 100,
      );
      expect(phaseCents(phases, band)).toBe(expectedCents);
    }
  });

  it("splits the same two items when they are spread over a long plan", () => {
    // Same two items, now 8 weeks apart: the sequence is the answer to "what
    // happens next", so two one-item phases are more honest than one band.
    const { plan, schedule, packetCosts, overheads } = flatBacklog(2, 8, 4);
    const phases = derivePlanPhases({ plan, schedule, packetCosts, overheads });
    expect(phases).toHaveLength(2);
    expect(phases.map((p) => p.packetIds)).toEqual([["F1"], ["F2"]]);
    expect(phases[1].startWeek).toBeGreaterThan(phases[0].startWeek);
  });

  it("never slices a concurrent block that has no real completion gaps", () => {
    // Six items that start and finish together over 8 weeks: long enough to
    // qualify, but there is no completion boundary to cut on, so slicing it
    // would be arbitrary calendar decoration.
    const packets = Array.from({ length: 6 }, (_, i) => packet(`P${i + 1}`));
    const phases = derivePlanPhases({
      plan: humanPlan(packets),
      schedule: packets.map((p) => entry(p.id, 0, 8)),
      packetCosts: Object.fromEntries(packets.map((p) => [p.id, t(10, 20, 30)])),
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });
    expect(phases).toHaveLength(1);
    expect(phases[0].packetIds).toHaveLength(6);
  });

  it("is deterministic across repeated derivations of a split plan", () => {
    const { plan, schedule, packetCosts, overheads } = flatBacklog(12, 2.5, 6.1);
    const input = { plan, schedule, packetCosts, overheads };
    expect(JSON.stringify(derivePlanPhases(input))).toBe(JSON.stringify(derivePlanPhases(input)));
  });
});

describe("derivePlanPhases — exact cost reconciliation", () => {
  const packets = [
    packet("A"),
    packet("B", { dependencies: ["A"], category: "frontend" }),
    packet("C", { dependencies: ["B"], category: "testing" }),
  ];
  const plan = humanPlan(packets);
  const schedule = [entry("A", 0, 2), entry("B", 2, 4), entry("C", 4, 6)];

  it("phases sum EXACTLY (in cents, per band) to packet costs + overheads, odd cents included", () => {
    // Odd-cent costs and a 3-way proportional split of $100.01 / $0.07 /
    // $33.31 overheads force fractional cents in every band.
    const packetCosts = {
      A: t(333.33, 666.67, 999.99),
      B: t(111.11, 222.23, 333.37),
      C: t(55.55, 77.79, 99.97),
    };
    const overheads = { coordination: t(100.01, 0.07, 33.31), mentor: t(0.01, 0.01, 0.01), subscription: t(9.99, 19.99, 29.99) };
    const phases = derivePlanPhases({ plan, schedule, packetCosts, overheads });
    expect(phases).toHaveLength(3);
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      const expectedCents = Math.round(
        (packetCosts.A[band] + packetCosts.B[band] + packetCosts.C[band] +
          overheads.coordination[band] + overheads.mentor[band] + overheads.subscription[band]) * 100,
      );
      expect(phaseCents(phases, band)).toBe(expectedCents);
    }
  });

  it("reconciles to a provided rounded total exactly, absorbing rounding residue", () => {
    const packetCosts = {
      A: t(100.01, 200.02, 300.03),
      B: t(100.01, 200.02, 300.03),
      C: t(100.01, 200.02, 300.03),
    };
    const overheads = { coordination: t(10.1, 20.2, 30.3), mentor: t(0, 0, 0) };
    // A total that sits a few cents off the re-added parts, as bucket
    // rounding produces in the real engine.
    const total = t(310.16, 620.29, 930.35);
    const phases = derivePlanPhases({ plan, schedule, packetCosts, overheads, total });
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      expect(phaseCents(phases, band)).toBe(Math.round(total[band] * 100));
    }
  });

  it("splits overheads evenly when every packet cost is zero", () => {
    const packetCosts = { A: t(0, 0, 0), B: t(0, 0, 0), C: t(0, 0, 0) };
    const overheads = { coordination: t(0.05, 100, 0.1), mentor: t(0, 0.01, 0) };
    const phases = derivePlanPhases({ plan, schedule, packetCosts, overheads });
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      const expectedCents = Math.round((overheads.coordination[band] + overheads.mentor[band]) * 100);
      expect(phaseCents(phases, band)).toBe(expectedCents);
    }
    // The even split is deterministic and near-equal.
    const expectedShares = phases.map((p) => p.cost.expected);
    expect(Math.max(...expectedShares) - Math.min(...expectedShares)).toBeLessThanOrEqual(0.011);
  });

  it("is deterministic: identical inputs produce identical JSON", () => {
    const input = {
      plan,
      schedule,
      packetCosts: { A: t(333.33, 666.67, 999.99), B: t(111.11, 222.23, 333.37), C: t(55.55, 77.79, 99.97) },
      overheads: { coordination: t(100.01, 0.07, 33.31), mentor: t(0.01, 0.01, 0.01) },
    };
    expect(JSON.stringify(derivePlanPhases(input))).toBe(JSON.stringify(derivePlanPhases(input)));
  });
});
