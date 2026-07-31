import type { AccuracyReportView, AccuracyRowSchema } from "@cba/contracts";
import type { z } from "zod";

import {
  DataTable,
  Panel,
  StatCard,
  type DataTableColumn,
} from "@/components/planning/ui";

/**
 * Presentational sections for the forecast-accuracy page. No hooks and no
 * data fetching, so they render server-side and are unit-testable in jsdom.
 * Copy discipline (calibration trust pass): counts and ratios only — no
 * percentages, no "confidence", no accuracy claims.
 */

type AccuracyRow = z.infer<typeof AccuracyRowSchema>;

const STANDING_LABELS: Record<AccuracyReportView["standing"], string> = {
  no_evidence: "No evidence yet",
  early_evidence: "Early evidence",
  observed: "Observed",
  provisional: "Provisional",
  // Ten projects is not "established" for a company-wide factor; the label
  // stays modest while the state key is unchanged.
  established: "Better-established (10+ outcomes)",
};

const STATUS_LABELS: Record<AccuracyRow["status"], string> = {
  delivered: "Delivered",
  partially_delivered: "Partially delivered",
  abandoned: "Abandoned",
};

export function formatRatio(value: number | null): string {
  if (value === null) return "—";
  return `${(Math.round(value * 100) / 100).toFixed(2)}x`;
}

export function formatShare(value: number | null): string {
  if (value === null) return "—";
  return (Math.round(value * 100) / 100).toFixed(2);
}

function withinLabel(value: boolean | null): string {
  if (value === null) return "—";
  return value ? "in range" : "outside";
}

export function AccuracySection({
  report,
  analysesWithoutOutcome,
  costBiasFactor = null,
  costResidualFactor = null,
}: {
  report: AccuracyReportView;
  analysesWithoutOutcome: number;
  /**
   * Optional cost diagnostics (additive contract fields landing in
   * parallel): observed cost bias is DISPLAYED for transparency, never
   * applied; the residual is what effort error does not explain. Both
   * render nothing when absent.
   */
  costBiasFactor?: number | null;
  costResidualFactor?: number | null;
}) {
  const columns: DataTableColumn<AccuracyRow>[] = [
    { header: "Goal", cell: (row) => row.goal },
    { header: "Status", cell: (row) => STATUS_LABELS[row.status] },
    { header: "Effort ratio", cell: (row) => formatRatio(row.effortRatio) },
    { header: "Cost ratio", cell: (row) => formatRatio(row.costRatio) },
    {
      header: "Within range",
      cell: (row) =>
        `effort ${withinLabel(row.withinEffortRange)} · cost ${withinLabel(row.withinCostRange)}`,
    },
    {
      header: "Notes",
      cell: (row) => (row.notes.length > 0 ? row.notes.join("; ") : "—"),
    },
  ];

  return (
    <Panel title="Forecast accuracy">
      <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface">
        Standing: {STANDING_LABELS[report.standing]}. Ratios are actual ÷
        predicted; 1.00x means the forecast matched.
      </p>

      {report.statements.length > 0 ? (
        <ul className="mb-stack-md flex flex-col gap-1 font-plan-sans text-body-sm text-on-surface-variant">
          {report.statements.map((statement) => (
            <li key={statement}>{statement}</li>
          ))}
        </ul>
      ) : null}

      <div className="mb-stack-md grid grid-cols-2 gap-stack-sm md:grid-cols-4">
        <StatCard label="Logged outcomes" value={report.totals.withOutcomes} />
        <StatCard label="Delivered" value={report.totals.delivered} />
        <StatCard label="Partially delivered" value={report.totals.partiallyDelivered} />
        <StatCard label="Abandoned" value={report.totals.abandoned} />
      </div>
      <p className="mb-stack-md font-plan-sans text-body-sm text-on-surface-variant">
        {analysesWithoutOutcome} analys{analysesWithoutOutcome === 1 ? "is has" : "es have"} no
        logged outcome.
      </p>

      <DataTable
        columns={columns}
        rows={report.rows}
        rowKey={(row) => row.analysisId}
        emptyMessage="No logged outcomes yet. Log actuals from an analysis page to start the report."
      />

      {costBiasFactor !== null ? (
        <p className="mt-stack-md font-plan-sans text-body-sm text-on-surface-variant">
          Cost diagnostics: observed cost bias {formatRatio(costBiasFactor)} (shown for
          transparency, not applied)
          {costResidualFactor !== null
            ? `; actual costs deviate ${formatRatio(costResidualFactor)} from what effort error explains — review configured rates and AI spend`
            : ""}
          .
        </p>
      ) : null}

      {report.supervision ? (
        <div className="mt-stack-md rounded-plan-lg border border-outline-variant bg-surface-container-low px-4 py-3">
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            AI supervision share
          </p>
          <p className="mt-1 font-plan-sans text-body-sm text-on-surface">
            Across {report.supervision.n} outcome(s) with supervision hours: median observed
            share {formatShare(report.supervision.medianObservedShare)} of delivery hours
            {report.supervision.medianPredictedShare !== null
              ? `, versus ${formatShare(report.supervision.medianPredictedShare)} predicted`
              : "; the executed plans carried no predicted share to compare against"}
            .
          </p>
        </div>
      ) : null}
    </Panel>
  );
}
