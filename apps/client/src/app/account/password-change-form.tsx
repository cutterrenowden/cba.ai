"use client";

import { useActionState, useState } from "react";

import { Banner, Button, ErrorBanner, FormField, Input } from "@/components/planning/ui";

import { changePasswordAction, type ChangePasswordState } from "./actions";

const IDLE_STATE: ChangePasswordState = { status: "idle" };

/**
 * `minPasswordLength` is passed down from the server component instead of
 * importing `MIN_PASSWORD_LENGTH` from `@cba/contracts` here directly:
 * `@cba/contracts`'s index barrel also re-exports `fixtures.ts` (node:fs/
 * node:path/node:url), which breaks the client bundle if any value (not
 * just a type) is imported from the package inside a "use client" file.
 */
export function PasswordChangeForm({ minPasswordLength }: { minPasswordLength: number }) {
  const [state, formAction, pending] = useActionState(changePasswordAction, IDLE_STATE);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const newPasswordTooShort =
    newPassword.length > 0 && newPassword.length < minPasswordLength
      ? `New password must be at least ${minPasswordLength} characters.`
      : undefined;
  const confirmMismatch =
    confirmPassword.length > 0 && confirmPassword !== newPassword
      ? "Passwords do not match."
      : undefined;

  const canSubmit =
    !newPasswordTooShort &&
    !confirmMismatch &&
    newPassword.length >= minPasswordLength &&
    confirmPassword.length > 0;

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!canSubmit) event.preventDefault();
      }}
      className="max-w-md"
    >
      <FormField
        label="Current password"
        htmlFor="currentPassword"
        error={state.status === "field_error" ? state.fieldErrors.currentPassword : undefined}
      >
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          disabled={pending}
          required
        />
      </FormField>

      <FormField
        label="New password"
        htmlFor="newPassword"
        hint={`Must be at least ${minPasswordLength} characters.`}
        error={newPasswordTooShort ?? (state.status === "field_error" ? state.fieldErrors.newPassword : undefined)}
      >
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          disabled={pending}
          required
        />
      </FormField>

      <FormField label="Confirm new password" htmlFor="confirmPassword" error={confirmMismatch}>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          disabled={pending}
          required
        />
      </FormField>

      {state.status === "error" ? <ErrorBanner error={state.error} /> : null}
      {state.status === "success" ? <Banner>Your password has been changed.</Banner> : null}

      <Button type="submit" pending={pending} disabled={!canSubmit}>
        Change password
      </Button>
    </form>
  );
}
