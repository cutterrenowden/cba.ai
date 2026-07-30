import { prisma, type ReviewDecisionType } from "@cba/db";
import { writeAuditLog } from "./audit";
import type { SessionUser } from "./rbac";
import { assertCan } from "./rbac";

export async function submitReviewDecision(
  user: SessionUser,
  input: {
    recommendationId: string;
    decision: ReviewDecisionType;
    reasonCode: string;
    reason: string;
    selectedOption?: string;
    changedAssumptions?: Record<string, unknown>;
  },
) {
  assertCan(user, "reviewRecommendations");

  if (!input.reasonCode.trim() || !input.reason.trim()) {
    throw new Error("Reason code and explanation are required");
  }

  const recommendation = await prisma.recommendation.findFirst({
    where: {
      id: input.recommendationId,
      analysisRun: { companyId: user.companyId },
    },
    include: { analysisRun: { include: { planningAnalysis: true } } },
  });
  if (!recommendation) throw new Error("Recommendation not found");

  // A selected option must name a real stored candidate: outcomes attach to
  // it later, so a typo here would silently break forecast-vs-actual
  // attribution. Legacy runs without a stored scenario set skip the check.
  if (input.selectedOption) {
    const set = recommendation.analysisRun.planningAnalysis?.scenarioSetJson as
      | { candidates?: Array<{ id: string }> }
      | null
      | undefined;
    if (set?.candidates && !set.candidates.some((c) => c.id === input.selectedOption)) {
      throw new Error(
        `Validation: selectedOption "${input.selectedOption}" is not a stored candidate plan of this analysis.`,
      );
    }
  }

  const previousSnapshot = {
    recommendedOption: recommendation.recommendedOption,
    rankedOptionsJson: recommendation.rankedOptionsJson,
    reviewStatus: recommendation.reviewStatus,
    confidence: recommendation.confidence,
  };

  const reviewStatus =
    input.decision === "approve"
      ? "approved"
      : input.decision === "reject"
        ? "rejected"
        : input.decision === "override"
          ? "overridden"
          : "info_requested";

  const decision = await prisma.reviewDecision.create({
    data: {
      recommendationId: recommendation.id,
      reviewerId: user.id,
      decision: input.decision,
      reasonCode: input.reasonCode,
      reason: input.reason,
      selectedOption: input.selectedOption,
      previousSnapshot: JSON.parse(JSON.stringify(previousSnapshot)),
      changedAssumptions: input.changedAssumptions
        ? JSON.parse(JSON.stringify(input.changedAssumptions))
        : undefined,
    },
  });

  await prisma.recommendation.update({
    where: { id: recommendation.id },
    data: {
      reviewStatus,
      recommendedOption:
        input.decision === "override" && input.selectedOption
          ? input.selectedOption
          : recommendation.recommendedOption,
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType:
      input.decision === "override"
        ? "review.override"
        : "review.decision",
    targetId: decision.id,
    payload: {
      recommendationId: recommendation.id,
      decision: input.decision,
      reasonCode: input.reasonCode,
    },
  });

  return decision;
}
