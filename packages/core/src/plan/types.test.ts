import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { ValidationError } from "../validation.js";
import { T } from "./triplet.js";
import {
  findPacketCycles,
  validateExecutionPlan,
  type ExecutionPlanInput,
  type WorkPacket,
} from "./types.js";

const engineerProfile: ResourceProfile = {
  label: "Mid engineers",
  type: "engineer",
  level: "mid",
  headcount: 3,
  availabilityPct: 0.8,
  allocationPct: 0.2,
  maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 },
  skills: ["typescript"],
};

const aiProfile: ResourceProfile = {
  label: "Coding agents",
  type: "ai_agent",
  level: "na",
  headcount: 4,
  availabilityPct: 1,
  allocationPct: 0,
  maxConcurrency: 4,
  skills: ["code generation"],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: ["coding"], reliability: 0.9 },
};

const internProfile: ResourceProfile = {
  label: "Interns",
  type: "intern",
  level: "junior",
  headcount: 2,
  availabilityPct: 1,
  allocationPct: 0,
  maxConcurrency: 1,
  hourlyCostUsd: { optimistic: 20, expected: 25, pessimistic: 35 },
  skills: [],
};

const mentorProfile: ResourceProfile = {
  label: "Senior mentors",
  type: "engineer",
  level: "senior",
  headcount: 1,
  availabilityPct: 0.8,
  allocationPct: 0.5,
  maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: [],
  mentorHoursPerWeek: 4,
};

function packet(id: string, deps: string[] = []): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "backend",
    effortHours: { optimistic: 20, expected: 30, pessimistic: 50 },
    aiSuitability: 0.5,
    requiredSkills: [],
    securitySensitivity: "low",
    dependencies: deps,
  };
}

function basePlan(): ExecutionPlanInput {
  return {
    id: "plan-1",
    templateId: "engineer_only",
    label: "Engineer only",
    resources: [{ ref: "eng", profile: engineerProfile, quantity: 2 }],
    packets: [packet("P1"), packet("P2", ["P1"])],
    assignments: [
      { packetId: "P1", resourceRef: "eng", share: 1, executionMode: "human" },
      { packetId: "P2", resourceRef: "eng", share: 1, executionMode: "human" },
    ],
    reviewChains: {},
    mentorships: [],
    scopePct: 1,
  };
}

describe("triplet ops", () => {
  it("keeps ordering through add/scale/mul", () => {
    const a = { optimistic: 1, expected: 2, pessimistic: 4 };
    const b = { optimistic: 3, expected: 5, pessimistic: 9 };
    expect(T.isValid(T.add(a, b))).toBe(true);
    expect(T.isValid(T.scale(a, 2.5))).toBe(true);
    expect(T.isValid(T.mul(a, b))).toBe(true);
    expect(T.sum([a, b]).expected).toBe(7);
  });

  it("widens point estimates symmetrically in ratio", () => {
    const t = T.fromNumber(100, 1.5);
    expect(t.expected).toBe(100);
    expect(t.pessimistic).toBe(150);
    expect(T.isValid(t)).toBe(true);
  });
});

describe("validateExecutionPlan", () => {
  it("accepts a structurally valid plan", () => {
    expect(() => validateExecutionPlan(basePlan())).not.toThrow();
  });

  it("rejects shares that do not sum to 1", () => {
    const plan = basePlan();
    plan.assignments[0].share = 0.6;
    expect(() => validateExecutionPlan(plan)).toThrow(ValidationError);
  });

  it("rejects ai_generation assignments on human resources", () => {
    const plan = basePlan();
    plan.assignments[0].executionMode = "ai_generation";
    expect(() => validateExecutionPlan(plan)).toThrow(/non-AI resource/);
  });

  it("rejects human assignments on AI resources", () => {
    const plan = basePlan();
    plan.resources.push({ ref: "ai", profile: aiProfile, quantity: 2 });
    plan.assignments[0] = { packetId: "P1", resourceRef: "ai", share: 1, executionMode: "human" };
    expect(() => validateExecutionPlan(plan)).toThrow(/AI resource/);
  });

  it("rejects dependency cycles", () => {
    const plan = basePlan();
    plan.packets = [packet("P1", ["P2"]), packet("P2", ["P1"])];
    expect(() => validateExecutionPlan(plan)).toThrow(/cycle/i);
  });

  it("rejects quantity above headcount", () => {
    const plan = basePlan();
    plan.resources[0].quantity = 5;
    expect(() => validateExecutionPlan(plan)).toThrow(/heads/);
  });

  it("requires a mentor for interns with assignments", () => {
    const plan = basePlan();
    plan.resources.push({ ref: "interns", profile: internProfile, quantity: 1 });
    plan.assignments = [
      { packetId: "P1", resourceRef: "interns", share: 1, executionMode: "human" },
      { packetId: "P2", resourceRef: "eng", share: 1, executionMode: "human" },
    ];
    expect(() => validateExecutionPlan(plan)).toThrow(/no mentor/);

    plan.resources.push({ ref: "mentor", profile: mentorProfile, quantity: 1 });
    plan.mentorships = [{ menteeRef: "interns", mentorRef: "mentor", hoursPerWeek: 4 }];
    expect(() => validateExecutionPlan(plan)).not.toThrow();
  });

  it("rejects unknown refs in review chains and mentorships", () => {
    const plan = basePlan();
    plan.reviewChains = {
      P1: [{ resourceRef: "ghost", hours: { optimistic: 1, expected: 2, pessimistic: 3 }, kind: "code_review" }],
    };
    expect(() => validateExecutionPlan(plan)).toThrow(/unknown resource ghost/);
  });
});

describe("findPacketCycles", () => {
  it("finds no cycles in a DAG and reports real cycles", () => {
    expect(findPacketCycles([packet("A"), packet("B", ["A"])])).toEqual([]);
    const cycles = findPacketCycles([packet("A", ["B"]), packet("B", ["A"])]);
    expect(cycles.length).toBeGreaterThan(0);
  });
});
