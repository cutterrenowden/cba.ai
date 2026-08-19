import { executePlanningAnalysis, retryPlanningAnalysis } from "@cba/api";
import { deploymentConfigFromEnv } from "@cba/ai";

import { buildPlanningLlmClient } from "@/lib/llm-fixtures";
import type { NextRequest } from "next/server";
import { after } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";

/**
 * POST /api/v1/analyses/:id/retry - re-run an analysis that ended in a
 * technical error (or stalled), from its stored input. Returns 202 with
 * the reset running row; the pipeline continues via after() and the
 * per-item LLM cache keeps the retry cheap. Auth: runAnalysis.
 */
export const POST = withApi(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const { id } = await params;
    const running = await retryPlanningAnalysis(session.user, id);
    const llmClient = buildPlanningLlmClient(deploymentConfigFromEnv());
    const user = session.user;
    after(async () => {
      try {
        await executePlanningAnalysis(user, id, { llmClient });
      } catch {
        // Terminal state is persisted by the pipeline itself.
      }
    });
    return ok(running, 202);
  } catch (err) {
    return toErrorResponse(err);
  }
});
