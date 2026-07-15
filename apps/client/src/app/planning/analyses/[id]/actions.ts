"use server";

import { can } from "@cba/api";
import {
  ExportReportRequestSchema,
  RecomputeOverridesSchema,
  SubmitReviewRequestSchema,
  type ApiError,
  type ReportFormat,
  type ReviewStatus,
} from "@cba/contracts";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

// ---------------------------------------------------------------------------
// Recompute
// ---------------------------------------------------------------------------

export type RecomputeActionState = {
  status: "idle" | "error";
  formError?: ApiError;
};

export const initialRecomputeActionState: RecomputeActionState = { status: "idle" };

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
    return {
      status: "error",
      formError: {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid recompute overrides.",
        retryable: false,
      },
    };
  }

  const result = await dataSource.recomputeAnalysis(id, parsed.data);
  if (!result.ok) {
    return { status: "error", formError: result.error };
  }

  revalidatePath(`/planning/analyses/${encodeURIComponent(result.data.id)}`);
  revalidatePath("/planning/analyses");
  redirect(`/planning/analyses/${encodeURIComponent(result.data.id)}`);
}

// ---------------------------------------------------------------------------
// Review
// ---------------------------------------------------------------------------

export type ReviewActionState = {
  status: "idle" | "success" | "error";
  formError?: ApiError;
  reviewStatus?: ReviewStatus;
};

export const initialReviewActionState: ReviewActionState = { status: "idle" };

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

  const candidate = {
    decision: String(formData.get("decision") ?? ""),
    reasonCode: String(formData.get("reasonCode") ?? ""),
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

export type ExportActionState = {
  status: "idle" | "success" | "error";
  formError?: ApiError;
  content?: string;
  format?: ReportFormat;
};

export const initialExportActionState: ExportActionState = { status: "idle" };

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
