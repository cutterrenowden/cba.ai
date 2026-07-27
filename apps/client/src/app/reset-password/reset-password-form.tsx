"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { Banner, Button, FormField, Input } from "@/components/planning/ui";

import { resetPasswordAction, type ResetPasswordState } from "./actions";

const IDLE_STATE: ResetPasswordState = { status: "idle" };

export function ResetPasswordForm({
  token,
  minPasswordLength,
}: {
  token: string;
  minPasswordLength: number;
}) {
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    IDLE_STATE,
  );
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const tooShort =
    password.length > 0 && password.length < minPasswordLength
      ? `Password must be at least ${minPasswordLength} characters.`
      : undefined;
  const mismatch =
    confirm.length > 0 && confirm !== password
      ? "Passwords do not match."
      : undefined;
  const canSubmit =
    !tooShort && !mismatch && password.length >= minPasswordLength && confirm.length > 0;

  if (state.status === "success") {
    return (
      <div aria-live="polite">
        <Banner>
          Your password has been updated. Signing in again also signs out any
          other device that was using the old password.
        </Banner>
        <p className="mt-stack-sm">
          <Link
            href="/login"
            className="rounded-plan text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Go to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!canSubmit) event.preventDefault();
      }}
    >
      <input type="hidden" name="token" value={token} />

      <FormField
        label="New password"
        htmlFor="newPassword"
        hint={`Must be at least ${minPasswordLength} characters.`}
        error={tooShort ?? (state.status === "field_error" ? state.message : undefined)}
      >
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={pending}
          required
        />
      </FormField>

      <FormField label="Confirm new password" htmlFor="confirmPassword" error={mismatch}>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          disabled={pending}
          required
        />
      </FormField>

      <div aria-live="polite">
        {state.status === "error" ? (
          <p className="mb-3 rounded-plan border border-rose/60 bg-rose/10 p-2 font-plan-sans text-body-sm text-rose">
            {state.message}{" "}
            <Link href="/forgot-password" className="underline underline-offset-4">
              Request a new link
            </Link>
            .
          </p>
        ) : null}
      </div>

      <Button type="submit" pending={pending} disabled={!canSubmit}>
        Set new password
      </Button>
    </form>
  );
}
