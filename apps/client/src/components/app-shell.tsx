import { can } from "@cba/api";
import Link from "next/link";
import type { SessionUser } from "@/lib/auth";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tasks/new", label: "New task" },
  { href: "/projects/new", label: "New project" },
  { href: "/programs/new", label: "New program" },
  { href: "/assumptions", label: "Assumptions" },
  { href: "/reviews", label: "Reviews" },
  { href: "/reports", label: "Reports" },
  { href: "/outcomes/new", label: "Outcomes" },
  { href: "/audit-log", label: "Audit log" },
  { href: "/admin", label: "Admin" },
  { href: "/admin/integrations", label: "Integrations" },
  { href: "/admin/policies", label: "Policies" },
  { href: "/admin/prompts", label: "Prompts" },
];

// New /planning/** + /account nav group (see Task 2.3). Kept separate from
// `links` above so the legacy nav array/markup stays untouched. Context,
// Analyses, Capacity, Reviews, and Reports are visible to any session;
// Integrations/Usage are gated behind the same RBAC checks the rest of the
// app uses (`@cba/api`'s `can(user, action)`, packages/api/src/rbac.ts).
const planningLinks: { href: string; label: string }[] = [
  { href: "/planning/context", label: "Context" },
  { href: "/planning/analyses", label: "Analyses" },
  { href: "/planning/capacity", label: "Capacity" },
  { href: "/planning/reviews", label: "Reviews" },
  { href: "/planning/reports", label: "Reports" },
];

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div>
            <div className="text-lg font-semibold text-slate-900">
              CBA Decision Support
            </div>
            <div className="text-xs text-slate-500">
              Advisory only · human review required for employment-affecting uses
            </div>
          </div>
          <div className="text-right text-sm">
            <div className="font-medium">{user.name}</div>
            <div className="text-slate-500">
              {user.role.replaceAll("_", " ")} · {user.email}
            </div>
            <form action="/api/logout" method="post">
              <button className="text-xs text-blue-700" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl flex-wrap gap-3 px-4 pb-3 text-sm">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="text-slate-700">
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      {/*
        Additive "Planning" nav group for the new /planning/** + /account
        section. Deliberately not styled to match the light header above —
        a visually distinct black/gold sub-bar makes clear this leads into a
        separate part of the app (see apps/client/STYLE.md).
      */}
      <div className="border-b border-outline-variant bg-black">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 text-sm">
          <span className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
            Planning
          </span>
          {planningLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-plan-sans text-on-surface transition-colors hover:text-gold"
            >
              {link.label}
            </Link>
          ))}
          {can(user, "manageIntegrations") ? (
            <Link
              href="/planning/integrations"
              className="font-plan-sans text-on-surface transition-colors hover:text-gold"
            >
              Integrations
            </Link>
          ) : null}
          {can(user, "adminSettings") ? (
            <Link
              href="/planning/usage"
              className="font-plan-sans text-on-surface transition-colors hover:text-gold"
            >
              Usage
            </Link>
          ) : null}
          <Link
            href="/account"
            className="ml-auto font-plan-sans text-on-surface transition-colors hover:text-gold"
          >
            Account
          </Link>
        </nav>
      </div>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}
