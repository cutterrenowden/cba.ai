import { listAnalysisOutcomes, logAnalysisOutcome } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";

/**
 * POST /api/v1/analyses/:id/outcomes - log actuals against the analysis.
 * Body is OutcomeInput (Zod-validated by the service); executedPlanId and
 * undeliveredPacketIds must reference the analysis's stored plans/packets.
 * Append-only: a re-log supersedes the previous record for calibration.
 * Auth: logOutcomes.
 */
export const POST = withApi(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const { id } = await params;
    const body = await request.json();
    const result = await logAnalysisOutcome(session.user, id, body);
    return ok(result, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});

/**
 * GET /api/v1/analyses/:id/outcomes - list logged outcomes, newest first;
 * older records carry superseded=true. Auth: viewRecommendations.
 */
export const GET = withApi(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const { id } = await params;
    return ok(await listAnalysisOutcomes(session.user, id));
  } catch (err) {
    return toErrorResponse(err);
  }
});
