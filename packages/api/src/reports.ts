import type {
  AnalysisResponse,
  PublicScenarioSet,
  RecomputeOverrides,
} from "@cba/contracts";
import { requiresHumanReviewForExport } from "@cba/core";
import { prisma } from "@cba/db";
import { writeAuditLog } from "./audit";
import { deriveEvidenceFromStored } from "./evidence";
import { renderDecisionBrief } from "./report-brief";
import type { SessionUser } from "./rbac";
import { assertCan } from "./rbac";

export async function exportReport(
  user: SessionUser,
  recommendationId: string,
  format: "markdown" | "json",
) {
  assertCan(user, "exportReports");

  const recommendation = await prisma.recommendation.findFirst({
    where: {
      id: recommendationId,
      analysisRun: { companyId: user.companyId },
    },
    include: {
      analysisRun: { include: { planningAnalysis: true } },
      reviewDecisions: {
        orderBy: { createdAt: "desc" },
        include: { reviewer: { select: { name: true, email: true } } },
      },
    },
  });
  if (!recommendation) throw new Error("Recommendation not found");

  const gate = requiresHumanReviewForExport({
    requiresHumanReview: recommendation.requiresHumanReview,
    reviewStatus: recommendation.reviewStatus,
  });
  if (!gate.allowed) {
    throw new Error(gate.reason ?? "human_review_required");
  }

  const analysis = recommendation.analysisRun.planningAnalysis;
  const parent = analysis?.parentId
    ? await prisma.planningAnalysis.findFirst({
        where: { id: analysis.parentId, companyId: user.companyId },
        select: { goal: true },
      })
    : null;

  const payload = {
    recommendation_id: recommendation.id,
    analysis_run_id: recommendation.analysisRunId,
    goal: analysis?.goal ?? null,
    parent_analysis_id: analysis?.parentId ?? null,
    recompute_overrides: analysis?.overridesJson ?? null,
    recommended_option: recommendation.recommendedOption,
    ranked_options: recommendation.rankedOptionsJson,
    sensitivity: recommendation.sensitivityJson,
    assumptions: recommendation.assumptionsJson,
    warnings: recommendation.warningsJson,
    confidence: recommendation.confidence,
    requires_human_review: recommendation.requiresHumanReview,
    review_status: recommendation.reviewStatus,
    explanation: recommendation.explanation,
    json_summary: recommendation.jsonSummary,
    review_decisions: recommendation.reviewDecisions.map((d) => ({
      decision: d.decision,
      reasonCode: d.reasonCode,
      reason: d.reason,
      selectedOption: d.selectedOption,
      reviewer: { name: d.reviewer.name, email: d.reviewer.email },
      createdAt: d.createdAt,
    })),
    decision_support_only: true,
  };

  let content: string;
  if (format === "json") {
    content = JSON.stringify(payload, null, 2);
  } else if (analysis) {
    // Human-readable decision brief (see report-brief.ts): goal-titled,
    // decision-attributed, formatted currency, no raw JSON fences.
    content = renderDecisionBrief({
      goal: analysis.goal,
      analysisId: analysis.id,
      analysisCreatedAt: analysis.createdAt,
      exportedAt: new Date(),
      exportedBy: { name: user.name, email: user.email },
      overallConfidence: recommendation.confidence,
      completenessScore: analysis.completenessScore,
      reviewStatus: recommendation.reviewStatus,
      scenarioSet: analysis.scenarioSetJson as unknown as PublicScenarioSet,
      sensitivity: analysis.sensitivityJson as unknown as AnalysisResponse["sensitivity"],
      assumptions: analysis.assumptionsJson as unknown as AnalysisResponse["assumptions"],
      warnings: (analysis.warningsJson as string[]) ?? [],
      decisions: recommendation.reviewDecisions.map((d) => ({
        decision: d.decision,
        reasonCode: d.reasonCode,
        reason: d.reason,
        selectedOption: d.selectedOption,
        reviewerName: d.reviewer.name,
        createdAt: d.createdAt,
      })),
      parentId: analysis.parentId,
      parentGoal: parent?.goal ?? null,
      overrides: (analysis.overridesJson ?? null) as RecomputeOverrides | null,
      // Override-aware enforced deadline (audit BL-51): the stored policy
      // is what the engine tested plans against.
      deadlineWeeks:
        (analysis.normalizedInputsJson as { policy?: { deadlineWeeks?: number | null } } | null)
          ?.policy?.deadlineWeeks ?? null,
      evidence: deriveEvidenceFromStored(analysis),
      pricingFetchedAt: analysis.pricingFetchedAt,
      engineVersion: analysis.engineVersion,
    });
  } else {
    // Legacy task-intake recommendation without a planning analysis: keep
    // the original minimal markdown (there is no stored analysis data to
    // render a full decision brief from).
    const warnings = (recommendation.warningsJson as string[]) ?? [];
    content = [
      "# Decision Support Report",
      "",
      "> Decision support only. Not an automated hiring or employment decision.",
      "",
      `Recommendation ID: ${recommendation.id}`,
      `Recommended option: ${recommendation.recommendedOption}`,
      `Confidence: ${recommendation.confidence}`,
      `Review status: ${recommendation.reviewStatus}`,
      "",
      "## Explanation",
      recommendation.explanation,
      "",
      "## Warnings",
      ...warnings.map((w) => `- ${w}`),
    ].join("\n");
  }

  const report = await prisma.reportExport.create({
    data: {
      recommendationId: recommendation.id,
      format,
      content,
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "report.exported",
    targetId: report.id,
    payload: { format, recommendationId },
  });

  return report;
}
