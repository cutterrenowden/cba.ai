"use server";

import { can, overridesFromAnswers } from "@cba/api";
import { RecomputeOverridesSchema, type QuestionAnswer } from "@cba/contracts";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

/**
 * Server actions for the planning-questions panel and the plain-language
 * edit-inputs panel. Saving answers never recomputes; the explicit
 * "Update analysis" action applies numeric/structural answers
 * deterministically via the recompute seam (a new version, LLM never
 * re-invoked).
 */

export type QuestionsActionResult = { ok: true } | { ok: false; message: string };

export async function saveAnswersAction(
  analysisId: string,
  answers: QuestionAnswer[],
): Promise<QuestionsActionResult> {
  const user = await requireUser();
  if (!can(user, "runAnalysis")) {
    return { ok: false, message: "Your role cannot answer planning questions." };
  }
  if (answers.length === 0) {
    return { ok: false, message: "Nothing to save." };
  }

  const result = await dataSource.answerQuestions(analysisId, answers);
  if (!result.ok) {
    return { ok: false, message: result.error.message };
  }

  revalidatePath(`/planning/analyses/${encodeURIComponent(analysisId)}`);
  return { ok: true };
}

export async function updateAnalysisFromAnswersAction(
  analysisId: string,
): Promise<QuestionsActionResult> {
  const user = await requireUser();
  if (!can(user, "runAnalysis")) {
    return { ok: false, message: "Your role cannot update analyses." };
  }

  const analysisResult = await dataSource.getAnalysis(analysisId);
  if (!analysisResult.ok) {
    return { ok: false, message: analysisResult.error.message };
  }
  const analysis = analysisResult.data;

  const overrides = overridesFromAnswers(analysis.questions ?? [], analysis.answers ?? []);

  const recomputed = await dataSource.recomputeAnalysis(analysisId, overrides);
  if (!recomputed.ok) {
    return { ok: false, message: recomputed.error.message };
  }

  revalidatePath(`/planning/analyses/${encodeURIComponent(recomputed.data.id)}`);
  revalidatePath("/planning/analyses");
  // redirect() throws NEXT_REDIRECT by design; it must run outside any
  // try/catch (same pattern as recomputeAction in ./actions.ts).
  redirect(`/planning/analyses/${encodeURIComponent(recomputed.data.id)}?recomputed=1`);
}

/**
 * Recompute driven by the plain-language edit-inputs panel. Kept separate
 * from `recomputeAction` (./actions.ts) because that action does not read
 * `reviewCapacityHoursPerWeek` — the field that flips the
 * reviewCapacityDeclared policy flag — and this module may not modify it.
 * Parses only the fields the panel renders; blank fields stay unchanged.
 */
export async function editInputsRecomputeAction(
  analysisId: string,
  input: {
    budgetUsd?: number;
    deadlineWeeks?: number;
    scopePct?: number;
    reviewCapacityHoursPerWeek?: number;
    laborRateMultiplier?: number;
    riskTolerance?: "low" | "medium" | "high";
    aiToolingAvailable?: boolean;
  },
): Promise<QuestionsActionResult> {
  const user = await requireUser();
  if (!can(user, "runAnalysis")) {
    return { ok: false, message: "Your role cannot recompute analyses." };
  }

  const parsed = RecomputeOverridesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid inputs.",
    };
  }
  if (Object.keys(parsed.data).length === 0) {
    return { ok: false, message: "Change at least one input before recomputing." };
  }

  const recomputed = await dataSource.recomputeAnalysis(analysisId, parsed.data);
  if (!recomputed.ok) {
    return { ok: false, message: recomputed.error.message };
  }

  revalidatePath(`/planning/analyses/${encodeURIComponent(recomputed.data.id)}`);
  revalidatePath("/planning/analyses");
  redirect(`/planning/analyses/${encodeURIComponent(recomputed.data.id)}?recomputed=1`);
}
