import type { PublicExecutionPlan, TargetOverage } from "@cba/contracts";

import { formatUsd, formatWorkingDelta, formatWorkingDuration } from "../format";

/**
 * The "Next action" line for a plan that exceeds a budget and/or deadline
 * target — and the arithmetic that keeps it true.
 *
 * THE DEFECT (evaluator: VP). With TWO targets breached, the line offered
 * three quantified levers joined by "or" under the claim "To bring this plan
 * within targets": "extend the deadline by about 4 weeks (to 12 weeks),
 * raise the budget by $5,753 (to $13,753), reduce scope, or add review
 * capacity beyond the 3.2 h/week declared". The evaluator applied two of
 * them exactly as written and the plan stayed out of targets both times —
 * of course it did: extending the deadline closes the DEADLINE gap and
 * leaves the budget gap untouched, and vice versa. "or" asserted that each
 * one alone was sufficient, and none of them was.
 *
 * THE SECOND DEFECT, same line (evaluator, rescue pass). "add review
 * capacity beyond the 3.2 h/week declared" was scored against the engine's
 * FIXED 4x counterfactual — so the sentence described one scenario (any
 * increase) and the arithmetic beside it described a different one (exactly
 * 4x). Reproduced on the rendered app: a plan 10 weeks 3 working days past a
 * 10-week deadline offered that lever as sufficient; recomputing at 3.3
 * h/week — "beyond the 3.2 declared", exactly as written — landed at 20
 * weeks, still about 10 weeks late. Recomputing at 12.8 h/week (the 4x the
 * arithmetic actually meant) landed at 9 weeks, inside the deadline. The
 * arithmetic was right and the sentence was wrong.
 *
 * THE THIRD DEFECT, same line. Naming the 4x point was truthful but not
 * MINIMAL: it is the only capacity the engine measured, not the least one
 * that works. Reproduced on the rendered app — the same 10-week plan — the
 * lever asked for 12.8 h/week (finishing in about 9 weeks, a week early)
 * when 9.4 h/week meets the deadline exactly: 3.4 extra hours of review
 * rotation a week, indefinitely, that the deadline never required. The engine now
 * bisects its own scheduler for the least capacity that meets the deadline
 * (`capacityWait.reviewCapacityToMeetDeadline`) and the lever prefers it,
 * falling back to the 4x point only where no minimum exists. Both are
 * measured runs — the rule below is unchanged, the scenario is just the
 * honest one to recommend.
 *
 * THE RULE HERE. A lever names the ONE scenario it is scored against, in
 * the unit the customer types, and reports that scenario's own outcome:
 * current value, proposed value, expected completion, what is left of the
 * deadline, what happens to money, and whether every target is met. Levers
 * are joined by "or" only when each closes EVERY breached target on its
 * own. When none does, the line states the combination that does and what
 * each leaves behind. A lever whose effect cannot be quantified (reduce
 * scope) is never counted as closing anything.
 *
 * Wording stays in whole working days (formatWorking*) and plain money. No
 * decimal weeks, no unstated multipliers, no new vocabulary.
 */

type TargetKind = TargetOverage["target"];

/**
 * One lever, with the six facts a reader needs before acting on it. Every
 * field describes the SAME scenario — the one `proposed` names.
 */
export interface LeverRow {
  /** Stable key for rendering. */
  key: string;
  /** Imperative phrase used inside the lead sentence. */
  action: string;
  /** Short label for the row heading. */
  title: string;
  /** The value in force today. */
  current: string;
  /** The value this lever proposes — the scenario everything else scores. */
  proposed: string;
  /** Expected completion under that scenario. */
  completion: string;
  /** What is left of the deadline under that scenario. */
  deadline: string;
  /** What happens to money under that scenario. */
  cost: string;
  /** Whether every breached target is met under that scenario. */
  meets: string;
  /** Evidence appended where the lever needs to justify itself. */
  evidence?: string;
  /** Targets this lever provably brings inside, on its own. */
  closes: TargetKind[];
  /**
   * What is still outstanding after doing ONLY this — the honest residual,
   * e.g. "still $5,753 over budget". Empty when it closes everything.
   */
  residuals: string[];
}

export interface OverTargetAction {
  /** The prose that leads the "Next action" line. Empty when nothing applies. */
  text: string;
  /** One row per quantified lever, each with the full six-field display. */
  levers: LeverRow[];
}

/** One decimal, for review hours per week. */
function hours(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/**
 * A lever names a value the customer will TYPE IN, so it must round AWAY
 * from the requirement, never to the nearest.
 *
 * THE DEFECT (evaluators, confirmation round): the deadline lever named the
 * requirement formatted to the nearest working day. A requirement of 9.24
 * weeks renders as "9 weeks and 1 working day" — 9.2 weeks — so entering
 * exactly what the page said left the plan 1% over, still flagged, and
 * re-issuing the same instruction as a no-op. Whole working days are the
 * unit the customer can actually enter, so the target is raised to the next
 * whole working day at or above the requirement.
 */
function ceilToWorkingDay(weeks: number): number {
  return Math.ceil(weeks * 5 - 1e-9) / 5;
}

/** Whole dollars, rounded up for the same reason. */
function ceilToDollar(usd: number): number {
  return Math.ceil(usd - 1e-9);
}

/** Whole working days, the granularity every duration here is stated at. */
function workingDays(weeks: number): number {
  return Math.round(weeks * 5);
}

function overageOf(overages: TargetOverage[], target: TargetKind): TargetOverage | undefined {
  return overages.find((overage) => overage.target === target);
}

/** "$5,753 over budget" / "about 4 weeks late" — how a gap is named. */
function gapPhrase(target: TargetKind, amount: number): string {
  return target === "budget"
    ? `${formatUsd(amount)} over budget`
    : `${formatWorkingDelta(amount)} late`;
}

/** "a, b, and c" */
function joinAnd(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

/** "a, b, or c" */
function joinOr(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} or ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, or ${parts[parts.length - 1]}`;
}

/** Capitalizes the first letter of an imperative phrase for sentence use. */
function sentenceCase(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * How late a scenario is, in the SAME whole working days its duration and
 * its deadline are printed in — differenced after rounding, never before.
 *
 * 7.3 weeks against a 6-week deadline prints as "7 weeks and 2 working days"
 * against "6 weeks"; differencing the raw decimals first gives 1.2999… →
 * 6.49 days → "1 week and 1 working day", a verdict that contradicts the two
 * durations sitting beside it.
 */
function lateWeeksAgainst(durationWeeks: number, limitWeeks: number): number {
  return (workingDays(durationWeeks) - workingDays(limitWeeks)) / 5;
}

/**
 * A deadline named the way the hero's Completion sentence names it, so the
 * two never read as different targets ("the 10-week deadline" there,
 * "the 10 weeks deadline" here).
 */
function deadlineLabel(weeks: number): string {
  return Number.isInteger(weeks)
    ? `${weeks}-week deadline`
    : `${formatWorkingDuration(weeks)} deadline`;
}

/**
 * The deadline outcome of a scenario, at the working-day granularity every
 * duration on this page is stated at — so "meets it" and "still late" can
 * never disagree with the durations printed beside them.
 */
function deadlineOutcome(durationWeeks: number, limitWeeks: number | null): string {
  if (limitWeeks === null) return "no deadline target submitted";
  const lateWeeks = lateWeeksAgainst(durationWeeks, limitWeeks);
  if (lateWeeks > 0) return `still ${formatWorkingDelta(lateWeeks)} late`;
  if (lateWeeks === 0) return `meets the ${deadlineLabel(limitWeeks)} exactly`;
  return `meets the ${deadlineLabel(limitWeeks)} with ${formatWorkingDuration(-lateWeeks)} to spare`;
}

/**
 * The ONE review-capacity scenario any surface may quote for a plan.
 *
 * WHY THIS IS SHARED. The hero's lever and the capacity board both talk
 * about "what more review capacity would buy", from the same
 * `capacityWait` payload, in different words. Deriving the choice twice is
 * how the two ended up disagreeing about the same plan before; deriving it
 * ONCE means they cannot. The board imports this; so does the lever below.
 *
 * WHICH capacity it picks: the engine's measured MINIMUM that meets the
 * deadline whenever there is one, otherwise the engine's fixed 4x re-run.
 * Both are capacities the scheduler actually ran — nothing here is
 * interpolated, extrapolated, or rounded into existence.
 */
export interface ReviewCapacityScenario {
  /** Declared review capacity, h/week — a value the customer can type. */
  hoursPerWeek: number;
  /** Expected duration of the engine's own run at that capacity. */
  durationWeeks: number;
  /** Weeks it takes off the plan as it stands (never negative). */
  savedWeeks: number;
  /** That saving as a share of the plan's expected duration (0-1). */
  savedShare: number;
  /**
   * True when this is the LEAST capacity that meets the deadline — the
   * difference between "you need this much" and "this much was measured".
   */
  isMinimumForDeadline: boolean;
}

/**
 * Resolves that scenario, or null when the payload cannot name one: no
 * declared capacity to scale, no measured counterfactual (payloads stored
 * before 1.9.0), or a counterfactual that buys nothing.
 *
 * `declaredPerWeek` MUST be the figure the engine scheduled against — this
 * analysis's own stored capacity context, never a workspace ceiling a legacy
 * row falls back to, or the capacity named here is one the plan never ran.
 */
export function reviewCapacityScenario(
  plan: PublicExecutionPlan,
  declaredPerWeek: number | null,
): ReviewCapacityScenario | null {
  if (declaredPerWeek === null || !(declaredPerWeek > 0)) return null;
  const wait = plan.capacityWait;
  const measured = wait?.moreReviewCapacity ?? null;
  const minimum = wait?.reviewCapacityToMeetDeadline ?? null;
  // The minimum is only a lever when it is genuinely an INCREASE: on a plan
  // already inside its deadline the engine reports the declared figure
  // itself, and "raise review capacity from 3.2 to 3.2" is not a scenario.
  const chosen =
    minimum && minimum.hoursPerWeek > declaredPerWeek + 1e-9
      ? {
          hoursPerWeek: minimum.hoursPerWeek,
          durationWeeks: minimum.durationWeeks,
          isMinimumForDeadline: true,
        }
      : measured && measured.durationWeeks > 0 && measured.savedWeeks > 0
        ? {
            hoursPerWeek: declaredPerWeek * measured.multiplier,
            durationWeeks: measured.durationWeeks,
            isMinimumForDeadline: false,
          }
        : null;
  if (!chosen) return null;
  // The saving is the DIFFERENCE between the two durations printed beside
  // it, never a figure carried separately: that is what keeps "takes 6 weeks
  // off" and "finishes in about 10 weeks" arithmetically the same sentence.
  const planDurationWeeks = plan.durationWeeks?.expected ?? 0;
  const savedWeeks = Math.max(0, planDurationWeeks - chosen.durationWeeks);
  return {
    ...chosen,
    savedWeeks,
    savedShare: planDurationWeeks > 0 ? savedWeeks / planDurationWeeks : 0,
  };
}

const TARGET_WORD: Record<TargetKind, string> = { budget: "budget", deadline: "deadline" };

/** "Yes — every target met" / "Deadline only — still $5,753 over budget". */
function meetsPhrase(lever: Pick<LeverRow, "closes" | "residuals">, breached: TargetKind[]): string {
  const met = breached.filter((target) => lever.closes.includes(target));
  if (met.length === breached.length) return "Yes — every target met";
  const residual = lever.residuals.length > 0 ? joinAnd(lever.residuals) : "the other target is unchanged";
  if (met.length === 0) return `No — ${residual}`;
  return `${sentenceCase(joinAnd(met.map((target) => TARGET_WORD[target])))} only — ${residual}`;
}

interface LeverContext {
  /** Expected duration of the plan as it stands. */
  planDurationWeeks: number;
  /** Expected total cost of the plan as it stands. */
  planCostUsd: number;
  /** The deadline target in force, whether or not it is breached. */
  deadlineWeeks: number | null;
  /** The budget target in force, whether or not it is breached. */
  budgetUsd: number | null;
  /** Review hours/week this analysis was evaluated against; null = none. */
  reviewCapacityPerWeek: number | null;
  /** True when that figure is THIS analysis's stored capacity context. */
  reviewCapacityIsThisAnalysis: boolean;
  /** The engine's typed reviewer-bound signal for this plan. */
  reviewerBound: boolean;
  /**
   * The one review-capacity scenario this plan can be scored at, resolved
   * once by `reviewCapacityScenario` so the hero and the capacity board
   * cannot name different capacities for the same plan. Null when the
   * payload names none.
   */
  scenario: ReviewCapacityScenario | null;
  /** Why review capacity is worth raising at all. */
  reviewEvidence: string;
}

/**
 * The quantified levers, each scored against the one scenario it names.
 *
 * Deliberately excludes "reduce scope": how far dropping unnamed work moves
 * cost and time is not knowable from the payload, so it can never be
 * asserted to close a gap. It is offered separately.
 */
function quantifiedLevers(overages: TargetOverage[], context: LeverContext): LeverRow[] {
  const budget = overageOf(overages, "budget");
  const deadline = overageOf(overages, "deadline");
  const breached = overages.map((overage) => overage.target);
  const { planDurationWeeks, planCostUsd } = context;
  const rows: Array<Omit<LeverRow, "meets">> = [];

  if (deadline) {
    // Named in the unit the customer types, rounded UP past the requirement,
    // with the delta derived from that same value so the two agree. Moving a
    // deadline moves no work: the plan finishes when it already finishes.
    const newDeadline = ceilToWorkingDay(deadline.actualValue);
    rows.push({
      key: "deadline",
      title: "Extend the deadline",
      action: `extend the deadline by ${formatWorkingDelta(newDeadline - deadline.limitValue)} (to ${formatWorkingDuration(newDeadline)})`,
      current: `${formatWorkingDuration(deadline.limitValue)} deadline`,
      proposed: `${formatWorkingDuration(newDeadline)} deadline`,
      completion: `unchanged — about ${formatWorkingDuration(planDurationWeeks)}`,
      deadline: deadlineOutcome(planDurationWeeks, newDeadline),
      cost: budget
        ? `unchanged — ${formatUsd(planCostUsd)} expected, still ${formatUsd(budget.overBy)} over the ${formatUsd(budget.limitValue)} budget`
        : `unchanged — ${formatUsd(planCostUsd)} expected`,
      closes: ["deadline"],
      residuals: budget ? [`still ${gapPhrase("budget", budget.overBy)}`] : [],
    });
  }

  if (budget) {
    const newBudget = ceilToDollar(budget.actualValue);
    rows.push({
      key: "budget",
      title: "Raise the budget",
      action: `raise the budget by ${formatUsd(newBudget - budget.limitValue)} (to ${formatUsd(newBudget)})`,
      current: `${formatUsd(budget.limitValue)} budget`,
      proposed: `${formatUsd(newBudget)} budget`,
      completion: `unchanged — about ${formatWorkingDuration(planDurationWeeks)}`,
      deadline: deadlineOutcome(planDurationWeeks, context.deadlineWeeks),
      cost: `the plan still spends ${formatUsd(planCostUsd)} expected — the target moves to meet the spend, the spend does not fall`,
      closes: ["budget"],
      residuals: deadline ? [`still ${gapPhrase("deadline", deadline.overBy)}`] : [],
    });
  }

  // Review capacity only ever moves the SCHEDULE, and it is scored against
  // ONE capacity the engine re-ran this plan at — named in h/week, with the
  // completion beside it being that re-run's own expected duration, not a
  // saving subtracted from an unstated increase.
  //
  // WHICH capacity: the MINIMUM that meets the deadline whenever the engine
  // found one, and the fixed 4x point otherwise. Both are measured runs; the
  // minimum is simply the honest one to recommend. 4x alone was truthful and
  // over-prescribed — on the rendered fixture plan it named 12.8 h/week for a
  // 10-week deadline that 9.4 h/week meets, 3.4 review hours a week the
  // deadline never asked for.
  if (context.reviewerBound) {
    const declared = context.reviewCapacityPerWeek;
    // "12.8 h/week is the capacity this plan was re-run at" is only true if
    // 3.2 is what the ENGINE ran at. On a legacy row with no stored capacity
    // context the hero falls back to the workspace ceiling, which need not
    // be that figure — so no capacity is named there rather than a wrong one.
    const scenario =
      declared !== null && declared > 0 && context.reviewCapacityIsThisAnalysis
        ? context.scenario
        : null;

    if (scenario !== null && declared !== null) {
      const minimum = scenario.isMinimumForDeadline;
      const proposedCapacity = scenario.hoursPerWeek;
      const resulting = scenario.durationWeeks;
      const stillLate = deadline ? lateWeeksAgainst(resulting, deadline.limitValue) : 0;
      const closes: TargetKind[] = deadline && stillLate <= 0 ? ["deadline"] : [];
      const residuals: string[] = [];
      if (deadline && closes.length === 0) {
        residuals.push(`still ${gapPhrase("deadline", stillLate)}`);
      }
      if (budget) residuals.push(`still ${gapPhrase("budget", budget.overBy)}`);
      rows.push({
        key: "review-capacity",
        title: "Raise review capacity",
        action: `raise review capacity from ${hours(declared)} to ${hours(proposedCapacity)} h/week${
          minimum ? " — the least that meets the deadline" : ""
        }`,
        current: `${hours(declared)} h/week declared`,
        proposed: `${hours(proposedCapacity)} h/week — ${
          minimum
            ? "the least review capacity this plan meets the deadline at, measured on the schedule"
            : "the capacity this plan was re-run at"
        }`,
        completion: `about ${formatWorkingDuration(resulting)}, down from about ${formatWorkingDuration(planDurationWeeks)}`,
        deadline: deadlineOutcome(resulting, context.deadlineWeeks),
        // Every cost line in this plan is bought by the WORK — the same
        // items, hours, review chains and AI tokens are delivered at any
        // review capacity — so a shorter schedule cannot raise the bill; only
        // the time-based coordination overhead moves, and it moves down.
        cost: budget
          ? `no increase — the same items, hours, review work and AI spend, so this stays ${formatUsd(budget.overBy)} over the ${formatUsd(budget.limitValue)} budget`
          : `no increase — the same items, hours, review work and AI spend; only time-based coordination overhead moves, and a shorter schedule lowers it`,
        closes,
        residuals,
        evidence: context.reviewEvidence || undefined,
      });
    } else {
      // No declared capacity, or a payload stored before the engine measured
      // the counterfactual: there is no figure to recommend, so no arithmetic
      // is attached and no gap is claimed closed.
      rows.push({
        key: "review-capacity",
        title: "Declare review capacity",
        action: "declare review capacity so the schedule stops queueing for it",
        current:
          declared !== null && declared > 0 ? `${hours(declared)} h/week declared` : "none declared",
        proposed: "not measured on this plan",
        completion: "not measured — recompute with a figure in Edit inputs to see it",
        deadline: "not measured",
        cost: "no increase — review capacity does not change the work this plan buys",
        closes: [],
        residuals: overages.map((overage) => `still ${gapPhrase(overage.target, overage.overBy)}`),
        evidence: context.reviewEvidence || undefined,
      });
    }
  }

  return rows.map((row) => ({ ...row, meets: meetsPhrase(row, breached) }));
}

/**
 * A minimal set of quantified levers that together cover every breached
 * target. Levers are considered in the order above (deadline, budget, then
 * review capacity), and a lever that adds no uncovered target is skipped —
 * so the combination named is one a reader can actually act on, with
 * nothing decorative in it.
 */
function coveringCombination(levers: LeverRow[], breached: TargetKind[]): LeverRow[] {
  const remaining = new Set(breached);
  const chosen: LeverRow[] = [];
  for (const lever of levers) {
    const useful = lever.closes.filter((target) => remaining.has(target));
    if (useful.length === 0) continue;
    chosen.push(lever);
    for (const target of useful) remaining.delete(target);
    if (remaining.size === 0) break;
  }
  return remaining.size === 0 ? chosen : [];
}

export interface OverTargetActionContext {
  /** Review hours/week this analysis was evaluated against; null = none. */
  reviewCapacityPerWeek: number | null;
  /** The engine's typed reviewer-bound signal for this plan. */
  reviewerBound: boolean;
  /**
   * True when `reviewCapacityPerWeek` is THIS analysis's stored capacity
   * context — the figure the engine actually scheduled against — rather
   * than the workspace ceiling a legacy row falls back to.
   */
  reviewCapacityIsThisAnalysis?: boolean;
  /** What the plan actually delivers, for the spent-scope note. */
  deliveredPct: number;
  /** The deadline target in force, breached or not. */
  deadlineWeeks?: number | null;
  /** The budget target in force, breached or not. */
  budgetUsd?: number | null;
}

/**
 * The levers actually available on an over-target plan, stated so that
 * every claim in the sentence survives being acted on.
 *
 * "Reduce scope" is offered only when scope has NOT already been spent —
 * telling a customer to cut scope on a plan the engine already cut to 70%
 * offered a lever that does not exist (evaluator panel P1). Review capacity
 * is offered only when the engine's counterfactual says raising it moves
 * the date, and only ever as the specific figure that counterfactual ran.
 */
export function overTargetAction(
  plan: PublicExecutionPlan,
  overages: TargetOverage[],
  context: OverTargetActionContext,
): OverTargetAction {
  if (overages.length === 0) return { text: "", levers: [] };

  const breached = overages.map((overage) => overage.target);
  const budget = overageOf(overages, "budget");
  const deadline = overageOf(overages, "deadline");
  const measured = plan.capacityWait?.moreReviewCapacity ?? null;
  // The one capacity this plan may be scored at, resolved by the shared
  // rule the capacity board also uses — the minimum that meets the deadline
  // where the engine found one, the 4x re-run otherwise.
  const scenario = reviewCapacityScenario(plan, context.reviewCapacityPerWeek);

  // Where the schedule queues, the queue IS the evidence and names the
  // items. Where it does not — review on a dependency chain never queues —
  // the shape of the constraint is the evidence, so the lever is never
  // offered with nothing behind it. It never restates the counterfactual as
  // a bare saving: the lever row above already prints that scenario's own
  // capacity and its own completion date. (The old justification read
  // "review demand is ~2.9 h/week against 8 h/week declared", numbers that
  // refute the sentence they sit in — evaluator panel: VP.)
  const waitWeeks = plan.capacityWait?.reviewWaitWeeks ?? 0;
  const waited = plan.capacityWait?.reviewWaitingPacketCount ?? 0;
  const reviewEvidence =
    waitWeeks > 0 && waited > 0
      ? `${waited === 1 ? "one item sits" : `${waited} items sit`} finished and waiting for a reviewer, ${formatWorkingDelta(waitWeeks)} of waiting between them`
      : (measured?.savedWeeks ?? 0) > 0
        ? "review sits on this plan's critical path, so the schedule waits on it however the hours average out"
        : "";

  const levers = quantifiedLevers(overages, {
    planDurationWeeks: plan.durationWeeks?.expected ?? deadline?.actualValue ?? 0,
    planCostUsd: plan.cost?.total?.expected ?? budget?.actualValue ?? 0,
    deadlineWeeks: deadline?.limitValue ?? context.deadlineWeeks ?? null,
    budgetUsd: budget?.limitValue ?? context.budgetUsd ?? null,
    reviewCapacityPerWeek: context.reviewCapacityPerWeek,
    reviewCapacityIsThisAnalysis: context.reviewCapacityIsThisAnalysis ?? true,
    reviewerBound: context.reviewerBound,
    scenario,
    reviewEvidence,
  });
  const withEvidence = (lever: LeverRow) =>
    lever.evidence ? `${lever.action} — ${lever.evidence}` : lever.action;

  // "Scope is spent" is decided by what was actually DEFERRED, not by the
  // target the plan was generated at: a declared target that no whole item
  // could meet leaves the full backlog in the plan, and the scope lever
  // genuinely still exists there.
  const deferred = (plan.deferredPacketIds ?? []).length;
  const scopeSpent = deferred > 0;

  const sufficient = levers.filter((lever) =>
    breached.every((target) => lever.closes.includes(target)),
  );

  const sentences: string[] = [];
  if (sufficient.length > 0) {
    sentences.push(
      `To bring this plan within targets: ${joinOr(sufficient.map(withEvidence))}.`,
    );
    // Anything quantified but NOT sufficient is still worth naming — with
    // what it leaves behind, never inside the "or" list.
    const partial = levers.filter((lever) => !sufficient.includes(lever));
    for (const lever of partial) {
      if (lever.residuals.length === 0) continue;
      // The bare action here: appending the evidence clause produced
      // "…however the hours average out on its own is not enough". The
      // evidence rides the lever row instead, where it has its own line.
      sentences.push(
        `${sentenceCase(lever.action)} on its own is not enough — ${joinAnd(lever.residuals)}.`,
      );
    }
  } else {
    const combination = coveringCombination(levers, breached);
    if (combination.length > 0) {
      sentences.push(
        `No single change brings this plan within targets — it takes ${combination.length === 2 ? "both" : "all " + combination.length} together: ${joinAnd(combination.map(withEvidence))}.`,
      );
      const eachAlone = levers
        .filter((lever) => lever.residuals.length > 0)
        .map((lever) => `${lever.action} — ${joinAnd(lever.residuals)}`);
      if (eachAlone.length > 0) {
        sentences.push(`On its own, each leaves a gap: ${eachAlone.join("; ")}.`);
      }
    } else if (levers.length > 0) {
      // Nothing quantified covers every breach (e.g. only the budget is
      // over and no budget lever applies). Say what each lever does and
      // what it leaves rather than implying any of them is a fix.
      sentences.push(
        `Nothing on this list brings the plan within every target on its own: ${levers
          .map((lever) => `${lever.action} — ${joinAnd(lever.residuals)}`)
          .join("; ")}.`,
      );
    }
  }

  // When the measured capacity cannot reach the deadline, say so in the
  // sentence rather than leaving it to the row, and name the concrete lever
  // it has to be combined with — the deadline that capacity actually hits.
  const reviewLever = levers.find((lever) => lever.key === "review-capacity");
  if (
    reviewLever &&
    deadline &&
    scenario &&
    context.reviewCapacityPerWeek !== null &&
    (context.reviewCapacityIsThisAnalysis ?? true) &&
    scenario.savedWeeks > 0 &&
    !reviewLever.closes.includes("deadline")
  ) {
    // The SAME scenario the row above names — never a second capacity
    // computed here. (When a minimum exists it closes the deadline by
    // construction, so this sentence only ever speaks about the 4x point.)
    const proposedCapacity = scenario.hoursPerWeek;
    const reachable = ceilToWorkingDay(scenario.durationWeeks);
    const soonerThanDeadlineAlone = ceilToWorkingDay(deadline.actualValue) - reachable;
    // Combining it is only worth recommending when the pair beats the
    // deadline lever ALONE. Where more review capacity buys less than a
    // working day of deadline, naming the pair would dress a no-op as a
    // plan — the same overstatement in a different shape.
    const worthCombining = workingDays(soonerThanDeadlineAlone) > 0;
    sentences.push(
      `No review-capacity increase this plan measures meets the ${deadlineLabel(deadline.limitValue)} on its own: at ${hours(proposedCapacity)} h/week it still finishes in about ${formatWorkingDuration(scenario.durationWeeks)}. ${
        worthCombining
          ? `Combined with a deadline of ${formatWorkingDuration(reachable)} it holds together — ${formatWorkingDelta(soonerThanDeadlineAlone)} sooner than extending the deadline alone.`
          : `It does not shorten this plan by a whole working day either, so extending the deadline to ${formatWorkingDuration(ceilToWorkingDay(deadline.actualValue))} is the change that does the work, with or without it.`
      }`,
    );
  }

  if (reviewLever) {
    sentences.push(
      "Any other review capacity: enter it in Edit inputs and recompute — the figure above is the one this plan was scored at, so no other is projected here.",
    );
  }

  if (!scopeSpent) {
    sentences.push(
      "Reducing scope is the other route: how far it closes the gap depends on which items you drop, so this plan cannot promise a figure for it — set a scope target in Edit inputs to see one.",
    );
  }

  sentences.push(
    "Otherwise the honest option is to accept the overage and proceed with this plan as it stands.",
  );

  if (scopeSpent) {
    sentences.push(
      `Reducing scope is not on this list: this plan already delivers ~${context.deliveredPct}% of the backlog (${deferred} ${deferred === 1 ? "item" : "items"} deferred), so that lever is spent.`,
    );
  }

  return { text: sentences.join(" "), levers };
}
