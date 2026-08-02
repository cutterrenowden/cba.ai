import Link from "next/link";
import type { AnalysisResponse, PublicExecutionPlan, TargetOverage } from "@cba/contracts";
import { parseScenarioId, scenarioDisplayName, scenarioFamilyName } from "@cba/contracts";

import { Panel } from "@/components/planning/ui";
import {
  formatUsd,
  formatWorkingCompact,
  formatWorkingDelta,
  formatWorkingDuration,
} from "../format";

/**
 * Recommended-action hero (pass 3): the first screen answers, in plain
 * sentences, what to do, what happens first and next, who does what, where
 * AI is used and what stays human, total duration and cost vs targets, the
 * main bottleneck, and the single next action — without opening anything.
 * The compact stat strip below the sentences carries the ranges.
 */

function eyebrowFor(basis: AnalysisResponse["scenarioSet"]["recommendationBasis"]): string {
  if (basis === "over_targets") return "Closest plan — exceeds a target";
  if (basis === "reduced_scope") return "Recommended plan — reduced scope";
  return "Recommended plan";
}

/** Plain-language delivery approach, derived from the template family. */
function approachFor(plan: PublicExecutionPlan, reroutedCount: number): string {
  const { templateId } = parseScenarioId(plan.templateId);
  if (templateId === "engineer_only") return "Engineer-led delivery";
  if (templateId === "balanced_hybrid") {
    return reroutedCount > 0
      ? "Human-led architecture and security with AI-assisted implementation"
      : "Human-led delivery with AI-assisted implementation";
  }
  if (templateId === "ai_heavy") return "AI-led implementation under human review";
  return `${scenarioFamilyName(templateId)} delivery`;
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
    const multiple = Math.round((overage.actualValue / overage.limitValue) * 10) / 10;
    return `total ≈${multiple}× the target`;
  }
  return `${Math.round(overage.overPct * 100)}% beyond`;
}

function deadlineLabel(weeks: number): string {
  return Number.isInteger(weeks) ? `${weeks}-week deadline` : `${formatWorkingDuration(weeks)} deadline`;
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
  return plan.resources.map((r) => `${r.label} × ${r.quantity}`).join(", ");
}

/** Distinct items executed by AI in this plan. */
function aiItemCount(plan: PublicExecutionPlan): number {
  return new Set(
    plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  ).size;
}

/** Items with no AI assignment at all — work that stays entirely human. */
function humanOnlyItemIds(plan: PublicExecutionPlan): string[] {
  const aiIds = new Set(
    plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const assignment of plan.assignments) {
    if (aiIds.has(assignment.packetId) || seen.has(assignment.packetId)) continue;
    seen.add(assignment.packetId);
    ids.push(assignment.packetId);
  }
  return ids;
}

/** Up to three quoted item titles, then a count. */
function nameList(ids: string[], title: (key: string) => string): string {
  const named = ids.slice(0, 3).map((id) => `“${title(id)}”`).join(", ");
  return ids.length > 3 ? `${named} and ${ids.length - 3} more` : named;
}

const REVIEWER_BOUND = /reviewer-bound|review capacity|resource wait|resource contention/i;

/**
 * Main bottleneck, in priority order: a reviewer-bound plan is throttled by
 * staff review capacity; otherwise the phase carrying most of the critical
 * path sets the end date; otherwise an unconfirmed dependency question.
 */
function bottleneckFor(
  plan: PublicExecutionPlan,
  analysis: AnalysisResponse,
  reviewOver: boolean,
): string | null {
  if (reviewOver || [...plan.warnings, ...analysis.warnings].some((w) => REVIEWER_BOUND.test(w))) {
    return "Staff-engineer review capacity — AI output waits for human review.";
  }
  const phases = plan.phases ?? [];
  if (phases.length > 0) {
    const critical = new Set(plan.criticalPath);
    const scored = phases.map((phase) => ({
      phase,
      count: phase.packetIds.filter((id) => critical.has(id)).length,
    }));
    const top = scored.reduce((best, entry) => (entry.count > best.count ? entry : best));
    if (top.count > 0) {
      return `The “${top.phase.name}” phase — it carries the critical path, so delays there move the end date.`;
    }
  }
  const answeredIds = new Set((analysis.answers ?? []).map((a) => a.questionId));
  const dependencyQuestion = (analysis.questions ?? []).find(
    (q) => q.kind === "dependency" && !answeredIds.has(q.id),
  );
  if (dependencyQuestion) return `An unconfirmed dependency: ${dependencyQuestion.question}`;
  return null;
}

/**
 * The single next action, in priority order: unresolved AI-usage validation,
 * then the cheapest lever for an over-target plan, then unanswered number
 * questions, then the review decision.
 */
function nextActionFor(
  plan: PublicExecutionPlan,
  analysis: AnalysisResponse,
  unansweredNumberQuestions: number,
): string {
  if (plan.aiUsage?.validation.status === "unresolved") {
    return "Confirm the AI usage inputs (agent count, working days, token rates) in company context so the AI estimate can be validated.";
  }
  const overages = plan.targetOverages ?? [];
  if (overages.length > 0) {
    const cheapest = overages.reduce((min, o) => (o.overPct < min.overPct ? o : min));
    if (cheapest.target === "deadline") {
      return `Extend the deadline by ${formatWorkingDelta(cheapest.overBy)} (to ${formatWorkingDuration(cheapest.actualValue)}), or reduce scope, to bring this plan within targets.`;
    }
    return `Raise the budget by ${formatUsd(cheapest.overBy)} (to ${formatUsd(cheapest.actualValue)}), or reduce scope, to bring this plan within targets.`;
  }
  if (unansweredNumberQuestions > 0) {
    return `Answer the ${unansweredNumberQuestions === 1 ? "estimate question" : `${unansweredNumberQuestions} estimate questions`} below — the answers update cost and timeline directly.`;
  }
  const awaitingReview =
    analysis.requiresHumanReview &&
    (analysis.reviewStatus === "pending" || analysis.reviewStatus === "info_requested");
  if (awaitingReview) {
    return "Approve or reject this plan in the review queue.";
  }
  return "None blocking — this plan is ready to hand to the delivery team.";
}

function Sentence({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="font-plan-sans text-body-md text-on-surface">
      <span className="font-semibold">{label}:</span> {children}
    </p>
  );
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
  /** Item key → title, so work is named, not coded. */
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
  const rerouted = plan.policyReroutedPacketIds ?? [];
  const phases = plan.phases ?? [];
  const aiItems = aiItemCount(plan);
  // What stays human-owned. Policy reroutes carry their reason; the rest is
  // work the profiler rated a poor fit for AI. A plan that keeps an item
  // human must SAY which item, whichever of the two reasons applies — an
  // all-human plan says so once in the AI's-role line instead.
  const humanOwnedOther = humanOnlyItemIds(plan).filter((id) => !rerouted.includes(id));

  const answeredIds = new Set((analysis.answers ?? []).map((a) => a.questionId));
  const unanswered = (analysis.questions ?? []).filter((q) => !answeredIds.has(q.id));
  const unansweredNumbers = unanswered.filter(
    (q) => q.kind === "estimates" || q.kind === "review_capacity" || q.kind === "dependency",
  ).length;

  const title = (key: string) => itemTitles[key] ?? key;

  // What happens first / next, from the derived phases.
  const firstPhase = phases[0] ?? null;
  const firstItems = firstPhase
    ? firstPhase.packetIds.slice(0, 3).map((id) => `“${title(id)}”`).join(", ")
    : null;
  const laterPhaseNames = phases.slice(1).map((phase) => phase.name);

  // Who does what.
  const owners =
    phases.length > 0
      ? [...new Set(phases.flatMap((phase) => phase.humanRoles))]
      : plan.resources.filter((r) => r.type !== "ai_agent").map((r) => r.label);

  const bottleneck = bottleneckFor(plan, analysis, reviewOver);
  const nextAction = nextActionFor(plan, analysis, unansweredNumbers);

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
        {eyebrowFor(basis)} — {scenarioDisplayName(plan.id)}
      </p>
      <h2 className="mt-1 font-display text-headline-lg text-on-surface">
        Recommended approach: {approachFor(plan, rerouted.length)}
      </h2>
      {basis === "reduced_scope" && bestFullScope ? (
        <p className="mt-1 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
          Full-scope plans miss a target (closest:{" "}
          {scenarioDisplayName(bestFullScope.plan.id)}, {bestFullScope.short})
          — this plan meets every target by deferring work; compare below.
        </p>
      ) : null}

      <div className="mt-stack-md flex max-w-3xl flex-col gap-1.5">
        {firstPhase ? (
          <Sentence label="Start with">
            {firstPhase.name} — {firstItems}
            {firstPhase.packetIds.length > 3 ? ` and ${firstPhase.packetIds.length - 3} more` : ""}.
          </Sentence>
        ) : null}
        {laterPhaseNames.length > 0 ? (
          <Sentence label="Then">{laterPhaseNames.join(", then ")}.</Sentence>
        ) : null}
        {owners.length > 0 ? (
          <Sentence label="Owners">{owners.join(", ")}.</Sentence>
        ) : null}
        <Sentence label="AI's role">
          {aiItems > 0
            ? `implementation and tests for ${aiItems} ${aiItems === 1 ? "item" : "items"} — every AI-written change is reviewed by a person.`
            : "none — implementation in this plan is all-human."}
        </Sentence>
        {aiItems > 0 && (rerouted.length > 0 || humanOwnedOther.length > 0) ? (
          <Sentence label="Stays human">
            {rerouted.length > 0 ? (
              <>
                {nameList(rerouted, title)} — company policy keeps security-sensitive work
                human-owned.
                {humanOwnedOther.length > 0
                  ? ` Engineers also own ${nameList(humanOwnedOther, title)} — a poor fit for AI generation.`
                  : ""}
              </>
            ) : (
              <>
                {nameList(humanOwnedOther, title)} — engineers own work that is a poor fit for
                AI generation.
              </>
            )}
          </Sentence>
        ) : null}
        <Sentence label="Completion">
          about {formatWorkingDuration(plan.durationWeeks.expected)}
          {deadline !== null ? (
            deadlineOverage ? (
              <span className="font-semibold text-gold">
                {" "}— {formatWorkingDelta(deadlineOverage.overBy)} late: total{" "}
                {formatWorkingDuration(deadlineOverage.actualValue)} vs the{" "}
                {deadlineLabel(deadlineOverage.limitValue)} ({overageScale(deadlineOverage)}).
              </span>
            ) : (
              ` — within the ${deadlineLabel(deadline)}.`
            )
          ) : (
            " (no deadline submitted)."
          )}
        </Sentence>
        <Sentence label="Total cost">
          {formatUsd(plan.cost.total.expected)} expected
          {budget !== null ? (
            budgetOverage ? (
              <span className="font-semibold text-gold">
                {" "}— {formatUsd(budgetOverage.overBy)} over budget: total{" "}
                {formatUsd(budgetOverage.actualValue)} vs the{" "}
                {formatUsd(budgetOverage.limitValue)} target ({overageScale(budgetOverage)}).
              </span>
            ) : (
              ` — within the ${formatUsd(budget)} budget${
                budget > plan.cost.total.expected
                  ? ` (${formatUsd(budget - plan.cost.total.expected)} under)`
                  : ""
              }.`
            )
          ) : (
            " (no budget target submitted)."
          )}
        </Sentence>
        {bottleneck ? <Sentence label="Main bottleneck">{bottleneck}</Sentence> : null}
        <Sentence label="Next action">{nextAction}</Sentence>
      </div>

      <dl className="mt-stack-md grid grid-cols-1 gap-stack-md border-t border-outline-variant/60 pt-stack-sm sm:grid-cols-2 xl:grid-cols-3">
        <Stat label="Cost range">
          {formatUsd(plan.cost.total.optimistic)}–{formatUsd(plan.cost.total.pessimistic)}
          <span className="block font-plan-sans text-body-sm text-on-surface-variant">
            expected {formatUsd(plan.cost.total.expected)}
          </span>
        </Stat>
        <Stat label="Timeline range">
          {formatWorkingCompact(plan.durationWeeks.optimistic)}–{formatWorkingCompact(plan.durationWeeks.pessimistic)}
          <span className="block font-plan-sans text-body-sm text-on-surface-variant">
            expected {formatWorkingCompact(plan.durationWeeks.expected)}
          </span>
        </Stat>
        <Stat label="Staffing">{staffingLine(plan)}</Stat>
        <Stat label="Implementation split">
          {split.aiPct === 0
            ? "All-human plan"
            : split.humanPct === 0
              ? "100% AI-assisted — humans review and oversee"
              : `${split.humanPct}% human / ${split.aiPct}% AI-assisted`}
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
              {(plan.deferredPacketIds ?? []).map((id) => title(id)).join(", ") ||
                "the smallest deferrable items"}
            </span>
          )}
        </Stat>
      </dl>

      <div className="mt-stack-md flex flex-wrap items-center gap-stack-sm border-t border-outline-variant/60 pt-stack-sm">
        {unanswered.length > 0 ? (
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
