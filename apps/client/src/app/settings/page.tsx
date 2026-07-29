import { can } from "@cba/api";
import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { Panel, PlanningPageHeader } from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";

import {
  CLASSIC_LINKS,
  HUB_SECTIONS,
  resolveHubLinks,
  resolveHubSections,
  type Permission,
  type ResolvedHubLink,
} from "./hub-links";

/**
 * Settings & advanced hub. Nothing was removed from the app when the primary
 * nav was simplified - it was reorganized under this page, grouped and
 * role-gated. See `hub-links.ts` for the destination table.
 */

/** Marks a destination the role can open but not act on. */
function RestrictedChip() {
  return (
    <span className="shrink-0 rounded-plan border border-outline-variant px-1.5 py-0.5 font-plan-sans text-xs uppercase tracking-widest text-on-surface-variant">
      Admins only
    </span>
  );
}

function HubLinkList({ links }: { links: ResolvedHubLink[] }) {
  return (
    <ul className="grid gap-stack-sm md:grid-cols-2">
      {links.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            className="block h-full rounded-plan-lg border border-outline-variant p-stack-sm transition-colors hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="font-plan-sans text-body-md text-on-surface">
                {link.label}
              </span>
              {link.allowed ? null : <RestrictedChip />}
            </span>
            <span className="mt-1 block font-plan-sans text-body-sm text-on-surface-variant">
              {link.description}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The classic tools predate the planning workflow and still use the original
 * light theme. They remain fully available, but they are collapsed so they do
 * not compete with the primary workflow for a customer's attention, and each
 * link is gated on the permission its page actually needs so nobody is shown
 * a tool whose actions would be refused.
 */
function ClassicSection({ links }: { links: ResolvedHubLink[] }) {
  if (links.length === 0) return null;
  return (
    <div className="mt-stack-md">
      <Panel>
        <details className="group">
          <summary className="cursor-pointer list-none rounded-plan font-display text-headline-md text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
            Classic tools
            <span className="ml-2 font-plan-sans text-body-sm text-on-surface-variant group-open:hidden">
              (show)
            </span>
            <span className="ml-2 hidden font-plan-sans text-body-sm text-on-surface-variant group-open:inline">
              (hide)
            </span>
          </summary>
          <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
            The original intake and review workflow, superseded by the planning
            analyses above. Still supported, and kept here for the data already
            recorded through it.
          </p>
          <div className="mt-stack-sm">
            <HubLinkList links={links} />
          </div>
        </details>
      </Panel>
    </div>
  );
}

export default async function SettingsPage() {
  const user = await requireUser();
  const allows = (permission: Permission) => can(user, permission);

  const sections = resolveHubSections(HUB_SECTIONS, allows);
  const classic = resolveHubLinks(CLASSIC_LINKS, allows);

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Settings"
        title="Settings & advanced"
        description="Workspace setup, governance, and the classic tools. The main navigation stays focused on the planning workflow; everything else lives here."
      />
      {sections.map((section) => (
        <div key={section.title} className="mt-stack-md">
          <Panel title={section.title}>
            <HubLinkList links={section.links} />
          </Panel>
        </div>
      ))}
      <ClassicSection links={classic} />
    </AppShell>
  );
}
