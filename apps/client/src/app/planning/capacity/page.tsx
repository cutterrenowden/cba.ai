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
  type MentorDerivationEntry,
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

  // Visible derivations for the review rotation and mentor pool (audit
  // BL-17 / 04-cto-v2-N3): the same profile inputs the engine multiplies
  // (hoursPerWeek × headcount × availability, packages/core capacity.ts).
  // Best-effort — when context is unavailable the cards simply omit them.
  const reviewerDerivation: ReviewerDerivationEntry[] = contextResult.ok
    ? contextResult.data.team.resourceProfiles.map((profile) => ({
        label: profile.label,
        headcount: profile.headcount,
        reviewHoursPerWeek: profile.reviewHoursPerWeek ?? 0,
        availabilityPct: profile.availabilityPct,
      }))
    : [];
  const mentorDerivation: MentorDerivationEntry[] = contextResult.ok
    ? contextResult.data.team.resourceProfiles.map((profile) => ({
        label: profile.label,
        headcount: profile.headcount,
        mentorHoursPerWeek: profile.mentorHoursPerWeek ?? 0,
        availabilityPct: profile.availabilityPct,
      }))
    : [];

  return (
    <AppShell user={user}>
      {/* Hybrid human+AI vocabulary leads (audit 06-vc-category-02 copy
          half): the board's headline job is the absorption ceiling; intern
          headroom is one panel among the capacity facts, not the framing. */}
      <PlanningPageHeader
        eyebrow="Planning"
        title="Capacity board"
        description="How much proposed AI output your review capacity can absorb — with utilization, bottlenecks, and reviewer load by role level, plus mentor and intern headroom."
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
              {/* Reviewer capacity first (06-vc-category-02): it drives the
                  ceiling above; intern planning is supporting detail. */}
              <ReviewerCapacityCard
                reviewer={capacityResult.data.reviewer}
                derivation={reviewerDerivation}
              />
              <InternPlanningCard
                internPlanning={capacityResult.data.internPlanning}
                derivation={mentorDerivation}
              />
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
