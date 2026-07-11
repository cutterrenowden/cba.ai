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
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}
