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
 * Canonical absorption-ceiling definition sentence (audit BL-08). Must
 * stay word-for-word identical to ABSORPTION_CEILING_DEFINITION in
 * apps/marketing/src/lib/sample-analysis.ts — the same sentence renders on
 * the marketing home page and /sample-analysis so the flagship concept
 * reads identically on every surface.
 */
const ABSORPTION_CEILING_DEFINITION =
  "The absorption ceiling is the share of proposed AI output your review capacity can sustain.";

/**
 * The absorption ceiling: how much of the proposed AI output this org's
 * review capacity can actually merge. The contract carries the raw ratio
 * (`maxAiThroughputMultiplier`); this card presents it in the canonical
 * cross-app form (audit BL-08) - "review capacity supports NN% of proposed
 * AI output" plus the hours ledger - so every surface says the same thing
 * in the same units. Being reviewer-bound does NOT reject plans by itself:
 * their timelines stretch, and rejection only happens when a deadline,
 * budget, or policy makes that stretch infeasible.
 */
export function AbsorptionCeilingCard({
  ceiling,
}: {
  ceiling: CapacityReportResponse["absorptionCeiling"];
}) {
  const ratio = ceiling.maxAiThroughputMultiplier;
  const reviewerBound = ceiling.bindingConstraint === "reviewer_capacity";
  const shortfall = Math.max(
    0,
    ceiling.reviewHoursPerWeekRequiredAtFullAi - ceiling.reviewHoursPerWeekAvailable,
  );

  const supportLabel =
    ratio === null
      ? "No AI-suitable work in the backlog"
      : ratio >= 1
        ? `Supports the full proposed AI output (${ratio.toFixed(1)}x headroom)`
        : `Supports ${Math.round(ratio * 100)}% of proposed AI output`;

  return (
    <Panel title="AI absorption ceiling">
      <p
        className={`font-display text-headline-md ${
          reviewerBound ? "text-gold" : "text-on-surface"
        }`}
      >
        {supportLabel}
      </p>
      {ratio !== null ? (
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface">
          {ceiling.reviewHoursPerWeekAvailable.toFixed(1)} review h/wk sustained vs{" "}
          {ceiling.reviewHoursPerWeekRequiredAtFullAi.toFixed(1)} needed.
        </p>
      ) : null}
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        {ABSORPTION_CEILING_DEFINITION}
      </p>
      <div className="mt-stack-sm grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Review hrs/wk available"
          value={ceiling.reviewHoursPerWeekAvailable.toFixed(1)}
        />
        <StatCard
          label="Review hrs/wk demanded (full AI)"
          value={ceiling.reviewHoursPerWeekRequiredAtFullAi.toFixed(1)}
        />
        <StatCard
          label="Demand over capacity"
          value={shortfall > 0 ? `+${shortfall.toFixed(1)} hrs/wk` : "None"}
        />
      </div>
      <p
        className={`mt-stack-sm font-plan-sans text-body-sm ${
          reviewerBound ? "text-gold" : "text-on-surface-variant"
        }`}
      >
        Binding constraint: {humanize(ceiling.bindingConstraint)}
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        Reviewer-bound plans stay schedulable — their timelines stretch to fit
        review capacity. Plans are rejected only when a deadline, budget, or
        policy makes that stretch infeasible.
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
