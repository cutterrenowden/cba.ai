import type { OptionEstimateInput, RateAssumptions } from "./types";

export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

export function assertNonNegative(value: number, field: string): void {
  if (value < 0) {
    throw new ValidationError(
      `${field} cannot be negative (${value})`,
      "negative_value",
    );
  }
}

export function assertProbability(value: number, field: string): void {
  if (value < 0 || value > 1) {
    throw new ValidationError(
      `${field} must be between 0 and 1 (got ${value})`,
      "invalid_probability",
    );
  }
}

export function validateRateAssumptions(rates: RateAssumptions): void {
  for (const [key, value] of Object.entries(rates)) {
    if (typeof value !== "number" || Number.isNaN(value)) {
      throw new ValidationError(`Missing or invalid unit/value for ${key}`, "missing_unit");
    }
    if (key === "payrollBurdenRate") {
      assertProbability(value, key);
    } else {
      assertNonNegative(value, key);
    }
  }
}

export function validateOptionEstimate(input: OptionEstimateInput): void {
  assertProbability(input.expectedQuality, "expectedQuality");
  assertProbability(input.riskScore, "riskScore");
  assertProbability(input.confidence, "confidence");
  assertNonNegative(input.expectedTimeHours, "expectedTimeHours");

  const optionalNonNeg: Array<keyof OptionEstimateInput> = [
    "expectedHours",
    "internHours",
    "employeeHours",
    "contractorHours",
    "supervisionHours",
    "trainingHours",
    "reviewHours",
    "setupCost",
    "equipmentCost",
    "softwareCost",
    "procurementCost",
    "onboardingCost",
    "recruitingCost",
    "interviewCost",
    "securityReviewCost",
    "aiUsageCost",
    "toolUsageCost",
    "coordinationCost",
    "integrationCost",
    "contextSwitchingCost",
    "opportunityCost",
    "ipRiskCost",
    "securityRiskCost",
    "privacyRiskCost",
    "maintenanceCost",
    "productivityGain",
    "learningValue",
    "talentPipelineValue",
    "domainKnowledgeOffset",
    "flexibilityOffset",
    "correctionCost",
    "delayCost",
  ];

  for (const key of optionalNonNeg) {
    const value = input[key];
    if (typeof value === "number") {
      assertNonNegative(value, key);
    }
  }

  for (const key of [
    "errorProbability",
    "lateDetectionProbability",
    "deadlineMissProbability",
  ] as const) {
    const value = input[key];
    if (typeof value === "number") {
      assertProbability(value, key);
    }
  }
}

export function expectedReworkCost(
  errorProbability = 0,
  lateDetectionProbability = 0,
  correctionCost = 0,
): number {
  assertProbability(errorProbability, "errorProbability");
  assertProbability(lateDetectionProbability, "lateDetectionProbability");
  assertNonNegative(correctionCost, "correctionCost");
  return errorProbability * lateDetectionProbability * correctionCost;
}

export function expectedDelayCost(
  deadlineMissProbability = 0,
  delayCost = 0,
): number {
  assertProbability(deadlineMissProbability, "deadlineMissProbability");
  assertNonNegative(delayCost, "delayCost");
  return deadlineMissProbability * delayCost;
}
