import Link from "next/link";
import { can, describeOverrides } from "@cba/api";

import {
  AnalysisLifecycleChip,
  Banner,
  ButtonLink,
  DataTable,
  EmptyState,
  ErrorBanner,
  PermissionDenied,
  PlanningPageHeader,
  type DataTableColumn,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import type { AnalysisResponse } from "@cba/contracts";

import { formatDateTime } from "./format";
import { recomputeVersionLabels } from "./version-labels";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Analyses" };

export default async function AnalysesListPage({
  searchParams,
}: {
  searchParams?: Promise<{ deleted?: string }>;
}) {
  const user = await requireUser();
  // Deleting redirects here with ?deleted=1; an irreversible action must
  // visibly confirm (evaluator panel: the row was simply gone).
  const justDeleted = (await searchParams)?.deleted === "1";

  if (!can(user, "viewRecommendations")) {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader eyebrow="Planning" title="Analyses" />
        <div className="py-stack-lg">
          <PermissionDenied />
        </div>
      </div>
    );
  }

  const result = await dataSource.getAnalyses();
  const canCreate = can(user, "runAnalysis");

  // "Forecast accuracy" sits with the other planning navigation affordances
  // (calibration readiness): the outcomes-vs-forecast report is reached
  // from the same header that starts new analyses.
  const headerActions = (
    <>
      <ButtonLink href="/planning/calibration" variant="secondary">
        Forecast accuracy
      </ButtonLink>
      {canCreate ? (
        <ButtonLink href="/planning/analyses/new" variant="primary">
          New analysis
        </ButtonLink>
      ) : null}
    </>
  );

  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Analyses"
        title="Analyses"
        description="Every analysis answers one question: can we deliver this work with the team, budget, and time we have — and how should we staff it? Reopen any run to compare plans, answer questions, recompute what-ifs, review, and export."
        actions={headerActions}
      />

      <div className="py-stack-lg">
        {justDeleted ? (
          <div className="mb-stack-md">
            <Banner>Analysis deleted.</Banner>
          </div>
        ) : null}
        {!result.ok ? (
          <ErrorBanner error={result.error} />
        ) : result.data.length === 0 ? (
          <EmptyState
            title="Run your first analysis"
            description="Paste a backlog (no Jira required), set an optional budget and deadline, and get ranked staffing plans with cost and timeline ranges. Structured items compute without AI; AI-read backlogs typically take a few minutes, with live progress throughout."
            actionHref={canCreate ? "/planning/analyses/new" : undefined}
            actionLabel={canCreate ? "Start first analysis" : undefined}
          />
        ) : (
          <AnalysesTable analyses={result.data} />
        )}
      </div>
    </div>
  );
}

/**
 * Goal cell: recomputed what-if versions carry a "Recomputed vN" chip plus
 * their override summary so a derived row is never textually identical to
 * its baseline — and two same-override recomputes are told apart by their
 * created-at ordinal (audit BL-04 AC3 / C2-03).
 */
function GoalCell({
  analysis,
  versionLabel,
}: {
  analysis: AnalysisResponse;
  versionLabel?: string;
}) {
  const isRecompute = Boolean(analysis.parentId);
  const overrideParts = isRecompute ? describeOverrides(analysis.overrides ?? null) : [];
  return (
    <div className="flex flex-col items-end gap-1 md:items-start">
      <Link
        href={`/planning/analyses/${encodeURIComponent(analysis.id)}`}
        className="font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline"
      >
        {analysis.goal}
      </Link>
      {isRecompute ? (
        <span className="flex flex-wrap items-center justify-end gap-1.5 md:justify-start">
          <span className="inline-flex items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            {versionLabel ? `Recomputed ${versionLabel}` : "Recomputed"}
          </span>
          <span className="font-plan-sans text-body-sm text-on-surface-variant">
            {overrideParts.length > 0 ? overrideParts.join("; ") : "No overrides"}
          </span>
        </span>
      ) : null}
    </div>
  );
}

function AnalysesTable({ analyses }: { analyses: AnalysisResponse[] }) {
  const versionLabels = recomputeVersionLabels(analyses);
  const columns: DataTableColumn<AnalysisResponse>[] = [
    {
      header: "Goal",
      cell: (row) => <GoalCell analysis={row} versionLabel={versionLabels[row.id]} />,
    },
    {
      // One derived lifecycle status per row (audit BL-07): run state and
      // review decision can no longer contradict each other on screen.
      header: "Status",
      cell: (row) => <AnalysisLifecycleChip status={row.status} reviewStatus={row.reviewStatus} />,
    },
    {
      // Evidence standing, not the uncalibrated confidence decimal the
      // detail page already dropped (rescue RC7): the two surfaces now
      // describe estimate grounding the same way.
      header: "Evidence",
      cell: (row) =>
        row.status === "running" || row.status === "error"
          ? "—"
          : row.evidence
            ? row.evidence.standing === "provisional"
              ? "Provisional"
              : "Grounded inputs"
            : "—",
    },
    {
      header: "Created",
      cell: (row) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={analyses}
      rowKey={(row) => row.id}
      emptyMessage="No analyses yet."
    />
  );
}
