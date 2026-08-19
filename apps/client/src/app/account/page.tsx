import { can } from "@cba/api";
import { MIN_PASSWORD_LENGTH } from "@cba/contracts";
import { prisma } from "@cba/db";
import Link from "next/link";

import { requireUser } from "@/lib/auth";
import { Panel, PlanningPageHeader } from "@/components/planning/ui";

import { DeleteWorkspaceForm } from "./delete-workspace-form";
import { PasswordChangeForm } from "./password-change-form";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Account settings" };

/** Where each self-service data control lives, so they are easy to find. */
const DATA_CONTROLS: { label: string; href: string; description: string }[] = [
  {
    label: "Jira: disconnect or delete imported data",
    href: "/planning/integrations",
    description: "Disconnect Jira, or permanently delete every imported issue.",
  },
  {
    label: "Analyses: recompute, export, or delete",
    href: "/planning/analyses",
    description:
      "Re-run an analysis with new assumptions, export it as Markdown/JSON, or delete it.",
  },
  {
    label: "Company context: review and correct",
    href: "/planning/context",
    description: "Update the goals, capacity, and assumptions the engine uses.",
  },
];

export default async function AccountPage() {
  const user = await requireUser();
  const company = await prisma.company.findUnique({
    where: { id: user.companyId },
    select: { name: true },
  });
  const isAdmin = can(user, "deleteAccount");

  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Account"
        title="Account settings"
        description={`Signed in as ${user.name} (${user.email}), ${user.role.replaceAll("_", " ")}.`}
      />
      <div className="space-y-stack-lg py-stack-lg">
        <Panel title="Change password">
          <PasswordChangeForm minPasswordLength={MIN_PASSWORD_LENGTH} />
        </Panel>

        <Panel title="Your data">
          <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
            Manage, export, correct, and delete the data in this workspace.
          </p>
          <ul className="space-y-stack-sm">
            {DATA_CONTROLS.map((control) => (
              <li key={control.href}>
                <Link
                  href={control.href}
                  className="font-plan-sans text-body-sm font-semibold text-gold underline-offset-4 hover:underline"
                >
                  {control.label}
                </Link>
                <p className="font-plan-sans text-body-sm text-on-surface-variant">
                  {control.description}
                </p>
              </li>
            ))}
          </ul>
        </Panel>

        {isAdmin && company ? (
          <Panel title="Delete workspace">
            <DeleteWorkspaceForm workspaceName={company.name} />
          </Panel>
        ) : null}
      </div>
    </div>
  );
}
