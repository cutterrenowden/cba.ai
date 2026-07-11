import { listExternalWorkItems } from "@cba/api";

import { ok, requireSession, toErrorResponse } from "../_lib/handler";

/**
 * GET /api/v1/work-items — synced tracker items in their normalized
 * WorkItemInput shape, for selection UIs. Analyses should reference these
 * via CreateAnalysisRequest.workItemSource instead of echoing contents back.
 * Auth: viewRecommendations.
 */
export async function GET() {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    return ok({ items: await listExternalWorkItems(session.user) });
  } catch (err) {
    return toErrorResponse(err);
  }
}
