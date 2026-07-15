import { can } from "@cba/api";
import { AppShell } from "@/components/app-shell";
import { Banner, ErrorBanner, PermissionDenied, PlanningPageHeader } from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import {
  BottleneckList,
  CapacityUtilizationTable,
  InternPlanningCard,
  ReviewerCapacityCard,
} from "./capacity-sections";

export default async function CapacityBoardPage() {
  const user = await requireUser();

  if (!can(user, "viewRecommendations")) {
    return (
      <AppShell user={user}>
        <PlanningPageHeader eyebrow="Planning" title="Capacity board" />
        <div className="mt-stack-md">
          <PermissionDenied />
        </div>
      </AppShell>
    );
  }

  const capacityResult = await dataSource.getCapacity();

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Planning"
        title="Capacity board"
        description="Role-level utilization, bottlenecks, and intern/reviewer capacity. Figures are aggregates by role level only — never named-person assignments."
      />

      {!capacityResult.ok ? (
        <div className="mt-stack-md">
          <ErrorBanner error={capacityResult.error} />
        </div>
      ) : (
        <>
          <div className="mt-stack-md">
            <Banner>
              Capacity figures are role-level aggregates only, advisory. Human review is
              required before acting on staffing or hiring decisions.
            </Banner>
          </div>

          <div className="mt-stack-md flex flex-col gap-stack-md">
            <CapacityUtilizationTable utilization={capacityResult.data.utilization} />
            <BottleneckList bottlenecks={capacityResult.data.bottlenecks} />
            <div className="grid gap-stack-md md:grid-cols-2">
              <InternPlanningCard internPlanning={capacityResult.data.internPlanning} />
              <ReviewerCapacityCard reviewer={capacityResult.data.reviewer} />
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
