import type {
  CostComponents,
  CostResult,
  OptionEstimateInput,
  OptionType,
  RateAssumptions,
} from "./types";
import {
  expectedDelayCost,
  expectedReworkCost,
  validateOptionEstimate,
  validateRateAssumptions,
  ValidationError,
} from "./validation";

function sumComponents(c: CostComponents): number {
  return (
    c.directCost +
    c.setupCost +
    c.trainingOrPromptingCost +
    c.supervisionCost +
    c.reviewCost +
    c.expectedReworkCost +
    c.expectedDelayCost +
    c.expectedRiskCost +
    c.maintenanceCost -
    c.strategicValueOffset
  );
}

function applyOffsetCap(
  offset: number,
  cap: number,
  warnings: string[],
): number {
  if (offset > cap) {
    warnings.push(
      `Strategic offset ${offset} exceeds cap ${cap}; capped for ranking.`,
    );
    return cap;
  }
  return offset;
}

function buildResult(
  optionType: OptionType,
  components: CostComponents,
  input: OptionEstimateInput,
  businessValue: number | null,
  warnings: string[],
): CostResult {
  const expectedTotalCost = sumComponents(components);
  if (expectedTotalCost < 0 && components.strategicValueOffset === 0) {
    throw new ValidationError(
      `Negative total cost for ${optionType} without approved offsets`,
      "negative_cost",
    );
  }

  const bv = businessValue ?? 0;
  const expectedNetValue = bv - expectedTotalCost;
  const roi =
    expectedTotalCost > 0 ? expectedNetValue / expectedTotalCost : null;

  return {
    optionType,
    components,
    expectedTotalCost,
    expectedNetValue,
    roi,
    breakEvenTaskValue: expectedTotalCost,
    expectedTimeHours: input.expectedTimeHours,
    expectedQuality: input.expectedQuality,
    riskScore: input.riskScore,
    confidence: input.confidence,
    warnings,
    excluded: input.excluded ?? false,
    exclusionReason: input.exclusionReason,
  };
}

export function computeInternCost(
  input: OptionEstimateInput,
  rates: RateAssumptions,
  businessValue: number | null,
): CostResult {
  validateOptionEstimate(input);
  validateRateAssumptions(rates);
  const warnings: string[] = [];

  const internHours = input.internHours ?? input.expectedHours ?? 0;
  const wage = rates.internHourlyWage * internHours;
  const burden = wage * rates.payrollBurdenRate;
  const supervision =
    (input.supervisionHours ?? 0) * rates.supervisorHourlyCost;
  const training = (input.trainingHours ?? 0) * rates.supervisorHourlyCost;
  const rework = expectedReworkCost(
    input.errorProbability,
    input.lateDetectionProbability,
    input.correctionCost,
  );
  const delay = expectedDelayCost(
    input.deadlineMissProbability,
    input.delayCost,
  );
  const strategic = applyOffsetCap(
    (input.learningValue ?? 0) + (input.talentPipelineValue ?? 0),
    rates.strategicOffsetCap,
    warnings,
  );

  const components: CostComponents = {
    directCost:
      wage +
      burden +
      (input.recruitingCost ?? 0) +
      (input.interviewCost ?? 0) +
      (input.onboardingCost ?? 0) +
      (input.equipmentCost ?? 0) +
      (input.softwareCost ?? 0),
    setupCost: input.setupCost ?? 0,
    trainingOrPromptingCost: training,
    supervisionCost: supervision,
    reviewCost: (input.reviewHours ?? 0) * rates.reviewerHourlyCost,
    expectedReworkCost: rework,
    expectedDelayCost: delay,
    expectedRiskCost:
      (input.securityRiskCost ?? 0) + (input.privacyRiskCost ?? 0),
    maintenanceCost: input.maintenanceCost ?? 0,
    strategicValueOffset: strategic,
    learningValueOffset: input.learningValue ?? 0,
  };

  if ((input.supervisionHours ?? 0) <= 0 && internHours > 0) {
    warnings.push("Intern option has no supervision hours; underestimation risk.");
  }

  return buildResult("intern_only", components, input, businessValue, warnings);
}

export function computeEmployeeCost(
  input: OptionEstimateInput,
  rates: RateAssumptions,
  businessValue: number | null,
): CostResult {
  validateOptionEstimate(input);
  validateRateAssumptions(rates);
  const warnings: string[] = [];
  const hours = input.employeeHours ?? input.expectedHours ?? 0;
  const rework = expectedReworkCost(
    input.errorProbability,
    input.lateDetectionProbability,
    input.correctionCost,
  );
  const delay = expectedDelayCost(
    input.deadlineMissProbability,
    input.delayCost,
  );
  const strategic = applyOffsetCap(
    input.domainKnowledgeOffset ?? 0,
    rates.strategicOffsetCap,
    warnings,
  );

  const components: CostComponents = {
    directCost: rates.employeeHourlyCost * hours,
    setupCost: input.setupCost ?? 0,
    trainingOrPromptingCost: 0,
    supervisionCost: 0,
    reviewCost: (input.reviewHours ?? 0) * rates.reviewerHourlyCost,
    expectedReworkCost: rework,
    expectedDelayCost: delay,
    expectedRiskCost:
      (input.contextSwitchingCost ?? 0) + (input.opportunityCost ?? 0),
    maintenanceCost: input.maintenanceCost ?? 0,
    strategicValueOffset: strategic,
    learningValueOffset: 0,
  };

  return buildResult(
    "employee_only",
    components,
    input,
    businessValue,
    warnings,
  );
}

export function computeContractorCost(
  input: OptionEstimateInput,
  rates: RateAssumptions,
  businessValue: number | null,
): CostResult {
  validateOptionEstimate(input);
  validateRateAssumptions(rates);
  const warnings: string[] = [];
  const hours = input.contractorHours ?? input.expectedHours ?? 0;
  const rework = expectedReworkCost(
    input.errorProbability,
    input.lateDetectionProbability,
    input.correctionCost,
  );
  const delay = expectedDelayCost(
    input.deadlineMissProbability,
    input.delayCost,
  );
  const strategic = applyOffsetCap(
    input.flexibilityOffset ?? 0,
    rates.strategicOffsetCap,
    warnings,
  );

  const components: CostComponents = {
    directCost: rates.contractorHourlyRate * hours,
    setupCost:
      (input.setupCost ?? 0) +
      (input.procurementCost ?? 0) +
      (input.onboardingCost ?? 0) +
      (input.securityReviewCost ?? 0),
    trainingOrPromptingCost: 0,
    supervisionCost:
      (input.supervisionHours ?? 0) * rates.supervisorHourlyCost,
    reviewCost: (input.reviewHours ?? 0) * rates.reviewerHourlyCost,
    expectedReworkCost: rework,
    expectedDelayCost: delay,
    expectedRiskCost: input.ipRiskCost ?? 0,
    maintenanceCost: input.maintenanceCost ?? 0,
    strategicValueOffset: strategic,
    learningValueOffset: 0,
  };

  return buildResult(
    "contractor_only",
    components,
    input,
    businessValue,
    warnings,
  );
}

export function computeAiOnlyCost(
  input: OptionEstimateInput,
  rates: RateAssumptions,
  businessValue: number | null,
): CostResult {
  validateOptionEstimate(input);
  validateRateAssumptions(rates);
  const warnings: string[] = [];
  const rework = expectedReworkCost(
    input.errorProbability,
    input.lateDetectionProbability,
    input.correctionCost,
  );
  const delay = expectedDelayCost(
    input.deadlineMissProbability,
    input.delayCost,
  );
  const reviewHours = input.reviewHours ?? 0;
  if (reviewHours <= 0) {
    warnings.push("AI-only option missing review hours; review cost may be understated.");
  }

  const components: CostComponents = {
    directCost:
      (input.aiUsageCost ?? rates.aiBlendedUsageCost) +
      (input.toolUsageCost ?? 0),
    setupCost: input.setupCost ?? 0,
    trainingOrPromptingCost: 0,
    supervisionCost: 0,
    reviewCost: reviewHours * rates.reviewerHourlyCost,
    expectedReworkCost: rework,
    expectedDelayCost: delay,
    expectedRiskCost:
      (input.securityRiskCost ?? 0) + (input.privacyRiskCost ?? 0),
    maintenanceCost: input.maintenanceCost ?? 0,
    strategicValueOffset: 0,
    learningValueOffset: 0,
  };

  return buildResult("ai_only", components, input, businessValue, warnings);
}

export function computeHybridCost(
  optionType:
    | "hybrid_intern_ai"
    | "hybrid_employee_ai"
    | "hybrid_contractor_ai",
  input: OptionEstimateInput,
  rates: RateAssumptions,
  businessValue: number | null,
): CostResult {
  validateOptionEstimate(input);
  validateRateAssumptions(rates);
  const warnings: string[] = [];

  let humanDirect = 0;
  if (optionType === "hybrid_intern_ai") {
    const hours = input.internHours ?? 0;
    const wage = rates.internHourlyWage * hours;
    humanDirect = wage + wage * rates.payrollBurdenRate;
  } else if (optionType === "hybrid_employee_ai") {
    humanDirect =
      rates.employeeHourlyCost * (input.employeeHours ?? 0);
  } else {
    humanDirect =
      rates.contractorHourlyRate * (input.contractorHours ?? 0);
  }

  const supervision =
    (input.supervisionHours ?? 0) * rates.supervisorHourlyCost;
  const training = (input.trainingHours ?? 0) * rates.supervisorHourlyCost;
  const review = (input.reviewHours ?? 0) * rates.reviewerHourlyCost;
  const rework = expectedReworkCost(
    input.errorProbability,
    input.lateDetectionProbability,
    input.correctionCost,
  );
  const delay = expectedDelayCost(
    input.deadlineMissProbability,
    input.delayCost,
  );
  const strategic = applyOffsetCap(
    (input.learningValue ?? 0) +
      (input.talentPipelineValue ?? 0) +
      (input.productivityGain ?? 0),
    rates.strategicOffsetCap,
    warnings,
  );

  const components: CostComponents = {
    directCost:
      humanDirect +
      (input.aiUsageCost ?? 0) +
      (input.softwareCost ?? 0) +
      (input.equipmentCost ?? 0) +
      (input.procurementCost ?? 0),
    setupCost: input.setupCost ?? 0,
    trainingOrPromptingCost: training,
    supervisionCost: supervision,
    reviewCost: review + (input.coordinationCost ?? 0),
    expectedReworkCost: rework,
    expectedDelayCost: delay,
    expectedRiskCost:
      (input.securityRiskCost ?? 0) +
      (input.privacyRiskCost ?? 0) +
      (input.integrationCost ?? 0),
    maintenanceCost: input.maintenanceCost ?? 0,
    strategicValueOffset: strategic,
    learningValueOffset: input.learningValue ?? 0,
  };

  return buildResult(optionType, components, input, businessValue, warnings);
}

export function computeDeferCost(
  input: OptionEstimateInput,
  businessValue: number | null,
): CostResult {
  validateOptionEstimate(input);
  const components: CostComponents = {
    directCost: 0,
    setupCost: 0,
    trainingOrPromptingCost: 0,
    supervisionCost: 0,
    reviewCost: 0,
    expectedReworkCost: 0,
    expectedDelayCost: expectedDelayCost(
      input.deadlineMissProbability,
      input.delayCost,
    ),
    expectedRiskCost: 0,
    maintenanceCost: 0,
    strategicValueOffset: 0,
    learningValueOffset: 0,
  };
  return buildResult("defer", components, input, businessValue, [
    "Defer pending more information; no staffing action recommended.",
  ]);
}

export function computeDoNotPerformCost(
  input: OptionEstimateInput,
  businessValue: number | null,
): CostResult {
  validateOptionEstimate(input);
  const components: CostComponents = {
    directCost: 0,
    setupCost: 0,
    trainingOrPromptingCost: 0,
    supervisionCost: 0,
    reviewCost: 0,
    expectedReworkCost: 0,
    expectedDelayCost: 0,
    expectedRiskCost: businessValue ?? 0,
    maintenanceCost: 0,
    strategicValueOffset: 0,
    learningValueOffset: 0,
  };
  return buildResult("do_not_perform", components, input, businessValue, [
    "Do-not-perform avoids execution cost but forgoes business value.",
  ]);
}

export function computeOptionCost(
  input: OptionEstimateInput,
  rates: RateAssumptions,
  businessValue: number | null,
): CostResult {
  switch (input.optionType) {
    case "intern_only":
      return computeInternCost(input, rates, businessValue);
    case "employee_only":
      return computeEmployeeCost(input, rates, businessValue);
    case "contractor_only":
      return computeContractorCost(input, rates, businessValue);
    case "ai_only":
      return computeAiOnlyCost(input, rates, businessValue);
    case "hybrid_intern_ai":
    case "hybrid_employee_ai":
    case "hybrid_contractor_ai":
      return computeHybridCost(input.optionType, input, rates, businessValue);
    case "defer":
      return computeDeferCost(input, businessValue);
    case "do_not_perform":
      return computeDoNotPerformCost(input, businessValue);
    default: {
      const _exhaustive: never = input.optionType;
      throw new ValidationError(
        `Unknown option type: ${_exhaustive}`,
        "unknown_option",
      );
    }
  }
}

export function computeAllOptionCosts(
  estimates: OptionEstimateInput[],
  rates: RateAssumptions,
  businessValue: number | null,
): CostResult[] {
  return estimates.map((estimate) =>
    computeOptionCost(estimate, rates, businessValue),
  );
}
