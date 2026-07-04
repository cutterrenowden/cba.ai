import { requiresHumanReviewForExport } from "@cba/core";
import { prisma } from "@cba/db";
import { writeAuditLog } from "./audit";
import { notifySlack } from "./slack";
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
      analysisRun: true,
      reviewDecisions: true,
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

  const payload = {
    recommendation_id: recommendation.id,
    analysis_run_id: recommendation.analysisRunId,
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
      createdAt: d.createdAt,
    })),
    decision_support_only: true,
  };

  let content: string;
  if (format === "json") {
    content = JSON.stringify(payload, null, 2);
  } else {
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
      "",
      "## Assumptions",
      "```json",
      JSON.stringify(recommendation.assumptionsJson, null, 2),
      "```",
      "",
      "## Sensitivity drivers",
      "```json",
      JSON.stringify(recommendation.sensitivityJson, null, 2),
      "```",
      "",
      "## Ranked options",
      "```json",
      JSON.stringify(recommendation.rankedOptionsJson, null, 2),
      "```",
      "",
      "## Machine-readable summary",
      "```json",
      JSON.stringify(recommendation.jsonSummary, null, 2),
      "```",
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

  await notifySlack(user.companyId, {
    eventType: "report_exported",
    title: "Report exported",
    summary: `Report exported as ${format}`,
    deepLinkPath: `/reports`,
  });

  return report;
}
