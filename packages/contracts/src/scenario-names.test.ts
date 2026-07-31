import { describe, expect, it } from "vitest";

import {
  parseScenarioId,
  scenarioDisplayName,
  scenarioFamilyName,
} from "./scenario-names";

describe("parseScenarioId", () => {
  it("splits a plan id into template and scope", () => {
    expect(parseScenarioId("balanced_hybrid@0.7")).toEqual({
      templateId: "balanced_hybrid",
      scopePct: 0.7,
    });
  });

  it("returns null scope for bare template ids", () => {
    expect(parseScenarioId("ai_heavy")).toEqual({ templateId: "ai_heavy", scopePct: null });
  });

  it("treats an unparseable scope suffix as part of the id", () => {
    expect(parseScenarioId("weird@name")).toEqual({ templateId: "weird@name", scopePct: null });
  });
});

describe("scenarioFamilyName", () => {
  it("maps every engine template to its marketing-aligned family name", () => {
    expect(scenarioFamilyName("engineer_only")).toBe("Engineer-led");
    expect(scenarioFamilyName("ai_heavy")).toBe("AI-heavy");
    expect(scenarioFamilyName("balanced_hybrid")).toBe("Balanced hybrid");
    expect(scenarioFamilyName("intern_friendly")).toBe("Intern pod");
    expect(scenarioFamilyName("contractor_boost")).toBe("Contractor boost");
  });

  it("accepts full plan ids", () => {
    expect(scenarioFamilyName("ai_heavy@0.7")).toBe("AI-heavy");
  });

  it("humanizes unknown template ids instead of leaking snake_case", () => {
    expect(scenarioFamilyName("future_mix")).toBe("Future mix");
    expect(scenarioFamilyName("future_mix")).not.toMatch(/[a-z]+_[a-z]+/);
  });
});

describe("scenarioDisplayName", () => {
  it("appends a scope qualifier for reduced-scope plans", () => {
    expect(scenarioDisplayName("balanced_hybrid@0.7")).toBe("Balanced hybrid — 70% scope");
  });

  it("shows the bare family name at full scope", () => {
    expect(scenarioDisplayName("balanced_hybrid@1")).toBe("Balanced hybrid");
    expect(scenarioDisplayName("balanced_hybrid")).toBe("Balanced hybrid");
  });
});
