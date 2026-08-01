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

  it("derives risks from sensitivity, resource waits, and critical-path majority", () => {
    const phases = derivePlanPhases(chainInput());
    // Phase 0: A is security-sensitive; D waited for resources; only 1 of 2
    // entries is on the critical path (not a majority).
    expect(phases[0].risks).toEqual([
      "Security-sensitive work — human-owned, staff review required",
      "May queue for review capacity",
    ]);
    // Phases 1 and 2 are fully on the critical path.
    expect(phases[1].risks).toEqual(["On the critical path — delays here move the end date"]);
    expect(phases[2].risks).toEqual(["On the critical path — delays here move the end date"]);
  });

  it("flags parallelWithPrevious when a phase starts before the previous one finishes", () => {
    const packets = [
      packet("A"),
      packet("B", { dependencies: ["A"], category: "frontend" }),
      packet("E", { category: "frontend" }),
    ];
    const plan = humanPlan(packets);
    const phases = derivePlanPhases({
      plan,
      // B (depth 1) starts at 3 ≥ 0.6×4 while A/E still run to week 4.
      schedule: [entry("A", 0, 4), entry("E", 0.5, 4), entry("B", 3, 6)],
      packetCosts: { A: t(1, 1, 1), B: t(1, 1, 1), E: t(1, 1, 1) },
      overheads: { coordination: t(0, 0, 0), mentor: t(0, 0, 0) },
    });
    expect(phases.map((p) => p.packetIds)).toEqual([["A", "E"], ["B"]]);
    expect(phases[1].parallelWithPrevious).toBe(true);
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
