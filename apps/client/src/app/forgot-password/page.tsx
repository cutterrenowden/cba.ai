import Link from "next/link";

import { AuthPageShell } from "@/components/auth-page-shell";

import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata = { title: "Reset your password | ARCHITECT" };

export default function ForgotPasswordPage() {
  return (
    <AuthPageShell
      title="Reset your password"
      intro="Enter the email address you sign in with and we'll send you a link to choose a new password."
      footer={
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          <Link
            href="/login"
            className="rounded-plan text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Back to sign in
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthPageShell>
  );
}
