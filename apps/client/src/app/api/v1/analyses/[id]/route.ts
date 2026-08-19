import { deleteAnalysis, getPlanningAnalysis } from "@cba/api";
import type { NextRequest } from "next/server";

import { apiError, ok, requireSession, toErrorResponse, withApi } from "../../_lib/handler";

/** GET /api/v1/analyses/:id - read one analysis. Auth: viewRecommendations. */
export const GET = withApi(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const { id } = await params;
    const analysis = await getPlanningAnalysis(session.user, id);
    if (!analysis) return apiError("NOT_FOUND", "Planning analysis not found.");
    return ok(analysis);
  } catch (err) {
    return toErrorResponse(err);
  }
});

/**
 * DELETE /api/v1/analyses/:id - permanently deletes one analysis and its
 * recompute lineage (recommendations, reviews, exports, outcomes). Tenant-
 * scoped and audited. Auth: deleteAnalyses.
 */
export const DELETE = withApi(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const { id } = await params;
    const result = await deleteAnalysis(session.user, id);
    return ok(result);
  } catch (err) {
    return toErrorResponse(err);
  }
});
