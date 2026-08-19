/**
 * THE PROOF THAT THIS WAS A RESTRUCTURE AND NOT A RETUNE.
 *
 * Splitting one function into seven is only safe if the seven still ARE the
 * one. This file pins that in the only way that cannot be argued with: for a
 * matrix of plan shapes, every stage output is asserted to equal, exactly, the
 * field of the finished workload it produces.
 *
 * `toBe` and `toEqual` throughout, deliberately. Not `toBeCloseTo`: the stages
 * hold the same expressions the single function held, in the same order, so
 * the floating-point results are identical rather than merely equivalent, and
 * a tolerance here would hide precisely the drift this file exists to catch.
 *
 * It also pins the three things the decomposition is FOR:
 *
 *   1. Layer 2's chain is visible arithmetic end to end —
 *      AI-supported effort = effort x AI-addressable share,
 *      agent-hours        = AI-supported effort x intensity,
 *      tokens             = agent-hours x burn per agent-hour.
 *   2. Calendar duration alone still moves no token.
 *   3. The published band does not widen.
 */
import { describe, expect, it } from "vitest";

import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  inferAiWorkload,
  type AiWorkloadInputs,
} from "../ai-usage";
import type { RepositorySignals } from "../repo-signals";
import type { Assignment, WorkPacket } from "../types";
import { runLayer1Pipeline } from "./index";

function packet(id: string, effortExpected: number, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "feature",
    effortHours: {
      optimistic: Math.round((effortExpected / 1.4) * 100) / 100,
      expected: effortExpected,
      pessimistic: Math.round(effortExpected * 1.4 * 100) / 100,
    },
    aiSuitability: 0.7,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
    ...overrides,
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

const SIGNALS: RepositorySignals = {
  provenance: "fixture",
  capturedAt: "2026-08-03",
  totalLinesOfCode: 600_000,
  sourceFileCount: 4_000,
  packageCount: 12,
  monorepo: true,
  testFileCount: 1_600,
  dependencyCount: 320,
};

const anchor = Array.from({ length: 8 }, (_, i) => packet(`p${i + 1}`, 50));
const mixed = [
  packet("m1", 50, { effortProvenance: "declared" }),
  packet("m2", 30, { securitySensitivity: "high", category: "auth" }),
  packet("m3", 20, { category: "testing", reviewIntensity: 0.9, dependencies: ["m1"] }),
  packet("m4", 5, { category: "docs", reviewIntensity: 0.05 }),
];

/**
 * The shapes. Every branch inside the seven stages is reached by at least one:
 * a repository present and absent, calibration present and absent, the
 * concurrency cap biting and not, the per-item floor dominating, each Layer-3
 * revision knob set, hybrid routing, and a simple and a complex loop rate.
 */
const SHAPES: Array<{ name: string; inputs: AiWorkloadInputs }> = [
  {
    name: "anchor: ai_heavy, 8 items, no repository",
    inputs: {
      templateId: "ai_heavy",
      packets: anchor,
      assignments: anchor.map((p) => ai(p.id)),
      durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
      agentQuantity: 4,
      modelId: "anthropic/claude-sonnet-5",
    },
  },
  {
    name: "anchor with a connected repository",
    inputs: {
      templateId: "ai_heavy",
      packets: anchor,
      assignments: anchor.map((p) => ai(p.id)),
      durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
      agentQuantity: 4,
      modelId: "anthropic/claude-sonnet-5",
      repositorySignals: SIGNALS,
    },
  },
  {
    name: "calibrated to a measured burn",
    inputs: {
      templateId: "ai_heavy",
      packets: anchor,
      assignments: anchor.map((p) => ai(p.id)),
      durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
      agentQuantity: 4,
      repositorySignals: SIGNALS,
      calibration: { tokensPerAgentHour: 420_000 },
    },
  },
  {
    name: "hybrid routing, concurrency cap biting, no model",
    inputs: {
      templateId: "balanced_hybrid",
      packets: mixed,
      assignments: [ai("m1"), human("m2"), ai("m3", 0.5), human("m3", 0.5), ai("m4")],
      durationWeeks: { optimistic: 8, expected: 12, pessimistic: 20 },
      agentQuantity: 11,
    },
  },
  {
    name: "near-zero effort: the per-item floor dominates",
    inputs: {
      templateId: "ai_heavy",
      packets: [packet("z1", 0.1), packet("z2", 0.1), packet("z3", 0.1)],
      assignments: [ai("z1"), ai("z2"), ai("z3")],
      durationWeeks: { optimistic: 1, expected: 1, pessimistic: 2 },
      agentQuantity: 2,
    },
  },
  {
    name: "every Layer-3 revision knob set at once",
    inputs: {
      templateId: "ai_heavy",
      packets: anchor,
      assignments: anchor.map((p) => ai(p.id)),
      durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
      agentQuantity: 4,
      repositorySignals: SIGNALS,
      revision: {
        burnScale: 1.35,
        minLoops: 500,
        maxAgentHours: 600,
        minIterationMultiplier: 1.9,
      },
    },
  },
  {
    // Stage 3 now owns the per-packet effort split the phase decomposition
    // reads, so at least one shape has to supply phase bands.
    name: "phase bands supplied, hybrid routing",
    inputs: {
      templateId: "balanced_hybrid",
      packets: mixed,
      assignments: [ai("m1"), human("m2"), ai("m3", 0.5), human("m3", 0.5), ai("m4")],
      durationWeeks: { optimistic: 8, expected: 12, pessimistic: 20 },
      agentQuantity: 3,
      phases: [
        { index: 0, name: "Foundations", packetIds: ["m1", "m2"], startWeek: 0, finishWeek: 5 },
        { index: 1, name: "Delivery", packetIds: ["m3", "m4"], startWeek: 5, finishWeek: 12 },
      ],
    },
  },
  {
    name: "simple work: the fast loop rate",
    inputs: {
      templateId: "ai_heavy",
      packets: anchor.map((p) => ({ ...p, reviewIntensity: 0.1 })),
      assignments: anchor.map((p) => ai(p.id)),
      durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
      agentQuantity: 4,
    },
  },
  {
    name: "complex work: the slow loop rate",
    inputs: {
      templateId: "ai_heavy",
      packets: anchor.map((p) => ({ ...p, reviewIntensity: 0.85 })),
      assignments: anchor.map((p) => ai(p.id)),
      durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
      agentQuantity: 4,
    },
  },
];

function stagesFor(inputs: AiWorkloadInputs) {
  return runLayer1Pipeline({
    templateId: inputs.templateId,
    packets: inputs.packets,
    assignments: inputs.assignments,
    durationWeeks: inputs.durationWeeks,
    agentQuantity: inputs.agentQuantity,
    benchmarks: inputs.benchmarks ?? DEFAULT_AI_USAGE_BENCHMARKS,
    ...(inputs.modelId ? { modelId: inputs.modelId } : {}),
    ...(inputs.repositorySignals ? { repositorySignals: inputs.repositorySignals } : {}),
    ...(inputs.calibration ? { calibration: inputs.calibration } : {}),
    ...(inputs.revision ? { revision: inputs.revision } : {}),
  });
}

describe("the seven stages ARE the workload — exactly, on every shape", () => {
  for (const shape of SHAPES) {
    it(shape.name, () => {
      const workload = inferAiWorkload(shape.inputs)!;
      expect(workload).not.toBeNull();
      // The stages the workload carries, and the same stages computed
      // independently from the same inputs: both must agree with the totals.
      for (const stages of [workload.layer1, stagesFor(shape.inputs)]) {
        // Stage 1 — project classification. The complexity it reads is the
        // band that selected the published loop rate, and nothing else.
        const rates = (shape.inputs.benchmarks ?? DEFAULT_AI_USAGE_BENCHMARKS)
          .loopsPerHourByComplexity;
        expect(rates[stages.project.complexity.aiAssignedBand]).toBe(workload.loopsPerHour);

        // Stage 2 — repository classification.
        expect(stages.repository.scale).toBe(workload.repository.scale);
        expect(stages.repository.contextPerLoop !== null).toBe(
          workload.repository.sizedTheContext,
        );
        expect(stages.repository.contextPerLoop?.linesOfCode ?? null).toBe(
          workload.repository.linesOfCode,
        );

        // Stage 3 — engineering effort.
        expect(stages.effort.aiAssignedEffort).toEqual(workload.aiEffortRange);
        expect(stages.effort.aiAssignedEffort.expected).toBe(workload.aiEffortHours);

        // Stage 4 — AI suitability.
        expect(Math.round(stages.suitability.addressableShare * 1000) / 1000).toBe(
          workload.aiEffortShare,
        );
        expect(stages.suitability.aiItemCount).toBe(workload.aiItemCount);

        // Stage 5 — AI execution plan.
        expect(stages.execution.concurrentAgents).toBe(workload.agents);
        expect(stages.execution.activeHoursPerDay).toBe(workload.activeHoursPerDay);
        expect(stages.execution.workingDays).toBe(workload.workingDays);
        expect(stages.execution.calendarCapacityHours).toBe(workload.calendarCapacityHours);
        expect(stages.execution.strategy).toBe(workload.strategy);
        expect(stages.execution.modelMix).toEqual(workload.modelMix);

        // Stage 6 — agent intensity.
        expect(stages.intensity.agentHours).toBe(workload.agentHours);
        expect(stages.intensity.workDrivenAgentHours).toBe(workload.workDrivenAgentHours);
        expect(stages.intensity.agentHoursRange).toEqual(workload.agentHoursRange);
        expect(stages.intensity.executionDays).toBe(workload.executionDays);
        expect(stages.intensity.exceedsCalendarCapacity).toBe(
          workload.exceedsCalendarCapacity,
        );

        // Stage 7 — token burn.
        expect(stages.burn.loopsPerHour).toBe(workload.loopsPerHour);
        expect(stages.burn.perLoopTokens).toEqual(workload.perLoopTokens);
        expect(stages.burn.iterationMultiplier).toEqual(workload.iterationMultiplier);
        expect(stages.burn.retryDebugMultiplier).toEqual(workload.retryDebugMultiplier);
        expect(stages.burn.reviewIterationMultiplier).toEqual(
          workload.reviewIterationMultiplier,
        );

        // ...and no stage claims a strength its evidence cannot support.
        expect(stages.problems).toEqual([]);
      }
      expect(workload.driverProblems).toEqual([]);
    });
  }
});

describe("Layer 2's chain is visible arithmetic, link by link", () => {
  for (const shape of SHAPES) {
    it(shape.name, () => {
      const workload = inferAiWorkload(shape.inputs)!;
      const { effort, suitability, intensity, burn } = workload.layer1;

      // 1. AI-supported effort = plan effort x AI-addressable share.
      expect(effort.totalEffortHours * suitability.addressableShare).toBeCloseTo(
        suitability.aiEffortHours,
        9,
      );

      // 2. agent-hours = AI-supported effort x intensity, floored per item and
      //    capped only by an explicit Layer-3 revision.
      const multiplied =
        suitability.aiEffortHours * intensity.agentHoursPerEffortHour.expected;
      const floored = Math.max(multiplied, suitability.aiItemCount);
      expect(intensity.workDrivenAgentHours).toBe(floored);
      expect(intensity.agentHours).toBe(
        Math.min(floored, shape.inputs.revision?.maxAgentHours ?? Infinity),
      );

      // 3. tokens = agent-hours x burn per active agent-hour. Exact, because
      //    every category is linear in loops and loops are linear in hours.
      //    (A `minLoops` revision breaks that proportionality on purpose; the
      //    shape that sets one is excluded from this link and checked below.)
      const loopsFloored = (shape.inputs.revision?.minLoops ?? 0) > workload.loops - 1e-9;
      if (!loopsFloored) {
        expect(workload.loops).toBeCloseTo(intensity.agentHours * burn.loopsPerHour, 6);
        const relative =
          Math.abs(
            workload.totalTokens.expected - intensity.agentHours * burn.burnPerAgentHour.total,
          ) / Math.max(1, workload.totalTokens.expected);
        expect(relative).toBeLessThan(1e-12);
      }

      // The five categories of burn are a partition of the total, and the
      // whole-plan token categories are in the same proportions.
      const b = burn.burnPerAgentHour;
      expect(b.freshInput + b.cachedRead + b.cacheWrite + b.tool + b.output).toBeCloseTo(
        b.total,
        6,
      );
      const byType = workload.tokensByType;
      const totalOfParts =
        byType.uncachedInput.expected +
        byType.cachedRead.expected +
        byType.cacheWrite.expected +
        byType.tool.expected +
        byType.output.expected;
      expect(totalOfParts).toBeCloseTo(workload.totalTokens.expected, 6);
    });
  }
});

describe("what the restructure was not allowed to move", () => {
  it("calendar duration alone still changes no token, in either direction", () => {
    const base = SHAPES[0].inputs;
    const reference = inferAiWorkload(base)!;
    for (const factor of [0.25, 0.5, 2, 4]) {
      const stretched = inferAiWorkload({
        ...base,
        durationWeeks: {
          optimistic: base.durationWeeks.optimistic * factor,
          expected: base.durationWeeks.expected * factor,
          pessimistic: base.durationWeeks.pessimistic * factor,
        },
      })!;
      expect(stretched.totalTokens).toEqual(reference.totalTokens);
      expect(stretched.agentHours).toBe(reference.agentHours);
      expect(stretched.loops).toBe(reference.loops);
      expect(stretched.layer1.burn.burnPerAgentHour).toEqual(
        reference.layer1.burn.burnPerAgentHour,
      );
      // Only the schedule readings move — and they are reported, not billed.
      expect(stretched.workingDays).not.toBe(reference.workingDays);
      expect(stretched.layer1.execution.calendarCapacityHours).not.toBe(
        reference.layer1.execution.calendarCapacityHours,
      );
    }
  });

  it("does not widen the published band past the 2.81x it already published", () => {
    for (const shape of SHAPES) {
      const workload = inferAiWorkload(shape.inputs)!;
      const width = workload.totalTokens.pessimistic / workload.totalTokens.optimistic;
      expect(width, shape.name).toBeLessThanOrEqual(2.81);
    }
  });

  it("keeps combineIndependentSpreads load-bearing: the hours band is narrower than chained extremes", () => {
    const workload = inferAiWorkload(SHAPES[0].inputs)!;
    const effort = workload.aiEffortRange;
    const ahpeh = DEFAULT_AI_USAGE_BENCHMARKS.agentHoursPerEffortHour;
    const chainedLow = (effort.optimistic / effort.expected) * (ahpeh.optimistic / ahpeh.expected);
    const chainedHigh =
      (effort.pessimistic / effort.expected) * (ahpeh.pessimistic / ahpeh.expected);
    const actualLow = workload.agentHoursRange.optimistic / workload.agentHours;
    const actualHigh = workload.agentHoursRange.pessimistic / workload.agentHours;
    expect(actualLow).toBeGreaterThan(chainedLow);
    expect(actualHigh).toBeLessThan(chainedHigh);
  });

  it("keeps the conditioning model unapplied: intensity is the population benchmark, whatever the project", () => {
    for (const shape of SHAPES) {
      const workload = inferAiWorkload(shape.inputs)!;
      expect(workload.layer1.intensity.agentHoursPerEffortHour).toEqual(
        DEFAULT_AI_USAGE_BENCHMARKS.agentHoursPerEffortHour,
      );
    }
  });
});
