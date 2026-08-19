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

  it("no_viable_plan (impossible targets) yields DISCLOSED near-feasible candidates, not a dead end", () => {
    // plan-engine-v2: budget/deadline are targets. The old behavior —
    // empty candidates + "No policy-valid plan" — was rescue root cause
    // RC1 (a business tradeoff rendered as failure).
    const devCase = devCases().find((c) => c.name === "no_viable_plan")!;
    const set = generateScenarios(devCase.inputs);
    expect(set.candidates.length).toBeGreaterThan(0);
    expect(set.feasibility).toBe("near_feasible");
    expect(set.recommendationBasis).toBe("over_targets");
    expect(set.recommendedPlanId).not.toBeNull();
    for (const candidate of set.candidates) {
      expect(candidate.policy.withinTargets).toBe(false);
      expect(candidate.policy.targetOverages.length).toBeGreaterThan(0);
    }
    expect(set.warnings.join(" ")).toMatch(/exceeds at least one submitted target/);
  });

  it("hard-constraint elimination is the ONLY zero-candidate path with plans evaluated", () => {
    // Prohibited data hard-blocks every template: feasibility "none" with
    // the rejected set retained for the blocked-plans explanation.
    const devCase = devCases().find((c) => c.name === "no_viable_plan")!;
    const set = generateScenarios({
      ...devCase.inputs,
      policy: { ...devCase.inputs.policy, prohibitedDataDetected: true },
    });
    expect(set.candidates).toHaveLength(0);
    expect(set.feasibility).toBe("none");
    expect(set.rejected.length).toBeGreaterThan(0);
    expect(set.recommendedPlanId).toBeNull();
    expect(set.warnings.join(" ")).toMatch(/hard constraints/);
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
