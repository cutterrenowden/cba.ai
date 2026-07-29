import Link from "next/link";
import type { ReportExportResponse } from "@cba/api";
import { scenarioDisplayName } from "@cba/contracts";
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

/**
 * The export history serves the artifact itself (audit BL-06): every row
 * downloads the exact stored content from export time via a data: URI —
 * no re-generation, no session dependency.
 */
function downloadHref(report: ReportExportResponse): string {
  const mime = report.format === "json" ? "application/json" : "text/markdown";
  return `data:${mime};charset=utf-8,${encodeURIComponent(report.content)}`;
}

function downloadName(report: ReportExportResponse): string {
  const date = report.createdAt.slice(0, 10);
  return `decision-brief-${date}.${report.format === "json" ? "json" : "md"}`;
}

function AnalysisCell({ report }: { report: ReportExportResponse }) {
  if (report.analysisId) {
    return (
      <div className="flex flex-col items-end gap-0.5 md:items-start">
        <span className="font-plan-sans text-body-sm text-on-surface">
          {report.goal ?? "Planning analysis"}
        </span>
        <Link href={`/planning/analyses/${report.analysisId}`} className={linkClassName}>
          View source analysis
        </Link>
      </div>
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
    header: "Analysis",
    cell: (report) => <AnalysisCell report={report} />,
  },
  {
    // Full display name with the scope qualifier (audit 05-cfo-v1-02): a
    // 30% scope cut is decision-relevant on the summary surface too.
    header: "Recommendation",
    cell: (report) =>
      report.recommendedOption ? (
        <span className="font-plan-sans text-body-sm text-on-surface">
          {scenarioDisplayName(report.recommendedOption)}
        </span>
      ) : (
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          Not recorded
        </span>
      ),
  },
  {
    header: "Exported by",
    cell: (report) =>
      report.exportedBy ? (
        <span className="font-plan-sans text-body-sm text-on-surface" title={report.exportedBy.email}>
          {report.exportedBy.name}
        </span>
      ) : (
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          Not recorded
        </span>
      ),
  },
  {
    header: "Report",
    cell: (report) => (
      <a
        href={downloadHref(report)}
        download={downloadName(report)}
        className={linkClassName}
      >
        Download {report.format === "json" ? ".json" : ".md"}
      </a>
    ),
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
