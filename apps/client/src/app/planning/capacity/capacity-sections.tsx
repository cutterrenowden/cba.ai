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

/**
 * One precision rule for every capacity figure on this board (audit BL-17 /
 * register BLR-07): the engine reports values rounded to 2 decimals
 * (`round2` in packages/core capacity.ts) and its own prose notes print
 * those raw values, so the UI prints the identical representation — never
 * a re-rounded "4.2" tile beside a "4.15" sentence.
 */
export function formatCapacityHours(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/** Human display names for resource-type enum values (no raw snake_case). */
const RESOURCE_TYPE_LABEL: Record<string, string> = {
  engineer: "Engineer",
  intern: "Intern",
  contractor: "Contractor",
  domain_specialist: "Domain specialist",
  qa_engineer: "QA engineer",
  security_reviewer: "Security reviewer",
  mentor: "Mentor",
  reviewer: "Reviewer",
  ai_agent: "AI agent",
};

/**
 * Role level, humanized. `na` (AI agents have no role level) renders as
 * nothing rather than a raw "(na)" enum token (audit BL-17).
 */
function roleLevelSuffix(level: string): string {
  if (level === "na") return "";
  return ` (${level.charAt(0).toUpperCase()}${level.slice(1)})`;
}

function resourceLabel(resourceType: string, roleLevel: string): string {
  const base = RESOURCE_TYPE_LABEL[resourceType] ?? resourceType.replaceAll("_", " ");
  return `${base}${roleLevelSuffix(roleLevel)}`;
}

type UtilizationRow = CapacityReportResponse["utilization"][number];

const FLAG_LABEL: Record<UtilizationRow["flag"], string> = {
  over_allocated: "Over-allocated",
  at_risk: "At risk",
  healthy: "Healthy",
  under_utilized: "Underutilized",
};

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
      {FLAG_LABEL[flag]}
    </span>
  );
}

const UTILIZATION_COLUMNS: DataTableColumn<UtilizationRow>[] = [
  { header: "Label", cell: (row) => row.label },
  {
    header: "Resource",
    cell: (row) => resourceLabel(row.resourceType, row.roleLevel),
  },
  {
    // "Total available" names the basis explicitly (audit BL-17 / BLR-05):
    // these are all working hours, a different quantity from the dedicated
    // review hours shown on the reviewer-capacity panel.
    header: "Total available hrs/wk",
    cell: (row) => formatCapacityHours(row.availableHoursPerWeek),
  },
  {
    header: "Assigned hrs/wk",
    cell: (row) => formatCapacityHours(row.assignedHoursPerWeek),
  },
  {
    header: "Utilization",
    cell: (row) => (
      <div className="flex min-w-[8rem] items-center gap-2">
        <div className="w-16">
          <ProgressBar
            value={row.utilization}
            variant={row.flag === "over_allocated" || row.flag === "at_risk" ? "rose" : "gold"}
            label={`${row.label} utilization`}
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
  const nothingAssigned =
    utilization.length > 0 && utilization.every((row) => row.assignedHoursPerWeek === 0);
  return (
    <Panel title="Utilization by role">
      <DataTable
        columns={UTILIZATION_COLUMNS}
        rows={utilization}
        rowKey={(row) => row.label}
        emptyMessage="No resource profiles configured yet."
      />
      {nothingAssigned ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          No plan committed yet — utilization reflects assigned work, so every
          row reads 0% until a plan is committed.
        </p>
      ) : null}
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
          (b) =>
            `${b.kind.replaceAll("_", " ")}: ${b.message} — binding constraint: ${b.bindingConstraint}`,
        )}
      />
    </Panel>
  );
}

/**
 * A profile's contribution to the mentor pool, for the visible derivation
 * line (audit 04-cto-v2-N3 — the last un-derived capacity number on the
 * board): mentor hours = mentorHoursPerWeek × headcount × availability,
 * per packages/core capacity.ts. Derived from the company context's
 * resource profiles; when context is unavailable the card omits it.
 */
export type MentorDerivationEntry = {
  label: string;
  headcount: number;
  mentorHoursPerWeek: number;
  availabilityPct: number;
};

export function mentorDerivationLine(entry: MentorDerivationEntry): string {
  const contributed =
    Math.round(
      entry.mentorHoursPerWeek * entry.headcount * entry.availabilityPct * 100,
    ) / 100;
  return `${entry.label}: ${entry.headcount} × ${formatCapacityHours(entry.mentorHoursPerWeek)} mentor h/wk × ${Math.round(entry.availabilityPct * 100)}% availability = ${formatCapacityHours(contributed)} h/wk`;
}

export function InternPlanningCard({
  internPlanning,
  derivation = [],
}: {
  internPlanning: CapacityReportResponse["internPlanning"];
  derivation?: MentorDerivationEntry[];
}) {
  const [min, max] = internPlanning.recommendedInternRange;
  const withMentorHours = derivation.filter((entry) => entry.mentorHoursPerWeek > 0);
  return (
    <Panel title="Intern planning">
      <div className="grid gap-stack-sm md:grid-cols-2">
        <StatCard
          label="Recommended intern range"
          value={min === max ? `${min}` : `${min}–${max}`}
        />
        <StatCard
          label="Mentor hours/wk available"
          value={formatCapacityHours(internPlanning.mentorHoursPerWeekAvailable)}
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
        {/* Total effort hours across the backlog — NOT a weekly rate. The
            engine sums packet effort with no per-week division (register
            BLR-06); the old "hrs/wk" unit label here was wrong. */}
        Intern-suitable work available:{" "}
        {formatCapacityHours(internPlanning.internSuitableHours)} hrs (total
        across backlog)
      </p>
      {withMentorHours.length > 0 ? (
        <div className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          <p className="text-on-surface">How the mentor hours are derived:</p>
          <ul className="mt-1 space-y-1">
            {withMentorHours.map((entry) => (
              <li key={entry.label}>{mentorDerivationLine(entry)}</li>
            ))}
          </ul>
        </div>
      ) : null}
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

/**
 * A profile's contribution to the dedicated review rotation, for the
 * visible derivation line (audit BL-17 / register BLR-05): review hours =
 * reviewHoursPerWeek × headcount × availability, per packages/core
 * capacity.ts. The capacity page derives these from the company context's
 * resource profiles; when context is unavailable the card simply omits
 * the derivation.
 */
export type ReviewerDerivationEntry = {
  label: string;
  headcount: number;
  reviewHoursPerWeek: number;
  availabilityPct: number;
};

export function reviewerDerivationLine(entry: ReviewerDerivationEntry): string {
  const contributed =
    Math.round(
      entry.reviewHoursPerWeek * entry.headcount * entry.availabilityPct * 100,
    ) / 100;
  return `${entry.label}: ${entry.headcount} × ${formatCapacityHours(entry.reviewHoursPerWeek)} dedicated review h/wk × ${Math.round(entry.availabilityPct * 100)}% availability = ${formatCapacityHours(contributed)} h/wk`;
}

export function ReviewerCapacityCard({
  reviewer,
  derivation = [],
}: {
  reviewer: CapacityReportResponse["reviewer"];
  derivation?: ReviewerDerivationEntry[];
}) {
  const withReviewHours = derivation.filter((entry) => entry.reviewHoursPerWeek > 0);
  return (
    <Panel title="Reviewer capacity">
      <div className="grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Available hrs/wk"
          value={formatCapacityHours(reviewer.availableHoursPerWeek)}
          hint="Dedicated review hours — a different quantity from the utilization table's total working hours."
        />
        <StatCard
          // Names its basis (audit BL-17 / register BLR-04): this metric
          // counts review demand from committed plans only, which is why it
          // can read 0.0 while the full-AI ceiling above demands more.
          label="Required by committed plans (hrs/wk)"
          value={formatCapacityHours(reviewer.requiredHoursPerWeek)}
          hint="Review hours demanded by AI packets in committed plans — 0 until a plan is committed. The ceiling card above shows hypothetical full-AI demand instead."
        />
        <StatCard
          label="Max AI packets/wk"
          value={reviewer.maxAiPacketsPerWeek}
          hint="AI packets are reviewable units of agent work; this is how many per week the review rotation can absorb."
        />
      </div>
      {withReviewHours.length > 0 ? (
        <div className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          <p className="text-on-surface">How the available hours are derived:</p>
          <ul className="mt-1 space-y-1">
            {withReviewHours.map((entry) => (
              <li key={entry.label}>{reviewerDerivationLine(entry)}</li>
            ))}
          </ul>
        </div>
      ) : null}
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
 * The engine's ceiling notes restate the headline, the hours ledger, and
 * the stretch-vs-reject explanation this card already presents, so they
 * are filtered out rather than printed twice (audit BL-17; 09-content-ia's
 * duplicated-paragraph finding). Unknown future notes still render.
 */
function isRedundantCeilingNote(note: string): boolean {
  return /^Review capacity\b|^No AI-suitable work\b/.test(note);
}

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
    Math.round(
      (ceiling.reviewHoursPerWeekRequiredAtFullAi - ceiling.reviewHoursPerWeekAvailable) * 100,
    ) / 100,
  );

  const supportLabel =
    ratio === null
      ? "No AI-suitable work in the backlog"
      : ratio >= 1
        ? `Supports the full proposed AI output (${formatCapacityHours(ratio)}x headroom)`
        : `Supports ${Math.round(ratio * 100)}% of proposed AI output`;

  const visibleNotes = ceiling.notes.filter((note) => !isRedundantCeilingNote(note));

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
          {formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)} review h/wk
          sustained vs {formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)} needed.
        </p>
      ) : null}
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        {ABSORPTION_CEILING_DEFINITION}
      </p>
      <div className="mt-stack-sm grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Review hrs/wk available"
          value={formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)}
        />
        <StatCard
          label="Review hrs/wk demanded (full AI)"
          value={formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)}
        />
        <StatCard
          label="Demand over capacity"
          value={shortfall > 0 ? `+${formatCapacityHours(shortfall)} hrs/wk` : "None"}
        />
      </div>
      <p
        className={`mt-stack-sm font-plan-sans text-body-sm ${
          reviewerBound ? "text-gold" : "text-on-surface-variant"
        }`}
      >
        Binding constraint: {ceiling.bindingConstraint.replaceAll("_", " ")}
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        Reviewer-bound plans stay schedulable — their timelines stretch to fit
        review capacity. Plans are rejected only when a deadline, budget, or
        policy makes that stretch infeasible.
      </p>
      {visibleNotes.length > 0 ? (
        <ul className="mt-stack-sm space-y-1 font-plan-sans text-body-sm text-on-surface-variant">
          {visibleNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}
