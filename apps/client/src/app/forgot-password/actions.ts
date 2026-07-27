"use server";

import { requestPasswordReset } from "@cba/api";
import { RequestPasswordResetSchema } from "@cba/contracts";
import { headers } from "next/headers";

import {
  buildPasswordResetEmail,
  deliverAuthEmail,
  passwordResetUrl,
} from "@/lib/auth-emails";
import { passwordResetRateLimiter, resetRateLimitKey } from "@/lib/rate-limit";

export type ForgotPasswordState =
  | { status: "idle" }
  | { status: "field_error"; message: string }
  | { status: "error"; message: string }
  | { status: "sent" };

/**
 * Always reports the same "if that address has an account, a link is on its
 * way" outcome. Distinguishing a known from an unknown address here would let
 * an anonymous visitor enumerate a customer's users.
 *
 * A delivery failure is the one exception: the user needs to know the email
 * is not coming, and by then the address has already been accepted, so no
 * additional information is revealed.
 */
export async function requestPasswordResetAction(
  _prevState: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const parsed = RequestPasswordResetSchema.safeParse({
    email: String(formData.get("email") ?? ""),
  });
  if (!parsed.success) {
    return { status: "field_error", message: "Enter a valid email address." };
  }

  const headerList = await headers();
  const key = resetRateLimitKey(headerList, parsed.data.email);
  if (passwordResetRateLimiter.status(key).limited) {
    return {
      status: "error",
      message: "Too many reset requests. Try again in a few minutes.",
    };
  }
  passwordResetRateLimiter.record(key);

  const grant = await requestPasswordReset(parsed.data.email);
  if (!grant) return { status: "sent" };

  const url = passwordResetUrl(grant.token);
  try {
    await deliverAuthEmail(
      "password_reset",
      buildPasswordResetEmail({ to: grant.email, name: grant.name, url }),
      url,
    );
  } catch {
    return {
      status: "error",
      message: "We could not send the reset email. Try again in a few minutes.",
    };
  }

  return { status: "sent" };
}
