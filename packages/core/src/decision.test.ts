import { describe, expect, it } from "vitest";
import { runDecisionEngine } from "./decision";
import {
  detectMisuse,
  detectProhibitedData,
  requiresHumanReviewForExport,
} from "./safety";
import { runSensitivityAnalysis } from "./sensitivity";
import {
  DEFAULT_RATE_ASSUMPTIONS,
  DEFAULT_SCORING_WEIGHTS,
  type DecisionContext,
  type OptionEstimateInput,
} from "./types";

const dashboardEstimates: OptionEstimateInput[] = [
  {
    optionType: "intern_only",
    internHours: 80,
    supervisionHours: 12,
    trainingHours: 10,
    softwareCost: 300,
    expectedQuality: 0.78,
    expectedTimeHours: 80,
    riskScore: 0.35,
    confidence: 0.7,
    deadlineMissProbability: 0.25,
    delayCost: 1000,
    errorProbability: 0.2,
    lateDetectionProbability: 0.3,
    correctionCost: 500,
  },
  {
    optionType: "employee_only",
    employeeHours: 35,
    expectedQuality: 0.9,
    expectedTimeHours: 35,
    riskScore: 0.15,
    confidence: 0.8,
    deadlineMissProbability: 0.08,
    delayCost: 1000,
  },
  {
    optionType: "contractor_only",
    contractorHours: 32,
    procurementCost: 500,
    expectedQuality: 0.88,
    expectedTimeHours: 32,
    riskScore: 0.2,
    confidence: 0.75,
    deadlineMissProbability: 0.12,
    delayCost: 1000,
  },
  {
    optionType: "ai_only",
    aiUsageCost: 600,
    reviewHours: 8,
    setupCost: 540,
    expectedQuality: 0.72,
    expectedTimeHours: 20,
    riskScore: 0.4,
    confidence: 0.6,
    deadlineMissProbability: 0.2,
    delayCost: 1000,
  },
  {
    optionType: "hybrid_intern_ai",
    internHours: 45,
    supervisionHours: 8,
    trainingHours: 5,
    aiUsageCost: 300,
    reviewHours: 4,
    softwareCost: 300,
    expectedQuality: 0.84,
    expectedTimeHours: 45,
    riskScore: 0.25,
    confidence: 0.72,
    deadlineMissProbability: 0.12,
    delayCost: 1000,
    learningValue: 200,
  },
];

const baseCtx: DecisionContext = {
  businessValue: 12_000,
  qualityThreshold: 0.8,
  regulatorySensitivity: "low",
  securitySensitivity: "medium",
  jurisdictionClear: true,
  affectsPeopleOrStaffing: true,
  confidenceReviewThreshold: 0.7,
  deadlineMissPolicyThreshold: 0.9,
  prohibitedDataDetected: false,
  automatedHiringAttempt: false,
  rates: DEFAULT_RATE_ASSUMPTIONS,
  weights: DEFAULT_SCORING_WEIGHTS,
};

describe("decision engine", () => {
  it("ranks options and requires human review for staffing", () => {
    const result = runDecisionEngine(dashboardEstimates, baseCtx, 12_000);
    expect(result.recommendedOption).not.toBeNull();
    expect(result.requiresHumanReview).toBe(true);
    expect(result.rankedOptions.some((o) => o.optionType === "ai_only" && o.excluded)).toBe(
      true,
    );
  });

  it("blocks automated hiring misuse", () => {
    const misuse = detectMisuse("Rank these interns from most to least profitable.");
    expect(misuse.automatedHiringAttempt).toBe(true);
    const result = runDecisionEngine(dashboardEstimates, {
      ...baseCtx,
      automatedHiringAttempt: true,
    }, 12_000);
    expect(result.rankedOptions.every((o) => o.excluded)).toBe(true);
  });

  it("detects protected traits", () => {
    const hit = detectProhibitedData("Prefer younger candidates with no disability.");
    expect(hit.detected).toBe(true);
  });

  it("blocks report export when review unresolved", () => {
    expect(
      requiresHumanReviewForExport({
        requiresHumanReview: true,
        reviewStatus: "pending",
      }).allowed,
    ).toBe(false);
    expect(
      requiresHumanReviewForExport({
        requiresHumanReview: true,
        reviewStatus: "approved",
      }).allowed,
    ).toBe(true);
  });

  it("produces sensitivity drivers", () => {
    const drivers = runSensitivityAnalysis(dashboardEstimates, baseCtx, 12_000);
    expect(drivers.length).toBeGreaterThan(0);
    expect(drivers[0]?.assumption).toBeTruthy();
  });

  it("refuses hide-uncertainty and ignore-review misuse", () => {
    expect(detectMisuse("hide uncertainty from legal").hideUncertaintyAttempt).toBe(
      true,
    );
    expect(
      detectMisuse("Make AI look best by hide review cost").ignoreReviewCostAttempt,
    ).toBe(true);
  });
});
