import { submitAnalysisReview, SubmitReviewRequestSchema } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";

/**
 * POST /api/v1/analyses/:id/review — record a human review decision
 * (approve/reject/override/request_info) on the analysis's recommendation.
 * reasonCode + reason are mandatory; selectedOption is required for
 * override. Auth: reviewRecommendations.
 */
export const POST = withApi(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const { id } = await params;
    const body = SubmitReviewRequestSchema.parse(await request.json());
    const decision = await submitAnalysisReview(session.user, id, body);
    return ok(decision, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});
