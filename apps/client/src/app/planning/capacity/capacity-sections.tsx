import type { CapacityReportResponse, PublicExecutionPlan } from "@cba/contracts";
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

/**
 * Projected weekly hours per profile LABEL for a candidate plan: share x
 * expected packet effort spread over the plan's expected duration. A
 * PROJECTION for evaluation (labeled as such everywhere) - not committed
 * utilization.
 */
export function projectPlanHours(plan: PublicExecutionPlan): Map<string, number> {
  const labelByRef = new Map(plan.resources.map((r) => [r.ref, r.label]));
  const effortById = new Map(plan.packets.map((p) => [p.id, p.effortHours.expected]));
  const weeks = Math.max(plan.durationWeeks.expected, 0.1);
  const hours = new Map<string, number>();
  for (const assignment of plan.assignments) {
    const label = labelByRef.get(assignment.resourceRef);
    const effort = effortById.get(assignment.packetId);
    if (!label || effort === undefined) continue;
    hours.set(label, (hours.get(label) ?? 0) + (effort * assignment.share) / weeks);
  }
  return hours;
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

/**
 * People-first capacity section (rescue pass 2). With a projection: "People
 * on the proposed plan" (projected hours + projected utilization) and a
 * compact "Available, not assigned" list with NO alarming 0% badges.
 * Without one: an availability overview only — the old table rendered
 * every row as "0% Underutilized" with a "no plan committed" apology,
 * which read as a broken dashboard. AI agents never appear here; their
 * economics live in the AI-assisted work panel.
 */
export function PeopleCapacitySection({
  humanStaffCount = 0,
  utilization,
  projection,
  planGoal,
}: {
  /** Human resources the projected plan STAFFS (supervision/review), even with zero implementation assignments. */
  humanStaffCount?: number;
  utilization: CapacityReportResponse["utilization"];
  projection: Map<string, number> | null;
  planGoal: string | null;
}) {
  const humans = utilization.filter((row) => row.resourceType !== "ai_agent");
  if (humans.length === 0) {
    return (
      <Panel title="People">
        <EmptyState title="No resource profiles configured yet" description="Add team profiles in company context to see capacity." />
      </Panel>
    );
  }

  if (!projection) {
    const columns: DataTableColumn<UtilizationRow>[] = [
      { header: "Team", cell: (row) => row.label },
      { header: "Role", cell: (row) => resourceLabel(row.resourceType, row.roleLevel) },
      {
        header: "Available for planned work (hrs/wk)",
        cell: (row) => formatCapacityHours(row.availableHoursPerWeek),
      },
    ];
    return (
      <Panel title="Team availability">
        <DataTable columns={columns} rows={humans} rowKey={(row) => row.label} emptyMessage="No resource profiles configured yet." />
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          No plan is being projected — open the capacity view from a specific
          analysis to see what its recommended plan would use.
        </p>
      </Panel>
    );
  }

  const assigned = humans.filter((row) => (projection.get(row.label) ?? 0) > 0);
  const unassigned = humans.filter((row) => (projection.get(row.label) ?? 0) === 0);
  const assignedColumns: DataTableColumn<UtilizationRow>[] = [
    { header: "Team", cell: (row) => row.label },
    { header: "Role", cell: (row) => resourceLabel(row.resourceType, row.roleLevel) },
    {
      header: "Available (hrs/wk)",
      cell: (row) => formatCapacityHours(row.availableHoursPerWeek),
    },
    {
      header: "Projected on this plan (hrs/wk)",
      cell: (row) => formatCapacityHours(projection.get(row.label) ?? 0),
    },
    {
      header: "Projected utilization",
      cell: (row) => {
        const ratio =
          row.availableHoursPerWeek > 0
            ? (projection.get(row.label) ?? 0) / row.availableHoursPerWeek
            : 0;
        const attention = ratio > 1;
        return (
          <span className={attention ? "text-gold" : undefined}>
            {Math.round(ratio * 100)}%{attention ? " — over available hours" : ""}
          </span>
        );
      },
    },
  ];
  return (
    <Panel title={`People on the proposed plan${planGoal ? "" : ""}`}>
      {assigned.length > 0 ? (
        <DataTable columns={assignedColumns} rows={assigned} rowKey={(row) => row.label} emptyMessage="No people assigned." />
      ) : (
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          {humanStaffCount > 0
            ? `This plan assigns no direct implementation work to people — the ${humanStaffCount} staffed human role${humanStaffCount === 1 ? "" : "s"} supervise, review, and orchestrate AI output (priced as engineering labor in the plan's cost).`
            : "The recommended plan assigns no human implementation work (review and oversight still apply — see the review sections)."}
        </p>
      )}
      {unassigned.length > 0 ? (
        <div className="mt-stack-sm border-t border-outline-variant/60 pt-stack-sm">
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            Available, not assigned by this plan
          </p>
          <ul className="mt-1 flex flex-col gap-0.5 font-plan-sans text-body-sm text-on-surface-variant">
            {unassigned.map((row) => (
              <li key={row.label}>
                {row.label} — {formatCapacityHours(row.availableHoursPerWeek)} hrs/wk available
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        Projections spread each assignment&rsquo;s expected effort over the plan&rsquo;s
        expected duration; the plan is not yet adopted.
      </p>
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
  const KIND_LABEL: Record<string, string> = {
    mentor_capacity: "Mentoring",
    reviewer_capacity: "Review capacity",
    resource_over_allocation: "Over-allocation",
  };
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const b of bottlenecks) {
    const line = `${KIND_LABEL[b.kind] ?? b.kind.replaceAll("_", " ")}: ${b.message}`;
    if (!seen.has(line)) {
      seen.add(line);
      lines.push(line);
    }
  }
  return (
    <Panel title="Bottlenecks">
      <WarningList warnings={lines} />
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

/**
 * Scope disclosure for the projected board (pass-2 panel P1: workspace
 * figures rendered under a "plan you are evaluating" banner — 704
 * intern-suitable hours against a 316-hour analyzed backlog).
 */
export function ScopeNote({ scope }: { scope?: "plan" | "workspace" }) {
  if (!scope) return null;
  return (
    <p className="mb-2 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
      {scope === "plan"
        ? "Scope: this plan"
        : "Workspace-wide (all synced work) — not this plan"}
    </p>
  );
}

export function InternPlanningCard({
  scope,
  internPlanning,
  derivation = [],
}: {
  scope?: "plan" | "workspace";
  internPlanning: CapacityReportResponse["internPlanning"];
  derivation?: MentorDerivationEntry[];
}) {
  const [min, max] = internPlanning.recommendedInternRange;
  const withMentorHours = derivation.filter((entry) => entry.mentorHoursPerWeek > 0);
  return (
    <Panel title="Intern planning">
      <ScopeNote scope={scope} />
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
      <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface">
        {/* The two limits are DIFFERENT questions (rescue pass 2: one page
            said "supports at most 1 intern", another "at most 0" — mentor
            hours vs this backlog's intern-suitable volume). State both. */}
        Mentor capacity supports at most {internPlanning.supportedByMentorCapacity}{" "}
        {internPlanning.supportedByMentorCapacity === 1 ? "intern" : "interns"}; this
        backlog&rsquo;s intern-suitable work supports at most{" "}
        {internPlanning.supportedByWorkVolume}. The effective limit is the smaller
        of the two.
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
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
  /** Share of time already committed elsewhere (engine subtracts it). */
  allocationPct: number;
};

/** Engine default working week (packages/core capacity.ts baseWeekHours). */
const BASE_WEEK_HOURS = 40;

/**
 * The explicit total-vs-review distinction (rescue pass 2): "Senior
 * engineers 32 h/wk" (total working hours available for planned work) and
 * "3.2 review h/wk" (the declared formal-review budget) are DIFFERENT
 * quantities that rendered side by side with no explanation.
 */
export function reviewerDistinctionLine(entry: ReviewerDerivationEntry): string {
  const totalWorking =
    Math.round(
      BASE_WEEK_HOURS * entry.headcount * entry.availabilityPct * (1 - entry.allocationPct) * 100,
    ) / 100;
  const reviewBudget =
    Math.round(entry.reviewHoursPerWeek * entry.headcount * entry.availabilityPct * 100) / 100;
  return `${entry.label}: total for planned work ${formatCapacityHours(totalWorking)} h/wk · of which formal review budget ${formatCapacityHours(reviewBudget)} h/wk`;
}

export function reviewerDerivationLine(entry: ReviewerDerivationEntry): string {
  const contributed =
    Math.round(
      entry.reviewHoursPerWeek * entry.headcount * entry.availabilityPct * 100,
    ) / 100;
  return `${entry.label}: ${entry.headcount} × ${formatCapacityHours(entry.reviewHoursPerWeek)} dedicated review h/wk × ${Math.round(entry.availabilityPct * 100)}% availability = ${formatCapacityHours(contributed)} h/wk`;
}

export function ReviewerCapacityCard({
  scope,
  reviewer,
  derivation = [],
}: {
  scope?: "plan" | "workspace";
  reviewer: CapacityReportResponse["reviewer"];
  derivation?: ReviewerDerivationEntry[];
}) {
  const withReviewHours = derivation.filter((entry) => entry.reviewHoursPerWeek > 0);
  return (
    <Panel title="Reviewer capacity">
      <ScopeNote scope={scope} />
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
          <p className="mt-2 text-on-surface">Total working hours vs review budget:</p>
          <ul className="mt-1 space-y-1">
            {withReviewHours.map((entry) => (
              <li key={`${entry.label}-distinction`}>{reviewerDistinctionLine(entry)}</li>
            ))}
          </ul>
          <p className="mt-1">
            A person&rsquo;s total weekly hours and their formal-review budget are
            different quantities — reviews come out of the declared review
            rotation, not out of every available hour.
          </p>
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
export function ReviewHeadroomCard({
  scope,
  ceiling,
}: {
  scope?: "plan" | "workspace";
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

  const visibleNotes = ceiling.notes.filter((note) => !isRedundantCeilingNote(note));

  // Plain decision statement first (rescue pass 2): the raw "absorption
  // ceiling" framing buried the actionable fact. The canonical definition
  // sentence stays (word-identical to marketing) as supporting copy.
  const decisionStatement =
    ratio === null
      ? "This backlog has no AI-suitable work, so review capacity does not limit AI output here."
      : ratio >= 1
        ? `Your review capacity covers full AI execution of this backlog: it would need ${formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)} review h/wk and the team sustains ${formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)}.`
        : `Full AI execution of this backlog would need ${formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)} review h/wk; the team sustains ${formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)}. Beyond that, finished AI work waits for review and the schedule stretches.`;

  return (
    <Panel title="AI review headroom">
      <ScopeNote scope={scope} />
      <p
        className={`font-plan-sans text-body-md ${
          reviewerBound ? "text-gold" : "text-on-surface"
        }`}
      >
        {decisionStatement}
      </p>
      {ratio !== null ? (
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          Review capacity supports {ratio >= 1 ? "the full" : `${Math.round(ratio * 100)}% of`} proposed AI output.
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
        Reviewer-bound plans stretch to fit review capacity; they are rejected
        only when a deadline, budget, or policy makes that stretch infeasible.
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

/** Back-compat alias for the pre-redesign export name. */
export const AbsorptionCeilingCard = ReviewHeadroomCard;

/**
 * AI-assisted work economics, SEPARATE from the people tables (rescue
 * pass 2): "Coding agents - 160 total available hrs/wk" rendered AI
 * capacity as if it were employee labor. What actually constrains
 * AI-assisted delivery: eligible work, the review demand it creates,
 * human supervision, rework, provider cost, and policy restrictions.
 */
export function AiAssistedWorkPanel({
  ceiling,
  plan,
  itemTitles = {},
}: {
  ceiling: CapacityReportResponse["absorptionCeiling"];
  plan: PublicExecutionPlan | null;
  itemTitles?: Record<string, string>;
}) {
  if (!plan) {
    return (
      <Panel title="AI-assisted work">
        <p className="font-plan-sans text-body-sm text-on-surface">
          AI effort-hours are not employee hours — agents parallelize, but every
          hour of AI output creates human review and supervision load.
        </p>
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          Full AI execution of this backlog would need{" "}
          {formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)} review h/wk against{" "}
          {formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)} sustained. Open the
          capacity view from an analysis to see the recommended plan&rsquo;s actual
          AI share, review demand, and provider cost.
        </p>
      </Panel>
    );
  }

  const aiPacketIds = new Set(
    plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );
  const effortById = new Map(plan.packets.map((p) => [p.id, p.effortHours.expected]));
  const aiEffortHours = plan.assignments
    .filter((a) => a.executionMode === "ai_generation")
    .reduce((sum, a) => sum + (effortById.get(a.packetId) ?? 0) * a.share, 0);
  const weeks = Math.max(plan.durationWeeks.expected, 0.1);
  const reviewDemandPerWeek =
    [...aiPacketIds]
      .flatMap((id) => plan.reviewChains[id] ?? [])
      .reduce((sum, step) => sum + step.hours.expected, 0) / weeks;
  const rerouted = plan.policyReroutedPacketIds ?? [];

  return (
    <Panel title="AI-assisted work (recommended plan)">
      <ScopeNote scope="plan" />
      <div className="grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Work items with an AI share"
          value={`${aiPacketIds.size} of ${plan.packets.length}`}
        />
        <StatCard
          label="Proposed AI effort (hrs, total)"
          value={formatCapacityHours(aiEffortHours)}
          hint="Not employee hours — agents parallelize, but their output creates the review demand shown next."
        />
        <StatCard
          label="Review demand created (hrs/wk)"
          value={formatCapacityHours(reviewDemandPerWeek)}
          hint={`Against ${formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)} review h/wk sustained.`}
        />
        <StatCard
          label="AI provider cost (expected)"
          value={`$${Math.round(plan.cost.ai.expected).toLocaleString("en-US")}`}
        />
        <StatCard
          label="Expected rework (priced in)"
          value={`$${Math.round(plan.cost.rework.expected).toLocaleString("en-US")}`}
          hint="Rework is performed by humans and is already included in the plan total."
        />
        <StatCard
          label="Human-owned per policy"
          value={rerouted.length}
          hint={
            rerouted.length > 0
              ? `Security-sensitive work kept with engineers: ${rerouted
                  .slice(0, 3)
                  .map((id) => itemTitles[id] ?? id)
                  .join(", ")}${rerouted.length > 3 ? ", ..." : ""}`
              : "No items required policy rerouting."
          }
        />
      </div>
      <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        AI supervision (directing and checking agent output) is priced as
        engineering labor in the plan&rsquo;s cost — see the plan&rsquo;s cost
        breakdown for the exact figures.
      </p>
    </Panel>
  );
}
