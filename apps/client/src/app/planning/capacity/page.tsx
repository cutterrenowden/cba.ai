import { can } from "@cba/api";
import type { PublicExecutionPlan } from "@cba/contracts";
import { AppShell } from "@/components/app-shell";
import {
  Banner,
  ErrorBanner,
  PermissionDenied,
  PlanningPageHeader,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import {
  AiAssistedWorkPanel,
  BottleneckList,
  InternPlanningCard,
  PeopleCapacitySection,
  ReviewHeadroomCard,
  ReviewerCapacityCard,
  projectPlanHours,
  type MentorDerivationEntry,
  type ReviewerDerivationEntry,
} from "./capacity-sections";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Capacity board" };

export default async function CapacityBoardPage({
  searchParams,
}: {
  searchParams?: Promise<{ analysis?: string }>;
}) {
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

  const analysisId = (await searchParams)?.analysis;

  const [capacityResult, contextResult, analysisResult] = await Promise.all([
    dataSource.getCapacity(),
    dataSource.getContext(),
    analysisId ? dataSource.getAnalysis(analysisId) : Promise.resolve(null),
  ]);

  // The board is projection-first (rescue pass 2): arriving from an
  // analysis, it shows what the RECOMMENDED plan would do to this team —
  // labeled as a projection, never as committed work. Without an analysis
  // it stays an availability overview (no rows of alarming 0%).
  const analysis = analysisResult?.ok ? analysisResult.data : null;
  const recommendedPlan: PublicExecutionPlan | null = analysis
    ? (analysis.scenarioSet.candidates.find(
        (plan) => plan.id === analysis.scenarioSet.recommendedPlanId,
      ) ?? null)
    : null;
  const projection = recommendedPlan ? projectPlanHours(recommendedPlan) : null;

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
        allocationPct: profile.allocationPct,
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
      <PlanningPageHeader
        eyebrow="Planning"
        title="Capacity board"
        description="Who does the work, who reviews it, and where the team runs out of room — for the plan you are evaluating."
      />

      {!capacityResult.ok ? (
        <div className="mt-stack-md">
          <ErrorBanner error={capacityResult.error} />
        </div>
      ) : (
        <>
          <div className="mt-stack-md flex flex-col gap-stack-md">
            {analysis && recommendedPlan ? (
              <Banner>
                Projected from the recommendation of &ldquo;{analysis.goal}&rdquo; — this plan
                is not yet adopted; figures below labeled &ldquo;projected&rdquo; show what it
                would use.
              </Banner>
            ) : analysisId ? (
              <Banner>
                The linked analysis could not be loaded (or has no recommendation), so the
                board shows team availability only.
              </Banner>
            ) : null}

            <ReviewHeadroomCard
              ceiling={capacityResult.data.absorptionCeiling}
              scope={analysis && recommendedPlan ? "workspace" : undefined}
            />

            <PeopleCapacitySection
              utilization={capacityResult.data.utilization}
              projection={projection}
              planGoal={analysis?.goal ?? null}
              humanStaffCount={
                recommendedPlan
                  ? recommendedPlan.resources
                      .filter((resource) => resource.type !== "ai_agent")
                      .reduce((sum, resource) => sum + resource.quantity, 0)
                  : 0
              }
            />

            <AiAssistedWorkPanel
              ceiling={capacityResult.data.absorptionCeiling}
              plan={recommendedPlan}
              itemTitles={analysis?.itemTitles ?? {}}
            />

            <BottleneckList bottlenecks={capacityResult.data.bottlenecks} />

            <div className="grid gap-stack-md md:grid-cols-2">
              {/* Reviewer capacity first (06-vc-category-02): it drives the
                  headroom above; intern planning is supporting detail. */}
              <ReviewerCapacityCard
                reviewer={capacityResult.data.reviewer}
                derivation={reviewerDerivation}
                scope={analysis && recommendedPlan ? "workspace" : undefined}
              />
              <InternPlanningCard
                internPlanning={capacityResult.data.internPlanning}
                derivation={mentorDerivation}
                scope={analysis && recommendedPlan ? "workspace" : undefined}
              />
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
