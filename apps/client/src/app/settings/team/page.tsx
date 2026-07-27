import {
  can,
  listInvitations,
  listTeamMembers,
  type Invitation,
  type TeamMember,
} from "@cba/api";

import { AppShell } from "@/components/app-shell";
import {
  DataTable,
  Panel,
  PermissionDenied,
  PlanningPageHeader,
  type DataTableColumn,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";

import { revokeInvitationAction } from "./actions";
import { InviteForm } from "./invite-form";

export const metadata = { title: "Team | ARCHITECT" };

const PAGE_DESCRIPTION =
  "Everyone with access to this workspace. Invited teammates choose their own password, so no temporary password is ever shared.";

function roleLabel(role: string): string {
  return role.replaceAll("_", " ");
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** Status is always spelled out; colour only reinforces it. */
const STATUS_STYLE: Record<Invitation["status"], string> = {
  pending: "text-gold",
  accepted: "text-on-surface",
  revoked: "text-on-surface-variant",
  expired: "text-on-surface-variant",
};

const memberColumns: DataTableColumn<TeamMember>[] = [
  {
    header: "Name",
    cell: (row) => (
      <span className="text-on-surface">
        {row.name}
        {row.isSelf ? (
          <span className="ml-2 text-on-surface-variant">(you)</span>
        ) : null}
      </span>
    ),
  },
  { header: "Email", cell: (row) => <span className="break-all">{row.email}</span> },
  {
    header: "Role",
    cell: (row) => <span className="capitalize">{roleLabel(row.role)}</span>,
  },
  { header: "Joined", cell: (row) => formatDate(row.createdAt) },
];

const pendingColumns: DataTableColumn<Invitation>[] = [
  { header: "Name", cell: (row) => <span className="text-on-surface">{row.name}</span> },
  { header: "Email", cell: (row) => <span className="break-all">{row.email}</span> },
  {
    header: "Role",
    cell: (row) => <span className="capitalize">{roleLabel(row.role)}</span>,
  },
  { header: "Expires", cell: (row) => formatDate(row.expiresAt) },
  { header: "Invited by", cell: (row) => row.invitedByName },
  {
    header: "Action",
    cell: (row) => (
      <form action={revokeInvitationAction}>
        <input type="hidden" name="invitationId" value={row.id} />
        <button
          type="submit"
          className="rounded-plan border border-outline-variant px-2.5 py-1 font-plan-sans text-xs text-on-surface transition-colors hover:border-rose hover:text-rose focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          Revoke
        </button>
      </form>
    ),
  },
];

const historyColumns: DataTableColumn<Invitation>[] = [
  { header: "Name", cell: (row) => <span className="text-on-surface">{row.name}</span> },
  { header: "Email", cell: (row) => <span className="break-all">{row.email}</span> },
  {
    header: "Role",
    cell: (row) => <span className="capitalize">{roleLabel(row.role)}</span>,
  },
  {
    header: "Status",
    cell: (row) => (
      <span className={`capitalize ${STATUS_STYLE[row.status]}`}>{row.status}</span>
    ),
  },
  { header: "Invited", cell: (row) => formatDate(row.createdAt) },
  { header: "Invited by", cell: (row) => row.invitedByName },
];

export default async function TeamPage() {
  const user = await requireUser();

  // Server-side gate. `listTeamMembers`/`listInvitations` assert the same
  // permission again, so this branch is presentation only - it never becomes
  // the sole thing standing between a non-admin and the data.
  if (!can(user, "adminSettings")) {
    return (
      <AppShell user={user}>
        <PlanningPageHeader
          eyebrow="Settings"
          title="Team"
          description="People with access to this workspace."
        />
        <div className="mt-stack-md">
          <PermissionDenied
            compact
            title="Team access restricted"
            description="Only workspace administrators can invite teammates or manage roles."
            hint="Contact a workspace administrator if you need access changed."
          />
        </div>
      </AppShell>
    );
  }

  const [members, invitations] = await Promise.all([
    listTeamMembers(user),
    listInvitations(user),
  ]);

  const pending = invitations.filter((row) => row.status === "pending");
  const history = invitations.filter((row) => row.status !== "pending");

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Settings"
        title="Team"
        description={PAGE_DESCRIPTION}
      />

      <div className="mt-stack-md">
        <Panel title={`Members (${members.length})`}>
          <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
            Roles are set when a teammate is invited and cannot be changed here
            yet. A pending invitation can be revoked and re-sent with a
            different role, but someone who has already accepted cannot be
            re-invited. Contact Architect AI support to change an existing
            member&apos;s role.
          </p>
          <DataTable
            columns={memberColumns}
            rows={members}
            rowKey={(row) => row.id}
            emptyMessage="No members yet."
          />
        </Panel>
      </div>

      <div className="mt-stack-md">
        <Panel title={`Pending invitations (${pending.length})`}>
          <DataTable
            columns={pendingColumns}
            rows={pending}
            rowKey={(row) => row.id}
            emptyMessage="No pending invitations. Invite a teammate below."
          />
        </Panel>
      </div>

      <div className="mt-stack-md">
        <Panel title="Invite a teammate">
          <InviteForm />
        </Panel>
      </div>

      {history.length > 0 ? (
        <div className="mt-stack-md">
          <Panel>
            <details className="group">
              <summary className="cursor-pointer list-none rounded-plan font-display text-headline-md text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
                Invitation history ({history.length})
                <span className="ml-2 font-plan-sans text-body-sm text-on-surface-variant group-open:hidden">
                  (show)
                </span>
                <span className="ml-2 hidden font-plan-sans text-body-sm text-on-surface-variant group-open:inline">
                  (hide)
                </span>
              </summary>
              <div className="mt-stack-sm">
                <DataTable
                  columns={historyColumns}
                  rows={history}
                  rowKey={(row) => row.id}
                  emptyMessage="No past invitations."
                />
              </div>
            </details>
          </Panel>
        </div>
      ) : null}
    </AppShell>
  );
}
