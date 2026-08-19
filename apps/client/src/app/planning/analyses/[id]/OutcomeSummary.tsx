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
// The one token formatter on this page. Imported rather than re-implemented
// so the header and the AI section cannot round the same figure differently.
import { formatTokenCount } from "./AiOperatingPlan";
import {
  humanOwnedByReason,
  humanOwnershipDetail,
  humanOwnershipPhrase,
} from "./human-ownership";
import { laterPhaseSequence } from "./phase-sequence";
import { securityLabeledIds } from "./security-items";
import { overTargetAction, type LeverRow, type OverTargetAction } from "./target-levers";

/**
 * The recommendation, in plain sentences, split into the three places the
 * page's information order puts them:
 *
 *  - `OutcomeSummary` — the recommended plan, the five other facts a reader
 *    must have before deciding whether to read on, and what happens first.
 *  - `OwnersAndAiResponsibilities` — who owns the work and what AI does,
 *    rendered at the head of the phase timeline (the phases themselves then
 *    repeat it per phase, which is where a reader looks for it).
 *  - `PlanDecision` — total cost against budget, completion against the
 *    deadline, the main bottleneck, and the single next action, each with the
 *    detail the header compresses out: the exact overage, the estimate's
 *    provenance, the quantified levers, the ranges and the staffing.
 *
 * POSITION, NOT VOLUME (this pass). The previous pass cut the page from 2,662
 * to 2,201 visible words and eight sections to six, and a VP evaluator still
 * scored the 30-second read 3/10: of the ten things a reader must get, only
 * four were above the fold at 1440x900, and "what does it cost" was 2,467px
 * down. A costing product whose total is not on the first screen fails its
 * own brief. `DecisionFacts` below is the fix — one dense block, five rows,
 * directly under the recommendation heading.
 *
 * WHAT IT MAY AND MAY NOT DO. It states facts the panels below also state; it
 * never DERIVES one of them a second way. Cost, completion, bottleneck and
 * next action come from the same expressions and the same helpers
 * `PlanDecision` uses (`bottleneckFor`, `nextActionFor`), called with the
 * same inputs — which is why the page cannot contradict itself no matter
 * which of the two a reader trusts. The header compresses by dropping
 * qualifying clauses, never by rounding differently or by inventing a figure
 * that is not already computed.
 */

function eyebrowFor(basis: AnalysisResponse["scenarioSet"]["recommendationBasis"]): string {
  if (basis === "over_targets") return "Closest plan — exceeds a target";
  if (basis === "reduced_scope") return "Recommended plan — reduced scope";
  return "Recommended plan";
}

/** Plain-language delivery approach, derived from the template family. */
function approachFor(plan: PublicExecutionPlan, policyOwnedCount: number): string {
  const { templateId } = parseScenarioId(plan.templateId);
  if (templateId === "engineer_only") return "Engineer-led delivery";
  if (templateId === "balanced_hybrid") {
    return policyOwnedCount > 0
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
 * What the plan ACTUALLY delivers, as a whole-percent share of the
 * submitted backlog's effort.
 *
 * Not `scopePct`: that is the TARGET the plan was generated at, and scope
 * is met by deferring whole items, which almost never lands on the
 * requested percentage. Quoting the request back ("Delivers ~70% of the
 * backlog") while the deferral list adds up to 79% is a claim the same
 * panel disproves two lines below. `deliveredEffortShare` is absent on
 * payloads stored before the engine reported it; those fall back to the
 * target, which is what they were rendered with at the time.
 */
function deliveredPct(plan: PublicExecutionPlan): number {
  return Math.round((plan.deliveredEffortShare ?? plan.scopePct) * 100);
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
  reviewCapacityIsThisAnalysis: boolean;
  deadlineWeeks: number | null;
  budgetUsd: number | null;
}): OverTargetAction {
  const { plan, analysis, unansweredNumberQuestions } = context;
  const plain = (text: string): OverTargetAction => ({ text, levers: [] });
  if (plan.aiUsage?.validation.status === "unresolved") {
    return plain(
      "Confirm the AI usage inputs (agent count, working days, token rates) in company context so the AI estimate can be validated.",
    );
  }
  const overages = plan.targetOverages ?? [];
  if (overages.length > 0) {
    return overTargetAction(plan, overages, {
      reviewCapacityPerWeek: context.reviewCapacityPerWeek,
      reviewCapacityIsThisAnalysis: context.reviewCapacityIsThisAnalysis,
      reviewerBound: context.reviewerBound,
      deliveredPct: deliveredPct(plan),
      deadlineWeeks: context.deadlineWeeks,
      budgetUsd: context.budgetUsd,
    });
  }
  if (unansweredNumberQuestions > 0) {
    return plain(
      `Answer the ${unansweredNumberQuestions === 1 ? "estimate question" : `${unansweredNumberQuestions} estimate questions`} below — the answers update cost and timeline directly.`,
    );
  }
  const awaitingReview =
    analysis.requiresHumanReview &&
    (analysis.reviewStatus === "pending" || analysis.reviewStatus === "info_requested");
  if (awaitingReview) {
    // Same permission the review panel gates itself on: telling a manager
    // to "approve or reject" while the panel below says only a reviewer or
    // admin can do that was the page contradicting itself (evaluator panel
    // P1). A viewer who cannot decide gets the action they CAN take.
    return plain(
      context.canApprove
        ? "Approve or reject this plan in the review queue."
        : "Send this to a reviewer or admin for approval — your role cannot approve or reject an analysis. The plan is already in the review queue; nothing else is blocking it.",
    );
  }
  return plain("None blocking — this plan is ready to hand to the delivery team.");
}

/** One labelled fact inside a lever card. */
function LeverFact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-1.5">
      <dt className="font-plan-sans text-body-sm text-on-surface-variant">{label}:</dt>
      <dd className="font-plan-sans text-body-sm text-on-surface">{children}</dd>
    </div>
  );
}

/**
 * Every lever the hero offers, with the six facts that make it actionable:
 * the value in force, the value proposed, what the plan then costs and when
 * it then finishes, what is left of the deadline, and whether the targets
 * are met.
 *
 * THE DEFECT this exists for: the review-capacity lever said "add review
 * capacity beyond the 3.2 h/week declared" and was scored against the
 * engine's fixed 4x re-run — one sentence, two scenarios. Every row here
 * names the scenario its own numbers come from, so the wording and the
 * arithmetic cannot drift apart again.
 */
function LeverBoard({ levers }: { levers: LeverRow[] }) {
  return (
    <ul className="mt-stack-sm flex flex-col gap-stack-sm">
      {levers.map((lever) => (
        <li
          key={lever.key}
          className="rounded-plan border border-outline-variant/60 p-stack-sm"
        >
          <p className="font-plan-sans text-body-sm font-semibold text-on-surface">
            {lever.title}
          </p>
          <dl className="mt-1 grid grid-cols-1 gap-x-stack-md gap-y-0.5 md:grid-cols-2">
            <LeverFact label="Now">{lever.current}</LeverFact>
            <LeverFact label="Change to">{lever.proposed}</LeverFact>
            <LeverFact label="Then finishes in">{lever.completion}</LeverFact>
            <LeverFact label="Deadline">{lever.deadline}</LeverFact>
            <LeverFact label="Cost">{lever.cost}</LeverFact>
            <LeverFact label="Meets every target">{lever.meets}</LeverFact>
            {lever.evidence ? (
              <div className="md:col-span-2">
                <LeverFact label="Why it binds">{lever.evidence}</LeverFact>
              </div>
            ) : null}
          </dl>
        </li>
      ))}
    </ul>
  );
}

function Sentence({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="font-plan-sans text-body-md text-on-surface">
      <span className="font-semibold">{label}:</span> {children}
    </p>
  );
}

/**
 * The first sentence of an engine-composed action.
 *
 * The over-target action runs to four or five sentences — the levers, what
 * each one leaves behind, the capacity caveat, the accept-the-overage option
 * — and all of it belongs in the panel below. What belongs at the top is the
 * instruction itself, which is always the first sentence.
 *
 * Splits ONLY at a period followed by whitespace and a capital, so the
 * figures these sentences are full of ("3.2 to 3.5 h/week", "×1.20") cannot
 * be mistaken for a sentence end.
 */
function leadSentence(text: string): { lead: string; truncated: boolean } {
  const whole = text.trim();
  const match = whole.match(/^[\s\S]*?[.!?](?=\s+[A-Z“"(]|$)/);
  const lead = match ? match[0].trim() : whole;
  return { lead, truncated: lead.length < whole.length };
}

/** One labelled row of the decision header. */
function DecisionFact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant sm:pt-1">
        {label}
      </dt>
      <dd className="font-plan-sans text-body-md text-on-surface">{children}</dd>
    </>
  );
}

/**
 * THE 30-SECOND DECISION: total cost against budget, completion against the
 * deadline, expected AI consumption with its range, the main bottleneck and
 * the single next action — in one dense block directly under the
 * recommendation, so that every one of them is on the first screen at
 * 1440x900.
 *
 * Deliberately a two-column definition list rather than a row of stat cards.
 * Cards cost roughly 150px of chrome each and would push the last two facts
 * back below the fold, which is the entire defect this exists to fix.
 *
 * Each value is the panel-below's sentence with its qualifying clauses
 * dropped, never a differently-derived figure: the same overage records, the
 * same duration formatter, the same token formatter the AI section uses, and
 * the same `bottleneckFor` / `nextActionFor` calls.
 */
function DecisionFacts({
  analysis,
  plan,
  bottleneck,
  nextActionText,
  aiItems,
}: {
  analysis: AnalysisResponse;
  plan: PublicExecutionPlan;
  bottleneck: string | null;
  nextActionText: string;
  aiItems: number;
}) {
  const budget = analysis.constraints?.budgetUsd ?? null;
  const deadline = analysis.constraints?.deadlineWeeks ?? null;
  const budgetOverage = overageFor(plan, "budget");
  const deadlineOverage = overageFor(plan, "deadline");
  const tokens = plan.aiUsage?.workload.totalTokens ?? null;
  const action = leadSentence(nextActionText);

  return (
    // Wider than the prose below it (max-w-3xl) on purpose: these are
    // scanned, not read, and every line the value column saves is a line
    // closer to the fold for the fact under it.
    <dl className="mt-stack-md grid max-w-4xl grid-cols-1 gap-x-stack-md gap-y-1.5 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <DecisionFact label="Total cost">
        <span className="font-semibold">{formatUsd(plan.cost.total.expected)}</span> expected
        {budget !== null ? (
          budgetOverage ? (
            <span className="font-semibold text-gold">
              {" "}— {formatUsd(budgetOverage.overBy)} over the{" "}
              {formatUsd(budgetOverage.limitValue)} budget.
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
      </DecisionFact>

      <DecisionFact label="Completion">
        <span className="font-semibold">
          about {formatWorkingDuration(plan.durationWeeks.expected)}
        </span>
        {deadline !== null ? (
          deadlineOverage ? (
            <span className="font-semibold text-gold">
              {" "}— {formatWorkingDelta(deadlineOverage.overBy)} past the{" "}
              {deadlineLabel(deadlineOverage.limitValue)}.
            </span>
          ) : (
            ` — within the ${deadlineLabel(deadline)}.`
          )
        ) : (
          " (no deadline submitted)."
        )}
      </DecisionFact>

      {/* Two facts in one row, because both were on the first screen before
          this pass and adding 300px at the top would otherwise have pushed
          "where AI is used" off it: the expected consumption with its range,
          and what AI is actually doing — in the same words the timeline's
          AI's-role line uses below.

          Absence is stated, never filled in: a plan with AI work but no
          estimate on the payload says so rather than printing a zero. */}
      <DecisionFact label="AI usage">
        {aiItems === 0 ? (
          "none — implementation in this plan is all-human."
        ) : (
          <>
            {tokens ? (
              <>
                <span className="font-semibold">
                  {formatTokenCount(tokens.expected)} tokens
                </span>{" "}
                expected ({formatTokenCount(tokens.optimistic)}–
                {formatTokenCount(tokens.pessimistic)}) for{" "}
              </>
            ) : (
              "no token estimate was produced for this plan, which covers "
            )}
            implementation and tests on {aiItems} {aiItems === 1 ? "item" : "items"} — every
            AI-written change is reviewed by a person.
          </>
        )}
      </DecisionFact>

      {bottleneck ? (
        <DecisionFact label="Main bottleneck">{bottleneck}</DecisionFact>
      ) : null}

      {action.lead ? (
        <DecisionFact label="Next action">
          {action.lead}
          {action.truncated ? (
            <>
              {" "}
              <Link
                href="#cost-and-next-action"
                className="text-gold underline underline-offset-4"
              >
                What else this affects
              </Link>
            </>
          ) : null}
        </DecisionFact>
      ) : null}
    </dl>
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

interface OutcomeProps {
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
}

/**
 * WHO OWNS THE WORK AND WHAT AI DOES — rendered at the head of the phase
 * timeline, whose rows then repeat both phase by phase.
 *
 * Bare on purpose: it belongs INSIDE the timeline panel. A panel of its own
 * would be a card for one idea, which is what this pass is removing.
 *
 * What STAYS with people is deliberately not here: it belongs beside the
 * plan's scope, where "not delivered" is stated, and the engine's canonical
 * ownership reason has to sit next to the work it describes.
 */
export function OwnersAndAiResponsibilities({ plan }: { plan: PublicExecutionPlan }) {
  const phases = plan.phases ?? [];
  const aiItems = aiItemCount(plan);
  const owners =
    phases.length > 0
      ? [...new Set(phases.flatMap((phase) => phase.humanRoles))]
      : plan.resources.filter((r) => r.type !== "ai_agent").map((r) => r.label);

  return (
    <div className="mb-stack-sm flex max-w-3xl flex-col gap-1.5">
      {owners.length > 0 ? <Sentence label="Owners">{owners.join(", ")}.</Sentence> : null}
      <Sentence label="AI's role">
        {aiItems > 0
          ? `implementation and tests for ${aiItems} ${aiItems === 1 ? "item" : "items"} — every AI-written change is reviewed by a person.`
          : "none — implementation in this plan is all-human."}
      </Sentence>
    </div>
  );
}

/**
 * TOTAL COST AGAINST BUDGET, COMPLETION AGAINST THE DEADLINE, the main
 * bottleneck and the single next action — the last block of the decision,
 * after the timeline, the phase costs and the AI consumption a reader needs
 * in order to read a total.
 */
export function PlanDecision({
  analysis,
  plan,
  capacityReviewHoursPerWeek,
  capacityReviewIsVersionOverride = false,
  canApprove = false,
  itemTitles = {},
}: OutcomeProps) {
  const budget = analysis.constraints?.budgetUsd ?? null;
  const deadline = analysis.constraints?.deadlineWeeks ?? null;
  const budgetOverage = overageFor(plan, "budget");
  const deadlineOverage = overageFor(plan, "deadline");
  const split = workSplit(plan);
  const reviewLoad = reviewLoadPerWeek(plan);
  const reviewOver =
    capacityReviewHoursPerWeek !== null && reviewLoad > capacityReviewHoursPerWeek;
  const aiItems = aiItemCount(plan);
  const title = (key: string) => itemTitles[key] ?? key;
  const deferredIds = plan.deferredPacketIds ?? [];

  const answeredIds = new Set((analysis.answers ?? []).map((a) => a.questionId));
  const unanswered = (analysis.questions ?? []).filter((q) => !answeredIds.has(q.id));
  const unansweredNumbers = unanswered.filter(
    (q) => q.kind === "estimates" || q.kind === "review_capacity" || q.kind === "dependency",
  ).length;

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
    // A lever may name "4x the declared figure" only when the declared
    // figure is the one the ENGINE scheduled against. A row stored before
    // the engine recorded its capacity context falls back to the workspace
    // ceiling, which need not be that number, so no capacity is named there.
    reviewCapacityIsThisAnalysis: analysis.capacityContext?.reviewCapacityDeclared === true,
    reviewerBound,
    deadlineWeeks: deadline,
    budgetUsd: budget,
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

  return (
    <Panel title="Cost, completion, and next action">
      <div className="flex max-w-3xl flex-col gap-1.5">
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
        <Sentence label="Next action">{nextAction.text}</Sentence>
        {nextAction.levers.length > 0 ? <LeverBoard levers={nextAction.levers} /> : null}
      </div>

      <dl className="mt-stack-md grid grid-cols-1 gap-stack-md border-t border-outline-variant/60 pt-stack-sm sm:grid-cols-2 xl:grid-cols-3">
        <Stat label="Cost range">
          {formatUsd(plan.cost.total.optimistic)}–{formatUsd(plan.cost.total.pessimistic)}
          {defaultedItems > 0 ? (
            <span className="block font-plan-sans text-body-sm font-semibold text-gold">
              Provisional — rests on default item sizes
            </span>
          ) : null}
        </Stat>
        <Stat label="Timeline range">
          {formatWorkingCompact(plan.durationWeeks.optimistic)}–{formatWorkingCompact(plan.durationWeeks.pessimistic)}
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
          {/* Driven by what was actually deferred, and stating the share
              that was actually kept — a plan whose declared target no whole
              item could meet delivers the full backlog and must say so. */}
          {deferredIds.length === 0 ? (
            "Full backlog"
          ) : (
            <span className="font-semibold text-gold">
              Delivers {plan.packets.length} of {plan.packets.length + deferredIds.length} items —
              about {deliveredPct(plan)}% of the backlog by effort. Defers:{" "}
              {deferredIds.map((id) => title(id)).join(", ")}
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

export function OutcomeSummary({
  analysis,
  plan,
  capacityReviewHoursPerWeek,
  canApprove = false,
  itemTitles = {},
}: OutcomeProps) {
  const basis = analysis.scenarioSet.recommendationBasis ?? "within_targets";
  const phases = plan.phases ?? [];
  // What stays human-owned, and WHY — one canonical reason per item, from
  // the engine, printed with the same phrase the plan card and the evidence
  // section print (human-ownership.ts). Deriving it here from
  // `policyReroutedPacketIds` is what made the hero say "a poor fit for AI
  // generation" about items the evidence section called policy-restricted.
  // An all-human plan says so once in the AI's-role line instead.
  const humanOwned = humanOwnedByReason(plan);
  const aiItems = aiItemCount(plan);

  const title = (key: string) => itemTitles[key] ?? key;

  // What happens first / next, from the derived phases.
  const firstPhase = phases[0] ?? null;
  const firstItems = firstPhase
    ? firstPhase.packetIds.slice(0, 3).map((id) => `“${title(id)}”`).join(", ")
    : null;
  const laterPhases = laterPhaseSequence(phases);

  const rationale = whyThisPlan(analysis, plan);

  // Deferred work, in prose. The scope stat alone let a security-labeled
  // item drop out of the plan without the hero saying so anywhere a reader
  // scanning sentences would see — "not mentioned" then reads as
  // "handled" (evaluator: "what stays human-owned" unanswerable).
  const deferredIds = plan.deferredPacketIds ?? [];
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

  // The two decision facts the page derives rather than reads straight off
  // the payload. Called here with the SAME inputs `PlanDecision` calls them
  // with, so the header and the panel below cannot disagree — the header
  // prints the first sentence of the action, the panel the whole of it.
  const answeredIds = new Set((analysis.answers ?? []).map((a) => a.questionId));
  const unanswered = (analysis.questions ?? []).filter((q) => !answeredIds.has(q.id));
  const bottleneck = bottleneckFor(plan, analysis, aiItems > 0);
  const nextAction = nextActionFor({
    plan,
    analysis,
    unansweredNumberQuestions: unanswered.filter(
      (q) => q.kind === "estimates" || q.kind === "review_capacity" || q.kind === "dependency",
    ).length,
    canApprove,
    reviewCapacityPerWeek: capacityReviewHoursPerWeek,
    reviewCapacityIsThisAnalysis: analysis.capacityContext?.reviewCapacityDeclared === true,
    reviewerBound: isReviewerBound(plan),
    deadlineWeeks: analysis.constraints?.deadlineWeeks ?? null,
    budgetUsd: analysis.constraints?.budgetUsd ?? null,
  });

  return (
    <Panel>
      <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
        {eyebrowFor(basis)} — {scenarioDisplayName(plan.id)}
      </p>
      <h2 className="mt-1 font-display text-headline-lg text-on-surface">
        Recommended approach: {approachFor(plan, humanOwned.policy_restricted.length)}
      </h2>
      {basis === "reduced_scope" && bestFullScope ? (
        <p className="mt-1 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
          Full-scope plans miss a target (closest:{" "}
          {scenarioDisplayName(bestFullScope.plan.id)}, {bestFullScope.short})
          — this plan meets every target by deferring work; compare below.
        </p>
      ) : null}

      <DecisionFacts
        analysis={analysis}
        plan={plan}
        bottleneck={bottleneck}
        nextActionText={nextAction.text}
        aiItems={aiItems}
      />

      {/* Everything below this line was already here and keeps its order.
          The five facts above are what moved. */}
      <div className="mt-stack-md flex max-w-3xl flex-col gap-1.5 border-t border-outline-variant/60 pt-stack-sm">
        {rationale ? <Sentence label="Why this plan">{rationale}</Sentence> : null}
        {firstPhase ? (
          <Sentence label="Start with">
            {firstPhase.name} — {firstItems}
            {firstPhase.packetIds.length > 3 ? ` and ${firstPhase.packetIds.length - 3} more` : ""}.
          </Sentence>
        ) : null}
        {laterPhases ? <Sentence label="Then">{laterPhases}.</Sentence> : null}
        {/* What stays with people, in the engine's own canonical reason —
            the same phrase the plan card and the evidence section print
            (human-ownership.ts). Deriving it from `policyReroutedPacketIds`
            is what made this say "a poor fit for AI generation" about items
            the evidence section called policy-restricted. */}
        {aiItems > 0 ? (
          <Sentence label="Stays human">
            {humanOwned.policy_restricted.length > 0 || humanOwned.low_ai_suitability.length > 0 ? (
              <>
                {humanOwned.policy_restricted.length > 0 ? (
                  <>
                    {nameList(humanOwned.policy_restricted, title)} —{" "}
                    {humanOwnershipPhrase("policy_restricted")} (
                    {humanOwnershipDetail("policy_restricted")}).
                  </>
                ) : null}
                {humanOwned.low_ai_suitability.length > 0 ? (
                  <>
                    {humanOwned.policy_restricted.length > 0 ? " Engineers also own " : ""}
                    {nameList(humanOwned.low_ai_suitability, title)} —{" "}
                    {humanOwnershipPhrase("low_ai_suitability")}.
                  </>
                ) : null}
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
      </div>
    </Panel>
  );
}
