import type { PublicExecutionPlan } from "@cba/contracts";

import { nameItemRefs } from "./item-names";
import { isCapacityWaitWarning } from "./scenario-notices";

type PolicyRejection = PublicExecutionPlan["rejectionReasons"][number];

/**
 * Translation layer between the engine's structured rejection reasons
 * (`PolicyRejectionSchema` in packages/contracts/src/plan.ts) and
 * manager-facing language.
 *
 * The engine reports `{ code, message, bindingConstraint }` and embeds its
 * numbers inside `message`, so the value parsers below read those strings.
 * Every parser degrades to the raw engine message rather than guessing, and
 * none of this changes whether a plan is viable - it only changes how an
 * already-made decision is explained.
 */

export type ConstraintCategory = "outside_target" | "capacity" | "policy";

export type PlanConstraint = {
  /** Stable key for React lists and deduplication. */
  key: string;
  category: ConstraintCategory;
  /**
   * False for conditions derived from warnings rather than rejection reasons.
   * Those describe the plan but are not why it was not accepted, so they are
   * excluded from the card status and the constraint count.
   */
  fromRejection: boolean;
  title: string;
  detail: string;
  /** Corrective directions, only where the product can actually support them. */
  guidance: string[];
  /** Route that helps with this constraint, if one genuinely does. */
  guidanceHref?: { href: string; label: string };
  /** Raw engine values, surfaced only inside "Technical details". */
  technical: { code: string; message: string; bindingConstraint: string };
  /**
   * Same-code constraints beyond the first three collapse into this count
   * on the last kept entry (evaluator panel: one card listed the identical
   * policy constraint ten times).
   */
  moreCount?: number;
};

export type PlanAdjustmentStatus =
  | "Outside target"
  | "Capacity constrained"
  | "Blocked by policy"
  | "Needs adjustment";

const CATEGORY_BY_CODE: Record<PolicyRejection["code"], ConstraintCategory> = {
  DEADLINE_EXCEEDED: "outside_target",
  BUDGET_EXCEEDED: "outside_target",
  TOO_MANY_INTERNS: "capacity",
  MENTOR_CAPACITY_EXCEEDED: "capacity",
  REVIEWER_CAPACITY_EXCEEDED: "capacity",
  AI_TOOLING_UNAVAILABLE: "policy",
  AI_ON_SECURITY_SENSITIVE: "policy",
  INTERN_ON_HIGH_BLAST_RADIUS: "policy",
  INTERN_ON_SECURITY_SENSITIVE: "policy",
  PROHIBITED_DATA: "policy",
};

const CAPACITY_ROUTE = { href: "/planning/capacity", label: "Open capacity board" };
const CONTEXT_ROUTE = { href: "/planning/context", label: "Open company context" };

function round(value: number, places = 2): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function weeks(value: number): string {
  return `${round(value)} ${round(value) === 1 ? "week" : "weeks"}`;
}

function usd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

type Presentation = Pick<PlanConstraint, "title" | "detail" | "guidance" | "guidanceHref">;

function presentDeadline(message: string): Presentation {
  const match = message.match(/([\d.]+)\s*weeks?\s+exceeds the\s+([\d.]+)-week/i);
  const detail = match
    ? `Expected duration is ${weeks(Number(match[1]))}, which is ${weeks(
        Number(match[1]) - Number(match[2]),
      )} beyond the current ${round(Number(match[2]))}-week target.`
    : message;

  return {
    title: "Deadline exceeds target",
    detail,
    guidance: [
      "Extend the delivery target or reduce scope, then recompute with overrides.",
      "Compare a faster staffing option among the scenario routes above.",
    ],
  };
}

function presentBudget(message: string): Presentation {
  const match = message.match(/\$([\d.]+)\s+exceeds the\s+\$([\d.]+)\s+budget/i);
  const detail = match
    ? `Expected cost is ${usd(Number(match[1]))}, which is ${usd(
        Number(match[1]) - Number(match[2]),
      )} above the current ${usd(Number(match[2]))} budget.`
    : message;

  return {
    title: "Cost exceeds budget",
    detail,
    guidance: [
      "Raise the budget or reduce scope, then recompute with overrides.",
      "Compare a lower-cost staffing option among the scenario routes above.",
    ],
  };
}

function presentInterns(message: string): Presentation {
  const match = message.match(/staffs\s+(\d+)\s+intern/i);
  const supported = message.match(/at most\s+(\d+)/i);
  const detail =
    match && supported
      ? `This plan requires ${match[1]} ${Number(match[1]) === 1 ? "intern" : "interns"}, but the current team can support at most ${supported[1]}.`
      : message;

  return {
    title: "Intern capacity exceeded",
    detail,
    guidance: [
      "Reduce the number of interns, or use employees and contractors for some of the work.",
      "Add mentoring availability in company context if more supervision is possible.",
    ],
    guidanceHref: CAPACITY_ROUTE,
  };
}

function presentMentorCapacity(message: string): Presentation {
  const match = message.match(/needs\s+([\d.]+)\s+mentor h\/wk but only\s+([\d.]+)/i);
  let detail = message;

  if (match) {
    const required = Number(match[1]);
    const available = Number(match[2]);
    detail =
      `This plan requires ${round(required)} mentor hours per week, but only ${round(available)} hours are available. ` +
      `${round(required - available)} additional mentor hours per week would be required.`;
  }

  return {
    title: "Mentor capacity exceeded",
    detail,
    guidance: [
      "Reduce the intern workload this plan depends on.",
      "Add mentoring availability, or choose a staffing option requiring less supervision.",
    ],
    guidanceHref: CAPACITY_ROUTE,
  };
}

/**
 * Reached only when the team declares NO review hours at all. A plan that
 * simply needs more review time than the team has is no longer blocked: the
 * schedule stretches to fit the review budget and the delay shows up in the
 * duration, so the old "exceeded / N additional hours required" framing no
 * longer describes any state the engine produces.
 */
function presentReviewerCapacity(message: string): Presentation {
  return {
    title: "No review capacity declared",
    detail: message,
    guidance: [
      "Declare weekly review capacity in Edit inputs and recompute.",
      "Or give a reviewer weekly review hours in company context.",
    ],
    guidanceHref: CAPACITY_ROUTE,
  };
}

/**
 * The customer's own AI-availability setting removed this plan — a setting
 * they can put back from Edit inputs, so the guidance says exactly that
 * rather than sending them to company context.
 */
function presentAiToolingUnavailable(): Presentation {
  return {
    title: "AI tooling is turned off for this analysis",
    detail:
      "This plan staffs AI agents, and AI tooling is set to unavailable for this analysis version, so it was removed from the comparison.",
    guidance: [
      "Set AI tooling back to Available in Edit inputs and recompute to compare AI-assisted plans.",
    ],
  };
}

function presentAiOnSensitive(message: string): Presentation {
  const match = message.match(/Packet\s+(\S+)\s+is\s+(\w+)-sensitivity/i);
  const detail = match
    ? `${match[1]} is classified as ${match[2]} sensitivity, and the current company policy does not allow this work to be assigned to AI.`
    : message;

  return {
    title: "Company policy blocks AI for this work",
    detail,
    guidance: [
      "Assign the affected work to an employee or contractor.",
      "Choose a staffing mix that keeps sensitive work with approved human resources.",
    ],
    guidanceHref: CONTEXT_ROUTE,
  };
}

function presentInternOnSensitive(message: string): Presentation {
  const match = message.match(/Packet\s+(\S+)\s+is\s+(\w+)-sensitivity/i);
  const detail = match
    ? `${match[1]} is classified as ${match[2]} sensitivity, and the current company policy does not allow this work to be assigned to interns.`
    : message;

  return {
    title: "Company policy blocks interns for this work",
    detail,
    guidance: ["Assign the affected work to an employee or contractor."],
    guidanceHref: CONTEXT_ROUTE,
  };
}

function presentInternOnBlastRadius(message: string): Presentation {
  const match = message.match(/Packet\s+(\S+)\s+has high production blast radius/i);
  const detail = match
    ? `${match[1]} carries a high production blast radius, and the current company policy does not allow this work to be assigned to interns.`
    : message;

  return {
    title: "Company policy blocks interns on high-risk work",
    detail,
    guidance: ["Assign the affected work to an employee or contractor."],
    guidanceHref: CONTEXT_ROUTE,
  };
}

function presentProhibitedData(): Presentation {
  return {
    title: "Prohibited data in the planning input",
    detail:
      "The planning input contains protected traits or close proxies, which company policy does not allow in staffing decisions.",
    // No corrective direction is offered: removing the data is an input change
    // made when an analysis is created, not something this page can do.
    guidance: [],
  };
}

const PRESENTERS: Record<PolicyRejection["code"], (message: string) => Presentation> = {
  DEADLINE_EXCEEDED: presentDeadline,
  BUDGET_EXCEEDED: presentBudget,
  TOO_MANY_INTERNS: presentInterns,
  MENTOR_CAPACITY_EXCEEDED: presentMentorCapacity,
  REVIEWER_CAPACITY_EXCEEDED: presentReviewerCapacity,
  AI_TOOLING_UNAVAILABLE: presentAiToolingUnavailable,
  AI_ON_SECURITY_SENSITIVE: presentAiOnSensitive,
  INTERN_ON_SECURITY_SENSITIVE: presentInternOnSensitive,
  INTERN_ON_HIGH_BLAST_RADIUS: presentInternOnBlastRadius,
  PROHIBITED_DATA: presentProhibitedData,
};

/** Resource contention is reported through warnings, not rejection reasons. */
const CONTENTION_CONSTRAINT: Omit<PlanConstraint, "technical" | "key"> = {
  category: "capacity",
  fromRejection: false,
  title: "Capacity wait time affects delivery",
  detail: "Some of this plan's timeline includes waiting for shared resources.",
  guidance: ["Free up the contended resources, or choose a plan with less shared demand."],
  guidanceHref: CAPACITY_ROUTE,
};

/**
 * Structured reasons first, then any warning describing a condition the
 * structured reasons do not already cover. Warnings that restate a rejection
 * are dropped so the same condition is never shown twice.
 */
export function planConstraints(
  plan: PublicExecutionPlan,
  itemTitles: Record<string, string> = {},
  /** When known, capacity links open the PROJECTED board for this analysis
   *  (four of five entry points used to drop the parameter — panel P2). */
  analysisId?: string,
): PlanConstraint[] {
  const constraints: PlanConstraint[] = [];
  const seen = new Set<string>();
  const keptPerCode = new Map<string, number>();
  const MAX_PER_CODE = 3;

  for (const reason of plan.rejectionReasons) {
    const presentation = PRESENTERS[reason.code](reason.message);
    presentation.detail = nameItemRefs(presentation.detail, itemTitles);
    const key = `${reason.code}:${presentation.detail}`;
    if (seen.has(key)) continue;
    seen.add(key);

    // Per-packet constraints repeat one message shape many times; past
    // three, the extra entries collapse into a count on the last kept one.
    const kept = keptPerCode.get(reason.code) ?? 0;
    if (kept >= MAX_PER_CODE) {
      const last = [...constraints].reverse().find((c) => c.technical.code === reason.code);
      if (last) last.moreCount = (last.moreCount ?? 0) + 1;
      continue;
    }
    keptPerCode.set(reason.code, kept + 1);

    constraints.push({
      key,
      category: CATEGORY_BY_CODE[reason.code],
      fromRejection: true,
      ...presentation,
      technical: {
        code: reason.code,
        message: reason.message,
        bindingConstraint: reason.bindingConstraint,
      },
    });
  }

  const contentionWarning = plan.warnings.find(isCapacityWaitWarning);
  const waitedForResources = plan.schedule.some((entry) => entry.waitedForResources);
  const alreadyCoveredByCapacityReason = constraints.some(
    (constraint) => constraint.category === "capacity",
  );

  if ((contentionWarning || waitedForResources) && !alreadyCoveredByCapacityReason) {
    constraints.push({
      key: "RESOURCE_CONTENTION",
      ...CONTENTION_CONSTRAINT,
      technical: {
        code: "RESOURCE_CONTENTION",
        message: contentionWarning ?? "Schedule entries report waiting for shared resources.",
        bindingConstraint: "shared resource availability",
      },
    });
  }

  if (analysisId) {
    for (const constraint of constraints) {
      if (constraint.guidanceHref?.href === "/planning/capacity") {
        constraint.guidanceHref = {
          ...constraint.guidanceHref,
          href: `/planning/capacity?analysis=${encodeURIComponent(analysisId)}`,
        };
      }
    }
  }
  return constraints;
}

/** Warnings whose condition a constraint already explains. */
export function redundantWarnings(
  plan: PublicExecutionPlan,
  constraints: PlanConstraint[],
): string[] {
  const codes = new Set(constraints.map((constraint) => constraint.technical.code));
  const messages = new Set(constraints.map((constraint) => constraint.technical.message));

  return plan.warnings.filter((warning) => {
    if (messages.has(warning)) return true;
    if (isCapacityWaitWarning(warning)) {
      return codes.has("RESOURCE_CONTENTION") || hasCapacityCode(codes);
    }
    return false;
  });
}

function hasCapacityCode(codes: Set<string>): boolean {
  return (
    codes.has("MENTOR_CAPACITY_EXCEEDED") ||
    codes.has("REVIEWER_CAPACITY_EXCEEDED") ||
    codes.has("TOO_MANY_INTERNS")
  );
}

/** Warnings left once everything a constraint already covers is removed. */
export function remainingWarnings(
  plan: PublicExecutionPlan,
  constraints: PlanConstraint[],
): string[] {
  const redundant = new Set(redundantWarnings(plan, constraints));
  return plan.warnings.filter((warning) => !redundant.has(warning));
}

/** The constraints that actually explain why the plan was not accepted. */
export function blockingConstraints(constraints: PlanConstraint[]): PlanConstraint[] {
  return constraints.filter((constraint) => constraint.fromRejection);
}

/**
 * One manager-facing status per card, derived only from rejection reasons.
 * Reasons spanning more than one category get the neutral "Needs adjustment"
 * label, since no single category would describe the plan honestly.
 */
export function planAdjustmentStatus(constraints: PlanConstraint[]): PlanAdjustmentStatus {
  const categories = new Set(blockingConstraints(constraints).map((c) => c.category));
  if (categories.size !== 1) return "Needs adjustment";

  const [category] = [...categories];
  if (category === "outside_target") return "Outside target";
  if (category === "capacity") return "Capacity constrained";
  return "Blocked by policy";
}

/** A policy block is always the severe case, whatever the card-level status. */
export function hasPolicyBlock(constraints: PlanConstraint[]): boolean {
  return constraints.some((constraint) => constraint.category === "policy");
}

const CATEGORY_SUMMARY: Record<ConstraintCategory, string> = {
  outside_target: "This plan exceeds a requested delivery or budget target.",
  capacity: "This plan needs more capacity than the team currently has.",
  policy: "Company policy does not currently allow this plan.",
};

/**
 * One-line summary above the constraint list. Deliberately describes the
 * category rather than repeating the constraint titles listed below it.
 */
export function planConstraintSummary(constraints: PlanConstraint[]): string {
  const categories = new Set(blockingConstraints(constraints).map((c) => c.category));
  if (categories.size === 0) {
    return "This plan does not currently meet the requested requirements.";
  }
  if (categories.size === 1) return CATEGORY_SUMMARY[[...categories][0]];
  return "This plan is limited by a mix of target, capacity, and policy constraints.";
}
