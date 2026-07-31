import { isProvisioningOperator, listClientWorkspaces } from "@cba/api";
import type { WorkspaceSummary } from "@cba/contracts";

import { requireUser } from "@/lib/auth";
import { PermissionDenied, PlanningPageHeader } from "@/components/planning/ui";

import { ProvisioningConsole } from "./ProvisioningConsole";

export const metadata = { title: "Client provisioning" };

export default async function ProvisioningPage() {
  const user = await requireUser();

  // Platform-operator gate (env allowlist). Non-operators see the same denial
  // as any unauthorized area — no hint that provisioning exists.
  if (!isProvisioningOperator(user.email)) {
    return (
      <div className="min-h-screen bg-background px-4 py-stack-lg text-on-surface">
        <div className="mx-auto max-w-3xl">
          <PermissionDenied description="This area is restricted to ARCHITECT platform operators." />
        </div>
      </div>
    );
  }

  const workspaces: WorkspaceSummary[] = await listClientWorkspaces(user);

  return (
    <div className="min-h-screen bg-background px-4 text-on-surface">
      <div className="mx-auto max-w-3xl">
        <PlanningPageHeader
          eyebrow="Operator"
          title="Client provisioning"
          description="Create a new client workspace and invite its first administrator by email. The admin sets their own password — no password is ever generated or sent."
        />
        <div className="py-stack-lg">
          <ProvisioningConsole workspaces={workspaces} />
        </div>
      </div>
    </div>
  );
}
