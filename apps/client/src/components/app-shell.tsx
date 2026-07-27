import { can } from "@cba/api";
import Link from "next/link";
import { AppShellNav } from "@/components/app-shell-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import type { SessionUser } from "@/lib/auth";

/**
 * Single black/gold application shell shared by every authenticated page.
 *
 * The primary nav is deliberately small and workflow-ordered: Dashboard →
 * Analyses → Reviews (only for roles that can act on them) → Reports →
 * Settings. Every other destination (context, capacity, integrations,
 * usage, audit log, admin, and the legacy intake tools) is reachable from
 * the Settings hub (`/settings`) - reorganized, never removed.
 *
 * The shell only paints the header; page background stays with the page
 * (legacy routes keep their light theme, planning routes and the dashboard
 * paint bg-background themselves), so both design systems remain readable.
 */
export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const nav: { href: string; label: string; match: string[] }[] = [
    { href: "/dashboard", label: "Dashboard", match: ["/dashboard"] },
    {
      href: "/planning/analyses",
      label: "Analyses",
      match: ["/planning/analyses"],
    },
    ...(can(user, "reviewRecommendations")
      ? [
          {
            href: "/planning/reviews",
            label: "Reviews",
            match: ["/planning/reviews"],
          },
        ]
      : []),
    {
      href: "/planning/reports",
      label: "Reports",
      match: ["/planning/reports"],
    },
    {
      href: "/settings",
      label: "Settings",
      match: [
        "/settings",
        "/account",
        "/planning/context",
        "/planning/capacity",
        "/planning/integrations",
        "/planning/usage",
        "/audit-log",
        "/admin",
        "/tasks",
        "/projects",
        "/programs",
        "/assumptions",
        "/outcomes",
        "/reviews",
        "/reports",
      ],
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-outline-variant bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-4">
          <Link href="/dashboard" className="group flex items-baseline gap-3">
            <span className="font-display text-2xl tracking-wide text-on-surface transition-colors group-hover:text-gold">
              ARCHITECT
            </span>
            <span className="hidden font-plan-sans text-label-caps uppercase tracking-widest text-gold md:inline">
              Staffing scenarios you can defend
            </span>
          </Link>

          <AppShellNav links={nav} />

          <div className="ml-auto flex items-center gap-4">
            <ThemeToggle />
            <Link href="/account" className="text-right" title="Account settings">
              <span className="block font-plan-sans text-sm text-on-surface">
                {user.name}
              </span>
              <span className="block font-plan-sans text-xs capitalize text-on-surface-variant">
                {user.role.replaceAll("_", " ")}
              </span>
            </Link>
            <form action="/api/logout" method="post">
              <button
                className="rounded-plan border border-outline-variant px-3 py-1.5 font-plan-sans text-xs uppercase tracking-widest text-on-surface transition-colors hover:border-gold hover:text-gold"
                type="submit"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-outline-variant bg-surface px-4 py-4">
        <div className="mx-auto max-w-7xl font-plan-sans text-xs text-on-surface-variant">
          ARCHITECT provides planning analysis, not legal, financial, tax, or
          employment advice. Review important decisions with qualified
          counsel.{" "}
          <Link
            href="/legal"
            className="text-gold underline-offset-4 hover:underline"
          >
            Legal notice
          </Link>
          .
        </div>
      </footer>
    </div>
  );
}
