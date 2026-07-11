import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import type { PolicyContext } from "./policy.js";
import type { ScenarioInputs } from "./scenario.js";
import {
  applyMultiplier,
  DEFAULT_PLAN_SENSITIVITY_VARIABLES,
  runPlanSensitivity,
} from "./sensitivity.js";
import type { WorkPacket } from "./types.js";

const seniors: ResourceProfile = {
  label: "Senior engineers", type: "engineer", level: "senior", headcount: 2,
  availabilityPct: 0.8, allocationPct: 0.5, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: [], mentorHoursPerWeek: 4, reviewHoursPerWeek: 6,
};

const mids: ResourceProfile = {
  label: "Mid engineers", type: "engineer", level: "mid", headcount: 3,
  availabilityPct: 0.85, allocationPct: 0.4, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 },
  skills: [], reviewHoursPerWeek: 3,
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

const inputs: ScenarioInputs = {
  packets: [packet("P1"), packet("P2", { aiSuitability: 0.8 })],
  profiles: [seniors, mids, aiAgents],
  aiPricing: { inputPer1M: 3, outputPer1M: 15 },
  policy,
};

describe("applyMultiplier", () => {
  it("scales labor rates without mutating the original inputs", () => {
    const scaled = applyMultiplier(inputs, "labor_rates", 2);
    expect(scaled.profiles[0].hourlyCostUsd?.expected).toBe(220);
    expect(inputs.profiles[0].hourlyCostUsd?.expected).toBe(110);
  });

  it("clamps ai_suitability into [0,1]", () => {
    const scaled = applyMultiplier(inputs, "ai_suitability", 2);
    expect(Math.max(...scaled.packets.map((p) => p.aiSuitability))).toBeLessThanOrEqual(1);
  });

  it("widens uncertainty around the expected value without moving it", () => {
    const widened = applyMultiplier(inputs, "uncertainty_spread", 2);
    const original = inputs.packets[0].effortHours;
    const spread = widened.packets[0].effortHours;
    expect(spread.expected).toBe(original.expected);
    expect(spread.pessimistic - spread.expected).toBe(2 * (original.pessimistic - original.expected));
    expect(spread.optimistic).toBeLessThanOrEqual(original.optimistic);
  });

  it("scales ai model pricing and reviewer/mentor capacity", () => {
    expect(applyMultiplier(inputs, "ai_model_price", 3).aiPricing?.inputPer1M).toBe(9);
    expect(applyMultiplier(inputs, "reviewer_capacity", 0.5).policy.reviewerHoursPerWeekAvailable).toBeCloseTo(8.625);
    expect(applyMultiplier(inputs, "mentor_capacity", 0.5).policy.mentorHoursPerWeekAvailable).toBe(3.2);
  });
});

describe("runPlanSensitivity", () => {
  it("returns a driver per variable, sorted by impact", () => {
    const drivers = runPlanSensitivity(inputs);
    expect(drivers).toHaveLength(DEFAULT_PLAN_SENSITIVITY_VARIABLES.length);
    for (let i = 1; i < drivers.length; i++) {
      const prev = drivers[i - 1].maxCostImpactPct + drivers[i - 1].maxDurationImpactPct;
      const curr = drivers[i].maxCostImpactPct + drivers[i].maxDurationImpactPct;
      expect(prev).toBeGreaterThanOrEqual(curr);
    }
  });

  it("effort estimates move cost materially; every driver reports impact fields", () => {
    const drivers = runPlanSensitivity(inputs, ["effort_estimates", "ai_model_price"]);
    const effort = drivers.find((d) => d.variable === "effort_estimates");
    expect(effort!.maxCostImpactPct).toBeGreaterThan(0.2);
    for (const driver of drivers) {
      expect(driver.description.length).toBeGreaterThan(0);
      expect(driver.maxCostImpactPct).toBeGreaterThanOrEqual(0);
      expect(driver.maxDurationImpactPct).toBeGreaterThanOrEqual(0);
    }
  });

  it("is deterministic", () => {
    const a = JSON.stringify(runPlanSensitivity(inputs, ["labor_rates", "ai_suitability"]));
    const b = JSON.stringify(runPlanSensitivity(inputs, ["labor_rates", "ai_suitability"]));
    expect(a).toBe(b);
  });
});
