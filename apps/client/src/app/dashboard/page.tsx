import { can } from "@cba/api";
import type { AnalysisResponse } from "@cba/contracts";
import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import {
  Banner,
  Button,
  ErrorBanner,
  Panel,
  PricingFreshnessBadge,
  ReviewStatusChip,
  StatCard,
} from "@/components/planning/ui";
import { CheckCircleIcon, DotIcon } from "@/components/planning/ui/icons";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import { contextViewState } from "@/app/planning/context/context-sections";

import { loadDemoProjectAction } from "./actions";
import { formatDateTime } from "@/app/planning/analyses/format";

/**
 * The product homepage after login. Answers, within seconds: what ARCHITECT
 * does, why it matters, what to click first, how long it takes, and what
 * happens next. Fully black/gold (the one legacy-light page explicitly
 * redesigned into the planning design language).
 */

type WorkflowStep = {
  label: string;
  hint: string;
  href: string;
  done: boolean;
};

function WorkflowStrip({ steps }: { steps: WorkflowStep[] }) {
  return (
    <ol className="grid gap-stack-sm md:grid-cols-3 lg:grid-cols-6">
      {steps.map((step, index) => (
        <li key={step.label} className="relative">
          <Link
            href={step.href}
            className="block h-full rounded-plan-lg border border-outline-variant bg-surface p-stack-sm transition-colors hover:border-gold"
          >
            <span className="flex items-center gap-2">
              {step.done ? (
                <span className="flex items-center gap-1 text-gold">
                  <CheckCircleIcon className="h-4 w-4" />
                  <span className="font-plan-sans text-label-caps uppercase tracking-widest">
                    Done
                  </span>
                </span>
              ) : (
                <span className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                  Step {index + 1}
                </span>
              )}
            </span>
            <span className="mt-1 block font-plan-sans text-body-md text-on-surface">
              {step.label}
            </span>
            <span className="mt-1 block font-plan-sans text-body-sm text-on-surface-variant">
              {step.hint}
            </span>
          </Link>
          {index < steps.length - 1 ? (
            <span
              aria-hidden="true"
              className="absolute -right-3 top-1/2 hidden -translate-y-1/2 font-plan-sans text-on-surface-variant lg:block"
            >
              →
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function ChecklistItem({
  done,
  label,
  href,
  linkLabel,
}: {
  done: boolean;
  label: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <li className="flex flex-wrap items-center gap-2 border-b border-outline-variant/50 py-2 last:border-b-0">
      {done ? (
        <CheckCircleIcon className="h-4 w-4 shrink-0 text-gold" />
      ) : (
        <DotIcon className="h-2 w-2 shrink-0 text-on-surface-variant" />
      )}
      <span
        className={`font-plan-sans text-body-sm ${done ? "text-on-surface-variant line-through" : "text-on-surface"}`}
      >
        {label}
      </span>
      {!done ? (
        <Link
          href={href}
          className="ml-auto font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline"
        >
          {linkLabel}
        </Link>
      ) : null}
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

  const [contextResult, analysesResult, reviewsResult, reportsResult, pricingResult] =
    canView
      ? await Promise.all([
          dataSource.getContext(),
          dataSource.getAnalyses(),
          dataSource.getReviews(),
          dataSource.getReports(),
          dataSource.getPricingModels(),
        ])
      : [null, null, null, null, null];

  const analyses: AnalysisResponse[] = analysesResult?.ok
    ? [...analysesResult.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const latest = analyses[0];
  const hasAnalyses = analyses.length > 0;

  const contextReady =
    contextResult !== null && contextViewState(contextResult) === "ready";
  const teamProfiled =
    (contextResult?.ok && contextResult.data.team.resourceProfiles.length > 0) ?? false;
  const reviewedOnce = analyses.some((a) =>
    ["approved", "overridden"].includes(a.reviewStatus),
  );
  const exportedOnce = (reportsResult?.ok && reportsResult.data.reports.length > 0) ?? false;
  const pendingReviews = reviewsResult?.ok ? reviewsResult.data.reviews.length : 0;

  const steps: WorkflowStep[] = [
    {
      label: "Import backlog",
      hint: "Paste it in — no integration needed. ~2 min.",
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
      hint: "Six ranked staffing plans, in seconds.",
      href: hasAnalyses && latest ? `/planning/analyses/${latest.id}` : "/planning/analyses/new",
      done: hasAnalyses,
    },
    {
      label: "Human review",
      hint: "Staffing plans need sign-off. Always.",
      href: "/planning/reviews",
      done: reviewedOnce,
    },
    {
      label: "Export report",
      hint: "The document you show a client.",
      href: "/planning/reports",
      done: exportedOnce,
    },
  ];

  const checklistDone = steps.every((step) => step.done);

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <AppShell user={user}>
        {/* Hero */}
        <section className="border-b border-outline-variant pb-stack-lg pt-stack-md">
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
            ARCHITECT · Planning copilot
          </p>
          <h1 className="mt-stack-sm max-w-3xl font-display text-headline-xl text-on-surface">
            Plan projects with confidence.
          </h1>
          <p className="mt-stack-sm max-w-2xl font-plan-sans text-body-lg text-on-surface-variant">
            Turn your backlog into ranked staffing scenarios — AI agents, senior
            engineers, or interns — each with optimistic-to-pessimistic cost and
            timeline ranges. Every number is computed deterministically; humans
            make the final call.
          </p>
          <div className="mt-stack-md flex flex-wrap items-center gap-stack-sm">
            {canRun ? (
              <Link href="/planning/analyses/new">
                <Button variant="primary" type="button">
                  {hasAnalyses ? "New analysis" : "Start first analysis"}
                </Button>
              </Link>
            ) : (
              <Link href="/planning/reviews">
                <Button variant="primary" type="button">
                  Open review queue
                </Button>
              </Link>
            )}
            {canRun && !hasAnalyses ? (
              <form action={loadDemoProjectAction}>
                <Button variant="secondary" type="submit">
                  Load demo project
                </Button>
              </form>
            ) : null}
            {latest ? (
              <Link
                href={`/planning/analyses/${encodeURIComponent(latest.id)}`}
                className="font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline"
              >
                Continue: {latest.goal} →
              </Link>
            ) : null}
          </div>
          {params.demoError ? (
            <div className="mt-stack-md max-w-xl">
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

        {/* Workflow */}
        <section className="mt-stack-lg">
          <h2 className="mb-stack-sm font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            How ARCHITECT works
          </h2>
          <WorkflowStrip steps={steps} />
        </section>

        {/* Getting started + activity */}
        <section className="mt-stack-lg grid gap-stack-md lg:grid-cols-3">
          {!checklistDone ? (
            <Panel title="Getting started" className="lg:col-span-1">
              <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
                First analysis takes about two minutes. Jira is optional —
                pasting a backlog works out of the box.
              </p>
              <ul>
                <ChecklistItem
                  done={hasAnalyses}
                  label="Run your first analysis"
                  href="/planning/analyses/new"
                  linkLabel="Start"
                />
                <ChecklistItem
                  done={contextReady}
                  label="Import company context"
                  href="/planning/context"
                  linkLabel="Import"
                />
                <ChecklistItem
                  done={teamProfiled}
                  label="Check team capacity"
                  href="/planning/capacity"
                  linkLabel="Open"
                />
                <ChecklistItem
                  done={reviewedOnce}
                  label="Approve a plan in review"
                  href="/planning/reviews"
                  linkLabel="Review"
                />
                <ChecklistItem
                  done={exportedOnce}
                  label="Export your first report"
                  href="/planning/reports"
                  linkLabel="Open"
                />
              </ul>
            </Panel>
          ) : (
            <div className="flex flex-col gap-stack-md lg:col-span-1">
              <StatCard
                label="Pending reviews"
                value={pendingReviews}
                hint={pendingReviews > 0 ? "Plans waiting on human sign-off" : "Queue is clear"}
              />
              <StatCard
                label="Reports exported"
                value={reportsResult?.ok ? reportsResult.data.reports.length : "—"}
              />
            </div>
          )}

          <Panel title="Recent analyses" className="lg:col-span-2">
            {!analysesResult?.ok ? (
              <ErrorBanner error={analysesResult?.error ?? { code: "FORBIDDEN", message: "Your role cannot view analyses.", retryable: false }} />
            ) : analyses.length === 0 ? (
              <p className="font-plan-sans text-body-sm text-on-surface-variant">
                Nothing here yet. Your first analysis — real or demo — will show
                up here with its status, confidence, and review state, ready to
                reopen and recompute at any time.
              </p>
            ) : (
              <ul className="flex flex-col">
                {analyses.slice(0, 5).map((analysis) => (
                  <li
                    key={analysis.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-outline-variant/50 py-2 last:border-b-0"
                  >
                    <Link
                      href={`/planning/analyses/${encodeURIComponent(analysis.id)}`}
                      className="font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline"
                    >
                      {analysis.goal}
                    </Link>
                    <span className="ml-auto flex items-center gap-3">
                      <ReviewStatusChip status={analysis.reviewStatus} />
                      <span className="font-plan-sans text-body-sm text-on-surface-variant">
                        {formatDateTime(analysis.createdAt)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </section>

        {/* Footer strip: pricing freshness + decision-support boundary */}
        <section className="mt-stack-lg flex flex-col gap-stack-sm">
          {pricingResult?.ok ? (
            <PricingFreshnessBadge
              fetchedAt={pricingResult.data.fetchedAt}
              isStale={pricingResult.data.isStale}
            />
          ) : null}
          <Banner />
        </section>
      </AppShell>
    </div>
  );
}
