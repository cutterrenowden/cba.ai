import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { computeTimeline } from "./timeline";
import type { ExecutionPlanInput, WorkPacket } from "./types";

/** Full-time, unallocated engineer: exactly 40 h/wk of capacity. */
const engineer: ResourceProfile = {
  label: "Engineers",
  type: "engineer",
  level: "mid",
  headcount: 4,
  availabilityPct: 1,
  allocationPct: 0,
  maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 },
  skills: [],
};

const reviewer: ResourceProfile = {
  label: "Reviewers",
  type: "reviewer",
  level: "senior",
  headcount: 1,
  availabilityPct: 1,
  allocationPct: 0,
  maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: [],
  reviewHoursPerWeek: 4,
};

const aiAgents: ResourceProfile = {
  label: "Coding agents",
  type: "ai_agent",
  level: "na",
  headcount: 4,
  availabilityPct: 1,
  allocationPct: 0,
  maxConcurrency: 4,
  skills: [],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: [], reliability: 0.9 },
};

function packet(id: string, deps: string[] = [], effort = { optimistic: 20, expected: 40, pessimistic: 80 }): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "backend",
    effortHours: effort,
    aiSuitability: 0.5,
    requiredSkills: [],
    securitySensitivity: "low",
    dependencies: deps,
  };
}

function plan(overrides: Partial<ExecutionPlanInput>): ExecutionPlanInput {
  return {
    id: "plan",
    templateId: "test",
    label: "test",
    resources: [{ ref: "eng", profile: engineer, quantity: 1 }],
    packets: [],
    assignments: [],
    reviewChains: {},
    mentorships: [],
    scopePct: 1,
    ...overrides,
  };
}

describe("computeTimeline golden schedules", () => {
  it("serial dependency chain: {20,40,80}h then {20,40,80}h at 40 h/wk", () => {
    const result = computeTimeline(
      plan({
        packets: [packet("P1"), packet("P2", ["P1"])],
        assignments: [
          { packetId: "P1", resourceRef: "eng", share: 1, executionMode: "human" },
          { packetId: "P2", resourceRef: "eng", share: 1, executionMode: "human" },
        ],
      }),
    );
    expect(result.durationWeeks).toEqual({ optimistic: 1, expected: 2, pessimistic: 4 });
    expect(result.criticalPath).toEqual(["P1", "P2"]);
    expect(result.schedule.every((s) => s.onCriticalPath)).toBe(true);
  });

  it("levels resources: two independent packets on one engineer serialize", () => {
    const result = computeTimeline(
      plan({
        packets: [packet("A"), packet("B")],
        assignments: [
          { packetId: "A", resourceRef: "eng", share: 1, executionMode: "human" },
          { packetId: "B", resourceRef: "eng", share: 1, executionMode: "human" },
        ],
      }),
    );
    expect(result.durationWeeks.expected).toBe(2);
    const b = result.schedule.find((s) => s.packetId === "B");
    expect(b?.waitedForResources).toBe(true);
    expect(result.warnings.join(" ")).toContain("resource waits");
  });

  it("two engineers run independent packets in parallel", () => {
    const result = computeTimeline(
      plan({
        resources: [{ ref: "eng", profile: engineer, quantity: 2 }],
        packets: [packet("A"), packet("B")],
        assignments: [
          { packetId: "A", resourceRef: "eng", share: 1, executionMode: "human" },
          { packetId: "B", resourceRef: "eng", share: 1, executionMode: "human" },
        ],
      }),
    );
    // Note: quantity pools capacity (80 h/wk), so each 40h packet takes 0.5wk
    // sequentially through the pooled resource -> total 1wk.
    expect(result.durationWeeks.expected).toBe(1);
  });

  it("flags a reviewer-bound timeline when review capacity dominates waits", () => {
    const result = computeTimeline(
      plan({
        resources: [
          { ref: "ai", profile: aiAgents, quantity: 4 },
          { ref: "rev", profile: reviewer, quantity: 1 },
        ],
        packets: [packet("A"), packet("B")],
        assignments: [
          { packetId: "A", resourceRef: "ai", share: 1, executionMode: "ai_generation" },
          { packetId: "B", resourceRef: "ai", share: 1, executionMode: "ai_generation" },
        ],
        reviewChains: {
          A: [{ resourceRef: "rev", hours: { optimistic: 4, expected: 8, pessimistic: 12 }, kind: "code_review" }],
          B: [{ resourceRef: "rev", hours: { optimistic: 4, expected: 8, pessimistic: 12 }, kind: "code_review" }],
        },
      }),
    );
    // Reviewer does 4 h/wk: each review takes 2 wks and serializes.
    expect(result.warnings.join(" ")).toContain("reviewer-bound");
    expect(result.durationWeeks.expected).toBeGreaterThan(4);
    // The TYPED signal, which is what surfaces must read.
    expect(result.capacityWait.reviewerBound).toBe(true);
    expect(result.capacityWait.reviewWaitWeeks).toBeGreaterThan(0);
    expect(result.capacityWait.reviewWaitingPacketCount).toBeGreaterThan(0);
  });

  it("capacityWait.reviewerBound is false when nothing queues at review", () => {
    const result = computeTimeline(
      plan({
        packets: [packet("P1"), packet("P2", ["P1"])],
        assignments: [
          { packetId: "P1", resourceRef: "eng", share: 1, executionMode: "human" },
          { packetId: "P2", resourceRef: "eng", share: 1, executionMode: "human" },
        ],
      }),
    );
    expect(result.capacityWait.reviewerBound).toBe(false);
    expect(result.capacityWait.reviewWaitWeeks).toBe(0);
    expect(result.capacityWait.totalWaitWeeks).toBe(0);
  });

  it("capacityWait.reviewerBound is false when the waits are execution contention, not review", () => {
    // Two packets, one engineer: B waits for A's EXECUTION. There is no
    // review chain at all, so nothing here may read as reviewer-bound —
    // this is the shape the old prose-matching detection got wrong.
    const result = computeTimeline(
      plan({
        packets: [packet("A"), packet("B")],
        assignments: [
          { packetId: "A", resourceRef: "eng", share: 1, executionMode: "human" },
          { packetId: "B", resourceRef: "eng", share: 1, executionMode: "human" },
        ],
      }),
    );
    expect(result.capacityWait.totalWaitWeeks).toBeGreaterThan(0);
    expect(result.capacityWait.reviewWaitWeeks).toBe(0);
    expect(result.capacityWait.reviewerBound).toBe(false);
  });

  it("raising the reviewers' weekly review budget shortens a reviewer-bound schedule", () => {
    const build = (reviewHoursPerWeek: number) =>
      computeTimeline(
        plan({
          resources: [
            { ref: "ai", profile: aiAgents, quantity: 4 },
            { ref: "rev", profile: { ...reviewer, reviewHoursPerWeek }, quantity: 1 },
          ],
          packets: [packet("A"), packet("B")],
          assignments: [
            { packetId: "A", resourceRef: "ai", share: 1, executionMode: "ai_generation" },
            { packetId: "B", resourceRef: "ai", share: 1, executionMode: "ai_generation" },
          ],
          reviewChains: {
            A: [{ resourceRef: "rev", hours: { optimistic: 4, expected: 8, pessimistic: 12 }, kind: "code_review" }],
            B: [{ resourceRef: "rev", hours: { optimistic: 4, expected: 8, pessimistic: 12 }, kind: "code_review" }],
          },
        }),
      );
    const tight = build(4);
    const ample = build(40);
    expect(ample.durationWeeks.expected).toBeLessThan(tight.durationWeeks.expected);
    expect(tight.capacityWait.reviewerBound).toBe(true);
    expect(ample.capacityWait.reviewerBound).toBe(false);
  });

  it("duration triplet is ordered (O <= E <= P)", () => {
    const result = computeTimeline(
      plan({
        packets: [packet("A"), packet("B", ["A"]), packet("C", ["A"])],
        assignments: [
          { packetId: "A", resourceRef: "eng", share: 1, executionMode: "human" },
          { packetId: "B", resourceRef: "eng", share: 1, executionMode: "human" },
          { packetId: "C", resourceRef: "eng", share: 1, executionMode: "human" },
        ],
      }),
    );
    expect(result.durationWeeks.optimistic).toBeLessThanOrEqual(result.durationWeeks.expected);
    expect(result.durationWeeks.expected).toBeLessThanOrEqual(result.durationWeeks.pessimistic);
  });

  it("rejects cyclic packet graphs with a validation error", () => {
    expect(() =>
      computeTimeline(
        plan({
          packets: [packet("A", ["B"]), packet("B", ["A"])],
          assignments: [
            { packetId: "A", resourceRef: "eng", share: 1, executionMode: "human" },
            { packetId: "B", resourceRef: "eng", share: 1, executionMode: "human" },
          ],
        }),
      ),
    ).toThrow(/cycle/i);
  });

  it("is deterministic", () => {
    const build = () =>
      computeTimeline(
        plan({
          packets: [packet("A"), packet("B", ["A"]), packet("C")],
          assignments: [
            { packetId: "A", resourceRef: "eng", share: 1, executionMode: "human" },
            { packetId: "B", resourceRef: "eng", share: 1, executionMode: "human" },
            { packetId: "C", resourceRef: "eng", share: 1, executionMode: "human" },
          ],
        }),
      );
    expect(JSON.stringify(build())).toBe(JSON.stringify(build()));
  });
});
