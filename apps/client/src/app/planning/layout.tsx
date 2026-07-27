import type { ReactNode } from "react";

/**
 * Shared `/planning/**` section wrapper. The shared `<body>` in
 * `src/app/layout.tsx` stays legacy-themed (`bg-slate-50 text-slate-900`) for
 * `/tasks`, `/dashboard`, etc., so every route under `/planning/**` applies
 * its own black/gold background/text here instead (see apps/client/STYLE.md).
 *
 * The Planning subnav itself already lives in `AppShell` (`components/
 * app-shell.tsx`) and is rendered by each page - this layout is deliberately
 * just a background/text wrapper, not a second nav bar.
 */
export default function PlanningLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-background text-on-surface">{children}</div>;
}
