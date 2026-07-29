import { describe, expect, it } from "vitest";
import {
  SAMPLE_ABSORPTION,
  SAMPLE_SCENARIOS,
  SAMPLE_SENSITIVITY,
} from "./sample-analysis";

/**
 * The sample data is static by design (see the module header). These tests
 * guard its internal consistency so marketing copy edits cannot silently
 * produce an incoherent walkthrough.
 */
describe("sample scenarios", () => {
  it("has exactly one recommended scenario", () => {
    const recommended = SAMPLE_SCENARIOS.filter(
      (s) => s.status === "recommended",
    );
    expect(recommended).toHaveLength(1);
  });

  it("gives every rejected scenario a structured code and reason", () => {
    for (const scenario of SAMPLE_SCENARIOS) {
      if (scenario.status === "rejected") {
        expect(scenario.rejectionCode).toBeTruthy();
        expect(scenario.rejectionReason).toBeTruthy();
      } else {
        expect(scenario.rejectionCode).toBeUndefined();
      }
    }
  });

  it("keeps every O/E/P triplet ordered", () => {
    for (const scenario of SAMPLE_SCENARIOS) {
      for (const triplet of [scenario.costUsd, scenario.durationWeeks]) {
        expect(triplet.optimistic).toBeLessThanOrEqual(triplet.expected);
        expect(triplet.expected).toBeLessThanOrEqual(triplet.pessimistic);
      }
    }
  });

  it("names a binding constraint and composition for every scenario", () => {
    for (const scenario of SAMPLE_SCENARIOS) {
      expect(scenario.bindingConstraint).toBeTruthy();
      expect(scenario.composition.length).toBeGreaterThan(0);
    }
  });

  it("keeps the absorption story arithmetically coherent", () => {
    expect(
      SAMPLE_ABSORPTION.reviewHoursPerWeekRequiredByAiHeavy,
    ).toBeGreaterThan(SAMPLE_ABSORPTION.reviewHoursPerWeekAvailable);
    expect(SAMPLE_ABSORPTION.utilizationAtRecommendedPlan).toBeLessThanOrEqual(1);
  });

  it("describes each sensitivity flip completely", () => {
    expect(SAMPLE_SENSITIVITY.length).toBeGreaterThan(0);
    for (const flip of SAMPLE_SENSITIVITY) {
      expect(flip.assumption).toBeTruthy();
      expect(flip.currentValue).toBeTruthy();
      expect(flip.flipsAt).toBeTruthy();
      expect(flip.flipsTo).toBeTruthy();
    }
  });
});
