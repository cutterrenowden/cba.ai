"use server";

import {
  createInvitation,
  EmailAlreadyRegisteredError,
  InvalidInvitationError,
  revokeInvitation,
} from "@cba/api";
import { CreateInvitationSchema } from "@cba/contracts";
import { prisma } from "@cba/db";
import { revalidatePath } from "next/cache";

import {
  buildInvitationEmail,
  deliverAuthEmail,
  invitationUrl,
} from "@/lib/auth-emails";
import { requireUser } from "@/lib/auth";
import { invitationSendRateLimiter } from "@/lib/rate-limit";

export type InviteState =
  | { status: "idle" }
  | { status: "field_error"; fieldErrors: Partial<Record<"email" | "name" | "role", string>> }
  | { status: "error"; message: string }
  | { status: "sent"; email: string }
  | { status: "sent_without_email"; email: string };

export async function inviteTeammateAction(
  _prevState: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const user = await requireUser();

  const parsed = CreateInvitationSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    name: String(formData.get("name") ?? ""),
    role: String(formData.get("role") ?? ""),
  });
  if (!parsed.success) {
    const fieldErrors: Partial<Record<"email" | "name" | "role", string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "email" || key === "name" || key === "role") {
        fieldErrors[key] =
          key === "email" ? "Enter a valid email address." : issue.message;
      }
    }
    return { status: "field_error", fieldErrors };
  }

  // Keyed on the inviting user, not the IP: the limit exists to cap outbound
  // mail from one admin account, and admins share office IPs.
  if (invitationSendRateLimiter.status(user.id).limited) {
    return {
      status: "error",
      message:
        "You've sent a lot of invitations recently. Try again in an hour.",
    };
  }

  let grant;
  try {
    // createInvitation asserts adminSettings; a non-admin never gets a token.
    grant = await createInvitation(user, parsed.data);
  } catch (err) {
    if (err instanceof EmailAlreadyRegisteredError) {
      // The domain error is generic; in this screen the admin is almost
      // always trying to change an existing member's role, so say why that
      // does not work here rather than leaving them at a dead end.
      return {
        status: "field_error",
        fieldErrors: {
          email:
            "That person already has an account in this workspace. Re-inviting them will not change their role.",
        },
      };
    }
    if (err instanceof Error && err.message.startsWith("Forbidden")) {
      return { status: "error", message: "Only administrators can invite teammates." };
    }
    return { status: "error", message: "We could not create that invitation. Try again." };
  }

  invitationSendRateLimiter.record(user.id);

  const company = await prisma.company.findUnique({
    where: { id: user.companyId },
    select: { name: true },
  });

  const url = invitationUrl(grant.token);
  try {
    await deliverAuthEmail(
      "invitation",
      buildInvitationEmail({
        to: grant.invitation.email,
        name: grant.invitation.name,
        companyName: company?.name ?? "your workspace",
        invitedByName: user.name,
        url,
      }),
      url,
    );
  } catch {
    // The invitation is live even though the email failed, so the admin is
    // told it exists rather than being invited to create a duplicate.
    revalidatePath("/settings/team");
    return { status: "sent_without_email", email: grant.invitation.email };
  }

  revalidatePath("/settings/team");
  return { status: "sent", email: grant.invitation.email };
}

export async function revokeInvitationAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("invitationId") ?? "");
  try {
    await revokeInvitation(user, id);
  } catch (err) {
    // Already accepted or already gone: the list refresh below shows the
    // current state, which is the useful response either way.
    if (!(err instanceof InvalidInvitationError)) throw err;
  }
  revalidatePath("/settings/team");
}
