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
import { laterPhaseSequence } from "./phase-sequence";
import { securityLabeledIds } from "./security-items";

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

/** "a, b, and c" */
function joinList(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

function riskWord(risk: number): string {
  if (risk >= 0.5) return "high";
  if (risk >= 0.25) return "moderate";
  return "low";
}

/**
 * Why THIS plan, in one sentence, from facts already on the payload — the
 * badge picks the cards show, whether it was the only plan meeting every
 * target, or an explicit like-for-like trade against its same-scope
 * rivals. Never invents a justification: when the plans are within a few
 * percent of each other it says the call was close.
 */
function whyThisPlan(analysis: AnalysisResponse, plan: PublicExecutionPlan): string | null {
  const candidates = analysis.scenarioSet.candidates;
  if (candidates.length === 0) return null;
  if (candidates.length === 1) {
    return "It is the only plan that survived your company's constraints — there was nothing else to compare it with.";
  }

  const named = analysis.scenarioSet.named ?? {};
  const superlatives: string[] = [];
  if (named["cheapest"] === plan.id) superlatives.push("cheapest");
  if (named["fastest"] === plan.id) superlatives.push("fastest");
  if (named["lowest_risk"] === plan.id) superlatives.push("lowest-risk");

  const onTarget = candidates.filter((candidate) => candidate.withinTargets !== false);
  if (onTarget.length === 1 && onTarget[0].id === plan.id) {
    return `It is the only one of the ${candidates.length} plans compared that meets every target${
      superlatives.length > 0 ? `, and the ${joinList(superlatives)} of them` : ""
    }.`;
  }
  if (superlatives.length > 0) {
    return `It is the ${joinList(superlatives)} of the ${candidates.length} plans compared.`;
  }

  // Like-for-like only: a plan that delivers less scope is not "cheaper"
  // in any sense the customer means, so rivals are same-scope plans.
  // (The badges above compare EVERY plan, including reduced-scope ones, so
  // a full-scope pick routinely holds no badge while still being the best
  // of the plans that deliver the same work.)
  const rivals = candidates.filter(
    (candidate) => candidate.id !== plan.id && candidate.scopePct === plan.scopePct,
  );
  if (rivals.length === 0) {
    return `It is the only plan that delivers this much of the backlog — the others deliver a different amount, so they are not like-for-like. Compare the cards below.`;
  }

  const group = [plan, ...rivals];
  const spread = (values: number[]) => {
    const max = Math.max(...values);
    return max > 0 ? (max - Math.min(...values)) / max : 0;
  };
  if (
    spread(group.map((candidate) => candidate.cost.total.expected)) < 0.05 &&
    spread(group.map((candidate) => candidate.durationWeeks.expected)) < 0.05
  ) {
    return `The ${group.length} plans at this scope land within a few percent of each other on cost and time, so this is a close call rather than a clear winner — compare the cards below.`;
  }

  const cheapestRival = rivals.reduce((best, candidate) =>
    candidate.cost.total.expected < best.cost.total.expected ? candidate : best,
  );
  const fastestRival = rivals.reduce((best, candidate) =>
    candidate.durationWeeks.expected < best.durationWeeks.expected ? candidate : best,
  );
  const trades: string[] = [];
  if (cheapestRival.cost.total.expected < plan.cost.total.expected) {
    trades.push(
      `${scenarioDisplayName(cheapestRival.id)} costs ${formatUsd(
        plan.cost.total.expected - cheapestRival.cost.total.expected,
      )} less`,
    );
  }
  if (fastestRival.durationWeeks.expected < plan.durationWeeks.expected) {
    trades.push(
      `${scenarioDisplayName(fastestRival.id)} finishes ${formatWorkingDelta(
        plan.durationWeeks.expected - fastestRival.durationWeeks.expected,
      )} sooner`,
    );
  }
  if (trades.length === 0) {
    // Nothing at this scope is cheaper OR sooner. Stated as "none beats
    // it" rather than "it is the cheapest" so a tie cannot make it false.
    return `No other plan that delivers this scope costs less or finishes sooner — it leads the ${group.length} like-for-like plans on both.`;
  }
  return `Chosen on balance rather than on any single measure: ${joinList(
    trades,
  )}, but this plan ranked higher once cost, time, and risk (${riskWord(
    plan.risk,
  )} here) were weighed together — compare the cards below.`;
}

/**
 * True when review capacity — not effort — throttles THIS plan's schedule.
 *
 * Reads the engine's typed signal and nothing else. The signal itself is a
 * counterfactual (packages/core timeline.ts): materially more review
 * capacity materially shortens this plan. Two earlier definitions were wrong
 * in the rendered app — warning-prose matching fired on sentences merely
 * MENTIONING review capacity, and the wait-ratio that replaced it inverted at
 * both extremes (a reviewer bottleneck announced at 200 declared h/week, and
 * denied on a plan that review scarcity had stretched 22x). `capacityWait` is
 * absent on payloads stored before the signal existed — absence means "not
 * known to be review-limited", never "assume it is".
 */
function isReviewerBound(plan: PublicExecutionPlan): boolean {
  return plan.capacityWait?.reviewerBound === true;
}

/** Items that queued at review, as opposed to review simply taking long. */
function reviewQueued(plan: PublicExecutionPlan): number {
  return plan.capacityWait?.reviewWaitingPacketCount ?? 0;
}

/**
 * Main bottleneck, in priority order: a reviewer-bound plan is throttled by
 * staff review capacity; otherwise the phase carrying most of the critical
 * path sets the end date; otherwise an unconfirmed dependency question.
 */
function bottleneckFor(
  plan: PublicExecutionPlan,
  analysis: AnalysisResponse,
  hasAiWork: boolean,
): string | null {
  if (isReviewerBound(plan)) {
    // A plan with no AI work has no "AI output" to wait on — the
    // reviewer-bound condition is real either way, so it is worded for the
    // work this plan actually contains (evaluator panel P1: an all-human
    // plan whose bottleneck sentence blamed AI output contradicted the
    // AI's-role line two sentences above).
    //
    // Review capacity binds in two different ways and the sentence has to
    // name the right one: work QUEUES for a busy reviewer, or — on a
    // dependency chain, where nothing ever queues — review itself sits on
    // the critical path and simply takes a long time at the declared rate.
    if (reviewQueued(plan) > 0) {
      return hasAiWork
        ? "Staff-engineer review capacity — AI output waits for human review."
        : "Staff-engineer review capacity — finished engineering work waits for staff review.";
    }
    return hasAiWork
      ? "Staff-engineer review capacity — reviewing the AI output, not building it, sets this schedule."
      : "Staff-engineer review capacity — staff review, not the build work, sets this schedule.";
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

/** One decimal, for review hours per week. */
function hours(value: number): string {
  return String(Math.round(value * 10) / 10);
}


/**
 * The levers that are actually still available on an over-target plan.
 * "Reduce scope" is offered only when scope has NOT already been spent —
 * telling a customer to cut scope on a plan the engine already cut to 70%
 * offered a lever that does not exist (evaluator panel P1). Review capacity
 * is offered only when the schedule genuinely queues for it.
 */
function overTargetAction(
  plan: PublicExecutionPlan,
  overages: TargetOverage[],
  context: {
    reviewCapacityPerWeek: number | null;
    reviewerBound: boolean;
  },
): string {
  const ordered = [...overages].sort((a, b) => a.overPct - b.overPct);
  const levers = ordered.map((overage) =>
    overage.target === "deadline"
      ? `extend the deadline by ${formatWorkingDelta(overage.overBy)} (to ${formatWorkingDuration(overage.actualValue)})`
      : `raise the budget by ${formatUsd(overage.overBy)} (to ${formatUsd(overage.actualValue)})`,
  );

  const scopeSpent = plan.scopePct < 1;
  if (!scopeSpent) levers.push("reduce scope");

  // Only offered when raising review capacity would actually move the
  // schedule, and justified by the WAIT the schedule contains rather than by
  // a demand-vs-declared comparison. The old justification read "review
  // demand is ~2.9 h/week against 8 h/week declared, and its schedule queues
  // for it" — numbers that refute the sentence they sit in (evaluator panel:
  // VP). The wait is the fact that makes the lever real.
  if (context.reviewerBound) {
    const waitWeeks = plan.capacityWait?.reviewWaitWeeks ?? 0;
    const waited = plan.capacityWait?.reviewWaitingPacketCount ?? 0;
    const saved = plan.capacityWait?.moreReviewCapacity?.savedWeeks ?? 0;
    // formatWorkingDelta already says "about"; the plural verb follows the
    // item count so a one-item plan does not read "1 items sit".
    //
    // Where the schedule queues, the queue IS the evidence and names the
    // items. Where it does not — review on a dependency chain never
    // queues — the counterfactual the signal is decided on is the evidence,
    // so the lever is never offered with nothing behind it.
    const evidence =
      waitWeeks > 0 && waited > 0
        ? ` — ${waited === 1 ? "one item sits" : `${waited} items sit`} finished and waiting for a reviewer, ${formatWorkingDelta(waitWeeks)} of waiting between them`
        : saved > 0
          ? ` — review time sits on the critical path here: enough of it would take ${formatWorkingDelta(saved)} off this plan`
          : "";
    levers.push(
      context.reviewCapacityPerWeek !== null
        ? `add review capacity beyond the ${hours(context.reviewCapacityPerWeek)} h/week declared${evidence}`
        : `declare review capacity so the schedule stops queueing for it${evidence}`,
    );
  }

  const deferred = (plan.deferredPacketIds ?? []).length;
  const scopeNote = scopeSpent
    ? ` Reducing scope is not on this list: this plan already delivers ~${Math.round(plan.scopePct * 100)}% of the backlog${
        deferred > 0 ? ` (${deferred} ${deferred === 1 ? "item" : "items"} deferred)` : ""
      }, so that lever is spent.`
    : "";

  const list =
    levers.length === 1
      ? levers[0]
      : `${levers.slice(0, -1).join(", ")}, or ${levers[levers.length - 1]}`;
  return `To bring this plan within targets: ${list}. Otherwise the honest option is to accept the overage and proceed with this plan as it stands.${scopeNote}`;
}

/**
 * The single next action, in priority order: unresolved AI-usage validation,
 * then the remaining levers for an over-target plan, then unanswered number
 * questions, then the review decision — stated for the role of the person
 * reading it.
 */
function nextActionFor(context: {
  plan: PublicExecutionPlan;
  analysis: AnalysisResponse;
  unansweredNumberQuestions: number;
  canApprove: boolean;
  reviewCapacityPerWeek: number | null;
  reviewerBound: boolean;
}): string {
  const { plan, analysis, unansweredNumberQuestions } = context;
  if (plan.aiUsage?.validation.status === "unresolved") {
    return "Confirm the AI usage inputs (agent count, working days, token rates) in company context so the AI estimate can be validated.";
  }
  const overages = plan.targetOverages ?? [];
  if (overages.length > 0) {
    return overTargetAction(plan, overages, context);
  }
  if (unansweredNumberQuestions > 0) {
    return `Answer the ${unansweredNumberQuestions === 1 ? "estimate question" : `${unansweredNumberQuestions} estimate questions`} below — the answers update cost and timeline directly.`;
  }
  const awaitingReview =
    analysis.requiresHumanReview &&
    (analysis.reviewStatus === "pending" || analysis.reviewStatus === "info_requested");
  if (awaitingReview) {
    // Same permission the review panel gates itself on: telling a manager
    // to "approve or reject" while the panel below says only a reviewer or
    // admin can do that was the page contradicting itself (evaluator panel
    // P1). A viewer who cannot decide gets the action they CAN take.
    return context.canApprove
      ? "Approve or reject this plan in the review queue."
      : "Send this to a reviewer or admin for approval — your role cannot approve or reject an analysis. The plan is already in the review queue; nothing else is blocking it.";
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
  capacityReviewIsVersionOverride = false,
  canApprove = false,
  itemTitles = {},
}: {
  analysis: AnalysisResponse;
  plan: PublicExecutionPlan;
  /**
   * Review hours per week THIS analysis was evaluated against (the stored
   * policy, which is override-aware), not the workspace's current ceiling.
   */
  capacityReviewHoursPerWeek: number | null;
  /** True when this version's recompute overrode the workspace figure. */
  capacityReviewIsVersionOverride?: boolean;
  /** `can(user, "reviewRecommendations")` — the review panel's own gate. */
  canApprove?: boolean;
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
  const laterPhases = laterPhaseSequence(phases);

  // Who does what.
  const owners =
    phases.length > 0
      ? [...new Set(phases.flatMap((phase) => phase.humanRoles))]
      : plan.resources.filter((r) => r.type !== "ai_agent").map((r) => r.label);

  // One signal, used identically by the bottleneck sentence and the lever —
  // the two contradicted each other when they were derived differently.
  const reviewerBound = isReviewerBound(plan);
  const bottleneck = bottleneckFor(plan, analysis, aiItems > 0);
  const nextAction = nextActionFor({
    plan,
    analysis,
    unansweredNumberQuestions: unansweredNumbers,
    canApprove,
    reviewCapacityPerWeek: capacityReviewHoursPerWeek,
    reviewerBound,
  });

  // Provenance of the item sizes these numbers rest on (evaluator panel P1:
  // a backlog submitted with no hours silently fell back to a default item
  // size, and the hero printed the resulting total as an estimate). Same
  // evidence the "Inputs: needs confirmation" line uses — a label, never a
  // score.
  const effortSources = analysis.evidence?.effortSources ?? null;
  const defaultedItems = effortSources?.defaulted ?? 0;
  const sizedItems = effortSources
    ? effortSources.declared + effortSources.storyPoints + effortSources.defaulted + effortSources.unknown
    : 0;
  const estimatesQuestionOpen = unanswered.some((question) => question.kind === "estimates");

  const rationale = whyThisPlan(analysis, plan);

  // Deferred work, in prose. The scope stat alone let a security-labeled
  // item drop out of the plan without the hero saying so anywhere a reader
  // scanning sentences would see — "not mentioned" then reads as
  // "handled" (evaluator: "what stays human-owned" unanswerable).
  const deferredIds = plan.scopePct < 1 ? (plan.deferredPacketIds ?? []) : [];
  const securityIds = securityLabeledIds(analysis);
  const deferredSecurityIds = deferredIds.filter((id) => securityIds.has(id));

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
        {rationale ? <Sentence label="Why this plan">{rationale}</Sentence> : null}
        {firstPhase ? (
          <Sentence label="Start with">
            {firstPhase.name} — {firstItems}
            {firstPhase.packetIds.length > 3 ? ` and ${firstPhase.packetIds.length - 3} more` : ""}.
          </Sentence>
        ) : null}
        {laterPhases ? <Sentence label="Then">{laterPhases}.</Sentence> : null}
        {owners.length > 0 ? (
          <Sentence label="Owners">{owners.join(", ")}.</Sentence>
        ) : null}
        <Sentence label="AI's role">
          {aiItems > 0
            ? `implementation and tests for ${aiItems} ${aiItems === 1 ? "item" : "items"} — every AI-written change is reviewed by a person.`
            : "none — implementation in this plan is all-human."}
        </Sentence>
        {aiItems > 0 ? (
          <Sentence label="Stays human">
            {rerouted.length > 0 ? (
              <>
                {nameList(rerouted, title)} — company policy keeps security-sensitive work
                human-owned.
                {humanOwnedOther.length > 0
                  ? ` Engineers also own ${nameList(humanOwnedOther, title)} — a poor fit for AI generation.`
                  : ""}
              </>
            ) : humanOwnedOther.length > 0 ? (
              <>
                {nameList(humanOwnedOther, title)} — engineers own work that is a poor fit for
                AI generation.
              </>
            ) : (
              // Silence here read as "the sensitive work is handled by
              // people"; on an all-AI plan it is not.
              <>
                no in-scope item is human-built — every one has an AI share, and people
                direct, review, and sign off on the output.
              </>
            )}
          </Sentence>
        ) : null}
        {deferredIds.length > 0 ? (
          <Sentence label="Not delivered">
            <span className="font-semibold text-gold">
              {nameList(deferredIds, title)}
              {deferredIds.length > 3 ? "" : ` (${deferredIds.length} of ${deferredIds.length + plan.packets.length} items)`}{" "}
              {deferredIds.length === 1 ? "is" : "are"} deferred out of this plan — nobody is
              assigned to {deferredIds.length === 1 ? "it" : "them"} and{" "}
              {deferredIds.length === 1 ? "it is" : "they are"} not in any cost or timeline
              figure above.
            </span>
            {deferredSecurityIds.length > 0 ? (
              <span className="font-semibold text-gold">
                {" "}
                That includes security-labeled work ({nameList(deferredSecurityIds, title)}):
                deferring it means shipping without it, not handling it elsewhere.
              </span>
            ) : null}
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
        {defaultedItems > 0 ? (
          <Sentence label="Estimate basis">
            <span className="font-semibold text-gold">
              provisional — {defaultedItems} of {sizedItems} work{" "}
              {sizedItems === 1 ? "item" : "items"} arrived with no effort estimate and{" "}
              {defaultedItems === 1 ? "was" : "were"} sized at a default, so the cost and
              timeline above are default-derived, not estimated from your numbers.
            </span>{" "}
            {estimatesQuestionOpen ? (
              <>
                <Link
                  href="#planning-questions"
                  className="text-gold underline underline-offset-4"
                >
                  Answer the estimate question
                </Link>{" "}
                to replace the defaults.
              </>
            ) : (
              <>
                <Link href="#edit-inputs" className="text-gold underline underline-offset-4">
                  Change inputs
                </Link>{" "}
                to replace the defaults.
              </>
            )}
          </Sentence>
        ) : null}
        {bottleneck ? <Sentence label="Main bottleneck">{bottleneck}</Sentence> : null}
        <Sentence label="Next action">{nextAction}</Sentence>
      </div>

      <dl className="mt-stack-md grid grid-cols-1 gap-stack-md border-t border-outline-variant/60 pt-stack-sm sm:grid-cols-2 xl:grid-cols-3">
        <Stat label="Cost range">
          {formatUsd(plan.cost.total.optimistic)}–{formatUsd(plan.cost.total.pessimistic)}
          <span className="block font-plan-sans text-body-sm text-on-surface-variant">
            expected {formatUsd(plan.cost.total.expected)}
          </span>
          {defaultedItems > 0 ? (
            <span className="block font-plan-sans text-body-sm font-semibold text-gold">
              Provisional — rests on default item sizes
            </span>
          ) : null}
        </Stat>
        <Stat label="Timeline range">
          {formatWorkingCompact(plan.durationWeeks.optimistic)}–{formatWorkingCompact(plan.durationWeeks.pessimistic)}
          <span className="block font-plan-sans text-body-sm text-on-surface-variant">
            expected {formatWorkingCompact(plan.durationWeeks.expected)}
          </span>
          {defaultedItems > 0 ? (
            <span className="block font-plan-sans text-body-sm font-semibold text-gold">
              Provisional — rests on default item sizes
            </span>
          ) : null}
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
              of {hours(capacityReviewHoursPerWeek)} h/week available
              {capacityReviewIsVersionOverride ? " (this version's override)" : ""}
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
