/**
 * AI tooling availability is a REVERSIBLE input.
 *
 * It used to be expressed by deleting the ai_agent resource profiles from
 * the analysis's stored inputs (packages/api applyOverrides), and because
 * every recompute starts from its parent's stored inputs, that deletion was
 * permanent: a later version setting AI tooling back to Available had
 * nothing to restore. On the rendered app, v3 said "changed in this
 * version: AI tooling available" over "RECOMMENDED PLAN — ENGINEER-LED /
 * AI's role: none — implementation in this plan is all-human / the 2 plans
 * compared" (evaluator P0).
 *
 * These pin the engine half: the profiles survive, the flag decides, and it
 * decides the same way every time it is flipped.
 */
import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { evaluatePlanPolicy, type PolicyContext } from "./policy";
import { generateScenarios, type ScenarioInputs } from "./scenario";
import type { WorkPacket } from "./types";

const seniors: ResourceProfile = {
  label: "Senior engineers", type: "engineer", level: "senior", headcount: 2,
  availabilityPct: 0.8, allocationPct: 0.5, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: ["typescript"], mentorHoursPerWeek: 4, reviewHoursPerWeek: 6,
};

const mids: ResourceProfile = {
  label: "Mid engineers", type: "engineer", level: "mid", headcount: 3,
  availabilityPct: 0.85, allocationPct: 0.4, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 },
  skills: ["typescript"], reviewHoursPerWeek: 3,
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
    aiSuitability: 0.8, requiredSkills: [], securitySensitivity: "low",
    dependencies: [], ...overrides,
  };
}

const basePolicy: PolicyContext = {
  riskTolerance: "medium",
  allowAiOnSecuritySensitive: false,
  budgetUsd: null,
  deadlineWeeks: null,
  mentorHoursPerWeekAvailable: 6.4,
  reviewerHoursPerWeekAvailable: 17.25,
  maxSupportedInterns: 1,
  prohibitedDataDetected: false,
};

function inputs(policyOverrides: Partial<PolicyContext> = {}): ScenarioInputs {
  return {
    packets: [packet("P1"), packet("P2"), packet("P3", { dependencies: ["P1"] })],
    profiles: [seniors, mids, aiAgents],
    aiPricing: { inputPer1M: 3, outputPer1M: 15 },
    policy: { ...basePolicy, ...policyOverrides },
  };
}

const aiTemplates = (set: ReturnType<typeof generateScenarios>) =>
  new Set(
    [...set.candidates, ...set.rejected]
      .map((e) => e.plan.templateId)
      .filter((id) => id === "ai_heavy" || id === "balanced_hybrid"),
  );

describe("AI tooling availability", () => {
  it("generates AI-assisted plans when nothing says otherwise (undefined = historical behavior)", () => {
    const set = generateScenarios(inputs());
    expect(aiTemplates(set)).toEqual(new Set(["ai_heavy", "balanced_hybrid"]));
    expect(set.warnings.join(" ")).not.toContain("AI tooling is set to");
  });

  it("excludes every AI plan when availability is false, and says so", () => {
    const set = generateScenarios(inputs({ aiToolingAvailable: false }));
    expect(aiTemplates(set)).toEqual(new Set());
    for (const candidate of set.candidates) {
      expect(candidate.plan.resources.some((r) => r.profile.type === "ai_agent")).toBe(false);
      expect(candidate.plan.assignments.some((a) => a.executionMode === "ai_generation")).toBe(false);
    }
    expect(set.warnings.join(" ")).toContain(
      "AI tooling is set to unavailable for this analysis",
    );
  });

  it("is REVERSIBLE: the identical profile list flips back to AI-assisted plans", () => {
    // The P0 in one assertion — the same profiles, the flag alone deciding,
    // and the third state reproducing the first exactly.
    const available = generateScenarios(inputs({ aiToolingAvailable: true }));
    const unavailable = generateScenarios(inputs({ aiToolingAvailable: false }));
    const reEnabled = generateScenarios(inputs({ aiToolingAvailable: true }));

    expect(aiTemplates(unavailable)).toEqual(new Set());
    expect(aiTemplates(reEnabled)).toEqual(new Set(["ai_heavy", "balanced_hybrid"]));
    expect(reEnabled.candidates.map((e) => e.plan.id)).toEqual(
      available.candidates.map((e) => e.plan.id),
    );
    expect(reEnabled.recommendedPlanId).toBe(available.recommendedPlanId);
  });

  it("never deletes the profiles it withholds — turning AI off leaves them to turn back on", () => {
    const withAiOff = inputs({ aiToolingAvailable: false });
    generateScenarios(withAiOff);
    expect(withAiOff.profiles.some((p) => p.type === "ai_agent")).toBe(true);
    expect(withAiOff.aiPricing).not.toBeNull();
  });

  it("compares human-only, hybrid and AI-heavy under the same rules when available", () => {
    const set = generateScenarios(inputs({ aiToolingAvailable: true }));
    const templates = new Set(set.candidates.map((e) => e.plan.templateId));
    expect(templates).toContain("engineer_only");
    expect(templates).toContain("balanced_hybrid");
    expect(templates).toContain("ai_heavy");
    // One comparison pool: every candidate is eligible for the superlatives
    // and for the balanced pick, whatever its execution mode.
    expect(set.recommendedPlanId).not.toBeNull();
    expect(set.named.cheapest).toBeDefined();
  });

  it("discloses the dead end when AI is switched on with no agent profile to staff", () => {
    const set = generateScenarios({
      ...inputs({ aiToolingAvailable: true }),
      profiles: [seniors, mids],
    });
    expect(aiTemplates(set)).toEqual(new Set());
    expect(set.warnings.join(" ")).toContain(
      "no AI agent resource profile is configured",
    );
  });

  it("the policy gate is the safety net: an AI-staffed plan is hard-rejected when AI is off", () => {
    const withAi = generateScenarios(inputs({ aiToolingAvailable: true }));
    const aiPlan = withAi.candidates.find((e) => e.plan.templateId === "ai_heavy");
    expect(aiPlan).toBeDefined();

    const verdict = evaluatePlanPolicy(
      aiPlan!.plan,
      { costTotal: aiPlan!.cost.total, durationWeeks: aiPlan!.timeline.durationWeeks, reviewHoursPerWeekRequired: 1 },
      { ...basePolicy, aiToolingAvailable: false },
    );
    expect(verdict.hardBlocked).toBe(true);
    expect(verdict.rejections.map((r) => r.code)).toContain("AI_TOOLING_UNAVAILABLE");
  });
});
