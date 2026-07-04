import { describe, expect, it } from "vitest";
import { runSampleAnalysis } from "./sample-analysis";

describe("runSampleAnalysis", () => {
  it("returns ranked public options with human-review flag", () => {
    const result = runSampleAnalysis({
      title: "Build internal KPI dashboard",
      taskType: "software_engineering",
      businessValue: 12_000,
      deadlineUrgency: "medium",
      complexity: 0.65,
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
    expect(result.disclaimer.toLowerCase()).toContain("illustration");
    expect(result.warnings.some((w) => /illustrative|sample/i.test(w))).toBe(
      true,
    );
  });

  it("excludes low-quality AI when complexity is high", () => {
    const result = runSampleAnalysis({
      title: "Complex regulated workflow",
      taskType: "software_engineering",
      businessValue: 20_000,
      deadlineUrgency: "high",
      complexity: 0.95,
    });

    const ai = result.rows.find((r) => r.optionType === "ai_only");
    expect(ai?.excluded).toBe(true);
  });

  it("does not invent hiring language", () => {
    const result = runSampleAnalysis({
      title: "Content draft",
      taskType: "marketing",
      businessValue: 4000,
      deadlineUrgency: "low",
      complexity: 0.4,
    });
    const blob = JSON.stringify(result).toLowerCase();
    expect(blob).not.toContain("hire this candidate");
    expect(blob).not.toContain("rank applicants");
  });
});
