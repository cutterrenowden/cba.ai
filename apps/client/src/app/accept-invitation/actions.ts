"use server";

import {
  acceptInvitation,
  EmailAlreadyRegisteredError,
  InvalidInvitationError,
} from "@cba/api";
import { AcceptInvitationSchema } from "@cba/contracts";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createSession } from "@/lib/auth";
import { invitationRateLimiter, invitationRateLimitKey } from "@/lib/rate-limit";

export type AcceptInvitationState =
  | { status: "idle" }
  | { status: "field_error"; message: string }
  | { status: "error"; message: string };

/**
 * Accepting signs the new user straight in: they just proved control of the
 * invited address by opening the emailed link, and chose the password on this
 * form, so a second sign-in step would add friction without adding assurance.
 */
export async function acceptInvitationAction(
  _prevState: AcceptInvitationState,
  formData: FormData,
): Promise<AcceptInvitationState> {
  const parsed = AcceptInvitationSchema.safeParse({
    token: String(formData.get("token") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    const passwordIssue = parsed.error.issues.find(
      (issue) => issue.path[0] === "password",
    );
    return {
      status: "field_error",
      message: passwordIssue?.message ?? "This invitation link is no longer valid.",
    };
  }

  const key = invitationRateLimitKey(await headers());
  if (invitationRateLimiter.status(key).limited) {
    return {
      status: "error",
      message: "Too many attempts. Try again in a few minutes.",
    };
  }
  invitationRateLimiter.record(key);

  let created;
  try {
    created = await acceptInvitation(parsed.data);
  } catch (err) {
    if (err instanceof InvalidInvitationError) {
      return { status: "error", message: err.message };
    }
    if (err instanceof EmailAlreadyRegisteredError) {
      return {
        status: "error",
        message: "An account already exists for this address. Sign in instead.",
      };
    }
    return {
      status: "error",
      message: "We could not complete your invitation. Try again in a few minutes.",
    };
  }

  const { sessionVersion, ...user } = created;
  await createSession(user, sessionVersion);
  redirect("/dashboard");
}
