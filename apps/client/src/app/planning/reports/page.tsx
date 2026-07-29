import { can } from "@cba/api";
import { AppShell } from "@/components/app-shell";
import {
  EmptyState,
  ErrorBanner,
  PermissionDenied,
  PlanningPageHeader,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import { ReportsTable } from "./reports-table";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Reports" };

export default async function ReportsPage() {
  const user = await requireUser();

  if (!can(user, "exportReports")) {
    return (
      <AppShell user={user}>
        <PlanningPageHeader eyebrow="Planning" title="Reports" />
        <div className="mt-stack-md">
          <PermissionDenied />
        </div>
      </AppShell>
    );
  }

  const result = await dataSource.getReports();

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Planning"
        title="Reports"
        description="Export history: previously exported decision-support reports, newest first, each linking back to its source analysis when one is available."
      />

      <div className="mt-stack-md">
        {!result.ok ? (
          <ErrorBanner error={result.error} />
        ) : result.data.reports.length === 0 ? (
          <EmptyState
            title="No exports yet"
            description="No decision-support reports have been exported yet."
          />
        ) : (
          <ReportsTable reports={result.data.reports} />
        )}
      </div>
    </AppShell>
  );
}
