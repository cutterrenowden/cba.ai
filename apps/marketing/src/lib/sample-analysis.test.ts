import { describe, expect, it } from "vitest";
import {
  SAMPLE_SCENARIOS,
  analyzeTask,
  runSampleAnalysis,
} from "./sample-analysis";

describe("runSampleAnalysis", () => {
  it("returns ranked public options with human-review flag", () => {
    const result = runSampleAnalysis({
      taskSignalIds: ["system-dependencies", "incident-risk"],
      taskCategory: "software_data",
      deadlineUrgency: "medium",
      complexityBand: "involved",
    });

    expect(result.requiresHumanReview).toBe(true);
    expect(result.rows.length).toBe(5);
    expect(result.rows.map((r) => r.optionType)).toEqual(
      expect.arrayContaining([
        "intern_only",
        "employee_only",
        "contractor_only",
        "ai_only",
        "hybrid_intern_ai",
      ]),
    );
    expect(result.rows[0]).toHaveProperty("expectedTotalCost");
    expect(result.rows[0]).toHaveProperty("expectedTimeHours");
    expect(result.rows[0]).toHaveProperty("riskScore");
    expect(result.rows[0]).not.toHaveProperty("roi");
    expect(result.rows[0]).not.toHaveProperty("expectedNetValue");
    expect(result.taskInsight.categoryLabel).toBe("Software & data");
    expect(result.taskInsight.complexityLabel).toBe("Involved");
    expect(result.taskInsight.signals.map((signal) => signal.id)).toEqual(
      expect.arrayContaining(["system-dependencies", "incident-risk"]),
    );
    expect(result.taskInsight.rationale).toContain(
      result.recommendedLabel ?? "",
    );
  });

  it("excludes low-quality AI when complexity is high", () => {
    const result = runSampleAnalysis({
      taskSignalIds: ["sensitive-judgment"],
      taskCategory: "software_data",
      deadlineUrgency: "high",
      complexityBand: "high_stakes",
    });

    const ai = result.rows.find((r) => r.optionType === "ai_only");
    expect(ai?.excluded).toBe(true);
  });

  it("falls back to category and complexity when no signals are selected", () => {
    const insight = analyzeTask({
      taskSignalIds: [],
      taskCategory: "marketing_content",
      deadlineUrgency: "low",
      complexityBand: "routine",
    });

    expect(insight.signals).toEqual([]);
    expect(insight.categoryLabel).toBe("Marketing & content");
    expect(insight.complexityLabel).toBe("Routine");
    expect(insight.primaryChallenge).toContain("positioning");
  });

  it("raises effective complexity from selected task signals", () => {
    const lowSignal = analyzeTask({
      taskSignalIds: [],
      taskCategory: "operations",
      deadlineUrgency: "low",
      complexityBand: "routine",
    });
    const highSignal = analyzeTask({
      taskSignalIds: [
        "system-dependencies",
        "incident-risk",
        "sensitive-judgment",
      ],
      taskCategory: "software_data",
      deadlineUrgency: "high",
      complexityBand: "routine",
    });

    expect(highSignal.effectiveComplexity).toBeGreaterThan(
      lowSignal.effectiveComplexity,
    );
    expect(highSignal.signals.length).toBeGreaterThan(1);
  });

  it("does not invent hiring language", () => {
    const result = runSampleAnalysis({
      taskSignalIds: [],
      taskCategory: "marketing_content",
      deadlineUrgency: "low",
      complexityBand: "routine",
    });
    const blob = JSON.stringify(result).toLowerCase();
    expect(blob).not.toContain("hire this candidate");
    expect(blob).not.toContain("rank applicants");
  });

  it("runs each preset scenario through the deterministic engine", () => {
    const results = SAMPLE_SCENARIOS.map((scenario) =>
      runSampleAnalysis(scenario.input),
    );
    const recommendedRoutes = new Set(
      results.map((result) => result.recommendedOption),
    );

    expect(results).toHaveLength(3);
    for (const result of results) {
      expect(result.recommendedOption).not.toBeNull();
      expect(result.recommendedLabel).not.toBeNull();
      expect(result.rows.length).toBe(5);
    }
    expect(recommendedRoutes.size).toBeGreaterThanOrEqual(2);
  });

  it("does not recommend a route that is slower and costlier than another eligible option", () => {
    for (const scenario of SAMPLE_SCENARIOS) {
      const result = runSampleAnalysis(scenario.input);
      const recommended = result.rows.find(
        (row) => row.optionType === result.recommendedOption,
      );
      expect(recommended).toBeDefined();
      expect(recommended?.excluded).toBe(false);

      const dominatedBy = result.rows.filter(
        (row) =>
          !row.excluded &&
          row.optionType !== recommended!.optionType &&
          row.expectedTotalCost < recommended!.expectedTotalCost &&
          row.expectedTimeHours < recommended!.expectedTimeHours,
      );

      expect(dominatedBy.map((row) => row.label)).toEqual([]);
    }
  });
});
