"use server";

import { InvalidResetTokenError, resetPasswordWithToken } from "@cba/api";
import { ResetPasswordSchema } from "@cba/contracts";
import { headers } from "next/headers";

import { invitationRateLimitKey, passwordResetRateLimiter } from "@/lib/rate-limit";

export type ResetPasswordState =
  | { status: "idle" }
  | { status: "field_error"; message: string }
  | { status: "error"; message: string }
  | { status: "success" };

export async function resetPasswordAction(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const parsed = ResetPasswordSchema.safeParse({
    token: String(formData.get("token") ?? ""),
    newPassword: String(formData.get("newPassword") ?? ""),
  });
  if (!parsed.success) {
    const passwordIssue = parsed.error.issues.find(
      (issue) => issue.path[0] === "newPassword",
    );
    return {
      status: "field_error",
      message: passwordIssue?.message ?? "This reset link is no longer valid.",
    };
  }

  // Keyed on IP alone: the token is the secret being guessed, so there is no
  // email to scope the limit to.
  const key = invitationRateLimitKey(await headers());
  if (passwordResetRateLimiter.status(key).limited) {
    return {
      status: "error",
      message: "Too many attempts. Try again in a few minutes.",
    };
  }
  passwordResetRateLimiter.record(key);

  try {
    await resetPasswordWithToken(parsed.data);
  } catch (err) {
    if (err instanceof InvalidResetTokenError) {
      return { status: "error", message: err.message };
    }
    return {
      status: "error",
      message: "We could not reset your password. Try again in a few minutes.",
    };
  }

  // Deliberately not signed in automatically: the reset revoked every
  // session, and requiring a sign-in proves the new password works.
  return { status: "success" };
}
