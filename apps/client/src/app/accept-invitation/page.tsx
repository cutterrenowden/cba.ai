import { previewInvitation } from "@cba/api";
import { MIN_PASSWORD_LENGTH } from "@cba/contracts";
import Link from "next/link";

import { AuthPageShell } from "@/components/auth-page-shell";

import { AcceptInvitationForm } from "./accept-invitation-form";

export const metadata = { title: "Accept your invitation | ARCHITECT" };

function ExpiredNotice() {
  return (
    <AuthPageShell
      title="This invitation is no longer valid"
      intro="Invitation links expire after seven days, and each one can only be used once. Ask the person who invited you to send a new one."
    >
      <p className="font-plan-sans text-body-sm text-on-surface-variant">
        Already have an account?{" "}
        <Link
          href="/login"
          className="rounded-plan text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          Sign in
        </Link>
        .
      </p>
    </AuthPageShell>
  );
}

export default async function AcceptInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) return <ExpiredNotice />;

  // Previewing reveals only the address the invitation was already sent to,
  // and only to someone holding the token.
  const invitation = await previewInvitation(token);
  if (!invitation) return <ExpiredNotice />;

  return (
    <AuthPageShell
      title={`Join ${invitation.companyName}`}
      intro={`You've been invited to ARCHITECT as ${invitation.name}. Choose a password to finish setting up your account.`}
    >
      <AcceptInvitationForm
        token={token}
        email={invitation.email}
        minPasswordLength={MIN_PASSWORD_LENGTH}
      />
    </AuthPageShell>
  );
}
