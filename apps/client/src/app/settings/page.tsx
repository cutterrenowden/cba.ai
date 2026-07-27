import { can } from "@cba/api";
import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { Panel, PlanningPageHeader } from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";

/**
 * Settings & advanced hub. The primary nav stays workflow-only (Dashboard /
 * Analyses / Reviews / Reports); every other destination in the product is
 * reachable from here, grouped and role-gated. Nothing was removed from the
 * app when the nav was simplified - it was reorganized under this page.
 */

type HubLink = {
  href: string;
  label: string;
  description: string;
  /** Rendered only when the role has this permission. */
  requires?: "manageIntegrations" | "adminSettings" | "viewAudit";
};

const WORKSPACE_LINKS: HubLink[] = [
  {
    href: "/planning/context",
    label: "Company context",
    description:
      "Goals, team profiles, rates, and policies that ground every analysis.",
  },
  {
    href: "/planning/capacity",
    label: "Capacity",
    description:
      "Utilization, mentor and review bottlenecks, and supported intern range.",
  },
  {
    href: "/planning/integrations",
    label: "Jira integration",
    description:
      "Optional: connect Jira to sync your backlog. Pasting a backlog works without it.",
    requires: "manageIntegrations",
  },
  {
    href: "/planning/usage",
    label: "AI usage & limits",
    description: "Month-to-date AI spend against your plan's included amount and cap.",
    requires: "adminSettings",
  },
  {
    href: "/account",
    label: "Account",
    description: "Your profile and password.",
  },
];

const GOVERNANCE_LINKS: HubLink[] = [
  {
    href: "/planning/reviews",
    label: "Review queue",
    description: "Staffing-affecting plans awaiting human sign-off.",
  },
  {
    href: "/audit-log",
    label: "Audit log",
    description: "Append-only record of every consequential action.",
    requires: "viewAudit",
  },
  {
    href: "/admin/policies",
    label: "Policies",
    description: "Review thresholds, offset caps, and retention settings.",
    requires: "adminSettings",
  },
  {
    href: "/admin/prompts",
    label: "Prompt versions",
    description: "Versioned prompts used by the AI normalizers.",
    requires: "adminSettings",
  },
  {
    href: "/admin",
    label: "Admin home",
    description: "Administrative overview and legacy integration connections.",
    requires: "adminSettings",
  },
];

const CLASSIC_LINKS: HubLink[] = [
  {
    href: "/tasks/new",
    label: "Task intake (classic)",
    description: "Single-task cost-benefit intake from the original workflow.",
  },
  {
    href: "/projects/new",
    label: "Project intake (classic)",
    description: "Project + subtasks intake from the original workflow.",
  },
  {
    href: "/programs/new",
    label: "Program intake (classic)",
    description: "Internship program economics from the original workflow.",
  },
  {
    href: "/assumptions",
    label: "Assumptions",
    description: "Versioned rate assumptions used by the classic analyses.",
  },
  {
    href: "/outcomes/new",
    label: "Outcomes",
    description: "Log actual cost/time/quality against past recommendations.",
  },
  {
    href: "/reviews",
    label: "Reviews (classic)",
    description: "Review queue for classic task-intake recommendations.",
  },
  {
    href: "/reports",
    label: "Reports (classic)",
    description: "Exports produced by the classic workflow.",
  },
];

function HubSection({
  title,
  links,
  user,
}: {
  title: string;
  links: HubLink[];
  user: Awaited<ReturnType<typeof requireUser>>;
}) {
  const visible = links.filter(
    (link) => !link.requires || can(user, link.requires),
  );
  if (visible.length === 0) return null;
  return (
    <div className="mt-stack-md">
      <Panel title={title}>
        <ul className="grid gap-stack-sm md:grid-cols-2">
          {visible.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block rounded-plan-lg border border-outline-variant p-stack-sm transition-colors hover:border-gold"
              >
                <span className="block font-plan-sans text-body-md text-on-surface">
                  {link.label}
                </span>
                <span className="mt-1 block font-plan-sans text-body-sm text-on-surface-variant">
                  {link.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <AppShell user={user}>
        <PlanningPageHeader
          eyebrow="Settings"
          title="Settings & advanced"
          description="Workspace setup, governance, and the classic tools. The main navigation stays focused on the planning workflow; everything else lives here."
        />
        <HubSection title="Workspace" links={WORKSPACE_LINKS} user={user} />
        <HubSection title="Governance" links={GOVERNANCE_LINKS} user={user} />
        <HubSection title="Classic tools" links={CLASSIC_LINKS} user={user} />
      </AppShell>
    </div>
  );
}
