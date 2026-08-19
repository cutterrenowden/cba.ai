import Link from "next/link";
import type { AnalysisResponse, PublicExecutionPlan } from "@cba/contracts";
import { scenarioDisplayName } from "@cba/contracts";

type PolicyRejection = PublicExecutionPlan["rejectionReasons"][number];

import { Panel } from "@/components/planning/ui";

import { BackToBacklogButton } from "./BackToBacklogButton";
import { nameItemRefs } from "./item-names";

/**
 * The whole result body when no plan survives (candidates empty). Three
 * distinct situations get three distinct explanations — empty input,
 * dependency cycle, hard-constraint elimination — each with a way forward.
 * Budget/deadline shortfalls never land here anymore: those plans stay as
 * disclosed near-feasible candidates (engine feasibility ladder).
 */

const HARD_CONSTRAINT_COPY: Record<
  PolicyRejection["code"],
  { title: string; action: string }
> = {
  AI_TOOLING_UNAVAILABLE: {
    title: "AI tooling is set to unavailable for this analysis, so AI-assisted plans were removed.",
    action: "Set AI tooling back to Available in Edit inputs to compare AI-assisted plans.",
  },
  AI_ON_SECURITY_SENSITIVE: {
    title: "Company policy does not allow AI to implement security-sensitive work.",
    action:
      "Allow it in company context (AI usage policy), or keep those items with engineers.",
  },
  // Replaced per analysis by reviewerCapacityCopy() — the honest wording
  // depends on how much review time was actually declared.
  REVIEWER_CAPACITY_EXCEEDED: {
    title: "Plans need more weekly review time than the team declares.",
    action: "Increase declared review capacity, or reduce the AI share of the work.",
  },
  MENTOR_CAPACITY_EXCEEDED: {
    title: "Plans need more mentor hours per week than the team has.",
    action: "Add mentor capacity or plan without interns.",
  },
  TOO_MANY_INTERNS: {
    title: "Plans staff more interns than mentor capacity supports.",
    action: "Add mentor capacity or plan with fewer interns.",
  },
  INTERN_ON_HIGH_BLAST_RADIUS: {
    title: "Intern-staffed plans assign interns to high blast-radius work.",
    action: "Keep high blast-radius items with experienced engineers.",
  },
  INTERN_ON_SECURITY_SENSITIVE: {
    title: "Intern-staffed plans assign interns to security-sensitive work.",
    action: "Keep security-sensitive items with experienced engineers.",
  },
  PROHIBITED_DATA: {
    title: "The input contains prohibited (protected-characteristic) language.",
    action: "Remove that language from the input and rerun the analysis.",
  },
  BUDGET_EXCEEDED: {
    title: "Over the budget target.",
    action: "Raise the budget target or reduce scope.",
  },
  DEADLINE_EXCEEDED: {
    title: "Past the deadline target.",
    action: "Extend the deadline or reduce scope.",
  },
};

/**
 * The review-capacity blocker, worded for the capacity that was actually
 * declared.
 *
 * The engine now blocks on review capacity only at ZERO — a schedule
 * stretches to fit a small review budget by taking longer, so "needs more
 * review time than the team has" no longer removes a plan. Analyses stored
 * before that change carry rejections raised under the old rule with a
 * positive declared capacity; telling those readers "the team declares no
 * weekly review time" would be false about their own inputs, so the copy
 * follows the number rather than the code alone.
 */
function reviewerCapacityCopy(declaredHoursPerWeek: number | null): { title: string; action: string } {
  if (declaredHoursPerWeek !== null && declaredHoursPerWeek > 0) {
    return {
      title: `These plans were blocked against the ${declaredHoursPerWeek} review hours/week declared at the time.`,
      action:
        "Recompute this analysis: review-constrained plans now stretch to fit the declared capacity instead of being blocked, and the added wait shows up in the timeline.",
    };
  }
  return {
    title: "The team declares no weekly review time, and every plan needs review.",
    action:
      "Declare review capacity in Edit inputs, or give a reviewer weekly review hours in company context.",
  };
}

/**
 * True when the no-plan state can only be fixed by editing the BACKLOG
 * (nothing to plan, a dependency loop, or structurally invalid input) —
 * budget/deadline/capacity recompute levers are useless there, so the
 * page must not offer them (iteration-2 finding: the cycle page promised
 * "nothing is lost" beside the one flow that required a full retype).
 */
export function requiresBacklogEdit(analysis: Pick<AnalysisResponse, "warnings">): boolean {
  return analysis.warnings.some(
    (warning) =>
      warning === "No work packets to plan." ||
      warning.includes("Dependency cycle") ||
      warning.includes("could not be structured"),
  );
}

function ActionsRow({
  goal,
  analysisId,
  hasQuestions,
}: {
  goal: string;
  analysisId: string;
  hasQuestions: boolean;
}) {
  return (
    <div className="mt-stack-md flex flex-wrap items-center gap-stack-sm">
      {/* analysisId restores the FULL stored submission (?from=), never just
          the goal — losing the backlog on the one page where editing it is
          mandatory was the iteration-2 P2. */}
      <BackToBacklogButton goal={goal} analysisId={analysisId} />
      <Link
        href={`/planning/analyses/new?from=${encodeURIComponent(analysisId)}`}
        className="font-plan-sans text-body-sm text-gold underline underline-offset-4"
      >
        Edit inputs
      </Link>
      {hasQuestions ? (
        <Link
          href="#planning-questions"
          className="font-plan-sans text-body-sm text-gold underline underline-offset-4"
        >
          Answer planning questions
        </Link>
      ) : null}
    </div>
  );
}

export function NoPlanPanel({
  analysis,
  initialGoal,
  itemTitles = {},
}: {
  analysis: AnalysisResponse;
  initialGoal: string;
  /** Item key → title, so blocked work is named, not coded. */
  itemTitles?: Record<string, string>;
}) {
  const hasQuestions = (analysis.questions ?? []).length > 0;
  const cycleWarnings = analysis.warnings.filter((w) => w.includes("Dependency cycle"));

  if (analysis.warnings.includes("No work packets to plan.")) {
    return (
      <Panel>
        <h2 className="font-display text-headline-md text-on-surface">Nothing to plan yet</h2>
        <p className="mt-2 max-w-2xl font-plan-sans text-body-md text-on-surface">
          The input didn&apos;t contain any plannable work items.
        </p>
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          Go back to the backlog and add work items — ticket titles, notes, or
          structured items all work.
        </p>
        <ActionsRow goal={initialGoal} analysisId={analysis.id} hasQuestions={hasQuestions} />
      </Panel>
    );
  }

  if (cycleWarnings.length > 0) {
    return (
      <Panel>
        <h2 className="font-display text-headline-md text-on-surface">
          The backlog has a dependency loop
        </h2>
        <p className="mt-2 max-w-2xl font-plan-sans text-body-md text-on-surface">
          Work items depend on each other in a circle, so no valid order
          exists. Break the loop and rerun.
        </p>
        <ul className="mt-stack-sm flex flex-col gap-1">
          {cycleWarnings.map((warning) => (
            <li
              key={warning}
              className="rounded-plan-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-plan-sans text-body-sm text-on-surface"
            >
              {nameItemRefs(warning, itemTitles)}
            </li>
          ))}
        </ul>
        <ActionsRow goal={initialGoal} analysisId={analysis.id} hasQuestions={hasQuestions} />
      </Panel>
    );
  }

  // Hard-blocked: name each binding constraint once, with the plans it
  // blocked and a concrete unblocking action.
  const byCode = new Map<PolicyRejection["code"], { plans: Set<string>; sample: string }>();
  for (const plan of analysis.scenarioSet.rejected) {
    for (const rejection of plan.rejectionReasons) {
      if (rejection.kind === "target") continue;
      const entry = byCode.get(rejection.code) ?? { plans: new Set<string>(), sample: rejection.message };
      entry.plans.add(scenarioDisplayName(plan.id));
      byCode.set(rejection.code, entry);
    }
  }

  return (
    <Panel>
      <h2 className="font-display text-headline-md text-on-surface">
        No plan passes your company&apos;s hard constraints
      </h2>
      <p className="mt-2 max-w-2xl font-plan-sans text-body-md text-on-surface">
        Every candidate plan is blocked by at least one non-negotiable
        constraint. The specific blockers, and what would unblock them:
      </p>
      <ul className="mt-stack-sm flex flex-col gap-stack-sm">
        {[...byCode.entries()].map(([code, entry]) => {
          const copy =
            code === "REVIEWER_CAPACITY_EXCEEDED"
              ? reviewerCapacityCopy(
                  analysis.capacityContext?.reviewerHoursPerWeekAvailable ?? null,
                )
              : HARD_CONSTRAINT_COPY[code];
          return (
            <li
              key={code}
              className="rounded-plan-lg border border-outline-variant bg-surface-container-low p-stack-sm"
            >
              <p className="font-plan-sans text-body-md text-on-surface">{copy.title}</p>
              <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                Blocks: {[...entry.plans].join(", ")}
              </p>
              <p className="mt-1 font-plan-sans text-body-sm text-gold">{copy.action}</p>
            </li>
          );
        })}
      </ul>
      <ActionsRow goal={initialGoal} analysisId={analysis.id} hasQuestions={hasQuestions} />
    </Panel>
  );
}
