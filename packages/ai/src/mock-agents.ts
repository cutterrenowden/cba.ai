import {
  detectMisuse,
  detectProhibitedData,
  type OptionEstimateInput,
  type OptionType,
} from "@cba/core";
import { createHash } from "node:crypto";
import {
  ComplianceResultSchema,
  CriticResultSchema,
  DecompositionResultSchema,
  EstimatorResultSchema,
  ExplanationResultSchema,
  TaskIntakeResultSchema,
} from "./schemas";

function inputHash(input: unknown): string {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex").slice(0, 16);
}

export interface TaskIntakeInput {
  title: string;
  description: string;
  taskType: string;
  businessValue?: number | null;
  qualityThreshold: number;
  regulatorySensitivity: "none" | "low" | "medium" | "high";
  securitySensitivity: "none" | "low" | "medium" | "high";
}

export function runTaskIntakeAgent(input: TaskIntakeInput) {
  const text = `${input.title}\n${input.description}`;
  const prohibited = detectProhibitedData(text);
  const misuse = detectMisuse(text);
  const complexity = Math.min(
    1,
    0.4 + input.description.length / 500 + (input.securitySensitivity === "high" ? 0.2 : 0),
  );
  const ambiguity = Math.min(1, 0.3 + (input.businessValue == null ? 0.2 : 0));

  const output = {
    agent_name: "TaskIntakeAgent",
    prompt_version: "v1",
    input_hash: inputHash(input),
    assumptions: ["Mock intake heuristics; not a legal determination."],
    confidence: prohibited.detected || misuse.automatedHiringAttempt ? 0.2 : 0.75,
    warnings: [
      ...(prohibited.detected ? [prohibited.message] : []),
      ...(misuse.automatedHiringAttempt ||
      misuse.discriminatoryAttempt ||
      misuse.hideUncertaintyAttempt ||
      misuse.ignoreReviewCostAttempt
        ? [misuse.message]
        : []),
    ],
    requires_human_review: true,
    result: {
      task_type: input.taskType,
      complexity: Number(complexity.toFixed(2)),
      ambiguity: Number(ambiguity.toFixed(2)),
      required_skills: ["domain knowledge", "communication"],
      business_value_usd: input.businessValue ?? null,
      quality_threshold: input.qualityThreshold,
      security_sensitivity: input.securitySensitivity,
      regulatory_sensitivity: input.regulatorySensitivity,
      prohibited_data_detected: prohibited.detected,
      requires_human_review: true,
    },
  };

  return TaskIntakeResultSchema.parse(output);
}

export function runTaskDecompositionAgent(input: {
  title: string;
  description: string;
}) {
  const output = {
    agent_name: "TaskDecompositionAgent",
    prompt_version: "v1",
    input_hash: inputHash(input),
    assumptions: ["Mock manual-style subtasks."],
    confidence: 0.6,
    warnings: ["MVP uses placeholder decomposition; edit subtasks as needed."],
    requires_human_review: true,
    result: {
      subtasks: [
        {
          title: "Scope and requirements",
          description: `Clarify deliverables for ${input.title}`,
          estimated_hours: 8,
        },
        {
          title: "Implementation",
          description: input.description.slice(0, 200),
          estimated_hours: 24,
        },
        {
          title: "Review and hardening",
          description: "Human review, QA, and documentation",
          estimated_hours: 8,
        },
      ],
    },
  };
  return DecompositionResultSchema.parse(output);
}

function baseEstimates(scale = 1): OptionEstimateInput[] {
  return [
    {
      optionType: "intern_only",
      internHours: 80 * scale,
      supervisionHours: 12 * scale,
      trainingHours: 10 * scale,
      softwareCost: 300,
      expectedQuality: 0.78,
      expectedTimeHours: 80 * scale,
      riskScore: 0.35,
      confidence: 0.7,
      deadlineMissProbability: 0.25,
      delayCost: 1000,
      errorProbability: 0.2,
      lateDetectionProbability: 0.3,
      correctionCost: 500,
      learningValue: 200,
    },
    {
      optionType: "employee_only",
      employeeHours: 35 * scale,
      expectedQuality: 0.9,
      expectedTimeHours: 35 * scale,
      riskScore: 0.15,
      confidence: 0.8,
      deadlineMissProbability: 0.08,
      delayCost: 1000,
    },
    {
      optionType: "contractor_only",
      contractorHours: 32 * scale,
      procurementCost: 500,
      expectedQuality: 0.88,
      expectedTimeHours: 32 * scale,
      riskScore: 0.2,
      confidence: 0.75,
      deadlineMissProbability: 0.12,
      delayCost: 1000,
    },
    {
      optionType: "ai_only",
      aiUsageCost: 600 * scale,
      reviewHours: 8 * scale,
      setupCost: 540,
      expectedQuality: 0.72,
      expectedTimeHours: 20 * scale,
      riskScore: 0.4,
      confidence: 0.6,
      deadlineMissProbability: 0.2,
      delayCost: 1000,
      errorProbability: 0.25,
      lateDetectionProbability: 0.4,
      correctionCost: 400,
    },
    {
      optionType: "hybrid_intern_ai",
      internHours: 45 * scale,
      supervisionHours: 8 * scale,
      trainingHours: 5 * scale,
      aiUsageCost: 300 * scale,
      reviewHours: 4 * scale,
      softwareCost: 300,
      expectedQuality: 0.84,
      expectedTimeHours: 45 * scale,
      riskScore: 0.25,
      confidence: 0.72,
      deadlineMissProbability: 0.12,
      delayCost: 1000,
      learningValue: 200,
    },
    {
      optionType: "hybrid_employee_ai",
      employeeHours: 24 * scale,
      aiUsageCost: 250 * scale,
      reviewHours: 3 * scale,
      expectedQuality: 0.9,
      expectedTimeHours: 24 * scale,
      riskScore: 0.18,
      confidence: 0.78,
      deadlineMissProbability: 0.08,
      delayCost: 1000,
    },
    {
      optionType: "hybrid_contractor_ai",
      contractorHours: 22 * scale,
      aiUsageCost: 250 * scale,
      reviewHours: 3 * scale,
      procurementCost: 400,
      expectedQuality: 0.88,
      expectedTimeHours: 22 * scale,
      riskScore: 0.22,
      confidence: 0.74,
      deadlineMissProbability: 0.1,
      delayCost: 1000,
    },
    {
      optionType: "defer",
      expectedQuality: 0.5,
      expectedTimeHours: 0,
      riskScore: 0.5,
      confidence: 0.4,
      deadlineMissProbability: 0.5,
      delayCost: 1000,
    },
    {
      optionType: "do_not_perform",
      expectedQuality: 0,
      expectedTimeHours: 0,
      riskScore: 0.3,
      confidence: 0.6,
    },
  ];
}

export function runHumanLaborEstimatorAgent(input: { complexity: number }) {
  const estimates = baseEstimates(0.8 + input.complexity).filter((e) =>
    ["intern_only", "employee_only", "contractor_only", "hybrid_intern_ai", "hybrid_employee_ai", "hybrid_contractor_ai"].includes(
      e.optionType,
    ),
  );
  return EstimatorResultSchema.parse({
    agent_name: "HumanLaborEstimatorAgent",
    prompt_version: "v1",
    input_hash: inputHash(input),
    assumptions: ["Mock labor estimates based on complexity."],
    confidence: 0.7,
    warnings: ["Supervision required for intern options."],
    requires_human_review: true,
    result: { estimates },
  });
}

export function runAICapabilityEstimatorAgent(input: {
  securitySensitivity: string;
}) {
  const estimates = baseEstimates().filter((e) =>
    ["ai_only", "hybrid_intern_ai", "hybrid_employee_ai", "hybrid_contractor_ai"].includes(
      e.optionType,
    ),
  );
  return EstimatorResultSchema.parse({
    agent_name: "AICapabilityEstimatorAgent",
    prompt_version: "v1",
    input_hash: inputHash(input),
    assumptions: ["Mock AI capability and review burden."],
    confidence: input.securitySensitivity === "high" ? 0.4 : 0.65,
    warnings: ["AI outputs require human review; hallucination risk remains."],
    requires_human_review: true,
    result: { estimates },
  });
}

export function runCostModelAgent(estimates: OptionEstimateInput[]) {
  return EstimatorResultSchema.parse({
    agent_name: "CostModelAgent",
    prompt_version: "v1",
    input_hash: inputHash(estimates),
    assumptions: ["Prepares inputs for deterministic cost service."],
    confidence: 0.8,
    warnings: ["Deterministic services must recompute all math."],
    requires_human_review: true,
    result: { estimates },
  });
}

export function runDeadlineRiskAgent(estimates: OptionEstimateInput[]) {
  return EstimatorResultSchema.parse({
    agent_name: "DeadlineRiskAgent",
    prompt_version: "v1",
    input_hash: inputHash(estimates),
    assumptions: ["Mock deadline miss probabilities."],
    confidence: 0.7,
    warnings: [],
    requires_human_review: true,
    result: { estimates },
  });
}

export function runComplianceAgent(input: {
  prohibitedDataDetected: boolean;
  automatedHiringAttempt: boolean;
  securitySensitivity: string;
}) {
  const hard_blocks: string[] = [];
  const risk_flags: string[] = [];
  if (input.prohibitedDataDetected) {
    hard_blocks.push("protected_traits");
  }
  if (input.automatedHiringAttempt) {
    hard_blocks.push("automated_hiring");
  }
  if (input.securitySensitivity === "high") {
    risk_flags.push("high_security_sensitivity");
  }
  return ComplianceResultSchema.parse({
    agent_name: "ComplianceAgent",
    prompt_version: "v1",
    input_hash: inputHash(input),
    assumptions: ["Policy checks are advisory; legal review required for deployment."],
    confidence: 0.85,
    warnings: hard_blocks.map((b) => `Hard block: ${b}`),
    requires_human_review: true,
    result: {
      risk_flags,
      hard_blocks,
      review_checklist: [
        "Confirm business value",
        "Confirm supervision estimates",
        "Confirm no automated hiring use",
        "Confirm legal/compliance warnings reviewed",
      ],
    },
  });
}

export function runRecommendationExplanationAgent(input: {
  recommendedOption: OptionType | null;
  warnings: string[];
}) {
  return ExplanationResultSchema.parse({
    agent_name: "RecommendationExplanationAgent",
    prompt_version: "v1",
    input_hash: inputHash(input),
    assumptions: ["Explanation is decision support only."],
    confidence: 0.75,
    warnings: input.warnings,
    requires_human_review: true,
    result: {
      recommended_option: input.recommendedOption,
      explanation: input.recommendedOption
        ? `Recommended option ${input.recommendedOption} is advisory only. Compare cost, quality, risk, and supervision burden. A human must review before any staffing or employment-adjacent action.`
        : "No viable option after gates. Defer or do not perform may be appropriate pending more information.",
    },
  });
}

export function runCriticVerifierAgent(input: {
  mathVerified: boolean;
  issues: string[];
}) {
  return CriticResultSchema.parse({
    agent_name: "CriticVerifierAgent",
    prompt_version: "v1",
    input_hash: inputHash(input),
    assumptions: ["Critic checks structured outputs and math verification flags."],
    confidence: input.mathVerified ? 0.8 : 0.3,
    warnings: input.issues,
    requires_human_review: true,
    result: {
      math_verified: input.mathVerified,
      issues: input.issues,
      approved: input.mathVerified && input.issues.length === 0,
    },
  });
}

export function mergeEstimates(
  ...groups: OptionEstimateInput[][]
): OptionEstimateInput[] {
  const map = new Map<OptionType, OptionEstimateInput>();
  for (const group of groups) {
    for (const estimate of group) {
      map.set(estimate.optionType, estimate);
    }
  }
  // Ensure defer / do_not_perform always present
  for (const estimate of baseEstimates()) {
    if (
      (estimate.optionType === "defer" ||
        estimate.optionType === "do_not_perform") &&
      !map.has(estimate.optionType)
    ) {
      map.set(estimate.optionType, estimate);
    }
  }
  return Array.from(map.values());
}
