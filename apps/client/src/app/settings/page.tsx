import { can } from "@cba/api";
import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { Panel, PlanningPageHeader } from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";

import {
  HUB_SECTIONS,
  resolveHubSections,
  type Permission,
  type ResolvedHubLink,
} from "./hub-links";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Settings" };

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

export default async function SettingsPage() {
  const user = await requireUser();
  const allows = (permission: Permission) => can(user, permission);

  const sections = resolveHubSections(HUB_SECTIONS, allows);

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Settings"
        title="Settings & advanced"
        description="Workspace setup and governance. The main navigation stays focused on the planning workflow; everything else lives here."
      />
      {sections.map((section) => (
        <div key={section.title} className="mt-stack-md">
          <Panel title={section.title}>
            <HubLinkList links={section.links} />
          </Panel>
        </div>
      ))}
    </AppShell>
  );
}
