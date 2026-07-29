/**
 * Form state for the analysis detail actions.
 *
 * Deliberately a separate module from `./actions`, which carries a
 * module-level `"use server"` directive. Every export of a `"use server"`
 * module is treated as a Server Action and must be an async function, so a
 * plain object exported from there fails at load time with:
 *
 *   A "use server" file can only export async functions, found object.
 *
 * Types are erased before that check runs and could technically live in
 * `./actions`, but keeping them next to the values they describe means the
 * client components need exactly one import for state and one for the action.
 */
import type { ApiError, ReportFormat, ReviewStatus } from "@cba/contracts";

export type RecomputeActionState = {
  status: "idle" | "error";
  formError?: ApiError;
};

export type ReviewActionState = {
  status: "idle" | "success" | "error";
  formError?: ApiError;
  reviewStatus?: ReviewStatus;
};

export type ExportActionState = {
  status: "idle" | "success" | "error";
  formError?: ApiError;
  content?: string;
  format?: ReportFormat;
};

export type OutcomeActionState = {
  status: "idle" | "success" | "error";
  formError?: ApiError;
};

export const initialRecomputeActionState: RecomputeActionState = { status: "idle" };

export const initialReviewActionState: ReviewActionState = { status: "idle" };

export const initialExportActionState: ExportActionState = { status: "idle" };

export const initialOutcomeActionState: OutcomeActionState = { status: "idle" };
