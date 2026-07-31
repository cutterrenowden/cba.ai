/**
 * Structural + mathematical invariants over the dev cases and the seeded
 * property corpus. Every check re-derives the claim from raw outputs (see
 * support/checks.ts). A failure prints the case name / seed.
 */
import { describe, expect, it } from "vitest";
import { generateScenarios } from "@cba/core";

import { devCases } from "./datasets/dev-cases";
import { generateScenarioInputs, PROPERTY_CORPUS_SEEDS } from "./generators";
import { checkScenarioSet, formatFailures } from "./support/checks";

describe("engine invariants — dev cases", () => {
  for (const devCase of devCases()) {
    it(`${devCase.name} (${devCase.covers})`, () => {
      const set = generateScenarios(devCase.inputs);
      const failures = checkScenarioSet(devCase.inputs, set);
      expect(formatFailures(failures)).toBe("");
    });
  }

  it("no_viable_plan actually produces zero candidates and keeps the rejected set", () => {
    const devCase = devCases().find((c) => c.name === "no_viable_plan")!;
    const set = generateScenarios(devCase.inputs);
    expect(set.candidates).toHaveLength(0);
    expect(set.rejected.length).toBeGreaterThan(0);
    expect(set.recommendedPlanId).toBeNull();
    expect(set.warnings.join(" ")).toMatch(/No policy-valid plan/);
  });

  it("empty_backlog returns the explicit empty-set warning", () => {
    const devCase = devCases().find((c) => c.name === "empty_backlog")!;
    const set = generateScenarios(devCase.inputs);
    expect(set.candidates).toHaveLength(0);
    expect(set.warnings).toContain("No work packets to plan.");
  });

  it("no_ai_org generates no AI templates at all (inapplicable, not rejected)", () => {
    const devCase = devCases().find((c) => c.name === "no_ai_org")!;
    const set = generateScenarios(devCase.inputs);
    const all = [...set.candidates, ...set.rejected];
    expect(all.length).toBeGreaterThan(0);
    expect(all.some((e) => e.plan.templateId === "ai_heavy" || e.plan.templateId === "balanced_hybrid")).toBe(false);
  });
});

describe("engine invariants — property corpus (seeded)", () => {
  for (const seed of PROPERTY_CORPUS_SEEDS) {
    it(`seed ${seed}`, () => {
      const inputs = generateScenarioInputs(seed);
      const set = generateScenarios(inputs);
      const failures = checkScenarioSet(inputs, set);
      expect(formatFailures(failures)).toBe("");
    });
  }
});
