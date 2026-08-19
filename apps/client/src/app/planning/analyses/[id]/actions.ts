"use server";

import { can, logAnalysisOutcome } from "@cba/api";
import {
  ExportReportRequestSchema,
  RecomputeOverridesSchema,
  SubmitReviewRequestSchema,
} from "@cba/contracts";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";

import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

// Every export below must be an async function: the `"use server"` directive
// above turns this whole module into a Server Action module. The form-state
// types and their idle values therefore live in ./action-state.
import { recomputeFieldErrorsFromIssues } from "./action-state";
import type {
  ExportActionState,
  OutcomeActionState,
  RecomputeActionState,
  ReviewActionState,
} from "./action-state";
import { outcomeInputFromForm } from "./outcome-form";

// ---------------------------------------------------------------------------
// Recompute
// ---------------------------------------------------------------------------

function numberOrUndefined(value: FormDataEntryValue | null): number | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function nullableNumber(value: FormDataEntryValue | null): number | null | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export async function recomputeAction(
  _prevState: RecomputeActionState,
  formData: FormData,
): Promise<RecomputeActionState> {
  const user = await requireUser();
  if (!can(user, "runAnalysis")) {
    return {
      status: "error",
      formError: { code: "FORBIDDEN", message: "Your role cannot recompute analyses.", retryable: false },
    };
  }

  const id = String(formData.get("analysisId") ?? "");
  const riskTolerance = String(formData.get("riskTolerance") ?? "");
  const aiToolingAvailable = String(formData.get("aiToolingAvailable") ?? "");

  const candidate = {
    laborRateMultiplier: numberOrUndefined(formData.get("laborRateMultiplier")),
    effortMultiplier: numberOrUndefined(formData.get("effortMultiplier")),
    aiSuitabilityMultiplier: numberOrUndefined(formData.get("aiSuitabilityMultiplier")),
    aiPriceMultiplier: numberOrUndefined(formData.get("aiPriceMultiplier")),
    reviewerCapacityMultiplier: numberOrUndefined(formData.get("reviewerCapacityMultiplier")),
    mentorCapacityMultiplier: numberOrUndefined(formData.get("mentorCapacityMultiplier")),
    uncertaintyMultiplier: numberOrUndefined(formData.get("uncertaintyMultiplier")),
    scopePct: numberOrUndefined(formData.get("scopePct")),
    budgetUsd: nullableNumber(formData.get("budgetUsd")),
    deadlineWeeks: nullableNumber(formData.get("deadlineWeeks")),
    riskTolerance: riskTolerance === "" ? undefined : riskTolerance,
    aiToolingAvailable: aiToolingAvailable === "" ? undefined : aiToolingAvailable === "true",
  };

  const parsed = RecomputeOverridesSchema.safeParse(candidate);
  if (!parsed.success) {
    // Field-level errors (audit BL-33): each Zod issue maps back to its
    // override field so the message renders adjacent to the input it
    // names, instead of one generic panel-level banner.
    return { status: "error", fieldErrors: recomputeFieldErrorsFromIssues(parsed.error.issues) };
  }

  const result = await dataSource.recomputeAnalysis(id, parsed.data);
  if (!result.ok) {
    return { status: "error", formError: result.error };
  }

  revalidatePath(`/planning/analyses/${encodeURIComponent(result.data.id)}`);
  revalidatePath("/planning/analyses");
  // The ?recomputed=1 marker lets the new version's page move focus and
  // scroll to the result region and announce completion (audit BL-13).
  // A #fragment would be cleaner but server-action redirects drop it.
  redirect(`/planning/analyses/${encodeURIComponent(result.data.id)}?recomputed=1`);
}

// ---------------------------------------------------------------------------
// Review
// ---------------------------------------------------------------------------

export async function reviewAction(
  _prevState: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  const user = await requireUser();
  if (!can(user, "reviewRecommendations")) {
    return {
      status: "error",
      formError: { code: "FORBIDDEN", message: "Your role cannot review recommendations.", retryable: false },
    };
  }

  const id = String(formData.get("analysisId") ?? "");
  const selectedOption = String(formData.get("selectedOption") ?? "");

  // Reason code comes from a defined-vocabulary select; "other" carries the
  // reviewer's own short category from the companion free-text field.
  const reasonCodeRaw = String(formData.get("reasonCode") ?? "");
  const reasonCodeOther = String(formData.get("reasonCodeOther") ?? "").trim();
  const reasonCode =
    reasonCodeRaw === "other" && reasonCodeOther !== "" ? reasonCodeOther : reasonCodeRaw;

  const candidate = {
    decision: String(formData.get("decision") ?? ""),
    reasonCode,
    reason: String(formData.get("reason") ?? ""),
    selectedOption: selectedOption === "" ? undefined : selectedOption,
  };

  const parsed = SubmitReviewRequestSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      status: "error",
      formError: {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid review submission.",
        retryable: false,
      },
    };
  }

  const result = await dataSource.submitReview(id, parsed.data);
  if (!result.ok) {
    return { status: "error", formError: result.error };
  }

  revalidatePath(`/planning/analyses/${encodeURIComponent(id)}`);
  return { status: "success", reviewStatus: result.data.reviewStatus };
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export async function exportAction(
  _prevState: ExportActionState,
  formData: FormData,
): Promise<ExportActionState> {
  const user = await requireUser();
  if (!can(user, "exportReports")) {
    return {
      status: "error",
      formError: { code: "FORBIDDEN", message: "Your role cannot export reports.", retryable: false },
    };
  }

  const id = String(formData.get("analysisId") ?? "");
  const parsed = ExportReportRequestSchema.safeParse({ format: formData.get("format") ?? undefined });
  if (!parsed.success) {
    return {
      status: "error",
      formError: { code: "VALIDATION_ERROR", message: "Invalid export format.", retryable: false },
    };
  }

  const result = await dataSource.exportAnalysis(id, parsed.data);
  if (!result.ok) {
    return { status: "error", formError: result.error };
  }

  revalidatePath("/planning/reports");
  return { status: "success", content: result.data.content, format: result.data.format };
}

// ---------------------------------------------------------------------------
// Log actuals (outcome feed for the forecast-accuracy report)
// ---------------------------------------------------------------------------

/**
 * Logged outcomes feed the forecast-accuracy report and, with enough of
 * them, a proposed effort correction a human approves. Calls the service
 * directly (same seam the /api/v1/analyses/:id/outcomes route uses); the
 * builder omits blank optional fields so the API never sees NaN.
 */
export async function logOutcomeAction(
  _prevState: OutcomeActionState,
  formData: FormData,
): Promise<OutcomeActionState> {
  const user = await requireUser();
  if (!can(user, "logOutcomes")) {
    return {
      status: "error",
      formError: { code: "FORBIDDEN", message: "Your role cannot log outcomes.", retryable: false },
    };
  }

  const id = String(formData.get("analysisId") ?? "");
  const parsed = outcomeInputFromForm(formData);
  if (!parsed.ok) {
    return { status: "error", fieldErrors: parsed.fieldErrors };
  }

  try {
    await logAnalysisOutcome(user, id, parsed.input);
  } catch (error) {
    if (error instanceof ZodError) {
      // The API's Zod parse names the offending field; render its message
      // next to that input (same shape as the recompute form, audit BL-33).
      return {
        status: "error",
        fieldErrors: recomputeFieldErrorsFromIssues(error.issues),
      };
    }
    const message = error instanceof Error ? error.message : "Failed to log the outcome.";
    if (message.startsWith("Validation:")) {
      return {
        status: "error",
        formError: {
          code: "VALIDATION_ERROR",
          message: message.replace(/^Validation:\s*/, ""),
          retryable: false,
        },
      };
    }
    return {
      status: "error",
      formError: {
        code: message.startsWith("NotFound") ? "NOT_FOUND" : "INTERNAL",
        message: message.startsWith("NotFound") ? "Analysis not found." : message,
        retryable: false,
      },
    };
  }

  revalidatePath(`/planning/analyses/${encodeURIComponent(id)}`);
  return { status: "success" };
}

// ---------------------------------------------------------------------------
// Delete analysis
// ---------------------------------------------------------------------------

export type DeleteAnalysisActionState =
  | { status: "idle" }
  | { status: "error"; message: string };

/**
 * Permanently deletes this analysis and its recompute lineage, then redirects
 * to the analyses list. Auth: deleteAnalyses.
 */
export async function deleteAnalysisAction(
  _prevState: DeleteAnalysisActionState,
  formData: FormData,
): Promise<DeleteAnalysisActionState> {
  const user = await requireUser();
  if (!can(user, "deleteAnalyses")) {
    return { status: "error", message: "Your role cannot delete analyses." };
  }
  const id = String(formData.get("analysisId") ?? "");
  if (!id) return { status: "error", message: "Missing analysis id." };

  const result = await dataSource.deleteAnalysis(id);
  if (!result.ok) {
    return { status: "error", message: result.error.message };
  }

  revalidatePath("/planning/analyses");
  redirect("/planning/analyses?deleted=1");
}
