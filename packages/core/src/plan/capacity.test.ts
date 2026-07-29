import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import {
  availableHoursPerWeek,
  computeCapacityReport,
  DEFAULT_CAPACITY_CONFIG,
  isInternSuitable,
} from "./capacity";
import type { ExecutionPlanInput, WorkPacket } from "./types";

const seniors: ResourceProfile = {
  label: "Senior engineers",
  type: "engineer",
  level: "senior",
  headcount: 2,
  availabilityPct: 0.8,
  allocationPct: 0.5,
  maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: [],
  mentorHoursPerWeek: 4,
  reviewHoursPerWeek: 6,
};

const mids: ResourceProfile = {
  label: "Mid engineers",
  type: "engineer",
  level: "mid",
  headcount: 3,
  availabilityPct: 0.85,
  allocationPct: 0.4,
  maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 },
  skills: [],
  reviewHoursPerWeek: 3,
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

function packet(id: string, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "backend",
    effortHours: { optimistic: 30, expected: 60, pessimistic: 100 },
    aiSuitability: 0.5,
    requiredSkills: [],
    securitySensitivity: "low",
    dependencies: [],
    ...overrides,
  };
}

function planWith(packets: WorkPacket[], aiPacketIds: string[] = []): ExecutionPlanInput {
  return {
    id: "plan",
    templateId: "test",
    label: "test",
    resources: [
      { ref: "mids", profile: mids, quantity: 2 },
      { ref: "ai", profile: aiAgents, quantity: 2 },
    ],
    packets,
    assignments: packets.map((p) =>
      aiPacketIds.includes(p.id)
        ? { packetId: p.id, resourceRef: "ai", share: 1, executionMode: "ai_generation" as const }
        : { packetId: p.id, resourceRef: "mids", share: 1, executionMode: "human" as const },
    ),
    reviewChains: {},
    mentorships: [],
    scopePct: 1,
  };
}

describe("availableHoursPerWeek", () => {
  it("hand-computed: headcount x 40 x availability x (1 - allocation)", () => {
    // Seniors: 2 * 40 * 0.8 * 0.5 = 32
    expect(availableHoursPerWeek(seniors)).toBe(32);
    // Mids: 3 * 40 * 0.85 * 0.6 = 61.2
    expect(availableHoursPerWeek(mids)).toBeCloseTo(61.2, 5);
  });
});

describe("isInternSuitable rubric", () => {
  it("rejects medium+ security sensitivity and high blast radius", () => {
    expect(isInternSuitable(packet("A", { securitySensitivity: "medium" }), [])).toBe(false);
    expect(isInternSuitable(packet("B", { blastRadius: "high" }), [])).toBe(false);
    expect(isInternSuitable(packet("C"), [])).toBe(true);
  });

  it("requires skill coverage when intern skills are declared", () => {
    expect(isInternSuitable(packet("A", { requiredSkills: ["rust"] }), ["python"])).toBe(false);
    expect(isInternSuitable(packet("A", { requiredSkills: ["python"] }), ["python"])).toBe(true);
  });
});

describe("computeCapacityReport", () => {
  it("flags over-allocation when assigned exceeds available", () => {
    // Mids available: 61.2 h/wk. One 700h packet over 10 weeks = 70 h/wk.
    const report = computeCapacityReport({
      profiles: [mids],
      plans: [planWith([packet("BIG", { effortHours: { optimistic: 500, expected: 700, pessimistic: 900 } })])],
      horizonWeeks: 10,
    });
    const mid = report.utilization.find((u) => u.label === "Mid engineers");
    expect(mid?.flag).toBe("over_allocated");
    expect(report.bottlenecks.some((b) => b.kind === "resource_over_allocation")).toBe(true);
  });

  it("computes the supported-intern range bound by mentor capacity", () => {
    // Mentor hours: seniors 4 h/wk * 2 heads * 0.8 availability = 6.4 -> floor(6.4/4) = 1 intern.
    // Suitable work: 3 packets * 60h = 180h; min useful = 40*4/1.5 = 106.67 -> floor(180/106.67) = 1.
    const report = computeCapacityReport({
      profiles: [seniors, mids],
      plans: [planWith([packet("A"), packet("B"), packet("C")])],
      horizonWeeks: 12,
    });
    expect(report.internPlanning.mentorHoursPerWeekAvailable).toBeCloseTo(6.4, 5);
    expect(report.internPlanning.supportedByMentorCapacity).toBe(1);
    expect(report.internPlanning.recommendedInternRange).toEqual([1, 1]);
  });

  it("returns [0,0] intern range when there is no mentor capacity", () => {
    const report = computeCapacityReport({
      profiles: [mids],
      plans: [planWith([packet("A")])],
      horizonWeeks: 12,
    });
    expect(report.internPlanning.supportedByMentorCapacity).toBe(0);
    expect(report.internPlanning.recommendedInternRange).toEqual([0, 0]);
  });

  it("detects the reviewer bottleneck for AI-heavy plans", () => {
    // Reviewer hours: mids 3*3*0.85 = 7.65 h/wk. 20 AI packets * 3h / 1 week = 60 h/wk needed.
    const packets = Array.from({ length: 20 }, (_, i) => packet(`AI-${i}`));
    const report = computeCapacityReport({
      profiles: [mids],
      plans: [planWith(packets, packets.map((p) => p.id))],
      horizonWeeks: 1,
    });
    expect(report.reviewer.availableHoursPerWeek).toBeCloseTo(7.65, 2);
    expect(report.reviewer.requiredHoursPerWeek).toBe(60);
    const bottleneck = report.bottlenecks.find((b) => b.kind === "reviewer_capacity");
    expect(bottleneck).toBeDefined();
    expect(bottleneck?.bindingConstraint).toBe("reviewer hours per week");
    expect(report.reviewer.maxAiPacketsPerWeek).toBe(Math.floor(7.65 / DEFAULT_CAPACITY_CONFIG.avgReviewHoursPerAiPacket));
  });

  it("always requires human review on staffing outputs", () => {
    const report = computeCapacityReport({ profiles: [mids], plans: [], horizonWeeks: 4 });
    expect(report.requiresHumanReview).toBe(true);
  });
});

describe("absorption ceiling", () => {
  it("reports no binding ceiling when the backlog has no AI-suitable work", () => {
    const report = computeCapacityReport({
      profiles: [seniors],
      plans: [],
      packets: [packet("A", { aiSuitability: 0 })],
      horizonWeeks: 12,
    });
    expect(report.absorptionCeiling.maxAiThroughputMultiplier).toBeNull();
    expect(report.absorptionCeiling.bindingConstraint).toBe("ai_suitable_work_volume");
    expect(report.absorptionCeiling.reviewHoursPerWeekRequiredAtFullAi).toBe(0);
  });

  it("computes a reviewer-bound ceiling below 1x and flags it as a bottleneck", () => {
    // Reviewer hours: seniors 2 * 6 * 0.8 = 9.6 h/wk available.
    // 40 packets * 60h expected * 0.5 aiSuitability * 0.1 reviewFraction
    // = 120 review hours over 4 weeks = 30 h/wk required at full AI.
    const packets = Array.from({ length: 40 }, (_, i) => packet(`P-${i}`));
    const report = computeCapacityReport({
      profiles: [seniors],
      plans: [],
      packets,
      horizonWeeks: 4,
    });
    const ceiling = report.absorptionCeiling;
    expect(ceiling.reviewHoursPerWeekAvailable).toBeCloseTo(9.6, 2);
    expect(ceiling.reviewHoursPerWeekRequiredAtFullAi).toBeCloseTo(30, 2);
    expect(ceiling.maxAiThroughputMultiplier).toBeCloseTo(0.32, 2);
    expect(ceiling.bindingConstraint).toBe("reviewer_capacity");
    expect(ceiling.notes.join(" ")).toContain(
      "Review capacity supports 32% of the proposed AI output",
    );
    expect(ceiling.notes.join(" ")).toContain("demand exceeds capacity by 20.4 h/wk");
    expect(ceiling.notes.join(" ")).toContain("remain schedulable");
    expect(
      report.bottlenecks.some(
        (b) =>
          b.kind === "reviewer_capacity" &&
          b.message.includes("extending timelines rather than blocking them"),
      ),
    ).toBe(true);
  });

  it("reports work volume as the binder when review capacity exceeds full-AI demand", () => {
    const report = computeCapacityReport({
      profiles: [seniors],
      plans: [],
      packets: [packet("A")], // 60h * 0.5 * 0.1 / 12wk = 0.25 h/wk needed vs 9.6 available
      horizonWeeks: 12,
    });
    const ceiling = report.absorptionCeiling;
    expect(ceiling.maxAiThroughputMultiplier).toBeGreaterThan(1);
    expect(ceiling.bindingConstraint).toBe("ai_suitable_work_volume");
  });

  it("scales the required review load with explicit reviewIntensity", () => {
    const base = computeCapacityReport({
      profiles: [seniors],
      plans: [],
      packets: [packet("A")],
      horizonWeeks: 12,
    });
    const intense = computeCapacityReport({
      profiles: [seniors],
      plans: [],
      packets: [packet("A", { reviewIntensity: 1 })],
      horizonWeeks: 12,
    });
    expect(intense.absorptionCeiling.reviewHoursPerWeekRequiredAtFullAi).toBeCloseTo(
      base.absorptionCeiling.reviewHoursPerWeekRequiredAtFullAi * 2,
      2,
    );
  });
});
