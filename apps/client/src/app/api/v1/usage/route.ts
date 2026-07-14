import { assertCan, getUsageSummary } from "@cba/api";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/** GET /api/v1/usage — month-to-date AI usage vs limits. Auth: adminSettings. */
export const GET = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    assertCan(session.user, "adminSettings");
    return ok(await getUsageSummary(session.user.companyId));
  } catch (err) {
    return toErrorResponse(err);
  }
});
