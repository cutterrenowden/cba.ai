import { MIN_PASSWORD_LENGTH } from "@cba/contracts";

import { requireUser } from "@/lib/auth";
import { Panel, PlanningPageHeader } from "@/components/planning/ui";

import { PasswordChangeForm } from "./password-change-form";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Account settings" };

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Account"
        title="Account settings"
        description={`Signed in as ${user.name} (${user.email}), ${user.role.replaceAll("_", " ")}.`}
      />
      <div className="py-stack-lg">
        <Panel title="Change password">
          <PasswordChangeForm minPasswordLength={MIN_PASSWORD_LENGTH} />
        </Panel>
      </div>
    </div>
  );
}
