import { getCapacityReport } from "@cba/api";

import { ok, requireSession, toErrorResponse } from "../_lib/handler";

/**
 * GET /api/v1/capacity — utilization, bottlenecks, and intern planning over
 * the organization's resource profiles. Role-level aggregates only; always
 * requiresHumanReview. Auth: viewRecommendations.
 */
export async function GET() {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    return ok(await getCapacityReport(session.user));
  } catch (err) {
    return toErrorResponse(err);
  }
}
