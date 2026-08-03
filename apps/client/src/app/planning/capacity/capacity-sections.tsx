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
import { formatWorkingDelta, formatWorkingDuration, workingDaysFromWeeks } from "../analyses/format";
import { humanOwnedByReason } from "../analyses/[id]/human-ownership";
import type { ReviewCapacityScenario } from "../analyses/[id]/target-levers";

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
 * What a candidate plan asks of one person, per week. TWO kinds of work,
 * kept separate because they come out of different budgets:
 *
 *  - `buildHoursPerWeek` — implementation assignments (share × expected
 *    packet effort), spread over the plan's expected duration.
 *  - `reviewHoursPerWeek` — the plan's REVIEW CHAINS, spread the same way.
 *
 * Review used to be missing entirely (pass-5 panel P1): a staff engineer
 * the plan staffed, paid $4,984 of, and named as the binding constraint
 * was filed under "available, not assigned by this plan", because the
 * projection read `plan.assignments` only and reviewers are never in it.
 * Being on a review chain staffs a person exactly as firmly as being on an
 * implementation assignment does.
 */
export type ProjectedLoad = {
  buildHoursPerWeek: number;
  reviewHoursPerWeek: number;
};

export function projectedTotalHours(load: ProjectedLoad | undefined): number {
  return load ? load.buildHoursPerWeek + load.reviewHoursPerWeek : 0;
}

/**
 * Projected weekly load per profile LABEL for a candidate plan. A
 * PROJECTION for evaluation (labeled as such everywhere) - not committed
 * utilization.
 */
export function projectPlanHours(plan: PublicExecutionPlan): Map<string, ProjectedLoad> {
  const labelByRef = new Map(plan.resources.map((r) => [r.ref, r.label]));
  const effortById = new Map(plan.packets.map((p) => [p.id, p.effortHours.expected]));
  const weeks = Math.max(plan.durationWeeks.expected, 0.1);
  const load = new Map<string, ProjectedLoad>();
  const add = (label: string, key: keyof ProjectedLoad, hours: number) => {
    const entry = load.get(label) ?? { buildHoursPerWeek: 0, reviewHoursPerWeek: 0 };
    entry[key] += hours;
    load.set(label, entry);
  };
  for (const assignment of plan.assignments) {
    const label = labelByRef.get(assignment.resourceRef);
    const effort = effortById.get(assignment.packetId);
    if (!label || effort === undefined) continue;
    add(label, "buildHoursPerWeek", (effort * assignment.share) / weeks);
  }
  for (const steps of Object.values(plan.reviewChains)) {
    for (const step of steps) {
      const label = labelByRef.get(step.resourceRef);
      if (!label) continue;
      add(label, "reviewHoursPerWeek", step.hours.expected / weeks);
    }
  }
  return load;
}

/**
 * Total review hours per week a plan creates, over EVERY work item —
 * the same quantity, on the same denominator (the plan's expected
 * duration), that the plan summary on the analysis page reports as its
 * review load. Kept here so the two surfaces cannot drift apart.
 */
export function planReviewHoursPerWeek(
  plan: PublicExecutionPlan,
  onlyPacketIds?: ReadonlySet<string>,
): number {
  const weeks = Math.max(plan.durationWeeks.expected, 0.1);
  let hours = 0;
  for (const [packetId, steps] of Object.entries(plan.reviewChains)) {
    if (onlyPacketIds && !onlyPacketIds.has(packetId)) continue;
    for (const step of steps) hours += step.hours.expected;
  }
  return hours / weeks;
}

/**
 * Review load per week, at the SAME precision the plan summary prints it
 * (one decimal). The board's other figures are engine-reported values and
 * follow `formatCapacityHours`; this one is derived in the UI from the
 * plan, and the plan summary derives it identically — so printing it at a
 * different precision was the whole of the "2.46 here, ~3 there"
 * disagreement (pass-5 panel P1). One quantity, one rounding.
 */
export function formatPlanReviewHours(value: number): string {
  return String(Math.round(value * 10) / 10);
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
  /**
   * Agents THIS plan staffs, when a plan is being projected. The roster used
   * the workspace figure unconditionally and printed "Coding agents — 4
   * agents" beside a plan whose own staffing line read "Coding agents × 2"
   * (evaluator panel). The board is describing the plan here, so the plan's
   * number leads and the workspace's stays visible behind it.
   */
  staffedByPlan?: number;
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
  const plural = (n: number) => (n === 1 ? "agent" : "agents");
  const count =
    entry.staffedByPlan !== undefined
      ? entry.agentCount !== undefined
        ? `${entry.staffedByPlan} of ${entry.agentCount} ${plural(entry.agentCount)} staffed by this plan`
        : `${entry.staffedByPlan} ${plural(entry.staffedByPlan)} staffed by this plan`
      : entry.agentCount === undefined
        ? "agents"
        : `${entry.agentCount} ${plural(entry.agentCount)}`;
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
  reviewBudget,
  declaredReviewBudget,
  staffedByPlan,
  headcountByLabel,
}: {
  /** Human resources the projected plan STAFFS (supervision/review), even with zero implementation assignments. */
  humanStaffCount?: number;
  utilization: CapacityReportResponse["utilization"];
  projection: Map<string, ProjectedLoad> | null;
  planGoal: string | null;
  aiResources?: AiResourceEntry[];
  /**
   * Declared dedicated review h/wk per profile label (the same product the
   * reviewer card derives). Reviews come out of this budget, not out of
   * every available hour, so a reviewer's projected review load is stated
   * against it as well as against their total hours.
   *
   * Used only when the PROFILES are the review capacity in force. When the
   * version declares an aggregate instead, `declaredReviewBudget` carries it
   * and no per-person budget is invented — see below.
   */
  reviewBudget?: Map<string, number>;
  /**
   * The review capacity THIS analysis declares, h/wk, when it overrides the
   * profile-derived figure. It is a ROTATION-WIDE aggregate: the customer
   * gave one number for the whole review rotation and never said how it
   * splits across people.
   *
   * Dividing it back out per person produced a review budget larger than the
   * person's entire working week ("10.3 review h/wk of their 200 h/wk
   * dedicated review budget" beside "total for planned work 32 h/wk" —
   * evaluator panel P1). So the comparison is made where the declared figure
   * actually lives: the plan's whole review load against the whole declared
   * rotation.
   */
  declaredReviewBudget?: number;
  /**
   * Heads THIS plan staffs, per profile label (`plan.resources`).
   *
   * Two separate defects came from the board ignoring it. A plan that lists
   * "Mid-level engineers × 1" and charges their labor was filed under
   * "available, not assigned by this plan" whenever their work reached them
   * as supervision rather than as an implementation assignment — the board
   * denying staffing the plan asserts. And every "available" figure was the
   * WORKSPACE's (3 heads, 61.2 h/wk) on a plan that staffs one of them, so
   * the projected-utilization percentage was computed against people the
   * plan never asked for (evaluator panel, both reviewers).
   */
  staffedByPlan?: Map<string, number>;
  /** Workspace headcount per label, to size one head's hours. */
  headcountByLabel?: Map<string, number>;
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

  // Staffed by the plan OR carrying projected hours: either one is the plan
  // asking for this person. Only people the plan never names are "available,
  // not assigned".
  const isOnPlan = (row: UtilizationRow) =>
    projectedTotalHours(projection.get(row.label)) > 0 || (staffedByPlan?.get(row.label) ?? 0) > 0;
  const assigned = humans.filter(isOnPlan);
  const unassigned = humans.filter((row) => !isOnPlan(row));
  /** Hours the plan can actually draw on: one head's hours × heads staffed. */
  const availableToPlan = (row: UtilizationRow): number => {
    const staffed = staffedByPlan?.get(row.label);
    const headcount = headcountByLabel?.get(row.label);
    if (staffed === undefined || headcount === undefined || headcount <= 0) {
      return row.availableHoursPerWeek;
    }
    return (row.availableHoursPerWeek / headcount) * Math.min(staffed, headcount);
  };
  const showsStaffing = staffedByPlan !== undefined && headcountByLabel !== undefined;
  const assignedColumns: DataTableColumn<UtilizationRow>[] = [
    { header: "Team", cell: (row) => row.label },
    { header: "Role", cell: (row) => resourceLabel(row.resourceType, row.roleLevel) },
    ...(showsStaffing
      ? [
          {
            header: "Staffed by this plan",
            cell: (row: UtilizationRow) => {
              const staffed = staffedByPlan?.get(row.label) ?? 0;
              const headcount = headcountByLabel?.get(row.label);
              if (staffed <= 0) return "none — reviews and oversight only";
              // The noun agrees with the number it follows: "1 of 3 people",
              // "1 person".
              return headcount !== undefined
                ? `${staffed} of ${headcount} ${headcount === 1 ? "person" : "people"}`
                : `${staffed} ${staffed === 1 ? "person" : "people"}`;
            },
          },
        ]
      : []),
    {
      // The hours the PLAN has, not the hours the workspace has: a plan
      // staffing 1 of 3 mid-level engineers cannot draw on all three.
      header: showsStaffing ? "Available to this plan (hrs/wk)" : "Available (hrs/wk)",
      cell: (row) => formatCapacityHours(availableToPlan(row)),
    },
    {
      // Building and reviewing are shown apart because they draw on
      // different budgets — and because a reviewer whose only column read
      // "0" was filed as unassigned.
      header: "Building on this plan (hrs/wk)",
      cell: (row) => formatCapacityHours(projection.get(row.label)?.buildHoursPerWeek ?? 0),
    },
    {
      // Review load is ONE quantity across this board and the plan summary,
      // so it prints at one precision everywhere it appears — here, in the
      // review-rotation lines below, and in the AI-assisted work panel.
      header: "Reviewing on this plan (hrs/wk)",
      cell: (row) => formatPlanReviewHours(projection.get(row.label)?.reviewHoursPerWeek ?? 0),
    },
    {
      // Named for the QUANTITY, not just "utilization": the same person also
      // carries a review-budget percentage in the lines below, and the two
      // read as contradictory ("49%" beside "8%") until each says which
      // denominator it is a share of (evaluator panel P1).
      header: "Projected share of their working week",
      cell: (row) => {
        const available = availableToPlan(row);
        const ratio =
          available > 0 ? projectedTotalHours(projection.get(row.label)) / available : 0;
        const attention = ratio > 1;
        return (
          <span className={attention ? "text-gold" : undefined}>
            {Math.round(ratio * 100)}%{attention ? " — over available hours" : ""}
          </span>
        );
      },
    },
  ];
  // Reviewers press on their DEDICATED review budget long before they press
  // on their total hours: 3 review h/wk is 9% of a 32 h/wk week and 94% of
  // a 3.2 h/wk review rotation. Printing only the first made the person the
  // plan names as its bottleneck look idle.
  //
  // When the version declares an aggregate instead, there is no per-person
  // budget to state — so the plan's whole review load is stated against the
  // whole declared rotation, which is the thing the customer actually
  // declared.
  const declaredBudget =
    declaredReviewBudget !== undefined && declaredReviewBudget > 0 ? declaredReviewBudget : null;
  const reviewers = assigned
    .map((row) => ({
      label: row.label,
      hours: projection.get(row.label)?.reviewHoursPerWeek ?? 0,
    }))
    .filter((entry) => entry.hours > 0);
  const planReviewTotal = reviewers.reduce((sum, entry) => sum + entry.hours, 0);
  const reviewLoadLines: { label: string; text: string; over: boolean }[] = declaredBudget
    ? reviewers.map((entry) => ({
        label: entry.label,
        text: `${entry.label}: ${formatPlanReviewHours(entry.hours)} review h/wk on this plan`,
        over: false,
      }))
    : reviewers
        .map((entry) => {
          const budget = reviewBudget?.get(entry.label) ?? 0;
          if (budget <= 0) return null;
          return {
            label: entry.label,
            text: `${entry.label}: ${formatPlanReviewHours(entry.hours)} review h/wk of their ${formatCapacityHours(budget)} h/wk dedicated review budget — ${Math.round((entry.hours / budget) * 100)}% of that budget`,
            over: entry.hours > budget,
          };
        })
        .filter((line): line is { label: string; text: string; over: boolean } => line !== null);
  // Staffed, but with no hours the projection can attribute to them: their
  // work on this plan is supervision and acceptance of agent output, which
  // the plan prices as engineering labor without booking it as an
  // assignment. Saying so is what stops the row reading as "idle".
  const staffedWithoutHours = assigned.filter(
    (row) =>
      projectedTotalHours(projection.get(row.label)) === 0 &&
      (staffedByPlan?.get(row.label) ?? 0) > 0,
  );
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
      {staffedWithoutHours.length > 0 ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          {staffedWithoutHours.map((row) => row.label).join(", ")}{" "}
          {staffedWithoutHours.length === 1 ? "is" : "are"} staffed by this plan with no
          implementation work booked: their time goes on directing, checking, and accepting
          the AI output, which the plan prices as engineering labor in its cost.
        </p>
      ) : null}
      {reviewLoadLines.length > 0 ? (
        <div className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          <p className="text-on-surface">Review hours against the review rotation:</p>
          <ul className="mt-1 space-y-1">
            {reviewLoadLines.map((line) => (
              <li key={line.label} className={line.over ? "text-gold" : undefined}>
                {line.text}
                {line.over ? " — over the declared review budget" : ""}
              </li>
            ))}
          </ul>
          {declaredBudget ? (
            <p
              className={`mt-1 ${planReviewTotal > declaredBudget ? "text-gold" : "text-on-surface"}`}
            >
              Together that is {formatPlanReviewHours(planReviewTotal)} review h/wk of the{" "}
              {formatCapacityHours(declaredBudget)} h/wk this analysis declares for the whole
              review rotation — {Math.round((planReviewTotal / declaredBudget) * 100)}% of that
              budget
              {planReviewTotal > declaredBudget ? " — over the declared review budget" : ""}. The
              declared figure covers the rotation as a whole; this analysis does not say how it
              splits between people, so it is not stated per person.
            </p>
          ) : null}
          <p className="mt-1">
            {/* The two percentages on this page are DIFFERENT quantities and
                were readable as one (evaluator panel P1: "projected
                utilization 49%" beside "of their review budget — 8%" for the
                same reviewer). Each names its denominator, and this sentence
                says both are true at once. */}
            Reviews come out of the declared review rotation, not out of every
            available hour. The table&rsquo;s &ldquo;projected share of their working
            week&rdquo; measures all of this plan&rsquo;s work against a person&rsquo;s
            whole week; the percentages here measure review hours against the review
            budget alone. Both are true of the same person, which is why the review
            figure runs far higher.
          </p>
        </div>
      ) : null}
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
  planLines = [],
}: {
  bottlenecks: CapacityReportResponse["bottlenecks"];
  /**
   * Constraints binding on the PLAN being projected, which the workspace
   * capacity report cannot know about. The list used to omit review capacity
   * on a plan whose own summary named it as the main bottleneck (evaluator
   * panel P1), because the report's bottlenecks are computed over the synced
   * backlog rather than over this plan's schedule.
   */
  planLines?: string[];
}) {
  const KIND_LABEL: Record<string, string> = {
    mentor_capacity: "Mentoring",
    reviewer_capacity: "Review capacity",
    resource_over_allocation: "Over-allocation",
  };
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const line of planLines) {
    if (seen.has(line)) continue;
    seen.add(line);
    lines.push(line);
  }
  for (const b of bottlenecks) {
    const line = `${KIND_LABEL[b.kind] ?? b.kind.replaceAll("_", " ")}: ${b.message}`;
    if (!seen.has(line)) {
      seen.add(line);
      lines.push(line);
    }
  }
  if (lines.length === 0) {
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
  capacityBasis,
}: {
  scope?: "plan" | "workspace";
  /** False on the bare board: no plan is on screen to contrast against. */
  planProjected?: boolean;
  /**
   * Which declared review capacity these figures are measured against, when
   * it is NOT the workspace's own. The work on these cards stays
   * workspace-wide; only the capacity it is measured against follows the
   * version being projected, and a card that silently swapped one for the
   * other would be as misleading as the mismatch it fixes.
   */
  capacityBasis?: string;
}) {
  if (!scope) return null;
  return (
    <>
      <p className="mb-2 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
        {scope === "plan"
          ? "Scope: this plan"
          : planProjected
            ? "Workspace-wide (all synced work) — not this plan"
            : "Workspace-wide (all synced work)"}
      </p>
      {capacityBasis ? (
        <p className="mb-2 font-plan-sans text-body-sm text-on-surface-variant">
          {capacityBasis}
        </p>
      ) : null}
    </>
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
  const reviewBudget =
    Math.round(entry.reviewHoursPerWeek * entry.headcount * entry.availabilityPct * 100) / 100;
  return `${reviewerTotalWorkingLine(entry)} · of which formal review budget ${formatCapacityHours(reviewBudget)} h/wk`;
}

/**
 * The total-working-hours half on its own, for the case where the version
 * declares an aggregate review capacity.
 *
 * A declared aggregate is not a per-person budget, and printing it as one
 * produced a subset larger than its set: "total for planned work 32 h/wk · of
 * which formal review budget 200 h/wk" (evaluator panel P1). The real
 * quantity — this profile's total working hours — still prints; the declared
 * figure is stated once, rotation-wide, beside it.
 */
export function reviewerTotalWorkingLine(entry: ReviewerDerivationEntry): string {
  const totalWorking =
    Math.round(
      BASE_WEEK_HOURS * entry.headcount * entry.availabilityPct * (1 - entry.allocationPct) * 100,
    ) / 100;
  return `${entry.label}: total for planned work ${formatCapacityHours(totalWorking)} h/wk`;
}

export function reviewerDerivationLine(entry: ReviewerDerivationEntry): string {
  const contributed =
    Math.round(
      entry.reviewHoursPerWeek * entry.headcount * entry.availabilityPct * 100,
    ) / 100;
  return `${entry.label}: ${entry.headcount} × ${formatCapacityHours(entry.reviewHoursPerWeek)} dedicated review h/wk × ${Math.round(entry.availabilityPct * 100)}% availability = ${formatCapacityHours(contributed)} h/wk`;
}

/**
 * The review capacity a version DECLARES, when it overrides the figure the
 * workspace profiles derive.
 *
 * The board used to reverse-engineer a per-profile input from it (declared ÷
 * availability), which printed inputs the customer never gave and could not
 * exist: "1 × 250 dedicated review h/wk × 80% availability = 200 h/wk"
 * (evaluator panel P1). A declared aggregate is a declaration, not a
 * derivation — so it is presented as one, and the profile derivation is shown
 * as what it is: the figure this analysis overrode.
 */
export type DeclaredReviewOverride = {
  /** The version's declared rotation-wide review capacity, h/wk. */
  hoursPerWeek: number;
  /** What the workspace profiles themselves add up to, h/wk. */
  profileHoursPerWeek: number;
};

export function ReviewerCapacityCard({
  scope,
  planProjected = true,
  capacityBasis,
  reviewer,
  derivation = [],
  declaredOverride,
}: {
  scope?: "plan" | "workspace";
  planProjected?: boolean;
  /** Names the declared review capacity these figures are measured against. */
  capacityBasis?: string;
  reviewer: CapacityReportResponse["reviewer"];
  /** The WORKSPACE profiles, always — never back-derived from a declaration. */
  derivation?: ReviewerDerivationEntry[];
  /** Present only when the version's declared figure differs from the profiles'. */
  declaredOverride?: DeclaredReviewOverride;
}) {
  const withReviewHours = derivation.filter((entry) => entry.reviewHoursPerWeek > 0);
  return (
    <Panel title="Reviewer capacity">
      <ScopeNote scope={scope} planProjected={planProjected} capacityBasis={capacityBasis} />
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
          {declaredOverride ? (
            <>
              <p className="text-on-surface">Where the available hours come from:</p>
              <p className="mt-1">
                This analysis declares {formatCapacityHours(declaredOverride.hoursPerWeek)} h/wk of
                review capacity for the whole rotation, and that declared figure is what its plan
                was scheduled against. It replaces the figure the workspace profiles derive — it is
                not split across them, so no per-person review budget follows from it.
              </p>
              <p className="mt-2 text-on-surface">
                What the workspace profiles derive on their own —{" "}
                {formatCapacityHours(declaredOverride.profileHoursPerWeek)} h/wk, overridden here:
              </p>
              <ul className="mt-1 space-y-1">
                {withReviewHours.map((entry) => (
                  <li key={entry.label}>{reviewerDerivationLine(entry)}</li>
                ))}
              </ul>
              <p className="mt-2 text-on-surface">Total working hours vs review budget:</p>
              <ul className="mt-1 space-y-1">
                {withReviewHours.map((entry) => (
                  <li key={`${entry.label}-distinction`}>{reviewerTotalWorkingLine(entry)}</li>
                ))}
              </ul>
              <p className="mt-1">
                A person&rsquo;s total weekly hours and the formal review budget are different
                quantities — reviews come out of the declared review rotation, not out of every
                available hour. The declared{" "}
                {formatCapacityHours(declaredOverride.hoursPerWeek)} h/wk is a rotation-wide total
                and is not one of the per-person figures above.
              </p>
            </>
          ) : (
            <>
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
            </>
          )}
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
  // The other half of the ceiling's own enum, and the one it actually
  // reports whenever review capacity is not short. It reached the page as
  // the raw token "ai suitable work volume" (evaluator panel P3).
  ai_suitable_work_volume: "how much of the work is a fit for AI, not review capacity",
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
/**
 * The engine's verdict on whether review capacity throttles THIS plan, plus
 * the two figures that verdict is about. Read from the plan's own
 * `capacityWait` — the same field the analysis page's "Main bottleneck" line
 * and its "limited by review capacity" phase badges read.
 *
 * The board and the plan page contradicted each other on exactly this
 * question (evaluator panel P1): the headroom card's DENOMINATOR had been
 * switched to the version's declared capacity while its NUMERATOR stayed the
 * workspace-wide full-AI hypothetical, so it compared 4.15 h/wk of
 * hypothetical demand against 12 h/wk of declared capacity, announced "your
 * reviewers can keep up with all of that AI output", and sat on a page whose
 * plan summary named staff review as the main bottleneck. One verdict, one
 * source: this one.
 */
export type PlanReviewVerdict = {
  /** `capacityWait.reviewerBound` — more review capacity materially helps. */
  reviewerBound: boolean;
  /** This plan's own review load, h/wk (the plan summary's figure). */
  demandPerWeek: number;
  /** The review capacity in force for this plan, h/wk. */
  capacityPerWeek: number;
  /**
   * True when that figure is the version's own DECLARATION; false when it is
   * what the workspace profiles derive (no declaration was made).
   */
  capacityDeclared: boolean;
  /**
   * The ONE review-capacity scenario every saving on this card belongs to —
   * the capacity, the duration that capacity produces, and the weeks it
   * takes off — resolved by the SAME shared rule the plan page's lever uses
   * (`reviewCapacityScenario`).
   *
   * THE DEFECT this replaces (the hero's, repeated here). The card carried a
   * bare `savedWeeks` and said "Time more review capacity would save", "Enough
   * review capacity would take 1 week off this plan", and "what the schedule
   * would gain from a materially larger review rotation" — a saving quoted
   * with no capacity attached to it, which is unactionable ("how much is
   * enough?") and, worse, was measured against a capacity the customer was
   * never shown. Absent when the payload names no scenario.
   */
  relief?: ReviewCapacityScenario;
  /**
   * The measured saving when no capacity can be NAMED for it: this analysis
   * declares no review capacity, so there is no figure to state the scenario
   * in and 4x-of-the-workspace-rotation need not be what the engine
   * scheduled. Used only when `relief` is absent — the saving is real and
   * must still be reported, with what to do to see the capacity behind it,
   * never silently downgraded to "a larger rotation would not help".
   */
  unnamedSavedWeeks?: number;
  /** Items that finish and then wait for a reviewer to pick them up. */
  queuedItems?: number;
};

/** Whole working days, or null when the saving rounds away to nothing. */
function materialSaving(savedWeeks: number | undefined): string | null {
  if (!savedWeeks || savedWeeks <= 0) return null;
  return workingDaysFromWeeks(savedWeeks) >= 1 ? formatWorkingDelta(savedWeeks) : null;
}

/**
 * How the named capacity justifies itself in one clause: the minimum that
 * meets the deadline is a REQUIREMENT, the 4x point is a measurement.
 * Naming which is which is what stops "raise it to 12.8" reading as "you
 * need 12.8" on a plan whose 10-week deadline 9.4 already meets.
 */
function reliefBasis(relief: ReviewCapacityScenario): string {
  return relief.isMinimumForDeadline
    ? "the least that meets the deadline"
    : "four times what this plan is scheduled at";
}

/**
 * The plan-scoped bottleneck line for the board's bottleneck list, worded
 * from the same verdict the headroom card states. Null when review capacity
 * does not bind this plan.
 */
export function planReviewBottleneckLine(verdict: PlanReviewVerdict): string | null {
  if (!verdict.reviewerBound) return null;
  const { relief } = verdict;
  const saving = materialSaving(relief?.savedWeeks ?? verdict.unnamedSavedWeeks);
  if (!saving) {
    return "Review capacity (this plan): reviewing this plan's work is what sets its schedule.";
  }
  return `Review capacity (this plan): reviewing this plan's work is what sets its schedule${
    relief
      ? ` — at ${formatCapacityHours(relief.hoursPerWeek)} review h/wk (${reliefBasis(relief)}) it finishes in about ${formatWorkingDuration(relief.durationWeeks)}, ${saving} sooner`
      : // The saving is measured, the capacity behind it is not nameable: this
        // analysis declares none. Say both rather than quote a bare number.
        ` — more review time would finish it ${saving} sooner, and declaring a review capacity in Edit inputs is what names the figure that buys it`
  }.`;
}

/** The plan-scoped verdict block, above the workspace-wide hypothetical. */
function PlanReviewVerdictBlock({ verdict }: { verdict: PlanReviewVerdict }) {
  const { reviewerBound, demandPerWeek, capacityPerWeek, capacityDeclared, relief, queuedItems = 0 } =
    verdict;
  const savedShare = relief?.savedShare ?? 0;
  const saving = materialSaving(relief?.savedWeeks ?? verdict.unnamedSavedWeeks);
  // Every saving on this card is quoted AT a capacity, with that capacity's
  // own resulting duration beside it — one scenario, named, exactly as the
  // plan page's lever states it. The only case that cannot be is an analysis
  // that declares no review capacity: the saving is still reported, with the
  // one action that makes it nameable.
  const named = saving && relief ? relief : null;
  const unnameable = Boolean(saving) && !named;
  const ledger = `Reviewing everything in it averages ${formatPlanReviewHours(demandPerWeek)} review h/wk against the ${formatCapacityHours(capacityPerWeek)} h/wk ${
    capacityDeclared ? "this analysis declares" : "the workspace review rotation sustains"
  }.`;
  // A weekly average under the declared budget can still bind: review work
  // lands where the schedule puts it, not spread evenly. Saying only the
  // average is what let the card reach the opposite conclusion from the plan.
  const why =
    queuedItems > 0
      ? `That weekly average is not what decides it: ${queuedItems === 1 ? "one item finishes and then waits" : `${queuedItems} items finish and then wait`} for a reviewer.`
      : "That weekly average is not what decides it: review sits on this plan's critical path, so the schedule waits on it however the hours average out.";
  return (
    <div className="mb-stack-md border-b border-outline-variant/60 pb-stack-md">
      <p className="mb-2 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
        Scope: this plan
      </p>
      <p
        className={`font-plan-sans text-body-md ${reviewerBound ? "text-gold" : "text-on-surface"}`}
      >
        {reviewerBound
          ? "Review capacity is what limits this plan — the same constraint the plan summary names as its main bottleneck."
          : "Review capacity does not limit this plan."}
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        {ledger}{" "}
        {reviewerBound
          ? `${why}${
              named
                ? ` Raising it to ${formatCapacityHours(named.hoursPerWeek)} review h/wk — ${reliefBasis(named)} — finishes this plan in about ${formatWorkingDuration(named.durationWeeks)}, ${saving} off it.`
                : unnameable
                  ? ` More review time would take ${saving} off this plan; declare a review capacity in Edit inputs and recompute to see the figure that buys it.`
                  : ""
            }`
          : "More review capacity would not make it finish materially sooner."}
      </p>
      <div className="mt-stack-sm grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Review hrs/wk this plan needs"
          value={formatPlanReviewHours(demandPerWeek)}
          hint="Every work item in the plan, spread over its expected duration — the same figure the plan summary reports as its review load."
        />
        <StatCard
          label={
            capacityDeclared
              ? "Review hrs/wk this analysis declares"
              : "Review hrs/wk the rotation sustains"
          }
          value={formatCapacityHours(capacityPerWeek)}
          hint="The review capacity this version was evaluated at, for the whole rotation."
        />
        <StatCard
          // The saving is quoted AT a capacity, in the label itself: "Time
          // more review capacity would save" left the reader with a number
          // and no way to buy it. The generic label stands only where there
          // is no capacity to name — either nothing is saved (value "None")
          // or this analysis declares no capacity to state it against, which
          // the hint then says outright.
          label={
            named
              ? `Time ${formatCapacityHours(named.hoursPerWeek)} review h/wk would save`
              : "Time more review capacity would save"
          }
          value={saving ?? "None"}
          hint={
            named
              ? `At ${formatCapacityHours(named.hoursPerWeek)} review h/wk — ${reliefBasis(named)} — this plan finishes in about ${formatWorkingDuration(named.durationWeeks)}${
                  savedShare > 0 ? `, ${Math.round(savedShare * 100)}% off its expected duration` : ""
                }${reviewerBound ? "." : ", too little to be what limits this plan."}`
              : unnameable
                ? "This analysis declares no review capacity, so there is no figure to state this saving against — declare one in Edit inputs and recompute to see the capacity that buys it."
                : "A larger review rotation would not shorten this plan."
          }
        />
      </div>
    </div>
  );
}

export function ReviewHeadroomCard({
  scope,
  planProjected = true,
  capacityBasis,
  ceiling,
  planVerdict,
}: {
  scope?: "plan" | "workspace";
  planProjected?: boolean;
  /** Names the declared review capacity these figures are measured against. */
  capacityBasis?: string;
  ceiling: CapacityReportResponse["absorptionCeiling"];
  /** The plan's own review verdict, when a plan is being projected. */
  planVerdict?: PlanReviewVerdict;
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
      {planVerdict ? <PlanReviewVerdictBlock verdict={planVerdict} /> : null}
      <ScopeNote scope={scope} planProjected={planProjected} capacityBasis={capacityBasis} />
      <p
        className={`font-plan-sans text-body-md ${
          reviewerBound ? "text-gold" : "text-on-surface"
        }`}
      >
        {decisionStatement}
      </p>
      {ratio !== null ? (
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          {/* "that AI output" is the WORKSPACE-WIDE hypothetical named in the
              sentence above, never this plan's output — the two answers can
              legitimately differ, and the words have to keep them apart. */}
          {ratio >= 1
            ? "Your reviewers can keep up with all of that workspace-wide AI output."
            : `Your reviewers can keep up with about ${Math.round(ratio * 100)}% of that workspace-wide AI output.`}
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
          // Scoped in the label: "Demand over capacity — None" was read as
          // the board's verdict on the plan, on a page whose plan was
          // review-bound (evaluator panel P1).
          label="Workspace-wide demand over capacity"
          value={shortfall > 0 ? `+${formatCapacityHours(shortfall)} hrs/wk` : "None"}
        />
      </div>
      <p
        className={`mt-stack-sm font-plan-sans text-body-sm ${
          reviewerBound ? "text-gold" : "text-on-surface-variant"
        }`}
      >
        Binding constraint on that workspace-wide figure:{" "}
        {bindingConstraintLabel(ceiling.bindingConstraint)}
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        {/* Matches the engine's own note (packages/core capacity.ts) sentence
            for sentence in MEANING. The old wording promised rejection "when
            a deadline, budget, or policy leaves no room for that delay" —
            but a deadline and a budget are TARGETS here: exceeding one is
            disclosed as an overage, it does not remove the plan. Only a hard
            limit does. */}
        Plans held back by review capacity stretch to fit it, and the extra
        wait is already inside the timelines shown. If that stretch pushes a
        plan past your deadline or budget, the plan still stands — the
        overage is reported against that target. A plan is refused only by a
        hard limit: company policy, staffing limits, or no declared review
        time at all, which no schedule can stretch to fit.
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
  securityItemIds,
}: {
  ceiling: CapacityReportResponse["absorptionCeiling"];
  plan: PublicExecutionPlan | null;
  itemTitles?: Record<string, string>;
  /** Security-labeled work item ids, from the analysis's own evidence. */
  securityItemIds?: ReadonlySet<string>;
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
  // The plan's WHOLE review demand — the quantity the plan summary reports
  // as its review load, on the same denominator and at the same precision.
  // Reporting only the AI-item slice here made two surfaces print "2.46"
  // and "~3 h/week" for what read as one number (pass-5 panel P1).
  const reviewDemandPerWeek = planReviewHoursPerWeek(plan);
  const aiReviewDemandPerWeek = planReviewHoursPerWeek(plan, aiWorkItemIds);

  // Human-owned vs policy-rerouted: DIFFERENT questions, and the board used
  // to answer only the second. An item is human-owned whenever no agent is
  // assigned to it; it is a policy REROUTE only where AI would otherwise
  // have built it. "0 policy reroutes" was literally true and read as a
  // flat denial of the security routing the plan's own timeline asserts.
  const humanOwned = plan.packets.filter((packet) => !aiWorkItemIds.has(packet.id));
  // The ENGINE's canonical reason, not the reroute list: that list records
  // only work AI would otherwise have built, so on an AI-heavy plan whose
  // security-labeled items also score low on AI suitability it is empty —
  // and this board then denied the very policy routing the analysis page
  // asserts (the three-surface contradiction, on a fourth surface).
  const reroutedIds = humanOwnedByReason(plan).policy_restricted;
  const nameOf = (id: string) => itemTitles[id] ?? id;
  const humanOwnedSecurity = humanOwned.filter(
    (packet) => packet.securitySensitivity !== "none",
  );
  const namedList = (ids: string[], max = 3) =>
    `${ids.slice(0, max).map(nameOf).join(", ")}${ids.length > max ? ", …" : ""}`;

  // Deferred work is NOT in plan.packets, so every "N of M" on this panel
  // counts only what the plan delivers. On a 70%-scope plan the board read
  // "Work items with an AI share — 4 of 4" and never mentioned that 2 of the
  // 6 submitted items, one of them the security item, had been deferred out
  // (evaluator panel). The denominators stay honest — they are the plan's —
  // and the panel now says what they exclude.
  const deferredIds = plan.deferredPacketIds ?? [];
  const backlogSize = plan.packets.length + deferredIds.length;
  const deferredSecurityIds = securityItemIds
    ? deferredIds.filter((id) => securityItemIds.has(id))
    : [];

  return (
    <Panel title="AI-assisted work (recommended plan)">
      <ScopeNote scope="plan" />
      {deferredIds.length > 0 ? (
        <p className="mb-stack-sm font-plan-sans text-body-sm font-semibold text-gold">
          {/* Three agreements, three different numbers: the noun follows the
              BACKLOG size it counts ("1 of 6 submitted items"), the verbs
              follow the DEFERRED count ("is … and appears"). The old line
              read "1 of 6 submitted item is deferred … and appear nowhere". */}
          Counts below cover the {plan.packets.length} work{" "}
          {plan.packets.length === 1 ? "item" : "items"} this plan delivers.{" "}
          {deferredIds.length} of {backlogSize} submitted{" "}
          {backlogSize === 1 ? "item" : "items"}{" "}
          {deferredIds.length === 1 ? "is" : "are"} deferred out of it and{" "}
          {deferredIds.length === 1 ? "appears" : "appear"} nowhere on this board:{" "}
          {namedList(deferredIds, 4)}.
          {deferredSecurityIds.length > 0
            ? ` That includes security-labeled work (${namedList(deferredSecurityIds, 3)}) — deferring it means shipping without it, not handling it elsewhere.`
            : ""}
        </p>
      ) : null}
      <div className="grid gap-stack-sm md:grid-cols-3">
        <StatCard
          label="Work items with an AI share"
          value={`${aiWorkItemIds.size} of ${plan.packets.length}`}
          hint={
            deferredIds.length > 0
              ? `Of the ${plan.packets.length} items this plan delivers. ${deferredIds.length} further submitted ${deferredIds.length === 1 ? "item is" : "items are"} deferred out of the plan.`
              : "Every submitted work item is in this plan."
          }
        />
        <StatCard
          label="Work items people build"
          value={`${humanOwned.length} of ${plan.packets.length}`}
          hint={
            humanOwned.length === 0
              ? "Every item in this plan has an AI share; people direct, review, and sign off on the output."
              : `People own these end to end: ${namedList(humanOwned.map((p) => p.id))}.`
          }
        />
        {humanOwned.length > 0 ? (
          <StatCard
            label="Of those, taken from AI by policy"
            value={`${reroutedIds.length} of ${humanOwned.length}`}
            hint={
              reroutedIds.length > 0
                ? `Security-sensitive work kept with engineers: ${namedList(reroutedIds)}.`
                : "This count records only items AI would otherwise have built. The rest are human-owned because they are a poor fit for AI generation in the first place — not because policy moved them."
            }
          />
        ) : null}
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
          label="Review demand this plan creates (hrs/wk)"
          value={formatPlanReviewHours(reviewDemandPerWeek)}
          hint={`Every item in the plan, against ${formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)} review h/wk sustained — the same figure the plan summary reports as its review load. Of it, ${formatPlanReviewHours(aiReviewDemandPerWeek)} h/wk comes from reviewing AI-built items.`}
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
      </div>
      {humanOwned.length > 0 ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface">
          People build {humanOwned.length} of {plan.packets.length} work items here:{" "}
          {namedList(humanOwned.map((packet) => packet.id))}.{" "}
          {reroutedIds.length > 0
            ? `${reroutedIds.length} of ${reroutedIds.length === 1 ? "them was" : "them were"} taken from AI by company policy — AI would otherwise have built ${reroutedIds.length === 1 ? "it" : "them"}.`
            : "None of them were taken from AI by company policy: that count records only items AI would otherwise have built, and these are a poor fit for AI generation on their own."}{" "}
          {humanOwnedSecurity.length > 0
            ? `${humanOwnedSecurity.length === 1 ? "One of them is" : `${humanOwnedSecurity.length} of them are`} security-sensitive — that work stays with engineers and needs staff review either way.`
            : ""}
        </p>
      ) : null}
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
