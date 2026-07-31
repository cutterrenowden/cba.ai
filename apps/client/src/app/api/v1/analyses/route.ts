import {
  createPlanningAnalysis,
  CreateAnalysisRequestSchema,
  executePlanningAnalysis,
  listPlanningAnalyses,
  startPlanningAnalysis,
} from "@cba/api";
import { deploymentConfigFromEnv } from "@cba/ai";

import { buildPlanningLlmClient } from "@/lib/llm-fixtures";
import type { NextRequest } from "next/server";
import { after } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/**
 * POST /api/v1/analyses - create a planning analysis. The LLM normalizes
 * pasted backlogText and profiles work items on BOTH the pasted and the
 * tracker-synced (workItemSource) paths, so the ingestion method never
 * silently changes profile quality; the mock provider serves keyless
 * deployments. Structured workItems requests stay fully deterministic.
 *
 * Execution model (rescue RC3): LLM-backed requests return 202 with a
 * status:"running" analysis immediately — the pipeline continues via
 * after() and the client polls GET /analyses/:id for staged progress.
 * Duplicate submissions of an in-flight identical request return the
 * existing run. Deterministic requests (structured items, keyless
 * tracker path) complete synchronously in well under a second and return
 * 201 as before.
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
        ? buildPlanningLlmClient(config)
        : body.workItemSource !== undefined && config.provider !== "mock"
          ? buildPlanningLlmClient(config)
          : undefined;

    if (!llmClient) {
      const analysis = await createPlanningAnalysis(session.user, body, { llmClient });
      return ok(analysis, 201);
    }

    const started = await startPlanningAnalysis(session.user, body, { llmClient });
    // Execution is scheduled ONLY for a freshly created row: a duplicate
    // submission returns the in-flight run without racing a second
    // execution of it.
    if (started.created) {
      const user = session.user;
      after(async () => {
        try {
          await executePlanningAnalysis(user, started.analysis.id, { llmClient });
        } catch {
          // The pipeline persists its own terminal error state; nothing to
          // add here (throwing inside after() would only spam the log).
        }
      });
    }
    return ok(started.analysis, 202);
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
