import { getCalibrationOverview } from "@cba/api";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/**
 * GET /api/v1/calibration - the forecast-accuracy overview: report rows and
 * counts-first statements, analyses without outcomes, the applied
 * calibration parameter, the deterministic proposal candidate (when the
 * evidence clears the bar), and parameter history. Auth: viewRecommendations.
 */
export const GET = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    return ok(await getCalibrationOverview(session.user));
  } catch (err) {
    return toErrorResponse(err);
  }
});
