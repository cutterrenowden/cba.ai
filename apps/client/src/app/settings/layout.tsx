import type { ReactNode } from "react";

/**
 * Shared `/settings/**` wrapper. The root `<body>` stays legacy-themed
 * (`bg-slate-50 text-slate-900`) for `/tasks`, `/projects`, etc., so each dark
 * section paints its own background - exactly as `/planning/**` does in
 * `app/planning/layout.tsx`.
 *
 * Painting it once here, outside `AppShell`, rather than inside each page is
 * what makes the section coherent: a page that wraps only its own content
 * leaves `AppShell`'s gutters and the empty space above the footer showing the
 * light `<body>`, which is what made `/settings/team` look disconnected from
 * the rest of Architect.
 */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-on-surface">{children}</div>
  );
}
