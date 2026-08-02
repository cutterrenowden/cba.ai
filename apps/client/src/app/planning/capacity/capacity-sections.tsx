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
 * An AI resource the workspace declares, for the roster disclosure below.
 * Agents are counted (the workspace says "4"), but they are NOT headcount
 * and they carry no hourly rate — `ResourceProfileSchema.hourlyCostUsd` is
 * omitted for `ai_agent` precisely because they are priced per token.
 */
export type AiResourceEntry = {
  label: string;
  /** Number of agents the workspace declares; omitted when unknown. */
  agentCount?: number;
  /** True when the profile carries no hourly rate (the ai_agent default). */
  pricedPerToken: boolean;
};

/**
 * One roster line per declared AI resource. Deliberately states a count of
 * AGENTS and never an hourly rate or an hrs/wk availability figure — the
 * pass-2 finding was that "Coding agents — 160 total available hrs/wk"
 * rendered agent capacity as employee labor.
 */
export function aiResourceLine(entry: AiResourceEntry): string {
  const count =
    entry.agentCount === undefined
      ? "agents"
      : `${entry.agentCount} ${entry.agentCount === 1 ? "agent" : "agents"}`;
  const pricing = entry.pricedPerToken
    ? "priced per token, not paid by the hour"
    : "priced outside the hourly rate card";
  return `${entry.label} — ${count}, ${pricing}`;
}

/**
 * The declared AI resources, shown with the people roster so the roster is
 * not silently incomplete (pass-4 evaluator finding: the workspace defines
 * "Coding agents — 4× ai agent, priced per token" and a VP projecting the
 * team table on screen saw only humans). Listed SEPARATELY from the table
 * and with no hours column, so agents are never presented as headcount —
 * which is also the reason stated on the page.
 */
function AiRosterNote({ aiResources }: { aiResources: AiResourceEntry[] }) {
  if (aiResources.length === 0) return null;
  return (
    <div className="mt-stack-sm border-t border-outline-variant/60 pt-stack-sm">
      <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
        AI resources — not headcount
      </p>
      <ul className="mt-1 flex flex-col gap-0.5 font-plan-sans text-body-sm text-on-surface">
        {aiResources.map((entry) => (
          <li key={entry.label}>{aiResourceLine(entry)}</li>
        ))}
      </ul>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        Agents are listed here rather than in the table above because they have
        no weekly hours to allocate and no salary — what they cost and the
        review work they create are in &ldquo;AI-assisted work&rdquo; below.
      </p>
    </div>
  );
}

/**
 * People-first capacity section (rescue pass 2). With a projection: "People
 * on the proposed plan" (projected hours + projected utilization) and a
 * compact "Available, not assigned" list with NO alarming 0% badges.
 * Without one: an availability overview only — the old table rendered
 * every row as "0% Underutilized" with a "no plan committed" apology,
 * which read as a broken dashboard. AI agents never appear as rows in
 * these tables; pass 4 adds them as an explicitly non-headcount roster
 * note so the roster is complete without pricing agents as labor.
 */
export function PeopleCapacitySection({
  humanStaffCount = 0,
  utilization,
  projection,
  planGoal,
  aiResources = [],
}: {
  /** Human resources the projected plan STAFFS (supervision/review), even with zero implementation assignments. */
  humanStaffCount?: number;
  utilization: CapacityReportResponse["utilization"];
  projection: Map<string, number> | null;
  planGoal: string | null;
  aiResources?: AiResourceEntry[];
}) {
  const humans = utilization.filter((row) => row.resourceType !== "ai_agent");
  if (humans.length === 0) {
    // A workspace can declare agents and no people. Saying only "no
    // resource profiles configured" would then be the same silent
    // omission this note exists to prevent.
    return (
      <Panel title="People">
        <EmptyState title="No people configured yet" description="Add team profiles in company context to see capacity." />
        <AiRosterNote aiResources={aiResources} />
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
        <AiRosterNote aiResources={aiResources} />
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
            ? `This plan assigns no direct implementation work to people — the ${humanStaffCount} staffed human role${humanStaffCount === 1 ? "" : "s"} direct, supervise, and review the AI output (priced as engineering labor in the plan's cost).`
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
      <AiRosterNote aiResources={aiResources} />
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
 * Scope disclosure for the board (pass-2 panel P1: workspace figures
 * rendered under a "plan you are evaluating" banner — 704 intern-suitable
 * hours against a 316-hour analyzed backlog).
 *
 * Pass-4 extension (evaluator: "AI review headroom" said "this backlog"
 * on a page that also said "No plan is being projected", so "this" pointed
 * at nothing): the SAME mechanism now labels the bare workspace view too.
 * With a plan on screen the label must disown it ("— not this plan"); with
 * no plan there is nothing to disown, so the suffix would itself be a
 * dangling referent.
 */
export function ScopeNote({
  scope,
  planProjected = true,
}: {
  scope?: "plan" | "workspace";
  /** False on the bare board: no plan is on screen to contrast against. */
  planProjected?: boolean;
}) {
  if (!scope) return null;
  return (
    <p className="mb-2 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
      {scope === "plan"
        ? "Scope: this plan"
        : planProjected
          ? "Workspace-wide (all synced work) — not this plan"
          : "Workspace-wide (all synced work)"}
    </p>
  );
}

export function InternPlanningCard({
  scope,
  planProjected = true,
  internPlanning,
  derivation = [],
}: {
  scope?: "plan" | "workspace";
  planProjected?: boolean;
  internPlanning: CapacityReportResponse["internPlanning"];
  derivation?: MentorDerivationEntry[];
}) {
  const [min, max] = internPlanning.recommendedInternRange;
  const withMentorHours = derivation.filter((entry) => entry.mentorHoursPerWeek > 0);
  return (
    <Panel title="Intern planning">
      <ScopeNote scope={scope} planProjected={planProjected} />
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
        {internPlanning.supportedByMentorCapacity === 1 ? "intern" : "interns"}; the
        intern-suitable work synced into this workspace supports at most{" "}
        {internPlanning.supportedByWorkVolume}. The effective limit is the smaller
        of the two.
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        {/* Total effort hours across all synced work — NOT a weekly rate.
            The engine sums work-item effort with no per-week division
            (register BLR-06); the old "hrs/wk" unit label here was wrong. */}
        Intern-suitable work available:{" "}
        {formatCapacityHours(internPlanning.internSuitableHours)} hrs (total
        across all synced work)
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
  planProjected = true,
  reviewer,
  derivation = [],
}: {
  scope?: "plan" | "workspace";
  planProjected?: boolean;
  reviewer: CapacityReportResponse["reviewer"];
  derivation?: ReviewerDerivationEntry[];
}) {
  const withReviewHours = derivation.filter((entry) => entry.reviewHoursPerWeek > 0);
  return (
    <Panel title="Reviewer capacity">
      <ScopeNote scope={scope} planProjected={planProjected} />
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
          hint="Review hours needed for AI-built work items in plans you have already committed to — 0 until a plan is committed. The card above shows what full AI use would demand instead."
        />
        <StatCard
          // Pass-4: "Max AI packets/wk" and its "AI packets are reviewable
          // units of agent work" gloss were internal vocabulary on the
          // first screen a customer sees. Same number, customer words.
          label="Max AI work items/wk"
          value={reviewer.maxAiPacketsPerWeek}
          hint="The most AI-built work items your review rotation can accept in a week. Anything past that waits for review."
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
 * What the card used to print here was the canonical "absorption ceiling"
 * definition, kept word-identical to marketing (audit BL-08). Pass 4
 * removed it: four evaluators independently flagged "absorption ceiling"
 * as internal vocabulary on the first screen a customer sees. The concept
 * survives in plain words — the number and the ledger are unchanged — as a
 * what-to-do line instead of a glossary entry. (The marketing site keeps
 * its own copy of the old sentence; that surface is owned elsewhere.)
 */
const REVIEW_HEADROOM_ACTION =
  "To raise that share, add dedicated review hours to the rotation or send less of the work to AI.";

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
 * Plain-English names for the engine's binding-constraint enum. The
 * pass-2 statement ("Binding constraint: …") stays — evaluators praised
 * it — but `reviewer_capacity`.replaceAll("_", " ") is an enum token, not
 * a sentence a VP reads out loud.
 */
const BINDING_CONSTRAINT_LABEL: Record<string, string> = {
  reviewer_capacity: "review capacity",
  mentor_capacity: "mentor capacity",
  resource_over_allocation: "people already committed elsewhere",
  work_volume: "the amount of work itself",
  none: "nothing — no limit is binding",
};

export function bindingConstraintLabel(constraint: string): string {
  return BINDING_CONSTRAINT_LABEL[constraint] ?? constraint.replaceAll("_", " ");
}

/**
 * How much of the AI output this workspace's synced work would produce the
 * review rotation can actually keep up with. The contract carries the raw
 * ratio (`maxAiThroughputMultiplier`); this card presents the share, the
 * hours ledger, and what to do about it. Being limited by review capacity
 * does NOT reject plans by itself: their timelines stretch, and rejection
 * only happens when a deadline, budget, or policy leaves no room for the
 * delay.
 *
 * ALWAYS workspace-scoped — it is computed from every synced work item,
 * not from one plan. Pass 4: the card said "this backlog" while the same
 * page said "No plan is being projected", so the referent pointed at
 * nothing for a first-time visitor. Every sentence now names the scope,
 * and the scope label renders in both states.
 */
export function ReviewHeadroomCard({
  scope,
  planProjected = true,
  ceiling,
}: {
  scope?: "plan" | "workspace";
  planProjected?: boolean;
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
  // ceiling" framing buried the actionable fact. Pass 4 names the scope in
  // the sentence itself — "this backlog" had nothing to point at on the
  // bare board.
  const decisionStatement =
    ratio === null
      ? "None of the work synced into this workspace is AI-suitable, so review capacity does not limit AI output here."
      : ratio >= 1
        ? `If every AI-suitable item in this workspace went to AI, reviewing it would need ${formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)} review h/wk and the team sustains ${formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)}.`
        : `If every AI-suitable item in this workspace went to AI, reviewing it would need ${formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)} review h/wk; the team sustains ${formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)}. Beyond that, finished AI work waits for review and the schedule stretches.`;

  return (
    <Panel title="AI review headroom">
      <ScopeNote scope={scope} planProjected={planProjected} />
      <p
        className={`font-plan-sans text-body-md ${
          reviewerBound ? "text-gold" : "text-on-surface"
        }`}
      >
        {decisionStatement}
      </p>
      {ratio !== null ? (
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          {ratio >= 1
            ? "Your reviewers can keep up with all of that AI output."
            : `Your reviewers can keep up with about ${Math.round(ratio * 100)}% of that AI output.`}
        </p>
      ) : null}
      {ratio !== null && ratio < 1 ? (
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          {REVIEW_HEADROOM_ACTION}
        </p>
      ) : null}
      <div className="mt-stack-sm grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Review hrs/wk available"
          value={formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)}
        />
        <StatCard
          label="Review hrs/wk needed if all of it went to AI"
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
        Binding constraint: {bindingConstraintLabel(ceiling.bindingConstraint)}
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        Plans held back by review capacity stretch to fit it; they are rejected
        only when a deadline, budget, or policy leaves no room for that delay.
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
        <ScopeNote scope="workspace" planProjected={false} />
        <p className="font-plan-sans text-body-sm text-on-surface">
          Hours of AI-assigned work are not employee hours — agents work in
          parallel, but everything they produce still needs a person to review
          and supervise it.
        </p>
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          If every AI-suitable item in this workspace went to AI, reviewing it
          would need {formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)}{" "}
          review h/wk against {formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)}{" "}
          sustained. Open the capacity view from an analysis to see one plan&rsquo;s
          actual AI share, review demand, and provider cost.
        </p>
      </Panel>
    );
  }

  const aiWorkItemIds = new Set(
    plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );
  const effortById = new Map(plan.packets.map((p) => [p.id, p.effortHours.expected]));
  const aiEffortHours = plan.assignments
    .filter((a) => a.executionMode === "ai_generation")
    .reduce((sum, a) => sum + (effortById.get(a.packetId) ?? 0) * a.share, 0);
  const weeks = Math.max(plan.durationWeeks.expected, 0.1);
  const reviewDemandPerWeek =
    [...aiWorkItemIds]
      .flatMap((id) => plan.reviewChains[id] ?? [])
      .reduce((sum, step) => sum + step.hours.expected, 0) / weeks;
  const rerouted = plan.policyReroutedPacketIds ?? [];

  return (
    <Panel title="AI-assisted work (recommended plan)">
      <ScopeNote scope="plan" />
      <div className="grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Work items with an AI share"
          value={`${aiWorkItemIds.size} of ${plan.packets.length}`}
        />
        <StatCard
          // Pass-4 unit fix: this figure is the SIZE of the AI-assigned
          // work measured the way every other estimate on the board is
          // measured (how long it would take a person), NOT how long
          // agents run. The analysis page reports agent running time, a
          // different measure with a different magnitude; the label and
          // the note below stay true whatever either number becomes.
          label="Size of the AI-assigned work (hrs, human-equivalent)"
          value={formatCapacityHours(aiEffortHours)}
          hint="How long this work would take people — not employee hours anyone books, and not how long agents run."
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
      <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface">
        Hours here measure how big the work is, not how long agents run: the
        analysis page reports the time agents spend running, which is a
        different measure and will not match this number.
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        AI supervision (directing and checking agent output) is priced as
        engineering labor in the plan&rsquo;s cost — see the plan&rsquo;s cost
        breakdown for the exact figures.
      </p>
    </Panel>
  );
}
