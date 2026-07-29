"use server";

import { ChangePasswordRequestSchema } from "@cba/contracts";

import { refreshSession, requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import type { PlanningApiError } from "@/components/planning/ui";

type FieldName = "currentPassword" | "newPassword";

export type ChangePasswordState =
  | { status: "idle" }
  | { status: "field_error"; fieldErrors: Partial<Record<FieldName, string>> }
  | { status: "error"; error: PlanningApiError }
  | { status: "success" };

export async function changePasswordAction(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  await requireUser(); // any authenticated session may change their own password

  const raw = {
    currentPassword: String(formData.get("currentPassword") ?? ""),
    newPassword: String(formData.get("newPassword") ?? ""),
  };

  const parsed = ChangePasswordRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<FieldName, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "currentPassword" || key === "newPassword") fieldErrors[key] = issue.message;
    }
    return { status: "field_error", fieldErrors };
  }

  const result = await dataSource.changePassword(parsed.data);
  if (!result.ok) {
    // A wrong current password is a FIELD problem, not a session problem
    // (audit BL-44): the API reports it as UNAUTHORIZED (401), but showing
    // the generic "Sign-in required — your session may have expired"
    // banner on top of it is false. Map it back to the field; genuine
    // session expiry (no message about the current password) keeps the
    // banner.
    if (
      result.error.code === "UNAUTHORIZED" &&
      /current password/i.test(result.error.message)
    ) {
      return {
        status: "field_error",
        fieldErrors: { currentPassword: "Current password is incorrect." },
      };
    }
    return { status: "error", error: result.error };
  }
  // The password change revoked all sessions (sessionVersion bump); re-issue
  // this session's cookie so the user who made the change stays signed in.
  await refreshSession();
  return { status: "success" };
}
