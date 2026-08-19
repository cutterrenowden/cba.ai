"use client";

import { useActionState, useState } from "react";

import { Button, ErrorBanner, FormField, Input } from "@/components/planning/ui";
import { DELETION_COPY } from "@/lib/deletion-copy";

import { deleteAccountAction, type DeleteAccountState } from "./actions";

const IDLE: DeleteAccountState = { status: "idle" };

/**
 * Irreversible workspace deletion. Two safeguards before the destructive
 * action fires: the exact workspace name must be typed, and the current
 * password re-entered. The submit button stays disabled until the typed name
 * matches. On success the action redirects to the login page.
 */
export function DeleteWorkspaceForm({ workspaceName }: { workspaceName: string }) {
  const [state, action, pending] = useActionState(deleteAccountAction, IDLE);
  const [typedName, setTypedName] = useState("");
  const nameMatches = typedName.trim() === workspaceName.trim();

  return (
    <div>
      <p className="font-plan-sans text-body-sm text-on-surface-variant">
        {DELETION_COPY.workspace} This cannot be undone.
      </p>
      <p className="mb-stack-sm mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        {DELETION_COPY.backups}
      </p>

      {state.status === "error" ? (
        <ErrorBanner
          error={{ code: "VALIDATION_ERROR", message: state.message, retryable: false }}
        />
      ) : null}

      <form action={action} className="max-w-md">
        <FormField
          label={`Type the workspace name to confirm: ${workspaceName}`}
          htmlFor="confirmationName"
        >
          <Input
            id="confirmationName"
            name="confirmationName"
            autoComplete="off"
            value={typedName}
            onChange={(e) => setTypedName(e.target.value)}
            disabled={pending}
            required
          />
        </FormField>
        <FormField label="Your password" htmlFor="delete-password">
          <Input
            id="delete-password"
            name="password"
            type="password"
            autoComplete="current-password"
            disabled={pending}
            required
          />
        </FormField>
        <Button type="submit" variant="danger" pending={pending} disabled={!nameMatches}>
          Delete this workspace permanently
        </Button>
      </form>
    </div>
  );
}
