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
export type TaskCategory =
  | "software_data"
  | "operations"
  | "finance"
  | "marketing_content"
  | "research"
  | "customer_support";
export type ComplexityBand = "routine" | "involved" | "high_stakes";

export type SampleAnalysisInput = {
  taskSignalIds: string[];
  taskCategory: TaskCategory;
  deadlineUrgency: DeadlineUrgency;
  complexityBand: ComplexityBand;
};

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  description: string;
};

export type SampleRow = {
  optionType: OptionType;
  label: string;
  expectedTotalCost: number;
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
  taskInsight: TaskInsight;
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
};

export type TaskSignal = {
  id: string;
  label: string;
  challenge: string;
};

export type TaskInsight = {
  categoryLabel: string;
  complexityLabel: string;
  effectiveComplexity: number;
  signals: TaskSignal[];
  primaryChallenge: string;
  rationale: string;
};

export type SampleTicket = {
  key: string;
  title: string;
  source: string;
};

export type SampleScenario = {
  id: string;
  ticket: SampleTicket;
  input: SampleAnalysisInput;
};

type SignalProfile = TaskSignal & {
  complexityBump: number;
  aiQualityPenalty: number;
  aiRiskBump: number;
  reviewMultiplierBump: number;
};

export const TASK_CATEGORY_OPTIONS: SelectOption<TaskCategory>[] = [
  {
    value: "software_data",
    label: "Software & data",
    description: "Builds, integrations, dashboards, migrations, and data work.",
  },
  {
    value: "operations",
    label: "Operations",
    description: "Process design, handoffs, workflow cleanup, and internal ops.",
  },
  {
    value: "finance",
    label: "Finance",
    description: "Forecasting, reconciliation, reporting, and cost analysis.",
  },
  {
    value: "marketing_content",
    label: "Marketing & content",
    description: "Campaigns, launches, drafts, positioning, and content updates.",
  },
  {
    value: "research",
    label: "Research",
    description: "Market scans, competitive research, summaries, and synthesis.",
  },
  {
    value: "customer_support",
    label: "Customer support",
    description: "Ticket analysis, response drafts, help content, and triage.",
  },
];

export const COMPLEXITY_BAND_OPTIONS: SelectOption<ComplexityBand>[] = [
  {
    value: "routine",
    label: "Routine",
    description: "Repeatable work with clear requirements.",
  },
  {
    value: "involved",
    label: "Involved",
    description: "Several steps, dependencies, or domain context.",
  },
  {
    value: "high_stakes",
    label: "High-stakes or ambiguous",
    description: "Unclear requirements, material risk, or sensitive judgment.",
  },
];

const CATEGORY_LABELS: Record<TaskCategory, string> = Object.fromEntries(
  TASK_CATEGORY_OPTIONS.map((option) => [option.value, option.label]),
) as Record<TaskCategory, string>;

const COMPLEXITY_LABELS: Record<ComplexityBand, string> = Object.fromEntries(
  COMPLEXITY_BAND_OPTIONS.map((option) => [option.value, option.label]),
) as Record<ComplexityBand, string>;

const COMPLEXITY_BASE: Record<ComplexityBand, number> = {
  routine: 0.25,
  involved: 0.6,
  high_stakes: 0.86,
};

const CATEGORY_FALLBACK_CHALLENGE: Record<TaskCategory, string> = {
  software_data: "keeping implementation details aligned with existing systems",
  operations: "coordinating handoffs without adding process drag",
  finance: "maintaining accuracy while preserving a clear audit trail",
  marketing_content: "balancing speed with positioning and brand judgment",
  research: "separating useful signal from broad source material",
  customer_support: "responding quickly without losing customer context",
};

const TASK_SIGNAL_PROFILES: SignalProfile[] = [
  {
    id: "system-dependencies",
    label: "System dependencies",
    challenge: "coordinating dependencies across tools, services, or data sources",
    complexityBump: 0.1,
    aiQualityPenalty: 0.05,
    aiRiskBump: 0.08,
    reviewMultiplierBump: 0.18,
  },
  {
    id: "incident-risk",
    label: "Incident risk",
    challenge: "handling production impact without missing root-cause detail",
    complexityBump: 0.14,
    aiQualityPenalty: 0.07,
    aiRiskBump: 0.12,
    reviewMultiplierBump: 0.25,
  },
  {
    id: "accuracy-control",
    label: "Accuracy control",
    challenge: "keeping numbers and assumptions traceable",
    complexityBump: 0.08,
    aiQualityPenalty: 0.04,
    aiRiskBump: 0.07,
    reviewMultiplierBump: 0.18,
  },
  {
    id: "sensitive-judgment",
    label: "Sensitive judgment",
    challenge: "preserving policy, legal, or customer nuance",
    complexityBump: 0.12,
    aiQualityPenalty: 0.08,
    aiRiskBump: 0.12,
    reviewMultiplierBump: 0.28,
  },
  {
    id: "stakeholder-coordination",
    label: "Stakeholder coordination",
    challenge: "aligning timing, ownership, and messaging across stakeholders",
    complexityBump: 0.07,
    aiQualityPenalty: 0.03,
    aiRiskBump: 0.05,
    reviewMultiplierBump: 0.12,
  },
];

export const TASK_SIGNAL_OPTIONS: TaskSignal[] = TASK_SIGNAL_PROFILES.map(
  ({ id, label, challenge }) => ({ id, label, challenge }),
);

export const SAMPLE_DECOY_TICKETS: SampleTicket[] = [
  {
    key: "OPS-117",
    title: "Update onboarding handoff checklist",
    source: "Jira · people-ops · Slack #team-ops",
  },
  {
    key: "FIN-204",
    title: "Reconcile vendor invoice variance",
    source: "Jira · finance · Slack #budget-review",
  },
  {
    key: "MKT-336",
    title: "Draft launch page copy updates",
    source: "Jira · growth · Slack #launch-room",
  },
  {
    key: "SUP-088",
    title: "Summarize support ticket themes",
    source: "Jira · support · Slack #customer-voice",
  },
];

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "webhook-incident",
    ticket: {
      key: "PLAT-482",
      title: "Recurring payment webhook failures",
      source: "Jira · payment-service · Slack #platform-incidents",
    },
    input: {
      taskSignalIds: ["system-dependencies", "incident-risk"],
      taskCategory: "software_data",
      deadlineUrgency: "medium",
      complexityBand: "involved",
    },
  },
  {
    id: "forecast-reconcile",
    ticket: {
      key: "FIN-219",
      title: "Forecast variance in contractor spend",
      source: "Jira · finance · Slack #planning",
    },
    input: {
      taskSignalIds: ["accuracy-control"],
      taskCategory: "finance",
      deadlineUrgency: "low",
      complexityBand: "routine",
    },
  },
  {
    id: "security-rollout",
    ticket: {
      key: "SEC-147",
      title: "Security rollout for customer data export",
      source: "Jira · security · Slack #customer-risk",
    },
    input: {
      taskSignalIds: ["sensitive-judgment", "stakeholder-coordination"],
      taskCategory: "operations",
      deadlineUrgency: "high",
      complexityBand: "high_stakes",
    },
  },
];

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

const SAMPLE_BUSINESS_VALUE = 12_000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function selectedSignalProfiles(taskSignalIds: string[]): SignalProfile[] {
  const selected = new Set(taskSignalIds);
  return TASK_SIGNAL_PROFILES.filter((profile) => selected.has(profile.id));
}

function effectiveComplexity(
  complexityBand: ComplexityBand,
  signals: SignalProfile[],
): number {
  const signalBump = signals.reduce(
    (total, signal) => total + signal.complexityBump,
    0,
  );

  return clamp(COMPLEXITY_BASE[complexityBand] + signalBump, 0.1, 0.95);
}

function signalAdjustments(signals: SignalProfile[]): {
  aiQualityPenalty: number;
  aiRiskBump: number;
  reviewMultiplier: number;
} {
  return signals.reduce(
    (adjustments, signal) => ({
      aiQualityPenalty:
        adjustments.aiQualityPenalty + signal.aiQualityPenalty,
      aiRiskBump: adjustments.aiRiskBump + signal.aiRiskBump,
      reviewMultiplier:
        adjustments.reviewMultiplier + signal.reviewMultiplierBump,
    }),
    {
      aiQualityPenalty: 0,
      aiRiskBump: 0,
      reviewMultiplier: 1,
    },
  );
}

function routeRationale({
  recommendedLabel,
  primaryChallenge,
}: {
  recommendedLabel: string | null;
  primaryChallenge: string;
}): string {
  if (!recommendedLabel) {
    return `No route cleared every gate for ${primaryChallenge}.`;
  }

  if (recommendedLabel.includes("Hybrid")) {
    return `${recommendedLabel} is preferred because it speeds up analysis while keeping review focused on ${primaryChallenge}.`;
  }

  if (recommendedLabel.includes("AI-only")) {
    return `${recommendedLabel} is preferred because the task appears bounded enough for fast automation around ${primaryChallenge}.`;
  }

  if (recommendedLabel.includes("Contractor")) {
    return `${recommendedLabel} is preferred because the task benefits from focused outside expertise around ${primaryChallenge}.`;
  }

  if (recommendedLabel.includes("Employee")) {
    return `${recommendedLabel} is preferred because the task needs team context and ownership around ${primaryChallenge}.`;
  }

  return `${recommendedLabel} is preferred because it balances cost, timing, and care around ${primaryChallenge}.`;
}

export function analyzeTask(
  input: SampleAnalysisInput,
  recommendedLabel: string | null = null,
): TaskInsight {
  const signals = selectedSignalProfiles(input.taskSignalIds);
  const primaryChallenge =
    signals[0]?.challenge ?? CATEGORY_FALLBACK_CHALLENGE[input.taskCategory];

  return {
    categoryLabel: CATEGORY_LABELS[input.taskCategory],
    complexityLabel: COMPLEXITY_LABELS[input.complexityBand],
    effectiveComplexity: effectiveComplexity(input.complexityBand, signals),
    signals: signals.map(({ id, label, challenge }) => ({
      id,
      label,
      challenge,
    })),
    primaryChallenge,
    rationale: routeRationale({
      recommendedLabel,
      primaryChallenge,
    }),
  };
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
  const signals = selectedSignalProfiles(input.taskSignalIds);
  const complexity = effectiveComplexity(input.complexityBand, signals);
  const adjustments = signalAdjustments(signals);
  const scale = 0.55 + complexity * 0.9;
  const { delayCost, missByOption } = urgencyParams(input.deadlineUrgency);
  const reviewMultiplier = adjustments.reviewMultiplier;

  return [
    {
      optionType: "intern_only",
      internHours: Math.round(80 * scale),
      supervisionHours: Math.round(12 * scale * reviewMultiplier),
      trainingHours: Math.round(10 * scale),
      softwareCost: 300,
      expectedQuality: clamp(0.82 - complexity * 0.08, 0.55, 0.9),
      expectedTimeHours: Math.round(80 * scale),
      riskScore: clamp(
        0.28 + complexity * 0.15 + adjustments.aiRiskBump * 0.3,
        0,
        1,
      ),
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
      riskScore: clamp(
        0.12 + complexity * 0.08 + adjustments.aiRiskBump * 0.15,
        0,
        1,
      ),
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
      riskScore: clamp(
        0.18 + complexity * 0.1 + adjustments.aiRiskBump * 0.2,
        0,
        1,
      ),
      confidence: 0.75,
      deadlineMissProbability: missByOption.contractor_only,
      delayCost,
    },
    {
      optionType: "ai_only",
      aiUsageCost: Math.round(600 * scale),
      reviewHours: Math.round(8 * scale * reviewMultiplier),
      setupCost: 540,
      expectedQuality: clamp(
        0.78 - complexity * 0.12 - adjustments.aiQualityPenalty,
        0.5,
        0.85,
      ),
      expectedTimeHours: Math.round(20 * scale),
      riskScore: clamp(
        0.32 + complexity * 0.18 + adjustments.aiRiskBump,
        0,
        1,
      ),
      confidence: 0.6,
      deadlineMissProbability: missByOption.ai_only,
      delayCost,
      errorProbability: 0.25,
      lateDetectionProbability: 0.4,
      correctionCost: 400,
    },
    {
      optionType: "hybrid_intern_ai",
      // Keep hybrid leaner than human-only so it can win on cost and turnaround
      // when quality clears — the marketing demo should not recommend a
      // dominated route.
      internHours: Math.round(28 * scale),
      supervisionHours: Math.round(6 * scale * reviewMultiplier),
      trainingHours: Math.round(4 * scale),
      aiUsageCost: Math.round(280 * scale),
      reviewHours: Math.round(3 * scale * reviewMultiplier),
      softwareCost: 300,
      expectedQuality: clamp(
        0.9 - complexity * 0.09 - adjustments.aiQualityPenalty * 0.15,
        0.65,
        0.93,
      ),
      expectedTimeHours: Math.round(28 * scale),
      riskScore: clamp(
        0.2 + complexity * 0.1 + adjustments.aiRiskBump * 0.4,
        0,
        1,
      ),
      confidence: 0.74,
      deadlineMissProbability: missByOption.hybrid_intern_ai,
      delayCost,
      learningValue: 200,
    },
  ];
}

export function runSampleAnalysis(
  input: SampleAnalysisInput,
): SampleAnalysisOutput {
  const estimates = buildSampleEstimates(input);
  const qualityThreshold = 0.8;

  const ctx: DecisionContext = {
    businessValue: SAMPLE_BUSINESS_VALUE,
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
    SAMPLE_BUSINESS_VALUE,
  );

  const rows: SampleRow[] = decision.rankedOptions
    .filter((row) => PUBLIC_OPTIONS.includes(row.optionType))
    .map((row) => ({
      optionType: row.optionType,
      label: OPTION_LABELS[row.optionType],
      expectedTotalCost: row.expectedTotalCost,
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
  const recommendedLabel = recommended
    ? OPTION_LABELS[recommended.optionType]
    : null;

  return {
    input,
    taskInsight: analyzeTask(input, recommendedLabel),
    recommendedOption: recommended?.optionType ?? null,
    recommendedLabel,
    confidence: recommended?.confidence ?? decision.confidence,
    requiresHumanReview: true,
    warnings: decision.warnings.filter(
      (w) =>
        !w.toLowerCase().includes("protected") &&
        !w.toLowerCase().includes("automated hiring"),
    ),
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
  };
}

export function optionLabel(optionType: OptionType): string {
  return OPTION_LABELS[optionType];
}
