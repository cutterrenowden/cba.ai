import {
  mergeEstimates,
  runAICapabilityEstimatorAgent,
  runComplianceAgent,
  runCostModelAgent,
  runCriticVerifierAgent,
  runDeadlineRiskAgent,
  runHumanLaborEstimatorAgent,
  runRecommendationExplanationAgent,
  runTaskIntakeAgent,
} from "@cba/ai";
import {
  DEFAULT_SCORING_WEIGHTS,
  detectMisuse,
  detectProhibitedData,
  runDecisionEngine,
  type DecisionContext,
  type ScoringWeights,
} from "@cba/core";
import { prisma, type SensitivityLevel } from "@cba/db";
import { loadRateAssumptions } from "./assumptions";
import { writeAuditLog } from "./audit";
import { notifySlack } from "./slack";
import type { SessionUser } from "./rbac";
import { assertCan } from "./rbac";

async function loadSettings(companyId: string) {
  const settings = await prisma.adminSettings.findUnique({
    where: { companyId },
  });
  return {
    weights: (settings?.scoringWeights as ScoringWeights) ??
      DEFAULT_SCORING_WEIGHTS,
    confidenceReviewThreshold: settings?.confidenceReviewThreshold ?? 0.7,
    deadlineMissPolicyThreshold: settings?.deadlineMissPolicyThreshold ?? 0.85,
    strategicOffsetCap: settings?.strategicOffsetCap ?? 50_000,
  };
}

export async function runTaskAnalysis(
  user: SessionUser,
  taskId: string,
) {
  assertCan(user, "runAnalysis");

  const task = await prisma.task.findFirst({
    where: { id: taskId, companyId: user.companyId },
  });
  if (!task) throw new Error("Task not found");

  const text = `${task.title}\n${task.description}`;
  const prohibited = detectProhibitedData(text);
  const misuse = detectMisuse(text);

  if (prohibited.detected || misuse.automatedHiringAttempt) {
    await writeAuditLog({
      companyId: user.companyId,
      actorId: user.id,
      eventType: prohibited.detected
        ? "prohibited_data.detected"
        : "misuse.automated_hiring_attempt",
      targetId: task.id,
      payload: {
        matches: prohibited.matches,
        misuse,
      },
    });
    await notifySlack(user.companyId, {
      eventType: "prohibited_data_warning",
      title: "Safety warning",
      summary: prohibited.detected
        ? "Prohibited data detected in task intake"
        : "Automated hiring misuse attempt detected",
      deepLinkPath: `/tasks/new`,
    });
  }

  const intake = runTaskIntakeAgent({
    title: task.title,
    description: task.description,
    taskType: task.taskType,
    businessValue: task.businessValue,
    qualityThreshold: task.qualityThreshold,
    regulatorySensitivity: task.regulatorySensitivity,
    securitySensitivity: task.securitySensitivity,
  });

  await prisma.task.update({
    where: { id: task.id },
    data: {
      prohibitedDataDetected: prohibited.detected,
      prohibitedDataMatches: prohibited.matches,
      misuseDetected:
        misuse.automatedHiringAttempt ||
        misuse.discriminatoryAttempt ||
        misuse.hideUncertaintyAttempt ||
        misuse.ignoreReviewCostAttempt,
      misuseMessage: misuse.message,
      complexity: intake.result.complexity,
      ambiguity: intake.result.ambiguity,
      profileJson: intake.result,
      requiresHumanReview: true,
    },
  });

  const labor = runHumanLaborEstimatorAgent({
    complexity: intake.result.complexity,
  });
  const ai = runAICapabilityEstimatorAgent({
    securitySensitivity: task.securitySensitivity,
  });
  const merged = mergeEstimates(labor.result.estimates, ai.result.estimates);
  const costModel = runCostModelAgent(merged);
  const deadline = runDeadlineRiskAgent(costModel.result.estimates);
  const compliance = runComplianceAgent({
    prohibitedDataDetected: prohibited.detected,
    automatedHiringAttempt: misuse.automatedHiringAttempt,
    securitySensitivity: task.securitySensitivity,
  });

  const rates = await loadRateAssumptions(user.companyId);
  const settings = await loadSettings(user.companyId);
  rates.strategicOffsetCap = settings.strategicOffsetCap;

  const ctx: DecisionContext = {
    businessValue: task.businessValue,
    qualityThreshold: task.qualityThreshold,
    regulatorySensitivity: task.regulatorySensitivity,
    securitySensitivity: task.securitySensitivity,
    jurisdictionClear: true,
    affectsPeopleOrStaffing: true,
    confidenceReviewThreshold: settings.confidenceReviewThreshold,
    deadlineMissPolicyThreshold: settings.deadlineMissPolicyThreshold,
    prohibitedDataDetected: prohibited.detected,
    automatedHiringAttempt:
      misuse.automatedHiringAttempt || misuse.discriminatoryAttempt,
    rates,
    weights: settings.weights,
  };

  const decision = runDecisionEngine(
    deadline.result.estimates,
    ctx,
    task.businessValue,
  );

  const explanation = runRecommendationExplanationAgent({
    recommendedOption: decision.recommendedOption?.optionType ?? null,
    warnings: decision.warnings,
  });

  const critic = runCriticVerifierAgent({
    mathVerified: true,
    issues: compliance.result.hard_blocks,
  });

  const run = await prisma.analysisRun.create({
    data: {
      companyId: user.companyId,
      initiatedById: user.id,
      taskId: task.id,
      mode: "task_level",
      status: decision.requiresHumanReview ? "review_required" : "complete",
      modelVersions: { agents: "mock-v1", core: "0.1.0" },
      estimatesJson: JSON.parse(JSON.stringify(deadline.result.estimates)),
      decisionJson: JSON.parse(JSON.stringify(decision)),
      completedAt: new Date(),
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "analysis_run.created",
    targetId: run.id,
    payload: { taskId: task.id },
  });

  const recommendation = await prisma.recommendation.create({
    data: {
      analysisRunId: run.id,
      recommendedOption: decision.recommendedOption?.optionType ?? null,
      rankedOptionsJson: JSON.parse(JSON.stringify(decision.rankedOptions)),
      sensitivityJson: JSON.parse(JSON.stringify(decision.sensitivityDrivers)),
      assumptionsJson: JSON.parse(JSON.stringify(rates)),
      warningsJson: [
        ...decision.warnings,
        ...(critic.result.issues ?? []),
      ],
      confidence: decision.confidence,
      requiresHumanReview: decision.requiresHumanReview,
      reviewStatus: decision.requiresHumanReview ? "pending" : "not_required",
      explanation: explanation.result.explanation,
      jsonSummary: {
        recommended_option: decision.recommendedOption?.optionType ?? null,
        expected_cost: decision.recommendedOption?.expectedTotalCost ?? null,
        expected_roi: decision.recommendedOption?.roi ?? null,
        confidence: decision.confidence,
        requires_human_review: decision.requiresHumanReview,
        critic_approved: critic.result.approved,
      },
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "recommendation.generated",
    targetId: recommendation.id,
    payload: {
      recommendedOption: recommendation.recommendedOption,
      requiresHumanReview: recommendation.requiresHumanReview,
    },
  });

  await notifySlack(user.companyId, {
    eventType: "analysis_completed",
    title: "Analysis completed",
    summary: `Task analysis ready (${recommendation.recommendedOption ?? "no option"})`,
    deepLinkPath: `/recommendations/${recommendation.id}`,
  });

  if (recommendation.requiresHumanReview) {
    await notifySlack(user.companyId, {
      eventType: "human_review_requested",
      title: "Human review requested",
      summary: "A recommendation requires human review before export",
      deepLinkPath: `/recommendations/${recommendation.id}/review`,
    });
  }

  return { run, recommendation };
}

export async function runProgramAnalysis(
  user: SessionUser,
  programId: string,
) {
  assertCan(user, "runAnalysis");
  const program = await prisma.internshipProgram.findFirst({
    where: { id: programId, companyId: user.companyId },
  });
  if (!program) throw new Error("Program not found");

  const rates = await loadRateAssumptions(user.companyId);
  const settings = await loadSettings(user.companyId);
  rates.strategicOffsetCap = settings.strategicOffsetCap;

  const totalInternHours =
    program.internCount * program.hoursPerWeek * program.durationWeeks;
  const supervisionHours =
    program.supervisionCapacityHoursPerWeek * program.durationWeeks;
  const trainingHours = 30;

  const estimates = [
    {
      optionType: "intern_only" as const,
      internHours: totalInternHours,
      supervisionHours,
      trainingHours,
      recruitingCost: 6000,
      equipmentCost: 4000,
      learningValue: program.learningValueOffset,
      talentPipelineValue: program.talentPipelineOffset,
      expectedQuality: 0.8,
      expectedTimeHours: totalInternHours,
      riskScore: 0.3,
      confidence: 0.7,
    },
    {
      optionType: "do_not_perform" as const,
      expectedQuality: 0,
      expectedTimeHours: 0,
      riskScore: 0.2,
      confidence: 0.7,
    },
    {
      optionType: "defer" as const,
      expectedQuality: 0.5,
      expectedTimeHours: 0,
      riskScore: 0.4,
      confidence: 0.5,
    },
  ];

  const ctx: DecisionContext = {
    businessValue: program.businessValue,
    qualityThreshold: 0.75,
    regulatorySensitivity: "low" as SensitivityLevel,
    securitySensitivity: "low" as SensitivityLevel,
    jurisdictionClear: true,
    affectsPeopleOrStaffing: true,
    confidenceReviewThreshold: settings.confidenceReviewThreshold,
    deadlineMissPolicyThreshold: settings.deadlineMissPolicyThreshold,
    prohibitedDataDetected: false,
    automatedHiringAttempt: false,
    rates,
    weights: settings.weights,
  };

  const decision = runDecisionEngine(estimates, ctx, program.businessValue);
  const explanation = runRecommendationExplanationAgent({
    recommendedOption: decision.recommendedOption?.optionType ?? null,
    warnings: [
      ...decision.warnings,
      "Internship program analysis is program economics only, not candidate selection.",
    ],
  });

  const run = await prisma.analysisRun.create({
    data: {
      companyId: user.companyId,
      initiatedById: user.id,
      programId: program.id,
      mode: "internship_program",
      status: "review_required",
      modelVersions: { agents: "mock-v1", core: "0.1.0" },
      estimatesJson: JSON.parse(JSON.stringify(estimates)),
      decisionJson: JSON.parse(JSON.stringify(decision)),
      completedAt: new Date(),
    },
  });

  const recommendation = await prisma.recommendation.create({
    data: {
      analysisRunId: run.id,
      recommendedOption: decision.recommendedOption?.optionType ?? null,
      rankedOptionsJson: JSON.parse(JSON.stringify(decision.rankedOptions)),
      sensitivityJson: JSON.parse(JSON.stringify(decision.sensitivityDrivers)),
      assumptionsJson: JSON.parse(JSON.stringify(rates)),
      warningsJson: [
        "Program economics only — not candidate selection or ranking.",
        ...decision.warnings,
      ],
      confidence: decision.confidence,
      requiresHumanReview: true,
      reviewStatus: "pending",
      explanation: explanation.result.explanation,
      jsonSummary: {
        recommended_option: decision.recommendedOption?.optionType ?? null,
        expected_cost: decision.recommendedOption?.expectedTotalCost ?? null,
        expected_roi: decision.recommendedOption?.roi ?? null,
        confidence: decision.confidence,
        requires_human_review: true,
        mode: "internship_program",
      },
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "recommendation.generated",
    targetId: recommendation.id,
    payload: { programId: program.id },
  });

  return { run, recommendation };
}
