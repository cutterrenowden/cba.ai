import { can, describeOverrides } from "@cba/api";
import type { AnalysisResponse, CapacityReportResponse } from "@cba/contracts";
import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import {
  AnalysisLifecycleChip,
  Button,
  ButtonLink,
  ErrorBanner,
  Panel,
  StatCard,
} from "@/components/planning/ui";
import { CheckCircleIcon, DotIcon } from "@/components/planning/ui/icons";
import { PricingStatusNotice } from "@/components/pricing-status-notice";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import { pricingFetchedAt, pricingStatus } from "@/lib/pricing-freshness";
import { contextViewState } from "@/app/planning/context/context-sections";

import { loadDemoProjectAction } from "./actions";
import { formatCapacityHours } from "@/app/planning/capacity/capacity-sections";
import { formatDateTime } from "@/app/planning/analyses/format";
import { recomputeVersionLabels } from "@/app/planning/analyses/version-labels";
import {
  currentWorkflowStep,
  exportStepDone,
  isFirstTimeUser,
  reviewStepDone,
  selectFeaturedAnalysis,
  type WorkflowState,
} from "./dashboard-state";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Dashboard" };

/**
 * The product homepage after login. Answers, within seconds: what ARCHITECT
 * does, why it matters, what to click first, how long it takes, and what
 * happens next. Fully black/gold (the one legacy-light page explicitly
 * redesigned into the planning design language).
 */

type WorkflowStep = WorkflowState;

function projectDetails(goal: string) {
  const target = goal.match(/\b(\d+)\s*weeks?\b/i)?.[1];
  const project = goal
    .replace(/^demo:\s*/i, "")
    .replace(/^deliver\s+(?:the\s+)?/i, "")
    .replace(/\s+in\s+\d+\s*weeks?\.?$/i, "")
    .trim();

  return {
    project: project ? project.charAt(0).toUpperCase() + project.slice(1) : goal,
    // Rendered after a "Delivery target:" label — "Not specified" avoids
    // the doubled "target: Target not specified" (audit BL-43).
    target: target ? `${target}-week target` : "Not specified",
  };
}

function WorkflowStepper({ steps }: { steps: WorkflowStep[] }) {
  const currentIndex = steps.findIndex((step) => !step.done);

  return (
    <ol className="grid gap-1 md:grid-cols-3 md:gap-x-3 md:gap-y-4 xl:grid-cols-6 xl:gap-x-2">
      {steps.map((step, index) => (
        <li key={step.label} className="relative min-w-0">
          <Link
            href={step.href}
            className={`relative z-10 block min-h-[5.75rem] rounded-plan-lg border p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
              step.done
                ? "border-outline-variant bg-surface text-on-surface-variant hover:border-gold hover:text-on-surface"
                : index === currentIndex
                  ? "border-gold bg-surface-container-low text-on-surface hover:bg-surface-container-high"
                  : "border-outline-variant/80 bg-surface text-on-surface-variant hover:border-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="flex items-center gap-2">
              {step.done ? (
                <span className="flex items-center gap-1.5 text-gold">
                  <CheckCircleIcon className="h-4 w-4 shrink-0" />
                  <span className="font-plan-sans text-xs font-medium">
                    Completed
                  </span>
                </span>
              ) : index === currentIndex ? (
                <span className="flex items-center gap-1.5 text-gold">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full border border-gold font-plan-sans text-[10px] leading-none">
                    {index + 1}
                  </span>
                  <span className="font-plan-sans text-xs font-medium">Current</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full border border-outline-variant font-plan-sans text-[10px] leading-none">
                    {index + 1}
                  </span>
                  <span className="font-plan-sans text-xs">Not started</span>
                </span>
              )}
            </span>
            <span className="mt-2 block font-plan-sans text-body-sm font-medium text-on-surface">
              {step.label}
            </span>
          </Link>
          {index < steps.length - 1 ? (
            <span
              aria-hidden="true"
              className={`absolute left-[calc(50%+1.5rem)] right-[calc(-50%+1.5rem)] top-5 hidden h-px xl:block ${
                step.done ? "bg-gold/60" : "bg-outline-variant"
              }`}
            />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function ChecklistItem({
  label,
  href,
  linkLabel,
  current = false,
}: {
  label: string;
  href: string;
  linkLabel: string;
  current?: boolean;
}) {
  return (
    <li
      className={`flex flex-wrap items-center gap-2 border-b border-outline-variant/50 py-2 last:border-b-0 ${
        current ? "text-on-surface" : "text-on-surface-variant"
      }`}
    >
      {current ? (
        <span className="flex h-4 w-4 items-center justify-center rounded-full border border-gold text-[10px] text-gold">
          •
        </span>
      ) : (
        <DotIcon className="h-2 w-2 shrink-0 text-on-surface-variant" />
      )}
      <span className="font-plan-sans text-body-sm">{label}</span>
      <Link
        href={href}
        className="ml-auto inline-flex min-h-6 items-center rounded-plan font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        {linkLabel}
      </Link>
    </li>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ demoError?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const canRun = can(user, "runAnalysis");
  const canView = can(user, "viewRecommendations");

  const canReview = can(user, "reviewRecommendations");

  const [contextResult, analysesResult, reviewsResult, reportsResult, pricingResult, capacityResult] =
    canView
      ? await Promise.all([
          dataSource.getContext(),
          dataSource.getAnalyses(),
          dataSource.getReviews(),
          dataSource.getReports(),
          dataSource.getPricingModels(),
          dataSource.getCapacity(),
        ])
      : [null, null, null, null, null, null];

  const analyses: AnalysisResponse[] = analysesResult?.ok
    ? [...analysesResult.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const featured = selectFeaturedAnalysis(analyses);
  // Same family ordinals the analyses list shows (audit ux-c2-03): a
  // what-if version's "No viable plan" must not read as the baseline of
  // the same title failing.
  const versionLabels = recomputeVersionLabels(analyses);
  const hasAnalyses = analyses.length > 0;
  const latestDetails = featured ? projectDetails(featured.goal) : null;
  const analysisHistory = featured
    ? analyses.filter((analysis) => analysis.id !== featured.id).slice(0, 5)
    : [];
  const firstTimeUser = isFirstTimeUser(analyses);
  const firstName = user.name.split(" ")[0] || user.name;
  const pricing = pricingResult?.ok ? pricingResult.data : undefined;
  const freshness = pricingStatus(pricing);

  const contextReady =
    contextResult !== null && contextViewState(contextResult) === "ready";
  const teamProfiled =
    (contextResult?.ok && contextResult.data.team.resourceProfiles.length > 0) ?? false;
  // Steps 5-6 track the FEATURED analysis, not workspace lifetime (audit
  // 02-product-ux-V1-02 / 09v-n6): "any analysis was ever decided" made the
  // strip read "Completed" while the hero card above said the latest
  // analysis was still awaiting that decision.
  const featuredReviewed = reviewStepDone(featured);
  const featuredExported = exportStepDone(
    featured,
    reportsResult?.ok ? reportsResult.data.reports : [],
  );
  const pendingReviews = reviewsResult?.ok ? reviewsResult.data.reviews.length : 0;

  const steps: WorkflowStep[] = [
    {
      label: "Import backlog",
      hint: "Paste tickets or notes. No setup.",
      href: "/planning/analyses/new",
      done: hasAnalyses,
    },
    {
      label: "Company context",
      hint: "Team, rates, and policies. One JSON import.",
      href: "/planning/context",
      done: contextReady,
    },
    {
      label: "Capacity",
      hint: "Mentor and review limits, computed.",
      href: "/planning/capacity",
      done: teamProfiled,
    },
    {
      label: "Generate scenarios",
      hint: "Ranked staffing plans with live progress while they compute.",
      href: hasAnalyses && featured ? `/planning/analyses/${featured.id}` : "/planning/analyses/new",
      done: hasAnalyses,
    },
    // Step 5 is permission-aware (audit BL-01): only reviewers/admins can
    // record the decision, so other roles see honest hand-off copy instead
    // of "Choose a route".
    canReview
      ? {
          label: "Choose a route",
          hint: "Pick the plan your team can defend.",
          href: "/planning/reviews",
          done: featuredReviewed,
        }
      : {
          label: "Reviewer decision",
          hint: "A reviewer or admin approves the plan; the queue shows what is waiting.",
          href: "/planning/reviews",
          done: featuredReviewed,
        },
    {
      label: "Export report",
      hint: "The document you show a client.",
      href: "/planning/reports",
      done: featuredExported,
    },
  ];

  const checklistDone = steps.every((step) => step.done);
  const currentStep = currentWorkflowStep(steps);
  const remainingSteps = steps.filter((step) => !step.done);
  const completedStepCount = steps.length - remainingSteps.length;
  const hasActionableAnalysis =
    featured?.reviewStatus === "pending" || featured?.reviewStatus === "info_requested";
  const welcomeDescription = firstTimeUser
    ? "Start a planning scenario to turn a backlog into a staffing decision."
    : hasActionableAnalysis
      ? canReview
        ? "Continue the analysis that needs your attention or start a new planning scenario."
        : "Your latest analysis is awaiting a reviewer or admin decision. Explore its scenarios or start a new one."
      : "Review your planning history or start a new scenario.";

  const ceiling: CapacityReportResponse["absorptionCeiling"] | null = capacityResult?.ok
    ? capacityResult.data.absorptionCeiling
    : null;
  const ceilingRatio = ceiling?.maxAiThroughputMultiplier ?? null;

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <AppShell user={user}>
        <section className="border-b border-outline-variant pb-5 pt-1 sm:pb-6">
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
            Dashboard
          </p>
          <h1 className="mt-2 font-display text-headline-lg text-on-surface">
            Welcome back, {firstName}.
          </h1>
          <p className="mt-2 max-w-2xl font-plan-sans text-body-md text-on-surface-variant">
            {welcomeDescription}
          </p>
          {params.demoError ? (
            <div className="mt-4 max-w-xl">
              <ErrorBanner
                error={{
                  code: "INTERNAL",
                  message: `Demo project could not be loaded: ${params.demoError}`,
                  retryable: true,
                }}
              />
            </div>
          ) : null}
        </section>

        <section className="mt-6 flex flex-col gap-3">
          {featured && latestDetails ? (
            <div className="rounded-plan-lg border border-gold/70 bg-surface p-4 sm:px-5 sm:py-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
                      {hasActionableAnalysis
                        ? canReview
                          ? "Needs your review"
                          : "Awaiting reviewer decision"
                        : "Most recent analysis"}
                    </p>
                    <AnalysisLifecycleChip
                      status={featured.status}
                      reviewStatus={featured.reviewStatus}
                    />
                  </div>
                  <h2 className="mt-2 font-display text-headline-lg text-on-surface">
                    {latestDetails.project}
                  </h2>
                  <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-plan-sans text-body-sm text-on-surface-variant">
                    <div className="flex items-baseline gap-1.5">
                      <dt>Delivery target:</dt>
                      <dd className="text-on-surface">{latestDetails.target}</dd>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <dt>Created</dt>
                      <dd className="text-on-surface">{formatDateTime(featured.createdAt)}</dd>
                    </div>
                  </dl>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                  <ButtonLink
                    href={`/planning/analyses/${encodeURIComponent(featured.id)}`}
                    variant="primary"
                    className="w-full normal-case tracking-normal sm:w-auto"
                  >
                    {hasActionableAnalysis && canReview ? "Continue analysis" : "Open analysis"}
                  </ButtonLink>
                  {canRun ? (
                    <ButtonLink
                      href="/planning/analyses/new"
                      variant="secondary"
                      className="w-full normal-case tracking-normal sm:w-auto"
                    >
                      New analysis
                    </ButtonLink>
                  ) : null}
                </div>
              </div>
            </div>
          ) : (
            <Panel title="Start a planning scenario">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-xl font-plan-sans text-body-sm text-on-surface-variant">
                  Turn a backlog into ranked staffing scenarios with cost, timeline, and risk in one place.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  {canRun ? (
                    <ButtonLink
                      href="/planning/analyses/new"
                      variant="primary"
                      className="normal-case tracking-normal"
                    >
                      Start an analysis
                    </ButtonLink>
                  ) : (
                    <ButtonLink
                      href="/planning/reviews"
                      variant="primary"
                      className="normal-case tracking-normal"
                    >
                      Open review queue
                    </ButtonLink>
                  )}
                  {canRun ? (
                    <form action={loadDemoProjectAction}>
                      <Button
                        variant="secondary"
                        type="submit"
                        className="w-full normal-case tracking-normal sm:w-auto"
                      >
                        Load demo project
                      </Button>
                    </form>
                  ) : null}
                </div>
              </div>
            </Panel>
          )}
          {pricingResult ? (
            <PricingStatusNotice status={freshness} fetchedAt={pricingFetchedAt(pricing)} />
          ) : null}
        </section>

        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
                Workflow
              </p>
              <h2 className="mt-1 font-plan-sans text-body-md font-semibold text-on-surface">
                Your planning progress
              </h2>
              {featured ? (
                <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">
                  Decision and export steps track the analysis shown above.
                </p>
              ) : null}
            </div>
            {checklistDone ? (
              <span className="font-plan-sans text-body-sm text-on-surface-variant">
                All steps completed
              </span>
            ) : null}
          </div>
          <WorkflowStepper steps={steps} />
          {currentStep ? (
            <p className="mt-3 font-plan-sans text-body-sm text-on-surface-variant">
              <span className="font-medium text-on-surface">Current: {currentStep.label}.</span>{" "}
              {currentStep.hint}
            </p>
          ) : null}
        </section>

        <section className="mt-6 grid gap-stack-md lg:grid-cols-3">
          <div className="flex flex-col gap-stack-md lg:col-span-1">
            {!checklistDone ? (
              <Panel>
                <h2 className="font-plan-sans text-body-md font-semibold text-on-surface">
                  {firstTimeUser ? "Getting started" : "Planning setup"}
                </h2>
                <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
                  {firstTimeUser
                    ? "Your first analysis takes about two minutes. Paste a backlog and get a ranked answer."
                    : "Your workspace is configured. Continue the active analysis or complete the remaining review steps."}
                </p>
                {!firstTimeUser ? (
                  <p className="mb-2 font-plan-sans text-xs text-on-surface-variant">
                    {completedStepCount} of {steps.length} setup steps completed
                  </p>
                ) : null}
                <ul>
                  {(firstTimeUser ? steps : remainingSteps).map((step, index) => (
                    <ChecklistItem
                      key={step.label}
                      label={step.label}
                      href={step.href}
                      linkLabel={index === 0 ? "Open" : "View"}
                      current={index === 0}
                    />
                  ))}
                </ul>
              </Panel>
            ) : (
              <>
                <StatCard
                  label="Review queue"
                  value={pendingReviews}
                  hint={
                    pendingReviews > 0
                      ? "Plans awaiting a reviewer decision"
                      : "Review queue is clear"
                  }
                />
                <StatCard
                  label="Reports exported"
                  value={reportsResult?.ok ? reportsResult.data.reports.length : "-"}
                />
              </>
            )}
            {ceiling && ceilingRatio !== null ? (
              <Panel>
                <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
                  Absorption ceiling
                </p>
                <p className="mt-1 font-plan-sans text-body-md font-semibold text-on-surface">
                  {ceilingRatio >= 1
                    ? `Review capacity supports the full proposed AI output (${formatCapacityHours(ceilingRatio)}x headroom)`
                    : `Review capacity supports ${Math.round(ceilingRatio * 100)}% of proposed AI output`}
                </p>
                <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                  {formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)} review h/wk sustained vs{" "}
                  {formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)} needed.
                </p>
                <Link
                  href="/planning/capacity"
                  className="mt-2 inline-block rounded-plan font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Open capacity board
                </Link>
              </Panel>
            ) : null}
          </div>

          <Panel className="lg:col-span-2">
            <h2 className="mb-stack-sm font-plan-sans text-body-md font-semibold text-on-surface">
              Analysis history
            </h2>
            {!analysesResult?.ok ? (
              <ErrorBanner error={analysesResult?.error ?? { code: "FORBIDDEN", message: "Your role cannot view analyses.", retryable: false }} />
            ) : analysisHistory.length === 0 ? (
              <p className="font-plan-sans text-body-sm text-on-surface-variant">
                {firstTimeUser
                  ? "Your analysis history will appear after you run a scenario."
                  : "Completed and previous analyses will appear here."}
              </p>
            ) : (
              <ul className="flex flex-col">
                {analysisHistory.map((analysis) => {
                  const overrideParts = analysis.parentId
                    ? describeOverrides(analysis.overrides ?? null)
                    : [];
                  return (
                    <li
                      key={analysis.id}
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-outline-variant/50 py-2 last:border-b-0"
                    >
                      <Link
                        href={`/planning/analyses/${encodeURIComponent(analysis.id)}`}
                        className="inline-flex min-h-6 items-center rounded-plan font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                      >
                        {analysis.goal}
                      </Link>
                      {analysis.parentId ? (
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                            {versionLabels[analysis.id]
                              ? `Recomputed ${versionLabels[analysis.id]}`
                              : "Recomputed"}
                          </span>
                          {overrideParts.length > 0 ? (
                            <span className="font-plan-sans text-body-sm text-on-surface-variant">
                              {overrideParts.join("; ")}
                            </span>
                          ) : null}
                        </span>
                      ) : null}
                      <span className="ml-auto flex items-center gap-3">
                        <AnalysisLifecycleChip
                          status={analysis.status}
                          reviewStatus={analysis.reviewStatus}
                        />
                        <span className="font-plan-sans text-body-sm text-on-surface-variant">
                          {formatDateTime(analysis.createdAt)}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </section>
      </AppShell>
    </div>
  );
}
