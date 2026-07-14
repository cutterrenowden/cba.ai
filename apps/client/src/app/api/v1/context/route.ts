import { getCompanyContext } from "@cba/api";

import { apiError, ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/** GET /api/v1/context — stored, provenance-tagged company context. */
export const GET = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const context = await getCompanyContext(session.user);
    if (!context) return apiError("NOT_FOUND", "No company context imported yet.");
    return ok(context);
  } catch (err) {
    return toErrorResponse(err);
  }
});
