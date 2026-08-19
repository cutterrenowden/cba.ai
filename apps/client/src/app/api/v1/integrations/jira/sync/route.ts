import { syncJira } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";
import { demoJiraEnabled, demoJiraFetch } from "@/lib/jira-demo";

/**
 * POST /api/v1/integrations/jira/sync - manual pull. Body:
 * JiraSyncRequestSchema ({ projectKey? | jql?, maxItems? }); empty body syncs
 * the most recently updated issues. Returns the sync-run summary.
 * Auth: manageIntegrations (admin).
 */
export const POST = withApi(async (request: NextRequest) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const body = await request.json().catch(() => ({}));
    const options = demoJiraEnabled() ? { fetchImpl: demoJiraFetch() } : {};
    const run = await syncJira(session.user, body, options);
    return ok(run, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});
