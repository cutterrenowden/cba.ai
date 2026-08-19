"use client";

import { useActionState } from "react";
import type { WorkspaceSummary } from "@cba/contracts";

import { Banner, Button, ErrorBanner, FormField, Input, Panel } from "@/components/planning/ui";

import {
  provisionWorkspaceAction,
  resendAdminInviteAction,
  revokeAdminInviteAction,
  type ProvisionState,
} from "./actions";

const IDLE: ProvisionState = { status: "idle" };

export function ProvisioningConsole({ workspaces }: { workspaces: WorkspaceSummary[] }) {
  const [state, action, pending] = useActionState(provisionWorkspaceAction, IDLE);
  const fieldError = (k: "companyName" | "adminEmail" | "adminName") =>
    state.status === "field_error" ? state.fieldErrors[k] : undefined;

  return (
    <div className="space-y-stack-lg">
      <Panel title="Provision a new client workspace">
        {state.status === "sent" ? (
          <Banner>
            Workspace “{state.companyName}” created. An invitation was emailed to{" "}
            {state.adminEmail}. They set their own password when they accept.
          </Banner>
        ) : null}
        {state.status === "sent_without_email" ? (
          <Banner>
            Workspace “{state.companyName}” created and the invitation for{" "}
            {state.adminEmail} is live, but the email could not be sent. Use
            “Resend invite” below once email delivery is restored.
          </Banner>
        ) : null}
        {state.status === "error" ? (
          <ErrorBanner error={{ code: "INTERNAL", message: state.message, retryable: false }} />
        ) : null}

        <form action={action} className="max-w-md">
          <FormField label="Client workspace name" htmlFor="companyName" error={fieldError("companyName")}>
            <Input id="companyName" name="companyName" placeholder="Globex Corp" disabled={pending} required />
          </FormField>
          <FormField label="First administrator's name" htmlFor="adminName" error={fieldError("adminName")}>
            <Input id="adminName" name="adminName" placeholder="Jordan Lee" disabled={pending} required />
          </FormField>
          <FormField
            label="First administrator's email"
            htmlFor="adminEmail"
            hint="A single-use, expiring invitation is emailed here. No password is generated."
            error={fieldError("adminEmail")}
          >
            <Input id="adminEmail" name="adminEmail" type="email" placeholder="jordan@globex.com" disabled={pending} required />
          </FormField>
          <Button type="submit" pending={pending}>
            Create workspace &amp; send invite
          </Button>
        </form>
      </Panel>

      <Panel title="Workspaces">
        {workspaces.length === 0 ? (
          <p className="font-plan-sans text-body-sm text-on-surface-variant">
            No workspaces yet.
          </p>
        ) : (
          <ul className="divide-y divide-outline-variant">
            {workspaces.map((w) => (
              <li key={w.companyId} className="flex flex-wrap items-center justify-between gap-stack-sm py-stack-sm">
                <div>
                  <p className="font-plan-sans text-body-md text-on-surface">{w.companyName}</p>
                  <p className="font-plan-sans text-body-sm text-on-surface-variant">
                    {w.activated
                      ? `Active — ${w.userCount} user${w.userCount === 1 ? "" : "s"}`
                      : w.pendingAdminInvite
                        ? `Pending admin invite: ${w.pendingAdminInvite.email} (${w.pendingAdminInvite.status})`
                        : "Not activated — no pending invite"}
                  </p>
                </div>
                {!w.activated ? (
                  <div className="flex items-center gap-stack-sm">
                    <form action={resendAdminInviteAction}>
                      <input type="hidden" name="companyId" value={w.companyId} />
                      <Button type="submit" variant="secondary">
                        Resend invite
                      </Button>
                    </form>
                    <form action={revokeAdminInviteAction}>
                      <input type="hidden" name="companyId" value={w.companyId} />
                      <Button type="submit" variant="danger">
                        Revoke invite
                      </Button>
                    </form>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
