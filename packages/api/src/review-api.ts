/**
 * Contract-shaped review services for the /api/v1 review endpoints.
 * Wraps the existing submitReviewDecision machinery, addressing
 * recommendations through their planning analysis.
 */
import {
  type PendingReview,
  type ReviewDecisionResponse,
  type ReviewsResponse,
  type SubmitReviewRequest,
} from "@cba/contracts";
import { prisma } from "@cba/db";

import { storedRecommendedPlanId } from "./planning-map";
import { assertCan, type SessionUser } from "./rbac";
import { submitReviewDecision } from "./review";

/**
 * GET /api/v1/reviews — recommendations awaiting human review for the
 * caller's company (pending or info_requested), newest first.
 */
export async function listPendingReviews(user: SessionUser): Promise<ReviewsResponse> {
  assertCan(user, "viewRecommendations");
  const rows = await prisma.recommendation.findMany({
    where: {
      analysisRun: { companyId: user.companyId },
      requiresHumanReview: true,
      reviewStatus: { in: ["pending", "info_requested"] },
    },
    include: { analysisRun: { include: { planningAnalysis: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const reviews: PendingReview[] = rows.map((row) => ({
    analysisId: row.analysisRun.planningAnalysis?.id ?? null,
    recommendationId: row.id,
    goal: row.analysisRun.planningAnalysis?.goal ?? null,
    requiresHumanReview: row.requiresHumanReview,
    reviewStatus: row.reviewStatus,
    confidence: row.confidence,
    // The stored plan id ("ai_heavy@0.7") keeps the scope qualifier in the
    // queue's display name; the Recommendation row's bare template id is
    // the legacy fallback (audit 03-vp-eng-buyer-V1-N3 / 05-cfo-v1-02).
    recommendedOption:
      storedRecommendedPlanId(row.analysisRun.planningAnalysis) ?? row.recommendedOption,
    createdAt: row.createdAt.toISOString(),
    // Version lineage so recomputed what-if versions are distinguishable
    // from their baseline in the queue (presentation metadata only).
    parentAnalysisId: row.analysisRun.planningAnalysis?.parentId ?? null,
    overrides: (row.analysisRun.planningAnalysis?.overridesJson ??
      null) as PendingReview["overrides"],
  }));
  return { reviews };
}

/**
 * POST /api/v1/analyses/:id/review — record a review decision on the
 * recommendation belonging to the planning analysis. Tenant-scoped: the
 * analysis must belong to the caller's company.
 */
export async function submitAnalysisReview(
  user: SessionUser,
  analysisId: string,
  input: SubmitReviewRequest,
): Promise<ReviewDecisionResponse> {
  const analysis = await prisma.planningAnalysis.findFirst({
    where: { id: analysisId, companyId: user.companyId },
    include: { analysisRun: { include: { recommendation: true } } },
  });
  if (!analysis) throw new Error("NotFound: planning analysis");
  const recommendation = analysis.analysisRun.recommendation;
  if (!recommendation) throw new Error("NotFound: recommendation for analysis");

  const decision = await submitReviewDecision(user, {
    recommendationId: recommendation.id,
    decision: input.decision,
    reasonCode: input.reasonCode,
    reason: input.reason,
    selectedOption: input.selectedOption,
    changedAssumptions: input.changedAssumptions,
  });

  const updated = await prisma.recommendation.findUniqueOrThrow({
    where: { id: recommendation.id },
    select: { reviewStatus: true },
  });

  return {
    decisionId: decision.id,
    analysisId: analysis.id,
    recommendationId: recommendation.id,
    decision: input.decision,
    reviewStatus: updated.reviewStatus,
    reasonCode: input.reasonCode,
    createdAt: decision.createdAt.toISOString(),
  };
}
