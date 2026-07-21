import Link from "next/link";
import { can } from "@cba/api";

import {
  Button,
  ConfidenceBadge,
  DataTable,
  EmptyState,
  ErrorBanner,
  PermissionDenied,
  PlanningPageHeader,
  ReviewStatusChip,
  type DataTableColumn,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import type { AnalysisResponse } from "@cba/contracts";

import { formatAnalysisStatus, formatDateTime } from "./format";

export default async function AnalysesListPage() {
  const user = await requireUser();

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

  const newAnalysisAction = canCreate ? (
    <Link href="/planning/analyses/new">
      <Button variant="primary">New analysis</Button>
    </Link>
  ) : null;

  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Analyses"
        title="Analyses"
        description="Every analysis answers one question: can we profitably deliver this work, and how should we staff it? Reopen any run to compare scenarios, recompute what-ifs, review, and export."
        actions={newAnalysisAction}
      />

      <div className="py-stack-lg">
        {!result.ok ? (
          <ErrorBanner error={result.error} />
        ) : result.data.length === 0 ? (
          <EmptyState
            title="Run your first analysis"
            description="Takes about two minutes: paste a backlog (no Jira required), set an optional budget and deadline, and get ranked staffing scenarios with cost and timeline ranges."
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

function AnalysesTable({ analyses }: { analyses: AnalysisResponse[] }) {
  const columns: DataTableColumn<AnalysisResponse>[] = [
    {
      header: "Goal",
      cell: (row) => (
        <Link
          href={`/planning/analyses/${encodeURIComponent(row.id)}`}
          className="font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline"
        >
          {row.goal}
        </Link>
      ),
    },
    {
      header: "Status",
      cell: (row) => formatAnalysisStatus(row.status),
    },
    {
      header: "Confidence",
      cell: (row) => <ConfidenceBadge value={row.confidence} />,
    },
    {
      header: "Review",
      cell: (row) => <ReviewStatusChip status={row.reviewStatus} />,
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
