import { can } from "@cba/api";
import { AppShell } from "@/components/app-shell";
import { ErrorBanner, PermissionDenied, PlanningPageHeader } from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import {
  AbsorptionCeilingCard,
  BottleneckList,
  CapacityUtilizationTable,
  InternPlanningCard,
  ReviewerCapacityCard,
  type ReviewerDerivationEntry,
} from "./capacity-sections";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Capacity board" };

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

  const [capacityResult, contextResult] = await Promise.all([
    dataSource.getCapacity(),
    dataSource.getContext(),
  ]);

  // Visible derivation for the review rotation (audit BL-17): the same
  // profile inputs the engine multiplies (reviewHoursPerWeek × headcount ×
  // availability, packages/core capacity.ts). Best-effort — when context is
  // unavailable the card simply omits the derivation.
  const reviewerDerivation: ReviewerDerivationEntry[] = contextResult.ok
    ? contextResult.data.team.resourceProfiles.map((profile) => ({
        label: profile.label,
        headcount: profile.headcount,
        reviewHoursPerWeek: profile.reviewHoursPerWeek ?? 0,
        availabilityPct: profile.availabilityPct,
      }))
    : [];

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Planning"
        title="Capacity board"
        description="See utilization, bottlenecks, intern support, and reviewer load by role level."
      />

      {!capacityResult.ok ? (
        <div className="mt-stack-md">
          <ErrorBanner error={capacityResult.error} />
        </div>
      ) : (
        <>
          <div className="mt-stack-md flex flex-col gap-stack-md">
            <AbsorptionCeilingCard ceiling={capacityResult.data.absorptionCeiling} />
            <CapacityUtilizationTable utilization={capacityResult.data.utilization} />
            <BottleneckList bottlenecks={capacityResult.data.bottlenecks} />
            <div className="grid gap-stack-md md:grid-cols-2">
              <InternPlanningCard internPlanning={capacityResult.data.internPlanning} />
              <ReviewerCapacityCard
                reviewer={capacityResult.data.reviewer}
                derivation={reviewerDerivation}
              />
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
