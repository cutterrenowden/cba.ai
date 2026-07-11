/**
 * Contract-shaped report services for the /api/v1 export endpoints.
 * Wraps the existing exportReport machinery (review-gated), addressing
 * recommendations through their planning analysis.
 */
import {
  type ReportExportResponse,
  type ReportFormat,
  type ReportsResponse,
} from "@cba/contracts";
import { requiresHumanReviewForExport } from "@cba/core";
import { prisma } from "@cba/db";

import { exportReport } from "./reports";
import { assertCan, type SessionUser } from "./rbac";

/** Export blocked because required human review is unresolved (HTTP 409). */
export class ReviewRequiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReviewRequiredError";
  }
}

/**
 * POST /api/v1/analyses/:id/export — export the decision-support report for
 * the analysis's recommendation. Blocked with ReviewRequiredError until a
 * required human review is approved or overridden. Tenant-scoped.
 */
export async function exportAnalysisReport(
  user: SessionUser,
  analysisId: string,
  format: ReportFormat,
): Promise<ReportExportResponse> {
  assertCan(user, "exportReports");
  const analysis = await prisma.planningAnalysis.findFirst({
    where: { id: analysisId, companyId: user.companyId },
    include: { analysisRun: { include: { recommendation: true } } },
  });
  if (!analysis) throw new Error("NotFound: planning analysis");
  const recommendation = analysis.analysisRun.recommendation;
  if (!recommendation) throw new Error("NotFound: recommendation for analysis");

  const gate = requiresHumanReviewForExport({
    requiresHumanReview: recommendation.requiresHumanReview,
    reviewStatus: recommendation.reviewStatus,
  });
  if (!gate.allowed) {
    throw new ReviewRequiredError(
      gate.reason ?? "Human review is required and unresolved. Final report export is blocked.",
    );
  }

  const report = await exportReport(user, recommendation.id, format);
  return {
    id: report.id,
    analysisId: analysis.id,
    recommendationId: recommendation.id,
    format,
    content: report.content,
    createdAt: report.createdAt.toISOString(),
  };
}

/** GET /api/v1/reports — the company's exported reports, newest first. */
export async function listReports(user: SessionUser): Promise<ReportsResponse> {
  assertCan(user, "exportReports");
  const rows = await prisma.reportExport.findMany({
    where: { recommendation: { analysisRun: { companyId: user.companyId } } },
    include: {
      recommendation: {
        include: { analysisRun: { include: { planningAnalysis: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return {
    reports: rows.map((row) => ({
      id: row.id,
      analysisId: row.recommendation.analysisRun.planningAnalysis?.id ?? null,
      recommendationId: row.recommendationId,
      format: (row.format === "json" ? "json" : "markdown") as ReportFormat,
      content: row.content,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}
