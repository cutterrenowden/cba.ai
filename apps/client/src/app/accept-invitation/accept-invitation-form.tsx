"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { Button, FormField, Input } from "@/components/planning/ui";

import {
  acceptInvitationAction,
  type AcceptInvitationState,
} from "./actions";

const IDLE_STATE: AcceptInvitationState = { status: "idle" };

export function AcceptInvitationForm({
  token,
  email,
  minPasswordLength,
}: {
  token: string;
  email: string;
  minPasswordLength: number;
}) {
  const [state, formAction, pending] = useActionState(
    acceptInvitationAction,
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

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!canSubmit) event.preventDefault();
      }}
    >
      <input type="hidden" name="token" value={token} />

      <FormField label="Work email" htmlFor="email" hint="Set by the invitation.">
        <Input id="email" name="email" type="email" value={email} readOnly disabled />
      </FormField>

      <FormField
        label="Choose a password"
        htmlFor="password"
        hint={`Must be at least ${minPasswordLength} characters.`}
        error={tooShort ?? (state.status === "field_error" ? state.message : undefined)}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={pending}
          required
        />
      </FormField>

      <FormField label="Confirm password" htmlFor="confirmPassword" error={mismatch}>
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
            <Link href="/login" className="underline underline-offset-4">
              Go to sign in
            </Link>
            .
          </p>
        ) : null}
      </div>

      <Button type="submit" pending={pending} disabled={!canSubmit}>
        Create account
      </Button>
    </form>
  );
}
