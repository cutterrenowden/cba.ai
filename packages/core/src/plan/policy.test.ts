import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { evaluatePlanPolicy, type PlanFacts, type PolicyContext } from "./policy";
import type { ExecutionPlanInput, WorkPacket } from "./types";

const engineer: ResourceProfile = {
  label: "Engineers", type: "engineer", level: "mid", headcount: 3,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 }, skills: [],
};

const interns: ResourceProfile = {
  label: "Interns", type: "intern", level: "junior", headcount: 3,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 1,
  hourlyCostUsd: { optimistic: 20, expected: 25, pessimistic: 35 }, skills: [],
};

const aiAgents: ResourceProfile = {
  label: "Agents", type: "ai_agent", level: "na", headcount: 4,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 4, skills: [],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: [], reliability: 0.9 },
};

function packet(id: string, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id, taskRefs: [id], category: "backend",
    effortHours: { optimistic: 20, expected: 40, pessimistic: 80 },
    aiSuitability: 0.5, requiredSkills: [], securitySensitivity: "low",
    dependencies: [], ...overrides,
  };
}

const baseFacts: PlanFacts = {
  costTotal: { optimistic: 5000, expected: 8000, pessimistic: 14000 },
  durationWeeks: { optimistic: 2, expected: 4, pessimistic: 8 },
  reviewHoursPerWeekRequired: 4,
};

const baseContext: PolicyContext = {
  riskTolerance: "medium",
  allowAiOnSecuritySensitive: false,
  budgetUsd: null,
  deadlineWeeks: null,
  mentorHoursPerWeekAvailable: 8,
  reviewerHoursPerWeekAvailable: 15,
  maxSupportedInterns: 2,
  prohibitedDataDetected: false,
};

function engineerPlan(): ExecutionPlanInput {
  return {
    id: "p", templateId: "engineer_only", label: "Engineer only",
    resources: [{ ref: "eng", profile: engineer, quantity: 2 }],
    packets: [packet("P1")],
    assignments: [{ packetId: "P1", resourceRef: "eng", share: 1, executionMode: "human" }],
    reviewChains: {}, mentorships: [], scopePct: 1,
  };
}

describe("evaluatePlanPolicy", () => {
  it("allows a compliant plan but still requires review for human staffing", () => {
    const result = evaluatePlanPolicy(engineerPlan(), baseFacts, baseContext);
    expect(result.allowed).toBe(true);
    expect(result.rejections).toEqual([]);
    expect(result.requiresHumanReview).toBe(true);
    expect(result.reviewReasons.join(" ")).toContain("human-controlled");
  });

  it("rejects AI implementation on security-sensitive packets under default policy", () => {
    const plan = engineerPlan();
    plan.resources.push({ ref: "ai", profile: aiAgents, quantity: 2 });
    plan.packets = [packet("SEC", { securitySensitivity: "high" })];
    plan.assignments = [{ packetId: "SEC", resourceRef: "ai", share: 1, executionMode: "ai_generation" }];
    const result = evaluatePlanPolicy(plan, baseFacts, baseContext);
    expect(result.allowed).toBe(false);
    expect(result.rejections[0].code).toBe("AI_ON_SECURITY_SENSITIVE");
    expect(result.rejections[0].bindingConstraint).toContain("AI usage policy");
  });

  it("permits AI on sensitive packets when the company opted in", () => {
    const plan = engineerPlan();
    plan.resources.push({ ref: "ai", profile: aiAgents, quantity: 2 });
    plan.packets = [packet("SEC", { securitySensitivity: "high" })];
    plan.assignments = [{ packetId: "SEC", resourceRef: "ai", share: 1, executionMode: "ai_generation" }];
    const result = evaluatePlanPolicy(plan, baseFacts, {
      ...baseContext,
      allowAiOnSecuritySensitive: true,
    });
    expect(result.allowed).toBe(true);
    expect(result.reviewReasons.join(" ")).toContain("explicit human approval");
  });

  it("rejects interns on high blast radius and security-sensitive packets", () => {
    const plan = engineerPlan();
    plan.resources.push(
      { ref: "interns", profile: interns, quantity: 1 },
      { ref: "mentor", profile: engineer, quantity: 1 },
    );
    plan.packets = [packet("RISKY", { blastRadius: "high", securitySensitivity: "medium" })];
    plan.assignments = [{ packetId: "RISKY", resourceRef: "interns", share: 1, executionMode: "human" }];
    plan.mentorships = [{ menteeRef: "interns", mentorRef: "mentor", hoursPerWeek: 4 }];
    const result = evaluatePlanPolicy(plan, baseFacts, baseContext);
    expect(result.allowed).toBe(false);
    const codes = result.rejections.map((r) => r.code);
    expect(codes).toContain("INTERN_ON_HIGH_BLAST_RADIUS");
    expect(codes).toContain("INTERN_ON_SECURITY_SENSITIVE");
  });

  it("rejects too many interns and mentor over-commitment", () => {
    const plan = engineerPlan();
    plan.resources.push(
      { ref: "interns", profile: interns, quantity: 3 },
      { ref: "mentor", profile: engineer, quantity: 1 },
    );
    plan.assignments = [
      { packetId: "P1", resourceRef: "interns", share: 1, executionMode: "human" },
    ];
    plan.mentorships = [{ menteeRef: "interns", mentorRef: "mentor", hoursPerWeek: 12 }];
    const result = evaluatePlanPolicy(plan, baseFacts, baseContext);
    const codes = result.rejections.map((r) => r.code);
    expect(codes).toContain("TOO_MANY_INTERNS");
    expect(codes).toContain("MENTOR_CAPACITY_EXCEEDED");
  });

  it("rejects budget and deadline violations naming the binding constraint", () => {
    const result = evaluatePlanPolicy(engineerPlan(), baseFacts, {
      ...baseContext,
      budgetUsd: 5000,
      deadlineWeeks: 3,
    });
    const byCode = new Map(result.rejections.map((r) => [r.code, r]));
    expect(byCode.get("BUDGET_EXCEEDED")?.bindingConstraint).toBe("budget");
    expect(byCode.get("DEADLINE_EXCEEDED")?.bindingConstraint).toBe("deadline");
  });

  it("does NOT reject a plan whose review demand exceeds capacity — the schedule stretches instead", () => {
    // The product's stated model, and the one the timeline implements:
    // "plans held back by review capacity stretch to fit it". Rejecting on
    // demand > capacity removed every plan at a low declared capacity while
    // deadline and budget headroom sat unused (evaluator panel: VP,
    // planning-engine reviewer, designer).
    const result = evaluatePlanPolicy(
      engineerPlan(),
      { ...baseFacts, reviewHoursPerWeekRequired: 30 },
      baseContext,
    );
    expect(result.rejections.map((r) => r.code)).not.toContain("REVIEWER_CAPACITY_EXCEEDED");
    expect(result.hardBlocked).toBe(false);
  });

  it("rejects only when review capacity is zero — a schedule cannot stretch to fit nothing", () => {
    const result = evaluatePlanPolicy(
      engineerPlan(),
      { ...baseFacts, reviewHoursPerWeekRequired: 2 },
      { ...baseContext, reviewerHoursPerWeekAvailable: 0 },
    );
    const rejection = result.rejections.find((r) => r.code === "REVIEWER_CAPACITY_EXCEEDED");
    expect(rejection?.kind).toBe("hard");
    expect(rejection?.bindingConstraint).toBe("reviewer hours per week");
  });

  it("skips the reviewer gate entirely when capacity was never declared", () => {
    const result = evaluatePlanPolicy(
      engineerPlan(),
      { ...baseFacts, reviewHoursPerWeekRequired: 2 },
      { ...baseContext, reviewerHoursPerWeekAvailable: 0, reviewCapacityDeclared: false },
    );
    expect(result.rejections.map((r) => r.code)).not.toContain("REVIEWER_CAPACITY_EXCEEDED");
  });

  it("does not reject a plan with no review work even at zero review capacity", () => {
    const result = evaluatePlanPolicy(
      engineerPlan(),
      { ...baseFacts, reviewHoursPerWeekRequired: 0 },
      { ...baseContext, reviewerHoursPerWeekAvailable: 0 },
    );
    expect(result.rejections.map((r) => r.code)).not.toContain("REVIEWER_CAPACITY_EXCEEDED");
  });

  it("blocks on prohibited data", () => {
    const result = evaluatePlanPolicy(engineerPlan(), baseFacts, {
      ...baseContext,
      prohibitedDataDetected: true,
    });
    expect(result.allowed).toBe(false);
    expect(result.rejections[0].code).toBe("PROHIBITED_DATA");
  });
});
