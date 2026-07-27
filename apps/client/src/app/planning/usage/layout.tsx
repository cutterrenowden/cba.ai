import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

/**
 * Usage rendered without any navigation shell, stranding users on a page with
 * no header, nav, or sign-out (same defect `analyses/layout.tsx` fixed). A
 * layout wraps the permission-denied branch as well as the content branch.
 */
export default async function UsageLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <AppShell user={user}>{children}</AppShell>;
}
