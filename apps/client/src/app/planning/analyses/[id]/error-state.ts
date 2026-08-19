import type { AnalysisError, AnalysisResponse } from "@cba/contracts";

/**
 * Which body a terminal analysis renders. Split out of the page so the one
 * rule that matters can be tested directly: an errored run renders the
 * FAILURE panel, and the "no plan passes your company's hard constraints"
 * copy is reachable only from a run that genuinely completed.
 *
 * The page previously required BOTH `status === "error"` and a non-null
 * `error` to take the failure branch. An error row whose detail did not
 * survive the round trip (the read mapper treats a `{}` JSON sentinel as
 * absent) therefore fell through to the empty-candidates branch, and a
 * technical failure was explained to the customer as their own constraints
 * blocking every plan (evaluator panel P1).
 */

const UNRECORDED_FAILURE_MESSAGE =
  "This analysis stopped before it finished, and the reason wasn't recorded. Your input is saved — retry to run it again.";

/**
 * The failure to render, or null when the run did not fail. Never returns
 * null for an errored run: a missing detail becomes a plain-language,
 * retryable fallback rather than silently falling through.
 */
export function terminalFailure(
  analysis: Pick<AnalysisResponse, "status" | "error" | "createdAt">,
): AnalysisError | null {
  if (analysis.status !== "error") return null;
  return (
    analysis.error ?? {
      code: "INTERNAL",
      message: UNRECORDED_FAILURE_MESSAGE,
      retryable: true,
      occurredAt: analysis.createdAt,
    }
  );
}

/**
 * True only when the engine genuinely returned zero feasible plans from a
 * run that reached the end — the one state the no-plan copy describes.
 */
export function showsNoPlanBody(
  analysis: Pick<AnalysisResponse, "status" | "error" | "createdAt" | "scenarioSet">,
): boolean {
  if (analysis.status === "running") return false;
  if (terminalFailure(analysis) !== null) return false;
  return analysis.scenarioSet.candidates.length === 0;
}
