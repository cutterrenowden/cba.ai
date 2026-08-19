import { connectJira, listIntegrationStatuses } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";
import { demoJiraEnabled, demoJiraFetch } from "@/lib/jira-demo";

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
    const body = await request.json();
    // Demo-mode boundary (see lib/jira-demo.ts): fixture transport, real
    // pipeline. Only for the designated demo host, only when DEMO_JIRA=1.
    const options = demoJiraEnabled(body?.baseUrl) ? { fetchImpl: demoJiraFetch() } : {};
    await connectJira(session.user, body, options);
    // Respond with the safe status list shape, not the connection row.
    const statuses = await listIntegrationStatuses(session.user);
    return ok({ integrations: statuses }, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});
