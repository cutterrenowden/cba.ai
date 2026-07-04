import { describe, expect, it } from "vitest";
import {
  computeAiOnlyCost,
  computeContractorCost,
  computeEmployeeCost,
  computeHybridCost,
  computeInternCost,
} from "./cost";
import { DEFAULT_RATE_ASSUMPTIONS } from "./types";
import { ValidationError } from "./validation";

describe("cost formulas", () => {
  it("matches scenario 1 intern base cost before rework/delay", () => {
    const result = computeInternCost(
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
        errorProbability: 0,
        lateDetectionProbability: 0,
        correctionCost: 0,
        deadlineMissProbability: 0,
        delayCost: 0,
      },
      DEFAULT_RATE_ASSUMPTIONS,
      12_000,
    );
    expect(result.expectedTotalCost).toBe(4520);
  });

  it("matches scenario 1 hybrid intern+AI base cost", () => {
    const result = computeHybridCost(
      "hybrid_intern_ai",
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
        errorProbability: 0,
        lateDetectionProbability: 0,
        correctionCost: 0,
        deadlineMissProbability: 0,
        delayCost: 0,
      },
      DEFAULT_RATE_ASSUMPTIONS,
      12_000,
    );
    expect(result.expectedTotalCost).toBe(3390);
    expect(result.roi).toBeCloseTo((12_000 - 3390) / 3390, 2);
  });

  it("matches employee and contractor scenario 1 costs", () => {
    const employee = computeEmployeeCost(
      {
        optionType: "employee_only",
        employeeHours: 35,
        expectedQuality: 0.9,
        expectedTimeHours: 35,
        riskScore: 0.15,
        confidence: 0.8,
      },
      DEFAULT_RATE_ASSUMPTIONS,
      12_000,
    );
    expect(employee.expectedTotalCost).toBe(3850);

    const contractor = computeContractorCost(
      {
        optionType: "contractor_only",
        contractorHours: 32,
        procurementCost: 500,
        expectedQuality: 0.88,
        expectedTimeHours: 32,
        riskScore: 0.2,
        confidence: 0.75,
      },
      DEFAULT_RATE_ASSUMPTIONS,
      12_000,
    );
    expect(contractor.expectedTotalCost).toBe(4500);
  });

  it("matches AI-only scenario 1 cost", () => {
    const ai = computeAiOnlyCost(
      {
        optionType: "ai_only",
        aiUsageCost: 600,
        reviewHours: 8,
        setupCost: 540,
        expectedQuality: 0.72,
        expectedTimeHours: 20,
        riskScore: 0.4,
        confidence: 0.6,
      },
      DEFAULT_RATE_ASSUMPTIONS,
      12_000,
    );
    expect(ai.expectedTotalCost).toBe(1860);
  });

  it("rejects negative hours", () => {
    expect(() =>
      computeInternCost(
        {
          optionType: "intern_only",
          internHours: -1,
          expectedQuality: 0.8,
          expectedTimeHours: 10,
          riskScore: 0.2,
          confidence: 0.7,
        },
        DEFAULT_RATE_ASSUMPTIONS,
        1000,
      ),
    ).toThrow(ValidationError);
  });

  it("rejects probabilities outside 0-1", () => {
    expect(() =>
      computeInternCost(
        {
          optionType: "intern_only",
          internHours: 10,
          expectedQuality: 1.2,
          expectedTimeHours: 10,
          riskScore: 0.2,
          confidence: 0.7,
        },
        DEFAULT_RATE_ASSUMPTIONS,
        1000,
      ),
    ).toThrow(ValidationError);
  });
});
