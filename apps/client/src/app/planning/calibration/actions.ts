"use server";

import { can, decideParameter, proposeEffortCorrection } from "@cba/api";
import type { ApiError } from "@cba/contracts";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";

import type { ParameterActionState } from "./action-state";

/**
 * Maps the calibration services' prefixed Error messages onto the stable
 * error contract, mirroring the /api/v1 error mapper. Not exported: a
 * `"use server"` module may only export async functions.
 */
function toFormError(error: unknown): ApiError {
  const message = error instanceof Error ? error.message : "Unexpected error.";
  if (message.startsWith("Validation:")) {
    return {
      code: "VALIDATION_ERROR",
      message: message.replace(/^Validation:\s*/, ""),
      retryable: false,
    };
  }
  if (message.startsWith("Conflict:")) {
    return {
      code: "CONFLICT",
      message: message.replace(/^Conflict:\s*/, ""),
      retryable: false,
    };
  }
  if (message.startsWith("NotFound:")) {
    return {
      code: "NOT_FOUND",
      message: message.replace(/^NotFound:\s*/, "Not found: "),
      retryable: false,
    };
  }
  if (message.startsWith("Forbidden")) {
    return { code: "FORBIDDEN", message, retryable: false };
  }
  return { code: "INTERNAL", message: "Unexpected server error.", retryable: false };
}

/**
 * Persist the deterministic effort-correction proposal the current
 * evidence supports. The value comes from the calibration engine, never
 * from this form; the service refuses when the evidence is short.
 */
export async function proposeParameterAction(
  _prevState: ParameterActionState,
  _formData: FormData,
): Promise<ParameterActionState> {
  const user = await requireUser();
  if (!can(user, "logOutcomes")) {
    return {
      status: "error",
      formError: {
        code: "FORBIDDEN",
        message: "Your role cannot propose calibration parameters.",
        retryable: false,
      },
    };
  }

  try {
    await proposeEffortCorrection(user);
  } catch (error) {
    return { status: "error", formError: toFormError(error) };
  }

  revalidatePath("/planning/calibration");
  return {
    status: "success",
    message: "Proposal recorded. It applies to nothing until an admin approves it.",
  };
}

/** Approve / reject a pending proposal, or roll back the approved one. */
export async function decideParameterAction(
  _prevState: ParameterActionState,
  formData: FormData,
): Promise<ParameterActionState> {
  const user = await requireUser();
  if (!can(user, "adminSettings")) {
    return {
      status: "error",
      formError: {
        code: "FORBIDDEN",
        message: "Only an admin can decide calibration parameters.",
        retryable: false,
      },
    };
  }

  const action = String(formData.get("action") ?? "");
  if (action !== "approve" && action !== "reject" && action !== "rollback") {
    return {
      status: "error",
      formError: { code: "VALIDATION_ERROR", message: "Unknown decision action.", retryable: false },
    };
  }
  const parameterId = String(formData.get("parameterId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  try {
    await decideParameter(user, {
      action,
      parameterId: parameterId === "" ? undefined : parameterId,
      reason: reason === "" ? undefined : reason,
    });
  } catch (error) {
    return { status: "error", formError: toFormError(error) };
  }

  revalidatePath("/planning/calibration");
  const message =
    action === "approve"
      ? "Parameter approved. It applies to future analyses only."
      : action === "reject"
        ? "Proposal rejected. Nothing was applied."
        : "Parameter rolled back. The previous approved version, if any, is restored.";
  return { status: "success", message };
}
