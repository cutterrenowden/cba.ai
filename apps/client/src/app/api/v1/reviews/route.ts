import { listPendingReviews } from "@cba/api";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/**
 * GET /api/v1/reviews — recommendations awaiting human review (pending or
 * info_requested), newest first. Auth: viewRecommendations.
 */
export const GET = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    return ok(await listPendingReviews(session.user));
  } catch (err) {
    return toErrorResponse(err);
  }
});
