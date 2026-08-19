import { purgeJiraData } from "@cba/api";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";

/**
 * DELETE /api/v1/integrations/jira/data - permanently deletes all Jira data
 * imported for the caller's company (synced work items incl. issue text, and
 * sync-run history). Distinct from disconnect, which only clears credentials
 * and keeps items for a later reconnect. Tenant-scoped; returns deleted counts.
 * Auth: manageIntegrations (admin).
 */
export const DELETE = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const result = await purgeJiraData(session.user);
    return ok(result);
  } catch (err) {
    return toErrorResponse(err);
  }
});
