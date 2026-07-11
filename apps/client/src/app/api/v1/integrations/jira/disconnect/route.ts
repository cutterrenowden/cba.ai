import { disconnectJira, listIntegrationStatuses } from "@cba/api";

import { ok, requireSession, toErrorResponse } from "../../../_lib/handler";

/**
 * POST /api/v1/integrations/jira/disconnect — clears stored credentials and
 * marks the connection disconnected. Synced work items are retained (they
 * hold no credentials); reconnecting resumes syncing into the same rows.
 * Auth: manageIntegrations (admin).
 */
export async function POST() {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    await disconnectJira(session.user);
    const statuses = await listIntegrationStatuses(session.user);
    return ok({ integrations: statuses });
  } catch (err) {
    return toErrorResponse(err);
  }
}
