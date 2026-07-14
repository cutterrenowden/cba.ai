import {
  createPlanningAnalysis,
  CreateAnalysisRequestSchema,
  listPlanningAnalyses,
} from "@cba/api";
import { createLlmClient, deploymentConfigFromEnv } from "@cba/ai";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/**
 * POST /api/v1/analyses — create a planning analysis. Uses the LLM only for
 * pasted-backlog normalization; structured workItems are fully
 * deterministic. Auth: runAnalysis.
 */
export const POST = withApi(async (request: NextRequest) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const body = CreateAnalysisRequestSchema.parse(await request.json());
    const llmClient = body.backlogText !== undefined
      ? createLlmClient(deploymentConfigFromEnv())
      : undefined;
    const analysis = await createPlanningAnalysis(session.user, body, { llmClient });
    return ok(analysis, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});

/** GET /api/v1/analyses — recent analyses. Auth: viewRecommendations. */
export const GET = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    return ok(await listPlanningAnalyses(session.user));
  } catch (err) {
    return toErrorResponse(err);
  }
});
