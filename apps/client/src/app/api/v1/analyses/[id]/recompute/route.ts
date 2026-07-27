import { recomputePlanningAnalysis, RecomputeRequestSchema } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";

/**
 * POST /api/v1/analyses/:id/recompute - deterministic re-run with
 * overrides. NEVER calls the LLM; safe to call on every assumption-slider
 * change. Creates a new analysis version referencing its parent.
 * Auth: runAnalysis.
 */
export const POST = withApi(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const { id } = await params;
    const body = RecomputeRequestSchema.parse(await request.json());
    const analysis = await recomputePlanningAnalysis(session.user, id, body.overrides);
    return ok(analysis, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});
