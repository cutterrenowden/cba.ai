import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import type { PolicyContext } from "./policy";
import { confidenceScore, generateScenarios, riskScore, type ScenarioInputs } from "./scenario";
import type { WorkPacket } from "./types";

const seniors: ResourceProfile = {
  label: "Senior engineers", type: "engineer", level: "senior", headcount: 2,
  availabilityPct: 0.8, allocationPct: 0.5, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: ["typescript", "architecture"], mentorHoursPerWeek: 4, reviewHoursPerWeek: 6,
};

const mids: ResourceProfile = {
  label: "Mid engineers", type: "engineer", level: "mid", headcount: 3,
  availabilityPct: 0.85, allocationPct: 0.4, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 },
  skills: ["typescript", "react"], reviewHoursPerWeek: 3,
};

const interns: ResourceProfile = {
  label: "Interns", type: "intern", level: "junior", headcount: 2,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 1,
  hourlyCostUsd: { optimistic: 20, expected: 25, pessimistic: 35 }, skills: [],
};

const aiAgents: ResourceProfile = {
  label: "Coding agents", type: "ai_agent", level: "na", headcount: 4,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 4, skills: [],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: ["coding"], reliability: 0.9 },
};

function packet(id: string, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id, taskRefs: [id], category: "backend",
    effortHours: { optimistic: 20, expected: 40, pessimistic: 70 },
    aiSuitability: 0.6, requiredSkills: [], securitySensitivity: "low",
    dependencies: [], ...overrides,
  };
}

const policy: PolicyContext = {
  riskTolerance: "medium",
  allowAiOnSecuritySensitive: false,
  budgetUsd: null,
  deadlineWeeks: null,
  mentorHoursPerWeekAvailable: 6.4,
  reviewerHoursPerWeekAvailable: 17.25,
  maxSupportedInterns: 1,
  prohibitedDataDetected: false,
};

function inputs(overrides: Partial<ScenarioInputs> = {}): ScenarioInputs {
  return {
    packets: [packet("P1"), packet("P2", { aiSuitability: 0.8 }), packet("P3", { aiSuitability: 0.1, dependencies: ["P1"] })],
    profiles: [seniors, mids, interns, aiAgents],
    aiPricing: { inputPer1M: 3, outputPer1M: 15 },
    policy,
    ...overrides,
  };
}

describe("generateScenarios", () => {
  it("produces multiple policy-valid candidates with named cards and a recommendation", () => {
    const set = generateScenarios(inputs());
    expect(set.candidates.length).toBeGreaterThanOrEqual(3);
    expect(set.recommendedPlanId).not.toBeNull();
    expect(set.named.cheapest).toBeDefined();
    expect(set.named.fastest).toBeDefined();
    expect(set.named.lowest_risk).toBeDefined();
    expect(set.named.balanced).toBe(set.recommendedPlanId);
    // Every candidate carries full cost breakdown and duration ranges.
    for (const candidate of set.candidates) {
      expect(candidate.cost.total.expected).toBeGreaterThan(0);
      expect(candidate.timeline.durationWeeks.pessimistic).toBeGreaterThanOrEqual(candidate.timeline.durationWeeks.optimistic);
      expect(candidate.confidence).toBeGreaterThan(0);
    }
  });

  it("keeps policy-rejected candidates with structured reasons", () => {
    // Security-sensitive packets make ai_heavy assignments policy-invalid.
    const set = generateScenarios(
      inputs({
        packets: [
          packet("SEC-1", { securitySensitivity: "high", aiSuitability: 0.9 }),
          packet("SEC-2", { securitySensitivity: "high", aiSuitability: 0.9 }),
        ],
      }),
    );
    const rejectedAiPlan = set.rejected.find((e) => e.plan.templateId === "ai_heavy");
    expect(rejectedAiPlan).toBeDefined();
    expect(rejectedAiPlan?.policy.rejections.map((r) => r.code)).toContain("AI_ON_SECURITY_SENSITIVE");
    // And valid candidates still exist (engineer-led).
    expect(set.candidates.some((e) => e.plan.templateId === "engineer_only")).toBe(true);
  });

  it("returns structured no-viable-plan output when every candidate is rejected", () => {
    const set = generateScenarios(
      inputs({
        policy: { ...policy, budgetUsd: 1, deadlineWeeks: 0.01 },
      }),
    );
    expect(set.candidates).toEqual([]);
    expect(set.recommendedPlanId).toBeNull();
    expect(set.rejected.length).toBeGreaterThan(0);
    expect(set.warnings.join(" ")).toContain("No policy-valid plan");
    for (const rejected of set.rejected) {
      expect(rejected.policy.rejections.length).toBeGreaterThan(0);
    }
  });

  it("marks the Pareto front and dominance relations consistently", () => {
    const set = generateScenarios(inputs());
    const front = set.candidates.filter((c) => c.paretoOptimal);
    expect(front.length).toBeGreaterThan(0);
    for (const candidate of set.candidates) {
      if (!candidate.paretoOptimal) {
        expect(candidate.dominatedBy.length).toBeGreaterThan(0);
        for (const dominatorId of candidate.dominatedBy) {
          expect(set.candidates.some((c) => c.plan.id === dominatorId)).toBe(true);
        }
      }
    }
  });

  it("includes scope-cut variants that DEFER named low-priority work", () => {
    // Add a small low-priority packet so the (1 - scope) effort budget has
    // something dependency-safe to defer; with three equal packets nothing
    // fits the 30% budget and no @0.7 variant is emitted (by design).
    const set = generateScenarios(
      inputs({
        packets: [
          packet("P1"),
          packet("P2", { aiSuitability: 0.8 }),
          packet("P3", { aiSuitability: 0.1, dependencies: ["P1"] }),
          packet("P4", {
            priority: "low",
            effortHours: { optimistic: 10, expected: 20, pessimistic: 35 },
          }),
        ],
      }),
    );
    const scoped = [...set.candidates, ...set.rejected].filter((c) => c.plan.scopePct === 0.7);
    expect(scoped.length).toBeGreaterThan(0);
    expect(scoped[0].plan.label).toContain("scope 70%");
    // The deferral is concrete and named: the low-priority packet is out,
    // and it is not among the planned packets.
    expect(scoped[0].plan.deferredPacketIds).toEqual(["P4"]);
    expect(scoped[0].plan.packets.map((p) => p.id)).not.toContain("P4");
  });

  it("emits no scope-cut variant when nothing can be deferred", () => {
    const set = generateScenarios(inputs());
    const scoped = [...set.candidates, ...set.rejected].filter((c) => c.plan.scopePct === 0.7);
    expect(scoped).toHaveLength(0);
  });

  it("is deterministic: identical inputs produce identical JSON", () => {
    const a = JSON.stringify(generateScenarios(inputs()));
    const b = JSON.stringify(generateScenarios(inputs()));
    expect(a).toBe(b);
  });

  it("intern-friendly template respects the suitability rubric", () => {
    const set = generateScenarios(
      inputs({
        packets: [
          packet("SAFE", { securitySensitivity: "low" }),
          packet("RISKY", { securitySensitivity: "high", aiSuitability: 0.2 }),
        ],
      }),
    );
    const internPlan = [...set.candidates, ...set.rejected].find((e) => e.plan.templateId === "intern_friendly");
    expect(internPlan).toBeDefined();
    const internAssignments = internPlan!.plan.assignments.filter((a) => a.resourceRef === "interns");
    expect(internAssignments.map((a) => a.packetId)).toEqual(["SAFE"]);
  });
});

describe("risk and confidence scores", () => {
  it("AI-heavy plans score riskier than engineer-only plans", () => {
    const set = generateScenarios(inputs());
    const ai = set.candidates.find((c) => c.plan.templateId === "ai_heavy");
    const eng = set.candidates.find((c) => c.plan.templateId === "engineer_only");
    expect(ai && eng).toBeTruthy();
    expect(ai!.risk).toBeGreaterThan(eng!.risk);
  });

  it("riskScore and confidenceScore stay within [0,1]", () => {
    const set = generateScenarios(inputs());
    for (const candidate of set.candidates) {
      expect(candidate.risk).toBeGreaterThanOrEqual(0);
      expect(candidate.risk).toBeLessThanOrEqual(1);
      expect(candidate.confidence).toBeGreaterThanOrEqual(0.2);
      expect(candidate.confidence).toBeLessThanOrEqual(0.95);
    }
    expect(riskScore(set.candidates[0].plan)).toBe(set.candidates[0].risk);
    expect(
      confidenceScore({ optimistic: 90, expected: 100, pessimistic: 115 }, { optimistic: 3.5, expected: 4, pessimistic: 5 }),
    ).toBeGreaterThan(confidenceScore({ optimistic: 20, expected: 100, pessimistic: 400 }, { optimistic: 1, expected: 4, pessimistic: 16 }));
  });
});
