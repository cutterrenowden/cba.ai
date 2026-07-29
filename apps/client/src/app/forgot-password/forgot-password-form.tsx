"use client";

import { useActionState } from "react";

import { Banner, Button, FormField, Input } from "@/components/planning/ui";

import {
  requestPasswordResetAction,
  type ForgotPasswordState,
} from "./actions";

const IDLE_STATE: ForgotPasswordState = { status: "idle" };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordResetAction,
    IDLE_STATE,
  );

  if (state.status === "sent") {
    return (
      <div aria-live="polite">
        <Banner>
          If that address has an ARCHITECT account, a reset link is on its way.
          The link is valid for one hour.
        </Banner>
      </div>
    );
  }

  return (
    <form action={formAction}>
      <FormField
        label="Work email"
        htmlFor="email"
        error={state.status === "field_error" ? state.message : undefined}
      >
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          disabled={pending}
          required
        />
      </FormField>

      <div aria-live="polite">
        {state.status === "error" ? (
          <p className="mb-3 rounded-plan border border-rose/60 bg-rose/10 p-2 font-plan-sans text-body-sm text-rose">
            {state.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" pending={pending}>
        Send reset link
      </Button>
    </form>
  );
}
