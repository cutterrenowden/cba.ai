import { can } from "@cba/api";
import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { PermissionDenied } from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";

/**
 * Gates every /admin/** route on `adminSettings`. The Settings hub already
 * hides these links from non-admins, but the pages themselves were reachable
 * by direct URL and read company-wide settings, prompt templates, and
 * integration config. Gating here (rather than per page) means a new admin
 * page cannot forget the check; denied roles never reach the data fetch.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();

  if (!can(user, "adminSettings")) {
    return (
      <AppShell user={user}>
        <div className="mt-stack-md">
          <PermissionDenied description="Only administrators can open workspace administration. Contact an administrator if you need access." />
        </div>
      </AppShell>
    );
  }

  return <>{children}</>;
}
