import Link from "next/link";
import type { AnalysisResponse, PublicExecutionPlan, TargetOverage } from "@cba/contracts";
import { scenarioDisplayName } from "@cba/contracts";

import { Panel } from "@/components/planning/ui";
import {
  formatUsd,
  formatWorkingCompact,
  formatWorkingDelta,
  formatWorkingDuration,
} from "../format";
import { itemLabel } from "./item-names";

/**
 * Hero panel for a completed analysis: what plan, at what cost and
 * duration vs the submitted targets, with what staffing, human/AI split,
 * review load, scope, and what to do next — before any advanced section.
 */

function eyebrowFor(basis: AnalysisResponse["scenarioSet"]["recommendationBasis"]): string {
  if (basis === "over_targets") return "Closest plan — exceeds a target";
  if (basis === "reduced_scope") return "Recommended plan — reduced scope";
  return "Recommended plan";
}

function overageFor(plan: PublicExecutionPlan, target: TargetOverage["target"]): TargetOverage | null {
  return (plan.targetOverages ?? []).find((o) => o.target === target) ?? null;
}

/**
 * Percentages read as noise past a few hundred percent ("256913%" against a
 * $1 target); above 500% the honest framing is a multiple of the target.
 */
function overageScale(overage: TargetOverage): string {
  if (overage.overPct > 5) {
    // The leading figure is cost MINUS target; the multiple is cost OVER
    // target — naming the referent stops the apparent off-by-one
    // (iteration-2: "$5,874 over ... ≈5,874.9×" read as inconsistent).
    const multiple = Math.round((overage.actualValue / overage.limitValue) * 10) / 10;
    return `total ≈${multiple}× the target`;
  }
  return `${Math.round(overage.overPct * 100)}% beyond`;
}

/** Share-weighted expected effort split by execution mode. */
function workSplit(plan: PublicExecutionPlan): { humanPct: number; aiPct: number } {
  const effortById = new Map(plan.packets.map((p) => [p.id, p.effortHours.expected]));
  let human = 0;
  let ai = 0;
  for (const assignment of plan.assignments) {
    const effort = (effortById.get(assignment.packetId) ?? 0) * assignment.share;
    if (assignment.executionMode === "ai_generation") ai += effort;
    else human += effort;
  }
  const total = human + ai;
  if (total === 0) return { humanPct: 100, aiPct: 0 };
  const aiPct = Math.round((ai / total) * 100);
  return { humanPct: 100 - aiPct, aiPct };
}

function reviewLoadPerWeek(plan: PublicExecutionPlan): number {
  const totalReviewHours = Object.values(plan.reviewChains)
    .flat()
    .reduce((sum, step) => sum + step.hours.expected, 0);
  return plan.durationWeeks.expected > 0 ? totalReviewHours / plan.durationWeeks.expected : totalReviewHours;
}

function staffingLine(plan: PublicExecutionPlan): string {
  // "Label × N" order: profile labels are plural nouns ("Mid-level
  // engineers"), so "1 × Mid-level engineers" clashed number with noun.
  return plan.resources.map((r) => `${r.label} × ${r.quantity}`).join(", ");
}

/** Prefer capacity/timeline caveats; dedupe; keep at most three. */
function watchList(plan: PublicExecutionPlan, analysis: AnalysisResponse): string[] {
  const all = [...plan.warnings, ...analysis.warnings];
  const seen = new Set<string>();
  const unique = all.filter((w) => {
    const key = w.slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const priority = (w: string) =>
    /review capacity|reviewer-bound|absorption|capacity wait|deadline|timeline/i.test(w) ? 0 : 1;
  return unique
    .sort((a, b) => priority(a) - priority(b))
    .slice(0, 3)
    .map((w) => (w.length > 220 ? `${w.slice(0, 217)}…` : w));
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
        {label}
      </dt>
      <dd className="mt-1 font-plan-sans text-body-md text-on-surface">{children}</dd>
    </div>
  );
}

export function OutcomeSummary({
  analysis,
  plan,
  capacityReviewHoursPerWeek,
  itemTitles = {},
}: {
  analysis: AnalysisResponse;
  plan: PublicExecutionPlan;
  capacityReviewHoursPerWeek: number | null;
  /** Item key → title, so deferred work is named, not coded. */
  itemTitles?: Record<string, string>;
}) {
  const basis = analysis.scenarioSet.recommendationBasis ?? "within_targets";
  const budget = analysis.constraints?.budgetUsd ?? null;
  const deadline = analysis.constraints?.deadlineWeeks ?? null;
  const budgetOverage = overageFor(plan, "budget");
  const deadlineOverage = overageFor(plan, "deadline");
  const split = workSplit(plan);
  const reviewLoad = reviewLoadPerWeek(plan);
  const reviewOver =
    capacityReviewHoursPerWeek !== null && reviewLoad > capacityReviewHoursPerWeek;
  const watch = watchList(plan, analysis);
  const reroutedCount = plan.policyReroutedPacketIds?.length ?? 0;

  const answeredIds = new Set((analysis.answers ?? []).map((a) => a.questionId));
  const unanswered = (analysis.questions ?? []).filter((q) => !answeredIds.has(q.id)).length;

  // Reduced-scope context (pass-2 panel P1): the ladder preferred an
  // on-target scope cut over a slightly-late full-scope plan; the page must
  // SAY that tradeoff instead of presenting the cut as self-evident.
  const bestFullScope = (() => {
    if (basis !== "reduced_scope") return null;
    const fullScope = analysis.scenarioSet.candidates.filter(
      (candidate) => candidate.scopePct >= 1 && (candidate.targetOverages?.length ?? 0) > 0,
    );
    if (fullScope.length === 0) return null;
    const best = fullScope.reduce((min, candidate) => {
      const total = (candidate.targetOverages ?? []).reduce((sum, o) => sum + o.overPct, 0);
      const minTotal = (min.targetOverages ?? []).reduce((sum, o) => sum + o.overPct, 0);
      return total < minTotal ? candidate : min;
    });
    const first = (best.targetOverages ?? [])[0];
    const short = first
      ? first.target === "budget"
        ? `${formatUsd(first.overBy)} over budget`
        : `${formatWorkingDelta(first.overBy)} late`
      : "over a target";
    return { plan: best, short };
  })();

  return (
    <Panel>
      <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
        {eyebrowFor(basis)}
      </p>
      <h2 className="mt-1 font-display text-headline-lg text-on-surface">
        {scenarioDisplayName(plan.id)}
      </h2>
      {basis === "reduced_scope" && bestFullScope ? (
        <p className="mt-1 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
          Full-scope plans miss a target (closest:{" "}
          {scenarioDisplayName(bestFullScope.plan.id)}, {bestFullScope.short})
          — this plan meets every target by deferring work; compare below.
        </p>
      ) : null}

      <dl className="mt-stack-md grid grid-cols-1 gap-stack-md sm:grid-cols-2 xl:grid-cols-3">
        <Stat label="Cost">
          {formatUsd(plan.cost.total.expected)} expected
          <span className="block font-plan-sans text-body-sm text-on-surface-variant">
            range {formatUsd(plan.cost.total.optimistic)}–{formatUsd(plan.cost.total.pessimistic)}
          </span>
          {budget !== null ? (
            budgetOverage ? (
              <span className="block font-plan-sans text-body-sm font-semibold text-gold">
                {formatUsd(budgetOverage.overBy)} over budget — total{" "}
                {formatUsd(budgetOverage.actualValue)} vs the{" "}
                {formatUsd(budgetOverage.limitValue)} target ({overageScale(budgetOverage)})
              </span>
            ) : (
              <span className="block font-plan-sans text-body-sm text-on-surface-variant">
                within the {formatUsd(budget)} budget
                {budget > plan.cost.total.expected
                  ? ` (${formatUsd(budget - plan.cost.total.expected)} under)`
                  : ""}
              </span>
            )
          ) : (
            <span className="block font-plan-sans text-body-sm text-on-surface-variant">
              no budget target submitted
            </span>
          )}
        </Stat>

        <Stat label="Timeline">
          {formatWorkingDuration(plan.durationWeeks.expected)} expected
          <span className="block font-plan-sans text-body-sm text-on-surface-variant">
            range {formatWorkingCompact(plan.durationWeeks.optimistic)}–{formatWorkingCompact(plan.durationWeeks.pessimistic)}
          </span>
          {deadline !== null ? (
            deadlineOverage ? (
              <span className="block font-plan-sans text-body-sm font-semibold text-gold">
                {formatWorkingDelta(deadlineOverage.overBy)} late — total{" "}
                {formatWorkingDuration(deadlineOverage.actualValue)} vs the{" "}
                {Number.isInteger(deadlineOverage.limitValue)
                  ? `${deadlineOverage.limitValue}-week deadline`
                  : `${formatWorkingDuration(deadlineOverage.limitValue)} deadline`}{" "}
                ({overageScale(deadlineOverage)})
              </span>
            ) : (
              <span className="block font-plan-sans text-body-sm text-on-surface-variant">
                within the{" "}
                {Number.isInteger(deadline)
                  ? `${deadline}-week deadline`
                  : `${formatWorkingDuration(deadline)} deadline`}
              </span>
            )
          ) : (
            <span className="block font-plan-sans text-body-sm text-on-surface-variant">
              no deadline submitted
            </span>
          )}
        </Stat>

        <Stat label="Staffing">{staffingLine(plan)}</Stat>

        <Stat label="Implementation split">
          {split.aiPct === 0
            ? "All-human plan"
            : split.humanPct === 0
              ? "100% AI-assisted implementation — humans review and oversee (see review load)"
              : `${split.humanPct}% human / ${split.aiPct}% AI-assisted implementation`}
        </Stat>

        <Stat label="Review load (this plan)">
          ~{Math.round(reviewLoad * 10) / 10} h/week
          {capacityReviewHoursPerWeek !== null ? (
            <span
              className={`block font-plan-sans text-body-sm ${
                reviewOver ? "font-semibold text-gold" : "text-on-surface-variant"
              }`}
            >
              of {Math.round(capacityReviewHoursPerWeek * 10) / 10} h/week available
              {reviewOver ? " — exceeds declared capacity" : ""}
            </span>
          ) : (
            <span className="block font-plan-sans text-body-sm text-on-surface-variant">
              review capacity not declared
            </span>
          )}
        </Stat>

        <Stat label="Scope">
          {plan.scopePct >= 1 ? (
            "Full backlog"
          ) : (
            <span className="font-semibold text-gold">
              Delivers ~{Math.round(plan.scopePct * 100)}% of the backlog — defers:{" "}
              {(plan.deferredPacketIds ?? []).map((id) => itemLabel(id, itemTitles)).join(", ") ||
                "the smallest deferrable items"}
            </span>
          )}
        </Stat>
      </dl>

      {watch.length > 0 || reroutedCount > 0 ? (
        <div className="mt-stack-md border-t border-outline-variant/60 pt-stack-sm">
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            What to watch
          </p>
          <ul className="mt-2 flex flex-col gap-1">
            {reroutedCount > 0 ? (
              <li className="font-plan-sans text-body-sm text-on-surface-variant">
                Policy-restricted work: {reroutedCount}{" "}
                {reroutedCount === 1 ? "item is" : "items are"} kept human-owned
                (company policy does not assign security-sensitive work to AI).
              </li>
            ) : null}
            {watch.map((warning) => (
              <li key={warning.slice(0, 60)} className="font-plan-sans text-body-sm text-on-surface-variant">
                {warning}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-stack-md flex flex-wrap items-center gap-stack-sm border-t border-outline-variant/60 pt-stack-sm">
        {unanswered > 0 ? (
          <Link
            href="#planning-questions"
            className="font-plan-sans text-body-sm text-gold underline underline-offset-4"
          >
            {/* No live count here: it went stale against the questions
                panel's optimistic counter (pass-2 panel P2). */}
            Answer planning questions
          </Link>
        ) : null}
        <Link
          href="#scenario-routes"
          className="font-plan-sans text-body-sm text-gold underline underline-offset-4"
        >
          Compare alternatives
        </Link>
        <Link
          href="#edit-inputs"
          className="font-plan-sans text-body-sm text-gold underline underline-offset-4"
        >
          Change inputs
        </Link>
      </div>
    </Panel>
  );
}
