import { listReports } from "@cba/api";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/**
 * GET /api/v1/reports - the company's exported reports, newest first.
 * Auth: exportReports.
 */
export const GET = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    return ok(await listReports(session.user));
  } catch (err) {
    return toErrorResponse(err);
  }
});
