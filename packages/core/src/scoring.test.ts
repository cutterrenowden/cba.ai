import { describe, expect, it } from "vitest";

import { computeOptionCost } from "./cost";
import { scoreOptions } from "./scoring";
import {
  DEFAULT_RATE_ASSUMPTIONS,
  type OptionEstimateInput,
} from "./types";

const base = {
  expectedQuality: 0.8,
  expectedTimeHours: 40,
  riskScore: 0.2,
  confidence: 0.7,
} as const;

describe("scoreOptions learning dimension (H6 regression)", () => {
  it("scores learning independently of strategic", () => {
    const estimates: OptionEstimateInput[] = [
      {
        // Strategic offset comes only from talent pipeline: no learning.
        optionType: "intern_only",
        internHours: 40,
        supervisionHours: 5,
        talentPipelineValue: 10_000,
        ...base,
      },
      {
        // Strategic offset comes only from domain knowledge: no learning.
        optionType: "employee_only",
        employeeHours: 40,
        domainKnowledgeOffset: 10_000,
        ...base,
      },
      {
        // Learning-driven offset.
        optionType: "hybrid_intern_ai",
        internHours: 30,
        supervisionHours: 5,
        reviewHours: 4,
        learningValue: 8_000,
        ...base,
      },
    ];

    const results = estimates.map((e) =>
      computeOptionCost(e, DEFAULT_RATE_ASSUMPTIONS, 20_000),
    );
    const ranked = scoreOptions(results);

    const pipelineOnly = ranked.find((r) => r.optionType === "intern_only")!;
    const domainOnly = ranked.find((r) => r.optionType === "employee_only")!;
    const learningDriven = ranked.find(
      (r) => r.optionType === "hybrid_intern_ai",
    )!;

    // Options whose offset has nothing to do with learning must score 0 on
    // the learning dimension even though their strategic dimension is high.
    expect(pipelineOnly.scoreBreakdown.strategic).toBeGreaterThan(0);
    expect(pipelineOnly.scoreBreakdown.learning).toBe(0);
    expect(domainOnly.scoreBreakdown.strategic).toBeGreaterThan(0);
    expect(domainOnly.scoreBreakdown.learning).toBe(0);

    // The learning-driven option tops the learning dimension.
    expect(learningDriven.scoreBreakdown.learning).toBe(1);

    // learning is no longer a copy of strategic across the board.
    expect(
      ranked.some(
        (r) => r.scoreBreakdown.learning !== r.scoreBreakdown.strategic,
      ),
    ).toBe(true);
  });

  it("keeps cost math unchanged: learningValueOffset is not double-counted", () => {
    const estimate: OptionEstimateInput = {
      optionType: "intern_only",
      internHours: 40,
      supervisionHours: 5,
      learningValue: 2_000,
      talentPipelineValue: 3_000,
      ...base,
    };
    const result = computeOptionCost(estimate, DEFAULT_RATE_ASSUMPTIONS, 20_000);

    // Combined offset still flows through strategicValueOffset (5,000);
    // learningValueOffset only records the learning share (2,000).
    expect(result.components.strategicValueOffset).toBe(5_000);
    expect(result.components.learningValueOffset).toBe(2_000);

    const withoutOffsets = computeOptionCost(
      { ...estimate, learningValue: 0, talentPipelineValue: 0 },
      DEFAULT_RATE_ASSUMPTIONS,
      20_000,
    );
    expect(withoutOffsets.expectedTotalCost - result.expectedTotalCost).toBe(
      5_000,
    );
  });
});
