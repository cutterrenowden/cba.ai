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
import { securityLabeledIds } from "../analyses/[id]/security-items";
import { reviewCapacityScenario } from "../analyses/[id]/target-levers";
import {
  AiAssistedWorkPanel,
  BottleneckList,
  InternPlanningCard,
  PeopleCapacitySection,
  ReviewHeadroomCard,
  ReviewerCapacityCard,
  planReviewBottleneckLine,
  planReviewHoursPerWeek,
  projectPlanHours,
  type AiResourceEntry,
  type MentorDerivationEntry,
  type PlanReviewVerdict,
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

  const [contextResult, analysisResult] = await Promise.all([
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

  // Review capacity the BOARD measures against: the figure THIS analysis was
  // evaluated at — the same source the plan summary quotes — whenever a plan
  // is on screen. Measuring a version's plan against the workspace's current
  // profiles told customers they were "232% — over the declared review
  // budget" on a version that had itself raised that budget to 12 h/week
  // (evaluator panel, both reviewers). Without an analysis there is nothing
  // to project and the workspace's own figures are the honest ones.
  const analysisCapacity = analysis?.capacityContext ?? null;
  const projectedReviewHours =
    recommendedPlan && analysisCapacity?.reviewCapacityDeclared
      ? analysisCapacity.reviewerHoursPerWeekAvailable
      : undefined;
  const capacityResult = await dataSource.getCapacity(
    projectedReviewHours !== undefined
      ? { reviewHoursPerWeek: projectedReviewHours }
      : {},
  );
  const projection = recommendedPlan ? projectPlanHours(recommendedPlan) : null;

  // Visible derivations for the review rotation and mentor pool (audit
  // BL-17 / 04-cto-v2-N3): the same profile inputs the engine multiplies
  // (hoursPerWeek × headcount × availability, packages/core capacity.ts).
  // Best-effort — when context is unavailable the cards simply omit them.
  //
  // ALWAYS the workspace's real profiles. Pushing the version's declared
  // AGGREGATE through the engine's proportional split and printing the result
  // as a derivation invented inputs the customer never gave: at 200 declared
  // h/wk it rendered "1 × 250 dedicated review h/wk × 80% availability = 200
  // h/wk", a 250-hour review week (evaluator panel P1). A declared aggregate
  // is stated as a declaration instead — see `declaredOverride` below.
  const contextProfiles = contextResult.ok ? contextResult.data.team.resourceProfiles : [];
  const reviewerDerivation: ReviewerDerivationEntry[] = contextProfiles.map((profile) => ({
    label: profile.label,
    headcount: profile.headcount,
    reviewHoursPerWeek: profile.reviewHoursPerWeek ?? 0,
    availabilityPct: profile.availabilityPct,
    allocationPct: profile.allocationPct,
  }));
  const mentorDerivation: MentorDerivationEntry[] = contextProfiles.map((profile) => ({
    label: profile.label,
    headcount: profile.headcount,
    mentorHoursPerWeek: profile.mentorHoursPerWeek ?? 0,
    availabilityPct: profile.availabilityPct,
  }));

  // Dedicated review h/wk per profile — the SAME product the reviewer card
  // derives and prints. The people table states a reviewer's projected
  // review load against this budget as well as against their total hours,
  // because 3 review h/wk is 9% of a working week and 94% of a 3.2 h/wk
  // review rotation, and only the second number explains the bottleneck.
  const reviewBudget = new Map<string, number>(
    reviewerDerivation
      .filter((entry) => entry.reviewHoursPerWeek > 0)
      .map((entry) => [
        entry.label,
        Math.round(entry.reviewHoursPerWeek * entry.headcount * entry.availabilityPct * 100) / 100,
      ]),
  );

  // The declared AI resources, for the roster disclosure (pass-4 P2: the
  // team table listed only humans while the workspace defines "Coding
  // agents — 4× ai agent, priced per token"). Preferred source is the
  // company context, which carries the agent COUNT and the absence of an
  // hourly rate; the capacity report's ai_agent rows are the fallback so
  // the disclosure never silently disappears when context is unavailable.
  // ...and when a plan is on screen, the count that LEADS is the plan's own
  // staffing, not the workspace's roster ("Coding agents — 4 agents" beside a
  // plan staffing 2).
  const agentsStaffedByPlan = new Map(
    (recommendedPlan?.resources ?? [])
      .filter((resource) => resource.type === "ai_agent")
      .map((resource) => [resource.label, resource.quantity]),
  );
  const aiResources: AiResourceEntry[] = contextResult.ok
    ? contextResult.data.team.resourceProfiles
        .filter((profile) => profile.type === "ai_agent")
        .map((profile) => ({
          label: profile.label,
          agentCount: profile.headcount,
          ...(recommendedPlan
            ? { staffedByPlan: agentsStaffedByPlan.get(profile.label) ?? 0 }
            : {}),
          pricedPerToken: !profile.hourlyCostUsd,
        }))
    : capacityResult.ok
      ? capacityResult.data.utilization
          .filter((row) => row.resourceType === "ai_agent")
          .map((row) => ({
            label: row.label,
            ...(recommendedPlan
              ? { staffedByPlan: agentsStaffedByPlan.get(row.label) ?? 0 }
              : {}),
            pricedPerToken: true,
          }))
      : [];

  // The three workspace-scoped cards carry their scope label in BOTH
  // states (pass-4 P2 dangling referent). Only the "— not this plan"
  // suffix is conditional: with no plan on screen there is nothing to
  // contrast against.
  const planProjected = Boolean(analysis && recommendedPlan);

  // Named once, used on every card whose figures follow the version rather
  // than the workspace, so "workspace-wide" and "this version's declared
  // review capacity" are never conflated on the same card.
  const workspaceReviewHours = contextProfiles.reduce(
    (sum, profile) =>
      sum + (profile.reviewHoursPerWeek ?? 0) * profile.headcount * profile.availabilityPct,
    0,
  );
  const round2 = (value: number) => Math.round(value * 100) / 100;

  // The version's declared figure OVERRIDES the profile-derived one only when
  // the two actually differ. A version that declares exactly what the
  // profiles derive has overridden nothing, and the profile derivation is
  // then the honest account of where the hours come from — which is the case
  // evaluators praised ("1 × 4 dedicated review h/wk × 80% availability = 3.2
  // h/wk"), so it must survive.
  const overrideInForce =
    projectedReviewHours !== undefined &&
    Math.abs(projectedReviewHours - workspaceReviewHours) > 0.01;
  const declaredOverride = overrideInForce
    ? {
        hoursPerWeek: round2(projectedReviewHours as number),
        profileHoursPerWeek: round2(workspaceReviewHours),
      }
    : undefined;
  const capacityBasis =
    projectedReviewHours !== undefined
      ? `Measured against this analysis's declared review capacity, ${round2(projectedReviewHours)} h/wk${
          overrideInForce ? ` — the workspace profiles declare ${round2(workspaceReviewHours)} h/wk` : ""
        }.`
      : undefined;

  // ONE verdict about whether review capacity binds, read from the engine's
  // typed signal on the plan itself — the same field the analysis page's
  // "Main bottleneck" line and phase badges read. The board previously
  // reached its own conclusion from a workspace-wide numerator over a
  // plan-scoped denominator and contradicted the plan page (evaluator panel
  // P1).
  //
  // The saving this board quotes belongs to a NAMED capacity, resolved by
  // the same shared rule the plan page's lever uses — the least capacity
  // that meets the deadline where the engine measured one, the 4x re-run
  // otherwise. Deriving it here rather than re-deciding on the board is what
  // makes it impossible for the two surfaces to recommend different
  // capacities for the same plan. It is resolved against the capacity the
  // ENGINE scheduled at (this analysis's own declaration); with none
  // declared, the board names no capacity rather than a wrong one.
  const reliefScenario = recommendedPlan
    ? reviewCapacityScenario(recommendedPlan, projectedReviewHours ?? null)
    : null;
  const planVerdict: PlanReviewVerdict | undefined = recommendedPlan
    ? {
        reviewerBound: recommendedPlan.capacityWait?.reviewerBound === true,
        demandPerWeek: planReviewHoursPerWeek(recommendedPlan),
        capacityPerWeek: round2(projectedReviewHours ?? workspaceReviewHours),
        capacityDeclared: projectedReviewHours !== undefined,
        ...(reliefScenario
          ? { relief: reliefScenario }
          : // No declaration to state a capacity in — but the saving the
            // engine measured is still real, and dropping it would have the
            // card claim a larger rotation buys nothing on a plan where it
            // buys weeks. It is reported unnamed, with the action that names
            // it (capacity-sections.tsx: unnamedSavedWeeks).
            recommendedPlan.capacityWait?.moreReviewCapacity
            ? { unnamedSavedWeeks: recommendedPlan.capacityWait.moreReviewCapacity.savedWeeks }
            : {}),
        queuedItems: recommendedPlan.capacityWait?.reviewWaitingPacketCount ?? 0,
      }
    : undefined;
  const planBottleneckLines = planVerdict
    ? ([planReviewBottleneckLine(planVerdict)].filter(Boolean) as string[])
    : [];

  // Heads the plan staffs, and the workspace headcount behind each label.
  const staffedByPlan = recommendedPlan
    ? new Map(
        recommendedPlan.resources
          .filter((resource) => resource.type !== "ai_agent")
          .map((resource) => [resource.label, resource.quantity]),
      )
    : undefined;
  const headcountByLabel =
    recommendedPlan && contextProfiles.length > 0
      ? new Map(contextProfiles.map((profile) => [profile.label, profile.headcount]))
      : undefined;

  // Security-labeled work, from the SAME helper the analysis page's hero
  // uses — so "that includes security-labeled work" means the same thing on
  // both surfaces.
  const securityItemIds = analysis ? securityLabeledIds(analysis) : undefined;

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Planning"
        title="Capacity board"
        description={
          planProjected
            ? "Who does the work, who reviews it, and where the team runs out of room — for the plan you are evaluating."
            : "Who can do the work, who can review it, and where the team runs out of room. Open this board from an analysis to see it for a specific plan."
        }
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
              scope="workspace"
              planProjected={planProjected}
              capacityBasis={capacityBasis}
              {...(planVerdict ? { planVerdict } : {})}
            />

            <PeopleCapacitySection
              utilization={capacityResult.data.utilization}
              projection={projection}
              planGoal={analysis?.goal ?? null}
              aiResources={aiResources}
              reviewBudget={reviewBudget}
              {...(declaredOverride
                ? { declaredReviewBudget: declaredOverride.hoursPerWeek }
                : {})}
              staffedByPlan={staffedByPlan}
              headcountByLabel={headcountByLabel}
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
              securityItemIds={securityItemIds}
            />

            <BottleneckList
              bottlenecks={capacityResult.data.bottlenecks}
              planLines={planBottleneckLines}
            />

            <div className="grid gap-stack-md md:grid-cols-2">
              {/* Reviewer capacity first (06-vc-category-02): it drives the
                  headroom above; intern planning is supporting detail. */}
              <ReviewerCapacityCard
                reviewer={capacityResult.data.reviewer}
                derivation={reviewerDerivation}
                scope="workspace"
                capacityBasis={capacityBasis}
                planProjected={planProjected}
                {...(declaredOverride ? { declaredOverride } : {})}
              />
              <InternPlanningCard
                internPlanning={capacityResult.data.internPlanning}
                derivation={mentorDerivation}
                scope="workspace"
                planProjected={planProjected}
              />
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
