import {
  CalibrationDecisionRequestSchema,
  decideParameter,
  proposeEffortCorrection,
} from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../_lib/handler";

/**
 * POST /api/v1/calibration/parameters - calibration parameter lifecycle.
 * Body {action:"propose"} records the deterministic effort-correction
 * proposal the current evidence supports (auth: logOutcomes; 409 when an
 * undecided proposal exists, 400 when the evidence is short). Body
 * {action:"approve"|"reject"|"rollback", parameterId?, reason?} records the
 * admin decision (auth: adminSettings). Values are never taken from the
 * request - only the action is.
 */
export const POST = withApi(async (request: NextRequest) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const body: unknown = await request.json();
    if (
      typeof body === "object" &&
      body !== null &&
      (body as { action?: unknown }).action === "propose"
    ) {
      return ok(await proposeEffortCorrection(session.user), 201);
    }
    const decision = CalibrationDecisionRequestSchema.parse(body);
    return ok(await decideParameter(session.user, decision));
  } catch (err) {
    return toErrorResponse(err);
  }
});
