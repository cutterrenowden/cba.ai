"use server";

import { can } from "@cba/api";
import type { ApiError } from "@cba/contracts";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

import { fieldErrorsFromIssues, type ComposerFormValues, type FieldErrors } from "./payload";
import { isValidCreateAnalysisRequest } from "./validate";

export type CreateAnalysisActionState = {
  status: "idle" | "error";
  fieldErrors?: FieldErrors;
  formError?: ApiError;
};

export const initialCreateAnalysisActionState: CreateAnalysisActionState = {
  status: "idle",
};

/** Narrow guard for the `{ issues }` shape `planning-api.ts` puts on VALIDATION_ERROR's `details`. */
function issuesFromDetails(details: unknown): { path: (string | number)[]; message: string }[] | null {
  if (
    typeof details === "object" &&
    details !== null &&
    "issues" in details &&
    Array.isArray((details as { issues: unknown }).issues)
  ) {
    return (details as { issues: { path: (string | number)[]; message: string }[] }).issues;
  }
  return null;
}

export async function createAnalysisAction(
  _prevState: CreateAnalysisActionState,
  formData: FormData,
): Promise<CreateAnalysisActionState> {
  const user = await requireUser();
  if (!can(user, "runAnalysis")) {
    return {
      status: "error",
      formError: { code: "FORBIDDEN", message: "Your role cannot run analyses.", retryable: false },
    };
  }

  const raw = formData.get("values");
  if (typeof raw !== "string") {
    return {
      status: "error",
      formError: { code: "VALIDATION_ERROR", message: "Missing form values.", retryable: false },
    };
  }

  let values: ComposerFormValues;
  try {
    values = JSON.parse(raw) as ComposerFormValues;
  } catch {
    return {
      status: "error",
      formError: { code: "VALIDATION_ERROR", message: "Could not read form values.", retryable: false },
    };
  }

  const validated = isValidCreateAnalysisRequest(values);
  if (!validated.ok) {
    return { status: "error", fieldErrors: validated.errors };
  }

  const result = await dataSource.createAnalysis(validated.data);
  if (!result.ok) {
    const issues = result.error.code === "VALIDATION_ERROR" ? issuesFromDetails(result.error.details) : null;
    return {
      status: "error",
      formError: result.error,
      fieldErrors: issues ? fieldErrorsFromIssues(issues) : undefined,
    };
  }

  revalidatePath("/planning/analyses");
  redirect(`/planning/analyses/${encodeURIComponent(result.data.id)}`);
}
