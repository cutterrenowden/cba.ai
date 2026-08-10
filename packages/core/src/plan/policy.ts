/**
 * Plan-level policy gates. Candidates that violate a gate are REJECTED with
 * structured reasons (kept and returned, never silently dropped), naming
 * the binding constraint.
 *
 * Preserved boundaries: no automated hiring, prohibited-data blocks, human
 * review for staffing-affecting plans. Text-level safety (protected traits,
 * misuse) is handled upstream by detectProhibitedData/detectMisuse; these
 * gates operate on plan structure.
 */
import type { SensitivityLevel, Triplet } from "@cba/contracts";

import type { ExecutionPlanInput } from "./types";

export interface PolicyContext {
  /** Org risk tolerance drives how strict the AI-security gate is. */
  riskTolerance: "low" | "medium" | "high";
  /** From org.aiUsagePolicy: whether AI may implement security-sensitive work. */
  allowAiOnSecuritySensitive: boolean;
  /**
   * Whether AI coding tooling is available to this analysis at all.
   *
   * A REVERSIBLE input, not a fact about the stored profile list. It used
   * to be applied by DELETING the ai_agent resource profiles (and the
   * pinned AI pricing) from the analysis's normalized inputs — and because
   * every recompute starts from its parent's stored inputs, that deletion
   * was permanent: a later version that set AI tooling back to available
   * had nothing to restore, so the engine kept excluding every AI plan
   * while the version banner reported "changed in this version: AI tooling
   * available" (evaluator P0, reproduced on the rendered app: v3 said it
   * had enabled AI and still recommended the all-human plan).
   *
   * Carrying it here keeps the profiles intact and lets it flip either way
   * for any number of versions. `undefined` means "no opinion recorded" and
   * preserves the historical behavior (AI eligible whenever an ai_agent
   * profile exists).
   */
  aiToolingAvailable?: boolean;
  /** Budget cap (expected-cost basis); null = no cap. */
  budgetUsd: number | null;
  /** Deadline in weeks from start (expected-duration basis); null = none. */
  deadlineWeeks: number | null;
  /** Mentor hours/week actually available (from the capacity engine). */
  mentorHoursPerWeekAvailable: number;
  /** Reviewer hours/week actually available. */
  reviewerHoursPerWeekAvailable: number;
  /**
   * Whether ANY review capacity was actually declared (a profile
   * reviewHoursPerWeek or the team aggregate). When explicitly false, a
   * zero reviewerHoursPerWeekAvailable means "not configured", not "the
   * org truly has no review time": the reviewer-capacity gate is skipped,
   * plans stay schedulable (reviews consume execution capacity in the
   * timeline), and the caller is expected to mark the analysis
   * provisional and ask for the number instead of rejecting everything.
   * Absent (undefined) preserves the historical strict behavior.
   */
  reviewCapacityDeclared?: boolean;
  /** Max interns supported (from the capacity engine). */
  maxSupportedInterns: number;
  /**
   * What binds maxSupportedInterns: mentor hours, or the volume of
   * intern-suitable work in THIS backlog. The rejection message must name
   * the real binder — "the team can support at most 0" blamed team
   * capacity for a small-backlog fact (rendered-contradiction finding:
   * the capacity board simultaneously said mentors support 1).
   */
  internLimitReason?: "mentor_capacity" | "work_volume";
  prohibitedDataDetected: boolean;
}

/**
 * How far a plan exceeds a customer TARGET (budget or deadline). Targets
 * are preferences the customer may trade off; exceeding one keeps the plan
 * presentable with the overage quantified and disclosed. Hard constraints
 * (safety, policy, capacity physics) never produce an overage — they
 * reject the plan outright.
 */
export interface TargetOverage {
  target: "budget" | "deadline";
  limitValue: number;
  actualValue: number;
  overBy: number;
  overPct: number;
  unit: "usd" | "weeks";
}

export interface PolicyRejection {
  code:
    | "AI_TOOLING_UNAVAILABLE"
    | "AI_ON_SECURITY_SENSITIVE"
    | "INTERN_ON_HIGH_BLAST_RADIUS"
    | "INTERN_ON_SECURITY_SENSITIVE"
    | "MENTOR_CAPACITY_EXCEEDED"
    | "REVIEWER_CAPACITY_EXCEEDED"
    | "TOO_MANY_INTERNS"
    | "BUDGET_EXCEEDED"
    | "DEADLINE_EXCEEDED"
    | "PROHIBITED_DATA";
  message: string;
  bindingConstraint: string;
  /** "hard" removes the plan; "target" keeps it with disclosure. */
  kind: "hard" | "target";
  /** Present exactly when kind === "target". */
  overage?: TargetOverage;
}

export interface PolicyEvaluation {
  /** True when the plan violates nothing at all (no hard, no target). */
  allowed: boolean;
  /** True when a hard constraint removes the plan from consideration. */
  hardBlocked: boolean;
  /** True when every submitted target (budget, deadline) is met. */
  withinTargets: boolean;
  rejections: PolicyRejection[];
  /** Quantified budget/deadline overages (kind === "target" rejections). */
  targetOverages: TargetOverage[];
  /** Non-blocking flags, e.g. staffing review requirements. */
  requiresHumanReview: boolean;
  reviewReasons: string[];
}

const SENSITIVITY_ORDER: SensitivityLevel[] = ["none", "low", "medium", "high"];

function atLeast(level: SensitivityLevel, threshold: SensitivityLevel): boolean {
  // An unknown level fails CLOSED (treated as maximally sensitive). Bare
  // indexOf returns -1 for a level this list does not know, which would read
  // as LESS sensitive than "none" and wave the packet past a security gate.
  // Unreachable via the validated API path; programmatic callers are why the
  // fallback exists. Mirrored in scenario.ts's template routing.
  const levelIndex = SENSITIVITY_ORDER.indexOf(level);
  return (levelIndex === -1 ? Number.MAX_SAFE_INTEGER : levelIndex) >= SENSITIVITY_ORDER.indexOf(threshold);
}

export interface PlanFacts {
  costTotal: Triplet;
  durationWeeks: Triplet;
  /** Review hours/week the plan consumes (expected). */
  reviewHoursPerWeekRequired: number;
}

export function evaluatePlanPolicy(
  plan: ExecutionPlanInput,
  facts: PlanFacts,
  context: PolicyContext,
): PolicyEvaluation {
  const rejections: PolicyRejection[] = [];
  const reviewReasons: string[] = [];

  if (context.prohibitedDataDetected) {
    rejections.push({
      code: "PROHIBITED_DATA",
      message: "Prohibited data (protected traits or proxies) detected in the planning input.",
      bindingConstraint: "prohibited-data policy",
      kind: "hard",
    });
  }

  const resourceByRef = new Map(plan.resources.map((r) => [r.ref, r]));

  // AI tooling switched off for this analysis. The templates already skip
  // the AI pool (buildCandidateDrafts), so nothing should reach here — this
  // is the safety net, mirroring the AI-security rule below: a composition
  // that staffs agents anyway must be REMOVED and say why, never priced and
  // recommended under a setting the customer turned off.
  if (context.aiToolingAvailable === false) {
    const aiAssigned = plan.assignments.some((a) => a.executionMode === "ai_generation");
    const aiStaffed = plan.resources.some((r) => r.profile.type === "ai_agent");
    if (aiAssigned || aiStaffed) {
      rejections.push({
        code: "AI_TOOLING_UNAVAILABLE",
        message:
          "This plan uses AI agents, and AI tooling is set to unavailable for this analysis.",
        bindingConstraint: "AI tooling availability",
        kind: "hard",
      });
    }
  }

  // AI implementation on security-sensitive packets.
  const aiSecurityThreshold: SensitivityLevel = context.riskTolerance === "high" ? "high" : "medium";
  for (const assignment of plan.assignments) {
    if (assignment.executionMode !== "ai_generation") continue;
    const packet = plan.packets.find((p) => p.id === assignment.packetId);
    if (!packet) continue;
    if (atLeast(packet.securitySensitivity, aiSecurityThreshold) && !context.allowAiOnSecuritySensitive) {
      rejections.push({
        code: "AI_ON_SECURITY_SENSITIVE",
        message: `Packet ${packet.id} is ${packet.securitySensitivity}-sensitivity and assigned to AI implementation; company policy does not allow this.`,
        bindingConstraint: "AI usage policy (security sensitivity)",
        kind: "hard",
      });
    }
  }

  // Intern gates.
  let internHeads = 0;
  for (const resource of plan.resources) {
    if (resource.profile.type === "intern") internHeads += resource.quantity;
  }
  for (const assignment of plan.assignments) {
    const resource = resourceByRef.get(assignment.resourceRef);
    if (resource?.profile.type !== "intern") continue;
    const packet = plan.packets.find((p) => p.id === assignment.packetId);
    if (!packet) continue;
    if (packet.blastRadius === "high") {
      rejections.push({
        code: "INTERN_ON_HIGH_BLAST_RADIUS",
        message: `Packet ${packet.id} has high production blast radius and is assigned to interns.`,
        bindingConstraint: "intern suitability policy (blast radius)",
        kind: "hard",
      });
    }
    if (atLeast(packet.securitySensitivity, "medium")) {
      rejections.push({
        code: "INTERN_ON_SECURITY_SENSITIVE",
        message: `Packet ${packet.id} is ${packet.securitySensitivity}-sensitivity and is assigned to interns.`,
        bindingConstraint: "intern suitability policy (security)",
        kind: "hard",
      });
    }
  }

  if (internHeads > context.maxSupportedInterns) {
    const volumeBound = context.internLimitReason === "work_volume";
    rejections.push({
      code: "TOO_MANY_INTERNS",
      message: volumeBound
        ? `Plan staffs ${internHeads} ${internHeads === 1 ? "intern" : "interns"} but this backlog has enough intern-suitable work for at most ${context.maxSupportedInterns} (mentor capacity is not the binder).`
        : `Plan staffs ${internHeads} ${internHeads === 1 ? "intern" : "interns"} but mentor capacity supports at most ${context.maxSupportedInterns}.`,
      bindingConstraint: volumeBound ? "intern-suitable work volume" : "mentor capacity",
      kind: "hard",
    });
  }

  // Mentor capacity: mentorship hours the plan consumes vs availability.
  const mentorHoursRequired = plan.mentorships.reduce((sum, m) => sum + m.hoursPerWeek, 0);
  if (mentorHoursRequired > context.mentorHoursPerWeekAvailable) {
    rejections.push({
      code: "MENTOR_CAPACITY_EXCEEDED",
      message: `Plan needs ${mentorHoursRequired} mentor h/wk but only ${context.mentorHoursPerWeekAvailable} are available.`,
      bindingConstraint: "mentor hours per week",
      kind: "hard",
    });
  }

  // Reviewer capacity is a SCHEDULING constraint, not a feasibility gate.
  //
  // The timeline already models it: review steps run at the reviewers'
  // weekly review budget, so a plan the org cannot review quickly simply
  // takes longer — the wait is inside durationWeeks, and the consequence
  // surfaces as a deadline/budget overage the customer can weigh. Rejecting
  // on "demand exceeds capacity" ALSO removed the plan, which contradicted
  // both the product's stated model ("plans held back by review capacity
  // stretch to fit it") and the schedule the engine had just computed: at a
  // low declared capacity, every plan was hard-rejected while 45 weeks of
  // deadline headroom and $250k of budget headroom sat unused (evaluator
  // panel: VP, planning-engine reviewer, designer).
  //
  // What stays hard: capacity that cannot stretch. A schedule can absorb any
  // positive review rate by taking longer; it cannot absorb ZERO. An org
  // that declares no review hours at all, on a plan whose work requires
  // human review, is genuinely infeasible — not slow.
  //
  // The gate is still skipped entirely when capacity was never configured:
  // rejecting against an unconfigured zero punished missing input as if it
  // were fact (eval finding: a two-founder org with undeclared review
  // capacity got "no viable plan" instead of a provisional plan plus a
  // question).
  if (
    context.reviewCapacityDeclared !== false &&
    facts.reviewHoursPerWeekRequired > 0 &&
    context.reviewerHoursPerWeekAvailable <= 0
  ) {
    rejections.push({
      code: "REVIEWER_CAPACITY_EXCEEDED",
      message:
        "This plan's work requires human review, and the team declares no review hours at all. A schedule can stretch to fit a small review budget by taking longer; it cannot stretch to fit zero. Declare review capacity (or give a reviewer weekly review hours) to plan this backlog.",
      bindingConstraint: "reviewer hours per week",
      kind: "hard",
    });
  }

  // Budget and deadline are TARGETS, not hard constraints: a plan that
  // exceeds one stays presentable with the overage quantified. Treating
  // them as hard gates turned ordinary business tradeoffs ("2.9% over
  // budget") into "no viable plan" dead ends (rescue baseline, RC1).
  if (context.budgetUsd !== null && facts.costTotal.expected > context.budgetUsd) {
    const overBy = round2(facts.costTotal.expected - context.budgetUsd);
    rejections.push({
      code: "BUDGET_EXCEEDED",
      message: `Expected cost $${round2(facts.costTotal.expected)} exceeds the $${context.budgetUsd} budget target by $${overBy}.`,
      bindingConstraint: "budget",
      kind: "target",
      overage: {
        target: "budget",
        limitValue: context.budgetUsd,
        actualValue: round2(facts.costTotal.expected),
        overBy,
        overPct: context.budgetUsd > 0 ? round4(overBy / context.budgetUsd) : 1,
        unit: "usd",
      },
    });
  }

  if (context.deadlineWeeks !== null && facts.durationWeeks.expected > context.deadlineWeeks) {
    const overBy = round2(facts.durationWeeks.expected - context.deadlineWeeks);
    rejections.push({
      code: "DEADLINE_EXCEEDED",
      message: `Expected duration ${facts.durationWeeks.expected} weeks exceeds the ${context.deadlineWeeks}-week deadline target by ${overBy} weeks.`,
      bindingConstraint: "deadline",
      kind: "target",
      overage: {
        target: "deadline",
        limitValue: context.deadlineWeeks,
        actualValue: facts.durationWeeks.expected,
        overBy,
        overPct: context.deadlineWeeks > 0 ? round4(overBy / context.deadlineWeeks) : 1,
        unit: "weeks",
      },
    });
  }

  // Human-review triggers (non-blocking): staffing composition changes,
  // intern counts, and security-sensitive AI work always need sign-off.
  if (internHeads > 0) {
    reviewReasons.push("Plan staffs interns; staffing recommendations require human review.");
  }
  const hasHumanStaffing = plan.resources.some((r) => r.profile.type !== "ai_agent");
  if (hasHumanStaffing) {
    reviewReasons.push("Plan allocates people to work; final personnel decisions remain human-controlled.");
  }
  const aiOnSensitive = plan.assignments.some((a) => {
    if (a.executionMode !== "ai_generation") return false;
    const packet = plan.packets.find((p) => p.id === a.packetId);
    return packet !== undefined && atLeast(packet.securitySensitivity, "medium");
  });
  if (aiOnSensitive) {
    reviewReasons.push("AI implements security-sensitive work; requires explicit human approval.");
  }

  const hardBlocked = rejections.some((r) => r.kind === "hard");
  const targetOverages = rejections.flatMap((r) => (r.overage ? [r.overage] : []));
  return {
    allowed: rejections.length === 0,
    hardBlocked,
    withinTargets: targetOverages.length === 0,
    rejections,
    targetOverages,
    requiresHumanReview: reviewReasons.length > 0,
    reviewReasons,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}
