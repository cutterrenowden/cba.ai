import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

/** /account previously rendered without navigation; give it the shared shell. */
export default async function AccountLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <AppShell user={user}>{children}</AppShell>
    </div>
  );
}
