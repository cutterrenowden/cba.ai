import { listIntegrationStatuses } from "@cba/api";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/**
 * GET /api/v1/integrations - connection status per provider. Credentials are
 * never included; connection identity is the site host only.
 * Auth: manageIntegrations (admin).
 */
export const GET = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    return ok({ integrations: await listIntegrationStatuses(session.user) });
  } catch (err) {
    return toErrorResponse(err);
  }
});
