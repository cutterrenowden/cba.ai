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
        <div className="mx-auto flex max-w-container-max flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 sm:px-6">
          <Link
            href="/dashboard"
            className="group flex items-baseline rounded-plan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <span className="font-display text-headline-md tracking-wide text-on-surface transition-colors group-hover:text-gold">
              ARCHITECT
            </span>
          </Link>

          <AppShellNav links={nav} />

          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/account"
              className="rounded-plan text-right transition-colors hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              title="Account settings"
            >
              <span className="block font-plan-sans text-sm text-on-surface">
                {user.name.split(" ")[0]}
              </span>
              <span className="hidden font-plan-sans text-xs capitalize text-on-surface-variant sm:block">
                {user.role.replaceAll("_", " ")}
              </span>
            </Link>
            <form action="/api/logout" method="post">
              <button
                className="rounded-plan border border-outline-variant px-2.5 py-1.5 font-plan-sans text-xs text-on-surface transition-colors hover:border-gold hover:text-gold active:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                type="submit"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-container-max flex-1 px-5 py-5 sm:px-6 sm:py-6">{children}</main>
      <footer className="border-t border-outline-variant bg-surface px-5 py-4 sm:px-6">
        <div className="mx-auto max-w-container-max font-plan-sans text-xs text-on-surface-variant">
          ARCHITECT provides planning analysis, not legal, financial, tax, or
          employment advice. Review important decisions with qualified
          counsel.{" "}
          <Link
            href="/legal"
            className="rounded-plan text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Legal notice
          </Link>
          .
        </div>
      </footer>
    </div>
  );
}
