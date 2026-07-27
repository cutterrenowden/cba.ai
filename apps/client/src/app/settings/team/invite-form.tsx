"use client";

import { useActionState } from "react";

import {
  Banner,
  Button,
  FormField,
  Input,
  Select,
} from "@/components/planning/ui";

import { inviteTeammateAction, type InviteState } from "./actions";

const IDLE_STATE: InviteState = { status: "idle" };

/**
 * Role descriptions are written for the person choosing, not lifted from the
 * RBAC table, so an admin can pick without reading permission documentation.
 */
const ROLES = [
  { value: "manager", label: "Manager — plans work and runs analyses" },
  {
    value: "finance_analyst",
    label: "Finance analyst — maintains rates and runs analyses",
  },
  { value: "reviewer", label: "Reviewer — approves plans and reads the audit log" },
  { value: "admin", label: "Admin — full access, including team and policies" },
] as const;

export function InviteForm() {
  const [state, formAction, pending] = useActionState(
    inviteTeammateAction,
    IDLE_STATE,
  );
  const fieldErrors = state.status === "field_error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="max-w-md">
      <FormField label="Work email" htmlFor="email" error={fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="off"
          disabled={pending}
          required
        />
      </FormField>

      <FormField label="Full name" htmlFor="name" error={fieldErrors?.name}>
        <Input id="name" name="name" type="text" disabled={pending} required />
      </FormField>

      <FormField
        label="Role"
        htmlFor="role"
        hint="Sets this teammate's role when they accept. To correct it while the invitation is still pending, revoke it and invite again."
        error={fieldErrors?.role}
      >
        <Select id="role" name="role" defaultValue="manager" disabled={pending}>
          {ROLES.map((role) => (
            <option key={role.value} value={role.value}>
              {role.label}
            </option>
          ))}
        </Select>
      </FormField>

      <div aria-live="polite">
        {state.status === "sent" ? (
          <Banner>
            Invitation sent to {state.email}. The link is valid for seven days.
          </Banner>
        ) : null}
        {state.status === "sent_without_email" ? (
          <Banner>
            The invitation for {state.email} was created, but the email could
            not be delivered. Revoke and re-invite to try sending again.
          </Banner>
        ) : null}
        {state.status === "error" ? (
          <p className="mb-3 rounded-plan border border-rose/60 bg-rose/10 p-2 font-plan-sans text-body-sm text-rose">
            {state.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" pending={pending}>
        Send invitation
      </Button>
    </form>
  );
}
