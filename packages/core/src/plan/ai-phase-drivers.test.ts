/**
 * Layer 1's per-phase workload and its structured drivers.
 *
 * Two properties carry the weight here and both are stated as invariants
 * rather than as spot values, because both are the kind of thing that breaks
 * quietly:
 *
 *   1. The phase table sums to the plan headline EXACTLY, in all three bands
 *      and per token category. A per-phase breakdown that adds up to
 *      approximately the total is worse than none — a customer with a
 *      calculator finds it, as three evaluators did with the cost buckets.
 *
 *   2. Phase bands come from the SCHEDULE, and nothing derived from the
 *      schedule may change what agents consume. The estimate has been
 *      corrected for that defect twice, in opposite directions; this file
 *      pins that phase-awareness did not reintroduce it.
 */
import { describe, expect, it } from "vitest";

import { AI_DRIVER_KEYS, assertDriverIntegrity, isCompanySpecific } from "./ai-drivers";
import {
  estimateAiUsage,
  inferAiWorkload,
  type AiPhaseBandInput,
  type EstimateAiUsageInputs,
} from "./ai-usage";
import type { RepositorySignals } from "./repo-signals";
import type { Assignment, WorkPacket } from "./types";

const BANDS = ["optimistic", "expected", "pessimistic"] as const;
const CATEGORIES = ["uncachedInput", "cachedRead", "cacheWrite", "tool", "output"] as const;

function packet(id: string, effort: number, reviewIntensity?: number): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "feature",
    effortHours: { optimistic: effort / 1.4, expected: effort, pessimistic: effort * 1.4 },
    aiSuitability: 0.7,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
    ...(reviewIntensity === undefined ? {} : { reviewIntensity }),
  };
}

const ai = (packetId: string, share = 1): Assignment => ({
  packetId,
  resourceRef: "ai",
  share,
  executionMode: "ai_generation",
});
const human = (packetId: string, share = 1): Assignment => ({
  packetId,
  resourceRef: "eng",
  share,
  executionMode: "human",
});

const THREE_PHASES: AiPhaseBandInput[] = [
  { index: 0, name: "Foundation", packetIds: ["p1", "p2", "p3"], startWeek: 0, finishWeek: 4 },
  { index: 1, name: "Build", packetIds: ["p4", "p5", "p6"], startWeek: 4, finishWeek: 9 },
  { index: 2, name: "Verification", packetIds: ["p7", "p8"], startWeek: 9, finishWeek: 12 },
];

function inputs(overrides: Partial<EstimateAiUsageInputs> = {}): EstimateAiUsageInputs {
  const packets = Array.from({ length: 8 }, (_, i) => packet(`p${i + 1}`, 50));
  return {
    templateId: "ai_heavy",
    packets,
    assignments: packets.map((p) => ai(p.id)),
    durationWeeks: { optimistic: 9, expected: 12, pessimistic: 15 },
    agentQuantity: 4,
    modelId: "anthropic/claude-sonnet-5",
    aiPricing: { inputPer1M: 3, outputPer1M: 15 },
    ...overrides,
  };
}

describe("the phase table adds up to the headline, exactly", () => {
  it("sums to plan agent-hours, loops, and every token category in every band", () => {
    const workload = inferAiWorkload(inputs({ phases: THREE_PHASES }))!;
    expect(workload.phases).toHaveLength(3);

    const sum = (pick: (p: (typeof workload.phases)[number]) => number) =>
      workload.phases.reduce((total, phase) => total + pick(phase), 0);

    expect(sum((p) => p.agentHours)).toBeCloseTo(workload.agentHours, 9);
    expect(sum((p) => p.loops)).toBeCloseTo(workload.loops, 9);
    expect(sum((p) => p.aiItemCount)).toBe(workload.aiItemCount);

    for (const band of BANDS) {
      // The residue lands on the last phase deliberately, so the parts are
      // the whole to within floating-point addition — `b + (a - b)` is not
      // guaranteed to be bit-identical to `a`, and once the optimistic and
      // pessimistic bands became products of three triplets the last ULP
      // started showing. Asserted to a thousandth of a token, which is nine
      // orders of magnitude tighter than anything a customer can see.
      expect(sum((p) => p.totalTokens[band])).toBeCloseTo(workload.totalTokens[band], 3);
      for (const category of CATEGORIES) {
        expect(sum((p) => p.tokensByType[category][band])).toBeCloseTo(
          workload.tokensByType[category][band],
          3,
        );
      }
    }
  });

  it("still reconciles when a phase carries no AI work at all", () => {
    const packets = Array.from({ length: 8 }, (_, i) => packet(`p${i + 1}`, 50));
    const workload = inferAiWorkload(
      inputs({
        packets,
        // The middle phase is entirely human-owned.
        assignments: [
          ...["p1", "p2", "p3"].map((id) => ai(id)),
          ...["p4", "p5", "p6"].map((id) => human(id)),
          ...["p7", "p8"].map((id) => ai(id)),
        ],
        phases: THREE_PHASES,
      }),
    )!;
    expect(workload.phases[1].aiItemCount).toBe(0);
    expect(workload.phases[1].aiEffortHours).toBe(0);
    expect(workload.phases[1].humanOwnedEffortHours).toBeGreaterThan(0);

    for (const band of BANDS) {
      expect(
        workload.phases.reduce((total, p) => total + p.totalTokens[band], 0),
      ).toBeCloseTo(workload.totalTokens[band], 3);
    }
  });

  it("covers every AI item exactly once, even if a caller omits one from the bands", () => {
    const workload = inferAiWorkload(
      inputs({
        // p8 is missing from the bands entirely.
        phases: [
          { index: 0, packetIds: ["p1", "p2", "p3", "p4"], startWeek: 0, finishWeek: 6 },
          { index: 1, packetIds: ["p5", "p6", "p7"], startWeek: 6, finishWeek: 12 },
        ],
      }),
    )!;
    expect(workload.phases.reduce((n, p) => n + p.aiItemCount, 0)).toBe(8);
    expect(workload.aiItemCount).toBe(8);
  });

  it("falls back to one phase, reproducing the pre-phase arithmetic bit for bit", () => {
    const withoutPhases = inferAiWorkload(inputs())!;
    const withOnePhase = inferAiWorkload(
      inputs({
        phases: [
          {
            index: 0,
            packetIds: Array.from({ length: 8 }, (_, i) => `p${i + 1}`),
            startWeek: 0,
            finishWeek: 12,
          },
        ],
      }),
    )!;
    expect(withoutPhases.phases).toHaveLength(1);
    expect(withOnePhase.totalTokens).toEqual(withoutPhases.totalTokens);
    expect(withOnePhase.agentHours).toBe(withoutPhases.agentHours);
    expect(withOnePhase.loops).toBe(withoutPhases.loops);
  });
});

describe("phase awareness did not put the calendar back into the bill", () => {
  it("re-banding the same work into different phases changes nothing that is billed", () => {
    // The regression this file exists for. Bands come from the schedule, so if
    // a phase's own complexity mix set its loop rate, a plan stretched by
    // review waits would re-band and the token forecast would move. It must
    // not — in either direction.
    const one = inferAiWorkload(inputs({ phases: THREE_PHASES }))!;
    const regrouped = inferAiWorkload(
      inputs({
        phases: [
          { index: 0, packetIds: ["p1", "p2"], startWeek: 0, finishWeek: 2 },
          { index: 1, packetIds: ["p3", "p4", "p5", "p6", "p7", "p8"], startWeek: 2, finishWeek: 30 },
        ],
      }),
    )!;
    expect(regrouped.agentHours).toBe(one.agentHours);
    expect(regrouped.loops).toBe(one.loops);
    for (const band of BANDS) {
      expect(regrouped.totalTokens[band]).toBe(one.totalTokens[band]);
    }
  });

  it("a phase whose work is profiled 'complex' is REPORTED as complex without changing its rate", () => {
    const packets = [
      packet("p1", 50, 0.1),
      packet("p2", 50, 0.1),
      packet("p3", 50, 0.9),
      packet("p4", 50, 0.9),
    ];
    const workload = inferAiWorkload(
      inputs({
        packets,
        assignments: packets.map((p) => ai(p.id)),
        phases: [
          { index: 0, name: "Easy", packetIds: ["p1", "p2"], startWeek: 0, finishWeek: 4 },
          { index: 1, name: "Hard", packetIds: ["p3", "p4"], startWeek: 4, finishWeek: 10 },
        ],
      }),
    )!;
    expect(workload.phases[0].complexityBand).toBe("simple");
    expect(workload.phases[1].complexityBand).toBe("complex");
    // Reported, but the rate is the plan's — see the module header for why.
    expect(workload.phases[0].loopsPerHour).toBe(workload.phases[1].loopsPerHour);
  });

  it("bounds a phase's concurrency by its own item count, not just by staffing", () => {
    const workload = inferAiWorkload(
      inputs({
        agentQuantity: 4,
        phases: [
          { index: 0, packetIds: ["p1"], startWeek: 0, finishWeek: 2 },
          { index: 1, packetIds: ["p2", "p3", "p4", "p5", "p6", "p7", "p8"], startWeek: 2, finishWeek: 12 },
        ],
      }),
    )!;
    expect(workload.phases[0].concurrentAgents).toBe(1);
    expect(workload.phases[1].concurrentAgents).toBe(4);
  });
});

describe("every inferred value carries provenance", () => {
  it("emits the full required driver set, with no structural defects", () => {
    const workload = inferAiWorkload(inputs({ phases: THREE_PHASES }))!;
    expect(workload.driverProblems).toEqual([]);
    expect(assertDriverIntegrity(workload.driverSet)).toEqual([]);
    expect(new Set(workload.driverSet.map((d) => d.key))).toEqual(new Set(AI_DRIVER_KEYS));
  });

  it("gives each driver a range, an origin, a reason, and the factor that moves it", () => {
    const workload = inferAiWorkload(inputs({ phases: THREE_PHASES }))!;
    for (const d of workload.driverSet) {
      expect(d.range.optimistic).toBeLessThanOrEqual(d.range.expected);
      expect(d.range.expected).toBeLessThanOrEqual(d.range.pessimistic);
      expect(d.source.length).toBeGreaterThan(0);
      expect(d.swingFactor.length).toBeGreaterThan(10);
      expect(d.companySpecific).toBe(isCompanySpecific(d.origin));
      if (d.origin === "unresolved") {
        expect(d.unresolvedReason && d.unresolvedReason.length).toBeGreaterThan(20);
      } else {
        expect(d.reason.length).toBeGreaterThan(10);
      }
    }
  });

  it("never labels a benchmark as company-specific", () => {
    const workload = inferAiWorkload(inputs())!;
    const benchmarks = workload.driverSet.filter((d) => d.origin === "generic_benchmark");
    expect(benchmarks.length).toBeGreaterThan(0);
    for (const d of benchmarks) expect(d.companySpecific).toBe(false);

    // …and the integrity check catches it if anyone ever tries.
    const forged = workload.driverSet.map((d) =>
      d.origin === "generic_benchmark" ? { ...d, companySpecific: true } : d,
    );
    expect(assertDriverIntegrity(forged).join(" ")).toContain(
      "must never be presented as company-specific",
    );
  });

  it("marks reasoning tokens unresolved rather than inventing a split", () => {
    // Providers bill reasoning inside output for every model in this
    // project's snapshot. Splitting it out would be a number with no source.
    const workload = inferAiWorkload(inputs())!;
    const reasoning = workload.driverSet.find((d) => d.key === "reasoningTokensPerLoop")!;
    expect(reasoning.origin).toBe("unresolved");
    expect(reasoning.unresolvedReason).toContain("inside its output tokens");
  });

  it("says plainly that the codebase context is a flat benchmark when no repository is known", () => {
    const workload = inferAiWorkload(inputs())!;
    const context = workload.driverSet.find((d) => d.key === "cachedContextPerLoop")!;
    expect(context.origin).toBe("generic_benchmark");
    expect(context.companySpecific).toBe(false);
    expect(context.reason).toContain("five-million-line monorepo");
    expect(workload.repository.sizedTheContext).toBe(false);
    expect(workload.repository.scale).toBe("unknown");
  });

  it("relabels that driver as company-specific once a repository sizes it", () => {
    const signals: RepositorySignals = {
      provenance: "connected_repository",
      capturedAt: "2026-08-03",
      totalLinesOfCode: 900_000,
      packageCount: 12,
    };
    const workload = inferAiWorkload(inputs({ repositorySignals: signals }))!;
    const context = workload.driverSet.find((d) => d.key === "cachedContextPerLoop")!;
    expect(context.origin).toBe("connected_repository");
    expect(context.companySpecific).toBe(true);
    expect(context.asOf).toBe("2026-08-03");
    expect(workload.repository.sizedTheContext).toBe(true);
    expect(workload.repository.scale).toBe("large");
    expect(workload.driverProblems).toEqual([]);
  });

  it("changes the forecast when the codebase is bigger — the whole point of the signal", () => {
    const small = estimateAiUsage(
      inputs({ repositorySignals: { provenance: "fixture", totalLinesOfCode: 8_000 } }),
    )!;
    const large = estimateAiUsage(
      inputs({ repositorySignals: { provenance: "fixture", totalLinesOfCode: 4_000_000 } }),
    )!;
    expect(large.workload.totalTokens.expected).toBeGreaterThan(
      small.workload.totalTokens.expected,
    );
    expect(large.cost.providerTotal.expected).toBeGreaterThan(small.cost.providerTotal.expected);
    // Agent operating hours are about the WORK and must not move with the
    // codebase: a bigger repository makes each loop heavier, not longer.
    expect(large.workload.agentHours).toBe(small.workload.agentHours);
    expect(large.workload.loops).toBe(small.workload.loops);
  });

  it("gives each phase the drivers that differ between phases", () => {
    const workload = inferAiWorkload(inputs({ phases: THREE_PHASES }))!;
    for (const phase of workload.phases) {
      const keys = phase.drivers.map((d) => d.key);
      expect(keys).toContain("aiEligibleEffortHours");
      expect(keys).toContain("aiAssignedItems");
      expect(keys).toContain("concurrentAgents");
      expect(assertDriverIntegrity(phase.drivers).filter((p) => !p.startsWith("Required"))).toEqual(
        [],
      );
    }
    // Phase 2 has two items, phase 0 has three: the table shows what differs.
    expect(workload.phases[0].drivers.find((d) => d.key === "aiAssignedItems")!.range.expected).toBe(3);
    expect(workload.phases[2].drivers.find((d) => d.key === "aiAssignedItems")!.range.expected).toBe(2);
  });
});
