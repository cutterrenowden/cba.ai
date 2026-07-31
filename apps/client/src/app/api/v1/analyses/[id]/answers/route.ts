import { answerPlanningQuestions, AnswerQuestionsRequestSchema } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";

/**
 * POST /api/v1/analyses/:id/answers - save answers to planning questions.
 * Saving never recomputes; the follow-up "update analysis" recompute
 * applies numeric/structural answers deterministically. Auth: runAnalysis.
 */
export const POST = withApi(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const { id } = await params;
    const body = AnswerQuestionsRequestSchema.parse(await request.json());
    const analysis = await answerPlanningQuestions(session.user, id, body.answers);
    return ok(analysis, 200);
  } catch (err) {
    return toErrorResponse(err);
  }
});
