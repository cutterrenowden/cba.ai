"use server";

import {
  DuplicateWorkspaceError,
  EmailAlreadyRegisteredError,
  NoPendingAdminInviteError,
  ProvisioningForbiddenError,
  isProvisioningOperator,
  provisionClientWorkspace,
  resendClientAdminInvitation,
  revokeClientAdminInvitation,
  type ProvisionResult,
} from "@cba/api";
import { ProvisionWorkspaceSchema } from "@cba/contracts";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import {
  buildInvitationEmail,
  deliverAuthEmail,
  invitationUrl,
} from "@/lib/auth-emails";
import { invitationSendRateLimiter } from "@/lib/rate-limit";

export type ProvisionState =
  | { status: "idle" }
  | { status: "field_error"; fieldErrors: Partial<Record<"companyName" | "adminEmail" | "adminName", string>> }
  | { status: "error"; message: string }
  | { status: "sent"; companyName: string; adminEmail: string }
  | { status: "sent_without_email"; companyName: string; adminEmail: string };

/** Emails the invitation link; returns whether delivery succeeded. */
async function emailAdminInvite(
  grant: ProvisionResult,
  companyName: string,
  invitedByName: string,
): Promise<boolean> {
  const url = invitationUrl(grant.token);
  try {
    await deliverAuthEmail(
      "invitation",
      buildInvitationEmail({
        to: grant.invitation.email,
        name: grant.invitation.name,
        companyName,
        invitedByName,
        url,
      }),
      url,
    );
    return true;
  } catch {
    return false;
  }
}

export async function provisionWorkspaceAction(
  _prevState: ProvisionState,
  formData: FormData,
): Promise<ProvisionState> {
  const user = await requireUser();
  // Defense in depth: the service also asserts this, but fail fast here so a
  // non-operator never triggers email/rate-limit machinery.
  if (!isProvisioningOperator(user.email)) {
    return { status: "error", message: "You are not authorized to provision workspaces." };
  }

  const parsed = ProvisionWorkspaceSchema.safeParse({
    companyName: String(formData.get("companyName") ?? ""),
    adminEmail: String(formData.get("adminEmail") ?? ""),
    adminName: String(formData.get("adminName") ?? ""),
  });
  if (!parsed.success) {
    const fieldErrors: Partial<Record<"companyName" | "adminEmail" | "adminName", string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "companyName" || key === "adminEmail" || key === "adminName") {
        fieldErrors[key] = issue.message;
      }
    }
    return { status: "field_error", fieldErrors };
  }

  if (invitationSendRateLimiter.status(user.id).limited) {
    return { status: "error", message: "Too many invitations recently. Try again in an hour." };
  }

  let grant;
  try {
    grant = await provisionClientWorkspace(user, parsed.data);
  } catch (err) {
    if (err instanceof DuplicateWorkspaceError) {
      return { status: "field_error", fieldErrors: { companyName: "A workspace with this name already exists." } };
    }
    if (err instanceof EmailAlreadyRegisteredError) {
      return { status: "field_error", fieldErrors: { adminEmail: "That email already has an ARCHITECT account." } };
    }
    if (err instanceof ProvisioningForbiddenError) {
      return { status: "error", message: "You are not authorized to provision workspaces." };
    }
    return { status: "error", message: "Could not provision the workspace. Try again." };
  }

  invitationSendRateLimiter.record(user.id);
  const delivered = await emailAdminInvite(grant, parsed.data.companyName, user.name);
  revalidatePath("/admin/provisioning");
  return delivered
    ? { status: "sent", companyName: parsed.data.companyName, adminEmail: grant.invitation.email }
    : { status: "sent_without_email", companyName: parsed.data.companyName, adminEmail: grant.invitation.email };
}

export async function resendAdminInviteAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const companyId = String(formData.get("companyId") ?? "");
  try {
    const grant = await resendClientAdminInvitation(user, companyId);
    await emailAdminInvite(grant, grant.invitation.name, user.name);
  } catch (err) {
    // Non-operator, already-activated, or missing: the refreshed list reflects
    // reality either way. Rethrow only truly unexpected errors.
    if (
      !(err instanceof ProvisioningForbiddenError) &&
      !(err instanceof NoPendingAdminInviteError) &&
      !(err instanceof Error && err.message.startsWith("NotFound"))
    ) {
      throw err;
    }
  }
  revalidatePath("/admin/provisioning");
}

export async function revokeAdminInviteAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const companyId = String(formData.get("companyId") ?? "");
  try {
    await revokeClientAdminInvitation(user, companyId);
  } catch (err) {
    if (
      !(err instanceof ProvisioningForbiddenError) &&
      !(err instanceof NoPendingAdminInviteError) &&
      !(err instanceof Error && err.message.startsWith("NotFound"))
    ) {
      throw err;
    }
  }
  revalidatePath("/admin/provisioning");
}
