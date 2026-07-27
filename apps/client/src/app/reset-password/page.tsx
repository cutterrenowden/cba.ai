import { MIN_PASSWORD_LENGTH } from "@cba/contracts";
import Link from "next/link";

import { AuthPageShell } from "@/components/auth-page-shell";

import { ResetPasswordForm } from "./reset-password-form";

export const metadata = { title: "Choose a new password | ARCHITECT" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  // The token is only validated on submit: checking it here would let anyone
  // probe which links are live without attempting a reset.
  if (!token) {
    return (
      <AuthPageShell
        title="This link is incomplete"
        intro="Open the link exactly as it appears in your reset email, or request a new one."
      >
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          <Link
            href="/forgot-password"
            className="rounded-plan text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Request a new reset link
          </Link>
        </p>
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell
      title="Choose a new password"
      intro="This link can be used once. Setting a new password signs out every device currently using the old one."
    >
      <ResetPasswordForm token={token} minPasswordLength={MIN_PASSWORD_LENGTH} />
    </AuthPageShell>
  );
}
