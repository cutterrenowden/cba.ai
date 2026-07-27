import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

/**
 * The analyses pages previously rendered without any navigation shell,
 * stranding users on the most important screens in the product. This layout
 * gives every /planning/analyses/** route the shared AppShell (the sibling
 * planning pages render it from their page components).
 */
export default async function AnalysesLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <AppShell user={user}>{children}</AppShell>;
}
