import { connectJira, listIntegrationStatuses } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";

/**
 * POST /api/v1/integrations/jira/connect - body: JiraConnectRequestSchema
 * (baseUrl, email, apiToken; prefer a dedicated Jira service account with a
 * scoped, expiring token). Credentials are validated against Jira before
 * being encrypted at rest, and never appear in any response.
 * Auth: manageIntegrations (admin).
 */
export const POST = withApi(async (request: NextRequest) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    await connectJira(session.user, await request.json());
    // Respond with the safe status list shape, not the connection row.
    const statuses = await listIntegrationStatuses(session.user);
    return ok({ integrations: statuses }, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});
