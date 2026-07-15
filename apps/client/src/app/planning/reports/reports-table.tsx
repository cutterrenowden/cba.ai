import Link from "next/link";
import type { ReportExportResponse } from "@cba/api";
import { DataTable, type DataTableColumn } from "@/components/planning/ui";

const formatBadgeClassName =
  "inline-flex items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant";

const linkClassName =
  "font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline";

function formatTimestamp(value: string): string {
  return new Date(value).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function SourceCell({ report }: { report: ReportExportResponse }) {
  if (report.analysisId) {
    return (
      <Link href={`/planning/analyses/${report.analysisId}`} className={linkClassName}>
        View source analysis
      </Link>
    );
  }
  return (
    <span className="font-plan-sans text-body-sm text-on-surface-variant">
      Legacy export (no linked analysis)
    </span>
  );
}

const columns: DataTableColumn<ReportExportResponse>[] = [
  {
    header: "Format",
    cell: (report) => (
      <span className={formatBadgeClassName}>{report.format}</span>
    ),
  },
  {
    header: "Exported",
    cell: (report) => (
      <span className="font-plan-sans text-mono-data text-on-surface">
        {formatTimestamp(report.createdAt)}
      </span>
    ),
  },
  {
    header: "Recommendation",
    cell: (report) => (
      <span className="font-plan-sans text-mono-data text-on-surface-variant">
        {report.recommendationId}
      </span>
    ),
  },
  {
    header: "Source analysis",
    cell: (report) => <SourceCell report={report} />,
  },
];

export function ReportsTable({ reports }: { reports: ReportExportResponse[] }) {
  return (
    <DataTable
      columns={columns}
      rows={reports}
      rowKey={(report) => report.id}
      emptyMessage="No exports yet."
    />
  );
}
