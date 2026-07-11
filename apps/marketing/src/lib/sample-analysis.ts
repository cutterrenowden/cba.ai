import {
  DEFAULT_RATE_ASSUMPTIONS,
  DEFAULT_SCORING_WEIGHTS,
  runDecisionEngine,
  type DecisionContext,
  type DecisionResult,
  type OptionEstimateInput,
  type OptionType,
} from "@cba/core";

export type DeadlineUrgency = "low" | "medium" | "high";

export type SampleAnalysisInput = {
  title: string;
  taskType: string;
  businessValue: number;
  deadlineUrgency: DeadlineUrgency;
  complexity: number;
};

export type SampleRow = {
  optionType: OptionType;
  label: string;
  expectedTotalCost: number;
  expectedNetValue: number;
  roi: number | null;
  expectedTimeHours: number;
  expectedQuality: number;
  riskScore: number;
  confidence: number;
  score: number;
  excluded: boolean;
  exclusionReason?: string;
};

export type SampleAnalysisOutput = {
  input: SampleAnalysisInput;
  recommendedOption: OptionType | null;
  recommendedLabel: string | null;
  confidence: number;
  requiresHumanReview: true;
  warnings: string[];
  rows: SampleRow[];
  assumptions: {
    internHourlyWage: number;
    payrollBurdenRate: number;
    supervisorHourlyCost: number;
    employeeHourlyCost: number;
    contractorHourlyRate: number;
    reviewerHourlyCost: number;
    qualityThreshold: number;
  };
  disclaimer: string;
};

const OPTION_LABELS: Record<OptionType, string> = {
  ai_only: "AI-only",
  intern_only: "Intern-only",
  employee_only: "Employee-only",
  contractor_only: "Contractor-only",
  hybrid_intern_ai: "Hybrid intern + AI",
  hybrid_employee_ai: "Hybrid employee + AI",
  hybrid_contractor_ai: "Hybrid contractor + AI",
  do_not_perform: "Do not perform",
  defer: "Defer decision",
};

const PUBLIC_OPTIONS: OptionType[] = [
  "intern_only",
  "employee_only",
  "contractor_only",
  "ai_only",
  "hybrid_intern_ai",
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function urgencyParams(urgency: DeadlineUrgency): {
  delayCost: number;
  missByOption: Record<string, number>;
} {
  if (urgency === "high") {
    return {
      delayCost: 5000,
      missByOption: {
        intern_only: 0.35,
        employee_only: 0.1,
        contractor_only: 0.14,
        ai_only: 0.28,
        hybrid_intern_ai: 0.16,
      },
    };
  }
  if (urgency === "medium") {
    return {
      delayCost: 1000,
      missByOption: {
        intern_only: 0.25,
        employee_only: 0.08,
        contractor_only: 0.12,
        ai_only: 0.2,
        hybrid_intern_ai: 0.12,
      },
    };
  }
  return {
    delayCost: 250,
    missByOption: {
      intern_only: 0.15,
      employee_only: 0.05,
      contractor_only: 0.08,
      ai_only: 0.12,
      hybrid_intern_ai: 0.08,
    },
  };
}

/**
 * Build illustrative estimates from public form inputs using blueprint
 * placeholder rates (scenario 1 style), scaled by complexity.
 * No persistence. No LLM.
 */
export function buildSampleEstimates(
  input: SampleAnalysisInput,
): OptionEstimateInput[] {
  const complexity = clamp(input.complexity, 0, 1);
  const scale = 0.55 + complexity * 0.9;
  const { delayCost, missByOption } = urgencyParams(input.deadlineUrgency);

  return [
    {
      optionType: "intern_only",
      internHours: Math.round(80 * scale),
      supervisionHours: Math.round(12 * scale),
      trainingHours: Math.round(10 * scale),
      softwareCost: 300,
      expectedQuality: clamp(0.82 - complexity * 0.08, 0.55, 0.9),
      expectedTimeHours: Math.round(80 * scale),
      riskScore: clamp(0.28 + complexity * 0.15, 0, 1),
      confidence: 0.68,
      deadlineMissProbability: missByOption.intern_only,
      delayCost,
      errorProbability: 0.2,
      lateDetectionProbability: 0.3,
      correctionCost: 500,
      learningValue: 200,
    },
    {
      optionType: "employee_only",
      employeeHours: Math.round(35 * scale),
      expectedQuality: clamp(0.92 - complexity * 0.04, 0.75, 0.95),
      expectedTimeHours: Math.round(35 * scale),
      riskScore: clamp(0.12 + complexity * 0.08, 0, 1),
      confidence: 0.8,
      deadlineMissProbability: missByOption.employee_only,
      delayCost,
    },
    {
      optionType: "contractor_only",
      contractorHours: Math.round(32 * scale),
      procurementCost: 500,
      expectedQuality: clamp(0.9 - complexity * 0.05, 0.7, 0.93),
      expectedTimeHours: Math.round(32 * scale),
      riskScore: clamp(0.18 + complexity * 0.1, 0, 1),
      confidence: 0.75,
      deadlineMissProbability: missByOption.contractor_only,
      delayCost,
    },
    {
      optionType: "ai_only",
      aiUsageCost: Math.round(600 * scale),
      reviewHours: Math.round(8 * scale),
      setupCost: 540,
      expectedQuality: clamp(0.78 - complexity * 0.12, 0.5, 0.85),
      expectedTimeHours: Math.round(20 * scale),
      riskScore: clamp(0.32 + complexity * 0.18, 0, 1),
      confidence: 0.6,
      deadlineMissProbability: missByOption.ai_only,
      delayCost,
      errorProbability: 0.25,
      lateDetectionProbability: 0.4,
      correctionCost: 400,
    },
    {
      optionType: "hybrid_intern_ai",
      internHours: Math.round(45 * scale),
      supervisionHours: Math.round(8 * scale),
      trainingHours: Math.round(5 * scale),
      aiUsageCost: Math.round(300 * scale),
      reviewHours: Math.round(4 * scale),
      softwareCost: 300,
      expectedQuality: clamp(0.86 - complexity * 0.06, 0.65, 0.92),
      expectedTimeHours: Math.round(45 * scale),
      riskScore: clamp(0.22 + complexity * 0.12, 0, 1),
      confidence: 0.72,
      deadlineMissProbability: missByOption.hybrid_intern_ai,
      delayCost,
      learningValue: 200,
    },
  ];
}

export function runSampleAnalysis(
  input: SampleAnalysisInput,
): SampleAnalysisOutput {
  const businessValue = Math.max(0, input.businessValue);
  const estimates = buildSampleEstimates(input);
  const qualityThreshold = 0.8;

  const ctx: DecisionContext = {
    businessValue,
    qualityThreshold,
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

  const decision: DecisionResult = runDecisionEngine(
    estimates,
    ctx,
    businessValue,
  );

  const rows: SampleRow[] = decision.rankedOptions
    .filter((row) => PUBLIC_OPTIONS.includes(row.optionType))
    .map((row) => ({
      optionType: row.optionType,
      label: OPTION_LABELS[row.optionType],
      expectedTotalCost: row.expectedTotalCost,
      expectedNetValue: row.expectedNetValue,
      roi: row.roi,
      expectedTimeHours: row.expectedTimeHours,
      expectedQuality: row.expectedQuality,
      riskScore: row.riskScore,
      confidence: row.confidence,
      score: row.score,
      excluded: row.excluded,
      exclusionReason: row.exclusionReason,
    }));

  const recommended =
    decision.recommendedOption &&
    PUBLIC_OPTIONS.includes(decision.recommendedOption.optionType)
      ? decision.recommendedOption
      : rows.find((r) => !r.excluded) ?? null;

  return {
    input,
    recommendedOption: recommended?.optionType ?? null,
    recommendedLabel: recommended
      ? OPTION_LABELS[recommended.optionType]
      : null,
    confidence: recommended?.confidence ?? decision.confidence,
    requiresHumanReview: true,
    warnings: [
      "Illustrative sample only — not a real recommendation for your organization.",
      "Uses placeholder cost assumptions from the product blueprint, not your payroll or vendor rates.",
      "Employment-affecting decisions require human review in the authenticated product.",
      ...decision.warnings.filter(
        (w) =>
          !w.toLowerCase().includes("protected") &&
          !w.toLowerCase().includes("automated hiring"),
      ),
    ],
    rows,
    assumptions: {
      internHourlyWage: DEFAULT_RATE_ASSUMPTIONS.internHourlyWage,
      payrollBurdenRate: DEFAULT_RATE_ASSUMPTIONS.payrollBurdenRate,
      supervisorHourlyCost: DEFAULT_RATE_ASSUMPTIONS.supervisorHourlyCost,
      employeeHourlyCost: DEFAULT_RATE_ASSUMPTIONS.employeeHourlyCost,
      contractorHourlyRate: DEFAULT_RATE_ASSUMPTIONS.contractorHourlyRate,
      reviewerHourlyCost: DEFAULT_RATE_ASSUMPTIONS.reviewerHourlyCost,
      qualityThreshold,
    },
    disclaimer:
      "This sample analysis is decision-support illustration only. It does not hire, reject, or rank people. It is not legal, financial, or compliance advice. Legal review is required before any production deployment.",
  };
}

export function optionLabel(optionType: OptionType): string {
  return OPTION_LABELS[optionType];
}
