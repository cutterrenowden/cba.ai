import type { CapacityReportResponse } from "@cba/contracts";
import {
  DataTable,
  EmptyState,
  Panel,
  ProgressBar,
  StatCard,
  WarningList,
  type DataTableColumn,
} from "@/components/planning/ui";

function humanize(value: string): string {
  return value.replaceAll("_", " ");
}

type UtilizationRow = CapacityReportResponse["utilization"][number];

/**
 * `flag` is always rendered as text (never color alone). `at_risk`/
 * `over_allocated` get gold "needs attention" styling - the same semantic
 * `ReviewStatusChip` uses for pending/info_requested - rather than `rose`,
 * which apps/client/STYLE.md reserves for hard error/rejected states, not
 * general utilization warnings.
 */
function FlagLabel({ flag }: { flag: UtilizationRow["flag"] }) {
  const needsAttention = flag === "at_risk" || flag === "over_allocated";
  return (
    <span className={needsAttention ? "text-gold" : "text-on-surface-variant"}>
      {humanize(flag)}
    </span>
  );
}

const UTILIZATION_COLUMNS: DataTableColumn<UtilizationRow>[] = [
  { header: "Label", cell: (row) => row.label },
  {
    header: "Resource",
    cell: (row) => `${humanize(row.resourceType)} (${humanize(row.roleLevel)})`,
  },
  {
    header: "Available hrs/wk",
    cell: (row) => row.availableHoursPerWeek.toFixed(1),
  },
  {
    header: "Assigned hrs/wk",
    cell: (row) => row.assignedHoursPerWeek.toFixed(1),
  },
  {
    header: "Utilization",
    cell: (row) => (
      <div className="flex min-w-[8rem] items-center gap-2">
        <div className="w-16">
          <ProgressBar
            value={row.utilization}
            variant={row.flag === "over_allocated" || row.flag === "at_risk" ? "rose" : "gold"}
          />
        </div>
        <span>{Math.round(row.utilization * 100)}%</span>
      </div>
    ),
  },
  { header: "Flag", cell: (row) => <FlagLabel flag={row.flag} /> },
];

export function CapacityUtilizationTable({
  utilization,
}: {
  utilization: CapacityReportResponse["utilization"];
}) {
  return (
    <Panel title="Utilization by role">
      <DataTable
        columns={UTILIZATION_COLUMNS}
        rows={utilization}
        rowKey={(row) => row.label}
        emptyMessage="No resource profiles configured yet."
      />
    </Panel>
  );
}

export function BottleneckList({
  bottlenecks,
}: {
  bottlenecks: CapacityReportResponse["bottlenecks"];
}) {
  if (bottlenecks.length === 0) {
    return (
      <Panel title="Bottlenecks">
        <EmptyState
          title="No bottlenecks"
          description="No mentor, reviewer, or resource-allocation constraints are currently binding."
        />
      </Panel>
    );
  }
  return (
    <Panel title="Bottlenecks">
      <WarningList
        warnings={bottlenecks.map(
          (b) => `${humanize(b.kind)}: ${b.message} - binding constraint: ${b.bindingConstraint}`,
        )}
      />
    </Panel>
  );
}

export function InternPlanningCard({
  internPlanning,
}: {
  internPlanning: CapacityReportResponse["internPlanning"];
}) {
  const [min, max] = internPlanning.recommendedInternRange;
  return (
    <Panel title="Intern planning">
      <div className="grid gap-stack-sm md:grid-cols-2">
        <StatCard
          label="Recommended intern range"
          value={min === max ? `${min}` : `${min}–${max}`}
        />
        <StatCard
          label="Mentor hours/wk available"
          value={internPlanning.mentorHoursPerWeekAvailable.toFixed(1)}
        />
        <StatCard
          label="Supported by mentor capacity"
          value={internPlanning.supportedByMentorCapacity}
        />
        <StatCard
          label="Supported by work volume"
          value={internPlanning.supportedByWorkVolume}
        />
      </div>
      <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        Intern-suitable work available: {internPlanning.internSuitableHours.toFixed(1)} hrs/wk
      </p>
      {internPlanning.notes.length > 0 ? (
        <ul className="mt-stack-sm space-y-1 font-plan-sans text-body-sm text-on-surface-variant">
          {internPlanning.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}

export function ReviewerCapacityCard({
  reviewer,
}: {
  reviewer: CapacityReportResponse["reviewer"];
}) {
  return (
    <Panel title="Reviewer capacity">
      <div className="grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Available hrs/wk"
          value={reviewer.availableHoursPerWeek.toFixed(1)}
        />
        <StatCard
          label="Required hrs/wk"
          value={reviewer.requiredHoursPerWeek.toFixed(1)}
        />
        <StatCard label="Max AI packets/wk" value={reviewer.maxAiPacketsPerWeek} />
      </div>
    </Panel>
  );
}

/**
 * The absorption ceiling: the one number that says how much AI-agent output
 * this org's review capacity can actually merge. A multiplier below 1 means
 * the timeline is reviewer-bound, not effort-bound.
 */
export function AbsorptionCeilingCard({
  ceiling,
}: {
  ceiling: CapacityReportResponse["absorptionCeiling"];
}) {
  const reviewerBound = ceiling.bindingConstraint === "reviewer_capacity";
  return (
    <Panel title="AI absorption ceiling">
      <div className="grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Ceiling vs full-AI load"
          value={
            ceiling.maxAiThroughputMultiplier === null
              ? "n/a"
              : `${ceiling.maxAiThroughputMultiplier.toFixed(2)}x`
          }
        />
        <StatCard
          label="Review hrs/wk available"
          value={ceiling.reviewHoursPerWeekAvailable.toFixed(1)}
        />
        <StatCard
          label="Required at full AI"
          value={ceiling.reviewHoursPerWeekRequiredAtFullAi.toFixed(1)}
        />
      </div>
      <p
        className={`mt-stack-sm font-plan-sans text-body-sm ${
          reviewerBound ? "text-gold" : "text-on-surface-variant"
        }`}
      >
        Binding constraint: {humanize(ceiling.bindingConstraint)}
      </p>
      {ceiling.notes.length > 0 ? (
        <ul className="mt-stack-sm space-y-1 font-plan-sans text-body-sm text-on-surface-variant">
          {ceiling.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}
