import {
  createPlanningAnalysis,
  CreateAnalysisRequestSchema,
  listPlanningAnalyses,
} from "@cba/api";
import { createLlmClient, deploymentConfigFromEnv } from "@cba/ai";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/**
 * POST /api/v1/analyses - create a planning analysis. The LLM normalizes
 * pasted backlogText and profiles work items on BOTH the pasted and the
 * tracker-synced (workItemSource) paths, so the ingestion method never
 * silently changes profile quality; the mock provider serves keyless
 * deployments. Structured workItems requests stay fully deterministic.
 * Auth: runAnalysis.
 */
export const POST = withApi(async (request: NextRequest) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const body = CreateAnalysisRequestSchema.parse(await request.json());
    const config = deploymentConfigFromEnv();
    // Pasted backlogText REQUIRES a client (normalization); tracker items
    // take one only when a real model is configured — keyless deployments
    // keep the deterministic heuristics instead of a mock that cannot
    // produce real profiles.
    const llmClient =
      body.backlogText !== undefined
        ? createLlmClient(config)
        : body.workItemSource !== undefined && config.provider !== "mock"
          ? createLlmClient(config)
          : undefined;
    const analysis = await createPlanningAnalysis(session.user, body, { llmClient });
    return ok(analysis, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});

/** GET /api/v1/analyses - recent analyses. Auth: viewRecommendations. */
export const GET = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    return ok(await listPlanningAnalyses(session.user));
  } catch (err) {
    return toErrorResponse(err);
  }
});
