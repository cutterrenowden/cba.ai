/**
 * Scenario engine: bounded candidate-plan generation from curated
 * composition templates, deterministic evaluation (cost + timeline + risk),
 * policy filtering with kept rejections, Pareto comparison, and balanced
 * recommendation selection.
 *
 * No solver and no randomness: identical inputs produce the identical
 * candidate set in the identical order.
 */
import type { ResourceProfile, Triplet } from "@cba/contracts";

import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  estimateAiUsage,
  reconcileAiUsage,
  resolveAiCostProfile,
  type AiCostProfileInput,
  type AiUsageBenchmarks,
  type AiReconciliation,
  type AiScaleEvidence,
  type AiUsageEstimate,
} from "./ai-usage";
import {
  deriveAiCalibrationFromOutcomes,
  deriveAiScaleEvidence,
  type AiActualsSample,
} from "./ai-actuals";
import {
  computePlanCost,
  DEFAULT_PLAN_COST_CONFIG,
  type AiModelPricing,
  type PlanCostBreakdown,
  type PlanCostConfig,
} from "./cost";
import {
  aiExecutionCapacityFrom,
  computeTimeline,
  DEFAULT_TIMELINE_CONFIG,
  type TimelineResult,
} from "./timeline";
import { derivePhaseBands, derivePlanPhases, type PhaseBand, type PlanPhase } from "./phases";
import type { RepositorySignals } from "./repo-signals";
import { evaluatePlanPolicy, type PolicyContext, type PolicyEvaluation } from "./policy";
import { declaredReviewHoursPerWeek, isInternSuitable } from "./capacity";
import { T } from "./triplet";
import { findPacketCycles, reviewFraction, validateExecutionPlan, type Assignment, type ExecutionPlanInput, type HumanOwnershipReason, type MentorshipAllocation, type ReviewStep, type WorkPacket } from "./types";

export interface ScenarioInputs {
  packets: WorkPacket[];
  profiles: ResourceProfile[];
  aiPricing: AiModelPricing | null;
  policy: PolicyContext;
  costConfig?: PlanCostConfig;
  /**
   * Company AI-cost economics (org.aiCostProfile): contract rates,
   * discounts, internal inference, subscriptions. Feeds Layer 2 of the AI
   * usage estimate; absent fields fall back to the pricing snapshot.
   */
  aiCostProfile?: AiCostProfileInput;
  /**
   * RECORDED AI-usage actuals for this workspace (the actuals logged against
   * completed analyses, newest first). The only measurement this engine has
   * about how its own agents actually run, and the input to BOTH halves of
   * the AI scale question — deliberately along two different routes:
   *
   *  - `deriveAiCalibrationFromOutcomes(...).companyCalibration` feeds Layer
   *    1 and CHANGES the estimate, so it is gated: below the minimum sample
   *    count, or outside the plausible sustained-burn range, it is null and
   *    the forecast keeps its labeled benchmarks. Trading a labeled benchmark
   *    for a mis-logged 10x export is not calibration.
   *  - `deriveAiScaleEvidence(...)` feeds Layer 3 and only CHECKS the
   *    estimate, so it is NOT gated on plausibility: an implausible
   *    measurement is still what the records say, and a validator that
   *    silently drops inconvenient measurements is not a validator.
   *
   * Absent (or empty) means this workspace has recorded nothing: Layer 3's
   * measured checks then report `unavailable` rather than passing unbacked,
   * and every scale check that does run is a benchmark checking a benchmark.
   */
  aiActuals?: AiActualsSample[];
  /**
   * The company AI environment`s effective concurrency limit, already
   * narrowed by any project restriction (). Absent means no
   * limit was declared and the engine`s own cap applies. Can only LOWER the
   * engine cap, never raise it.
   */
  maxConcurrentAgents?: number;
  /**
   * Aggregate repository metadata for the codebase this work lands in
   * (`repo-signals.ts`). Sizes the codebase context an agent re-reads each
   * loop — the largest single term in the AI forecast, and a flat benchmark
   * whenever this is absent.
   *
   * Absent means no repository is connected and none was declared, which is
   * the state of every workspace that has not connected one. The forecast then
   * keeps its labeled benchmark and Layer 3 reports `repository_scale` as
   * unavailable rather than passing it unbacked.
   *
   * Only aggregate counts cross this boundary: no path, no identifier, no
   * source line. A company whose policy forbids source code leaving its
   * network can supply these numbers without breaking it.
   */
  repositorySignals?: RepositorySignals;
  /**
   * Scope rungs to generate candidates at (default `DEFAULT_SCOPE_LADDER`).
   *
   * Set this when the CUSTOMER has declared a scope target ("Scope to
   * deliver" in Edit inputs) rather than asking the engine to offer scope
   * as an option: pinning the ladder makes every candidate select
   * deliverables at that target, through the same `applyScope` the engine's
   * own variants use, so the delivered list, the deferred list, effort,
   * cost and timeline all come from ONE selection.
   *
   * It must never be simulated by scaling packet effort. A declared 70%
   * used to reach the engine as `applyMultiplier(inputs, "scope_pct", 0.7)`,
   * which thinned every item by 30% and deferred nothing: the resulting
   * plan named the identical delivered items and the identical deferred
   * items as the unscoped run with every figure exactly 0.7x — a plan for
   * doing all the work at 70% of the effort, which is not a scope decision.
   */
  scopeLadder?: number[];
  /** Cap on generated candidates (default 24). */
  maxCandidates?: number;
  /** Risk-tolerance-aware weights for the balanced pick. */
  weights?: { cost: number; speed: number; risk: number };
}

export interface EvaluatedPlan {
  plan: ExecutionPlanInput;
  cost: PlanCostBreakdown;
  /**
   * Three-layer AI usage estimate (ai-usage.ts): present exactly when the
   * plan staffs an AI agent resource and a token-rate source exists
   * (pricing snapshot or customer cost profile). cost.ai equals its
   * attributed total.
   */
  aiUsage?: AiUsageEstimate;
  /**
   * The evidence ledger that belongs WITH the AI estimate: how the displayed
   * price partitions into billed token categories (`reconcileAiUsage`), and
   * whether anything measured about this company stands behind the token
   * VOLUME that price multiplies.
   *
   * Present exactly when `aiUsage` is. Kept beside the estimate rather than
   * inside it because the reconciliation needs the RESOLVED cost profile,
   * which `estimateAiUsage` resolves internally and does not return.
   *
   * `calibrationApplied === false` with `recordedSampleSize === 0` is the
   * normal case today and means the whole token forecast rests on labeled
   * benchmarks — the surfaces are required to say so.
   */
  aiUsageLedger?: {
    reconciliation: AiReconciliation;
    /** Measured company history scaled Layer 1's per-loop token sizes. */
    calibrationApplied: boolean;
    /** Recorded outcomes behind the measured evidence (0 = none recorded). */
    recordedSampleSize: number;
    /** What the records said, and why it was or was not applied. */
    calibrationNote: string;
    /** The measured medians handed to Layer 3, ungated. Null = none. */
    measured: AiScaleEvidence | null;
  };
  timeline: TimelineResult;
  /**
   * Deterministic execution phases (phases.ts): schedule-ordered bands of
   * packets with names, dependencies, roles, risks, and costs that re-add
   * to cost.total exactly. Presentation data derived FROM the numbers —
   * never an input to them.
   */
  phases: PlanPhase[];
  /** Deterministic composite 0-1 (documented in riskScore()). */
  risk: number;
  /** 0-1, from estimate spread (documented in confidenceScore()). */
  confidence: number;
  policy: PolicyEvaluation;
  paretoOptimal: boolean;
  dominatedBy: string[];
  tags: string[];
  warnings: string[];
}

export type ScenarioFeasibility = "feasible" | "near_feasible" | "none";
export type RecommendationBasis = "within_targets" | "reduced_scope" | "over_targets";

export interface ScenarioSet {
  /**
   * Hard-constraint-valid candidates, Pareto-annotated, stable order.
   * Includes plans that exceed budget/deadline TARGETS — those carry
   * quantified overages in policy.targetOverages and are never hidden
   * (rescue RC1: a 3%-over-budget plan is decision support, not failure).
   */
  candidates: EvaluatedPlan[];
  /** Hard-rejected candidates with their structured reasons (kept). */
  rejected: EvaluatedPlan[];
  recommendedPlanId: string | null;
  /**
   * Named cards: cheapest / fastest / lowest_risk / balanced /
   * best_within_constraints / best_near_feasible / ai_heavy /
   * engineer_heavy / intern_friendly.
   */
  named: Record<string, string>;
  warnings: string[];
  feasibility: ScenarioFeasibility;
  /** Which tier the recommended plan came from; null when none. */
  recommendationBasis: RecommendationBasis | null;
}

const DEFAULT_MAX_CANDIDATES = 24;

/**
 * Scope rungs the engine offers on its own: the full backlog, and one
 * reduced-scope alternative so a customer can see what deferring the
 * lowest-priority work buys.
 */
export const DEFAULT_SCOPE_LADDER = [1, 0.7];

// ---------------------------------------------------------------------------
// Declared review capacity
// ---------------------------------------------------------------------------

/**
 * Sets the org's DECLARED review capacity on a scenario input so that the
 * SCHEDULER sees it — not just the policy gate.
 *
 * Why this exists. Review capacity enters the engine twice: the timeline
 * schedules review steps at each profile's `reviewHoursPerWeek`, and the
 * policy gate compares plan demand against
 * `policy.reviewerHoursPerWeekAvailable`. Writing a declared override into
 * the policy figure alone leaves the schedule running at the OLD per-profile
 * rate, so raising declared capacity changed nothing a customer could see —
 * every figure identical — while the page still told them to add review
 * capacity, and lowering it hard-rejected every plan against a schedule that
 * had never stretched. (Evaluator panel: all four reviewers, independently.)
 *
 * The rule: distribute `hoursPerWeek` across the profiles that actually
 * review, in proportion to the review budget they already carry, so the
 * profile-derived aggregate equals the declared number exactly. When no
 * profile carries one, the budget goes to the profiles the templates would
 * elect as reviewers (dedicated reviewers, else senior/staff engineers, else
 * engineers), split by their headcount-and-availability share.
 *
 * Pure: never mutates the input.
 */
export function withDeclaredReviewCapacity(
  inputs: ScenarioInputs,
  hoursPerWeek: number,
): ScenarioInputs {
  const target = Math.max(0, hoursPerWeek);
  const policy: PolicyContext = {
    ...inputs.policy,
    reviewerHoursPerWeekAvailable: target,
    reviewCapacityDeclared: true,
  };
  return { ...inputs, policy, profiles: withDeclaredReviewHours(inputs.profiles, target) };
}

/**
 * The profile half of `withDeclaredReviewCapacity`, exported because the
 * SURFACES need the same split.
 *
 * The capacity board projects a specific analysis but derived every reviewer
 * figure from the workspace's current profiles, so a version that declared 12
 * review h/week was measured against the workspace's 3.2 and reported "7.4
 * review h/wk of their 3.2 h/wk dedicated review budget — 232% — over the
 * declared review budget": the customer was told they were massively over a
 * budget they had themselves raised (evaluator panel, both reviewers).
 * Reusing the engine's own distribution rule is what keeps the board's
 * per-person budgets equal to the ones the schedule actually spent.
 *
 * Pure: never mutates the input.
 */
export function withDeclaredReviewHours(
  profiles: ResourceProfile[],
  hoursPerWeek: number,
): ResourceProfile[] {
  const target = Math.max(0, hoursPerWeek);
  const carriers = profiles.filter((p) => declaredReviewHoursPerWeek(p) > 0);
  if (carriers.length > 0) {
    const current = carriers.reduce((sum, p) => sum + declaredReviewHoursPerWeek(p), 0);
    const factor = current > 0 ? target / current : 0;
    return profiles.map((p) =>
      declaredReviewHoursPerWeek(p) > 0
        ? { ...p, reviewHoursPerWeek: (p.reviewHoursPerWeek ?? 0) * factor }
        : p,
    );
  }

  // Nobody carries a review budget yet. A declared aggregate still has to
  // land on someone for the schedule to spend it: pick the profiles the
  // templates themselves would elect as reviewers.
  if (target <= 0) return profiles;
  const electedLabels = electReviewers(profiles);
  if (electedLabels.size === 0) return profiles;
  const weightOf = (p: ResourceProfile) => Math.max(0, p.headcount * p.availabilityPct);
  const totalWeight = profiles
    .filter((p) => electedLabels.has(p.label))
    .reduce((sum, p) => sum + weightOf(p), 0);
  if (totalWeight <= 0) return profiles;
  // Each elected profile carries target/totalWeight hours; summed over
  // headcount x availability that re-adds to exactly `target`.
  const perHead = target / totalWeight;
  return profiles.map((p) =>
    electedLabels.has(p.label) ? { ...p, reviewHoursPerWeek: perHead } : p,
  );
}

/**
 * Who reviews when nobody declares review hours — the same preference order
 * `poolFrom` applies, so a declared aggregate lands on the profile the
 * templates will actually route review steps to.
 */
function electReviewers(profiles: ResourceProfile[]): Set<string> {
  const pick = (list: ResourceProfile[]) => new Set(list.map((p) => p.label));
  const dedicated = profiles.filter((p) => p.type === "reviewer");
  if (dedicated.length > 0) return pick(dedicated);
  const engineers = profiles.filter((p) => p.type === "engineer");
  const seniors = engineers.filter((p) => p.level === "senior" || p.level === "staff");
  if (seniors.length > 0) return pick(seniors);
  if (engineers.length > 0) return pick([engineers[0]]);
  return new Set<string>();
}

export function generateScenarios(inputs: ScenarioInputs): ScenarioSet {
  const warnings: string[] = [];
  if (inputs.packets.length === 0) {
    return emptySet(["No work packets to plan."]);
  }

  // Name dependency cycles up front. Every template's draft fails
  // structural validation on a cyclic backlog, which used to surface as the
  // unrelated "no template applicable" message (eval finding: a Jira
  // blocked-by cycle left the user with no pointer to the actual problem).
  const cycles = findPacketCycles(inputs.packets);
  if (cycles.length > 0) {
    const cycleWarnings = cycles.map(
      // findPacketCycles already closes the loop (a -> b -> a).
      (cycle) =>
        `Dependency cycle in the backlog: ${cycle.join(" -> ")}. ` +
        "Break the cycle (edit the dependency links on these items) to plan this backlog.",
    );
    return emptySet(cycleWarnings);
  }

  const drafting = buildCandidateDrafts(inputs);
  const drafts = drafting.drafts.slice(0, inputs.maxCandidates ?? DEFAULT_MAX_CANDIDATES);
  if (drafts.length === 0) {
    // Name the real blocker: "no template applicable" when templates could
    // not even be built for these profiles, but when every draft failed
    // STRUCTURAL validation the cause is in the input (e.g. an unresolved
    // dependency) and the generic message sent users hunting in the wrong
    // place (rescue CAD finding).
    return emptySet([
      drafting.firstValidationError
        ? `Plans could not be structured from this input: ${drafting.firstValidationError}`
        : "No composition template is applicable to the available resource profiles.",
    ]);
  }

  warnings.push(...drafting.scopeNotes);
  warnings.push(...aiAvailabilityNotes(inputs));
  const evaluated = drafts.map((draft) => evaluatePlan(draft, inputs));
  warnings.push(...crossStrategyTokenWarnings(evaluated));

  // Feasibility ladder (rescue RC1): hard constraints (safety, policy,
  // capacity) remove a plan; budget/deadline TARGET overages keep it as a
  // disclosed near-feasible candidate. "No plan" is reserved for inputs
  // where the hard constraints themselves eliminate everything.
  const candidates = evaluated.filter((e) => !e.policy.hardBlocked);
  const rejected = evaluated.filter((e) => e.policy.hardBlocked);
  annotatePareto(candidates);

  const within = candidates.filter((e) => e.policy.withinTargets);
  const fullScopeWithin = within.filter((e) => e.plan.scopePct >= 1);
  const reducedWithin = within.filter((e) => e.plan.scopePct < 1);

  // Recommendation tiers: full scope within targets beats deferring work
  // (rescue RC4: a scope-cut plan must never be recommended while a
  // full-scope plan meets every target), and any within-targets plan
  // beats an over-target one. Over-target tier picks the plan with the
  // smallest normalized total overage (tie: lower risk, then cost).
  let recommended: EvaluatedPlan | null = null;
  let basis: RecommendationBasis | null = null;
  if (fullScopeWithin.length > 0) {
    recommended = selectBalanced(fullScopeWithin, inputs);
    basis = "within_targets";
  } else if (reducedWithin.length > 0) {
    recommended = selectBalanced(reducedWithin, inputs);
    basis = "reduced_scope";
  } else if (candidates.length > 0) {
    recommended = minBy(candidates, (e) => {
      const overage = e.policy.targetOverages.reduce((sum, o) => sum + o.overPct, 0);
      // Deterministic composite tie-break: overage dominates, then risk,
      // then cost (scaled into strictly smaller decimal places).
      return overage + e.risk / 1_000 + e.cost.total.expected / 1e12;
    });
    basis = "over_targets";
  }

  const feasibility: ScenarioFeasibility =
    within.length > 0 ? "feasible" : candidates.length > 0 ? "near_feasible" : "none";

  const named: Record<string, string> = {};
  if (candidates.length > 0) {
    // Superlative badges compare the FULL visible candidate set: a badge
    // must match what the eye compares across the cards (evaluator panel
    // iteration 1: a within-targets pool of one swept Cheapest/Fastest/
    // Lowest-risk onto a card visibly riskier than its neighbors). Each
    // card's own overage banner already discloses when a superlative
    // exceeds a target.
    const pool = candidates;
    named.cheapest = minBy(pool, (e) => e.cost.total.expected).plan.id;
    named.fastest = minBy(pool, (e) => e.timeline.durationWeeks.expected).plan.id;
    named.lowest_risk = minBy(pool, (e) => e.risk).plan.id;
    if (recommended) {
      named.balanced = recommended.plan.id;
      if (basis === "within_targets" || basis === "reduced_scope") {
        named.best_within_constraints = recommended.plan.id;
      } else {
        named.best_near_feasible = recommended.plan.id;
      }
    }
    // When targets are met, still name the closest near-feasible plan? No:
    // near-feasible cards only exist when nothing is within targets.
    for (const [tag, key] of [
      ["ai_heavy", "ai_heavy"],
      ["engineer_only", "engineer_heavy"],
      ["intern_friendly", "intern_friendly"],
    ] as const) {
      const match = candidates.find((e) => e.plan.templateId.startsWith(tag));
      if (match) named[key] = match.plan.id;
    }
    for (const e of candidates) {
      for (const [name, id] of Object.entries(named)) {
        if (id === e.plan.id) e.tags.push(name);
      }
    }
  }

  if (feasibility === "near_feasible") {
    warnings.push(
      "Every credible plan exceeds at least one submitted target (budget or deadline); the recommendation is the closest plan with the overage quantified.",
    );
  } else if (feasibility === "none") {
    warnings.push(
      "No plan satisfies the hard constraints (company policy or team capacity); see the blocked plans for exactly which constraint binds.",
    );
  }

  return {
    candidates,
    rejected,
    recommendedPlanId: recommended?.plan.id ?? null,
    named,
    warnings,
    feasibility,
    recommendationBasis: basis,
  };
}

/**
 * States what the AI-availability setting DID to this candidate set, in
 * both directions — the setting is invisible in the plan list otherwise, so
 * an all-human comparison looked identical whether the customer had turned
 * AI off or the workspace simply had no agent profile to staff.
 */
function aiAvailabilityNotes(inputs: ScenarioInputs): string[] {
  const configured = inputs.profiles.some((p) => p.type === "ai_agent");
  if (inputs.policy.aiToolingAvailable === false) {
    return configured
      ? [
          "AI tooling is set to unavailable for this analysis, so AI-assisted plans were not generated; every plan compared here is human-only.",
        ]
      : [];
  }
  if (inputs.policy.aiToolingAvailable === true && !configured) {
    return [
      "AI tooling is set to available, but no AI agent resource profile is configured, so no AI-assisted plan could be built. Add an AI agent profile in company context to compare AI-assisted plans.",
    ];
  }
  return [];
}

function emptySet(warnings: string[]): ScenarioSet {
  return {
    candidates: [],
    rejected: [],
    recommendedPlanId: null,
    named: {},
    warnings,
    feasibility: "none",
    recommendationBasis: null,
  };
}

// ---------------------------------------------------------------------------
// Candidate drafting
// ---------------------------------------------------------------------------

interface ProfilePool {
  engineers: ResourceProfile[];
  seniors: ResourceProfile[];
  interns?: ResourceProfile;
  contractors?: ResourceProfile;
  ai?: ResourceProfile;
  reviewer?: ResourceProfile;
  qa?: ResourceProfile;
  security?: ResourceProfile;
  mentorCapable?: ResourceProfile;
}

/**
 * `aiAvailable === false` withholds the AI resource from the templates
 * WITHOUT touching the profile list. Availability is a reversible input
 * (PolicyContext.aiToolingAvailable): callers used to express it by
 * deleting the ai_agent profiles from the stored inputs, which no later
 * version could undo.
 */
function poolFrom(profiles: ResourceProfile[], aiAvailable = true): ProfilePool {
  const engineers = profiles.filter((p) => p.type === "engineer");
  const seniors = engineers.filter((p) => p.level === "senior" || p.level === "staff");
  return {
    engineers,
    seniors,
    interns: profiles.find((p) => p.type === "intern"),
    contractors: profiles.find((p) => p.type === "contractor"),
    ai: aiAvailable ? profiles.find((p) => p.type === "ai_agent") : undefined,
    reviewer:
      profiles.find((p) => p.type === "reviewer") ??
      seniors.find((p) => (p.reviewHoursPerWeek ?? 0) > 0) ??
      engineers.find((p) => (p.reviewHoursPerWeek ?? 0) > 0),
    qa: profiles.find((p) => p.type === "qa_engineer"),
    security: profiles.find((p) => p.type === "security_reviewer"),
    mentorCapable: profiles.find((p) => (p.mentorHoursPerWeek ?? 0) > 0),
  };
}

function ref(profile: ResourceProfile): string {
  return profile.label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function quantityFor(profile: ResourceProfile, packetCount: number): number {
  return Math.max(1, Math.min(profile.headcount, Math.ceil(packetCount / 2)));
}

/**
 * Review rotations are staffed by the whole pool that carries the review
 * budget, not one head of it. Before this, templates added the reviewer
 * resource with quantity 1, so a 4-senior rotation (4 x 5 review h/wk)
 * scheduled at a quarter of its real capacity — the plan-local half of the
 * documented policy-gate/timeline reviewer mismatch (eval cycle 1).
 */
function reviewerQuantity(profile: ResourceProfile): number {
  return Math.max(1, profile.headcount);
}

function reviewStep(
  reviewer: ResourceProfile,
  packet: WorkPacket,
  minHours: Triplet,
  kind: ReviewStep["kind"] = "code_review",
): ReviewStep {
  // Review effort: reviewFraction() of packet effort, floored at the
  // policy minimum. Under the deferral model, reduced scope reviews less
  // because deferred packets have no review chain at all — kept packets
  // are reviewed in full (the earlier scope-multiplier scaling is gone
  // with the rest of the multiplier semantics, trust cycle 3).
  return {
    resourceRef: ref(reviewer),
    hours: T.max(T.scale(packet.effortHours, reviewFraction(packet)), minHours),
    kind,
  };
}

interface DraftContext {
  pool: ProfilePool;
  /**
   * True when company policy forbids AI implementation for this packet at
   * the org's risk tolerance. Templates route such packets to HUMANS
   * instead of proposing a policy-violating plan: one restricted item
   * used to hard-block every hybrid plan wholesale (rescue: "Role-based
   * access control cannot be assigned to AI" invalidated the entire
   * Balanced hybrid instead of rerouting one item).
   */
  aiIneligible: (packet: WorkPacket) => boolean;
  /** The packets this draft plans (kept set under reduced scope). */
  packets: WorkPacket[];
  /**
   * The FULL backlog, for staffing decisions only (headcounts, intern
   * counts). Reduced-scope drafts keep full-scope staffing so deferring
   * work can never make a plan slower — under kept-set staffing, fewer
   * packets shrank the workforce and 70%-scope plans came out LONGER than
   * full scope (monotonicity violation caught by the eval suite).
   */
  staffingPackets: WorkPacket[];
  minAiReviewHours: Triplet;
}

const PRIORITY_RANK: Record<NonNullable<WorkPacket["priority"]>, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

/**
 * Reduced scope = deferring concrete work, not thinning every item.
 *
 * THE RULE, stated once so every surface can quote it: candidates are
 * ordered lowest priority first (then id); a packet is deferrable only when
 * every packet depending on it is already deferred (DAG-safe, so cascades
 * are handled by re-scanning); and deferrals stop at the (1 - scope) share
 * of total expected effort, never overshooting. A requested percentage is
 * therefore a FLOOR met with whole items: a scope-0.7 request keeps at
 * least 70% of the estimated effort and usually more, because items do not
 * divide evenly. `deliveredEffortShare` reports what was actually kept, and
 * is the number the surfaces must show — quoting the request back as though
 * it were the outcome ("delivers ~70% of the backlog") is a claim the
 * deferral list can contradict.
 *
 * Blind reviewers could not act on "70% scope" without knowing what the
 * missing 30% was; now the plan names it, and says how much of it there was.
 */
export function applyScope(
  packets: WorkPacket[],
  scope: number,
): { kept: WorkPacket[]; deferredIds: string[]; deliveredEffortShare: number } {
  if (scope >= 1 || packets.length === 0) {
    return { kept: packets, deferredIds: [], deliveredEffortShare: 1 };
  }

  const totalEffort = packets.reduce((sum, p) => sum + p.effortHours.expected, 0);
  const budget = (1 - scope) * totalEffort;

  const dependentsOf = new Map<string, string[]>();
  const ids = new Set(packets.map((p) => p.id));
  for (const packet of packets) {
    for (const dep of packet.dependencies) {
      if (!ids.has(dep)) continue;
      dependentsOf.set(dep, [...(dependentsOf.get(dep) ?? []), packet.id]);
    }
  }

  const order = [...packets].sort((a, b) => {
    const rank = PRIORITY_RANK[a.priority ?? "medium"] - PRIORITY_RANK[b.priority ?? "medium"];
    return rank !== 0 ? rank : a.id.localeCompare(b.id);
  });

  const deferred = new Set<string>();
  let deferredEffort = 0;
  let progress = true;
  while (progress) {
    progress = false;
    for (const packet of order) {
      if (deferred.has(packet.id)) continue;
      const dependents = dependentsOf.get(packet.id) ?? [];
      if (!dependents.every((d) => deferred.has(d))) continue;
      if (deferredEffort + packet.effortHours.expected > budget) continue;
      deferred.add(packet.id);
      deferredEffort += packet.effortHours.expected;
      progress = true;
    }
  }

  return {
    kept: packets.filter((p) => !deferred.has(p.id)),
    deferredIds: order.filter((p) => deferred.has(p.id)).map((p) => p.id),
    deliveredEffortShare:
      totalEffort > 0 ? Math.round(((totalEffort - deferredEffort) / totalEffort) * 10_000) / 10_000 : 1,
  };
}

/**
 * The scope rungs a run actually builds, with each rung's whole-item
 * selection already made.
 *
 * A DECLARED rung (the customer's own scope target) that no whole item can
 * satisfy — every deferrable item is larger than the (1 - scope) effort
 * budget — is not silently dropped the way an engine-offered rung is: the
 * customer asked a question and is owed an answer, so the run falls back to
 * the full backlog and says why.
 */
function resolveScopeRungs(
  packets: WorkPacket[],
  ladder: number[],
  declared: boolean,
): { rungs: Array<{ scope: number; scoped: ReturnType<typeof applyScope> }>; notes: string[] } {
  const rungs: Array<{ scope: number; scoped: ReturnType<typeof applyScope> }> = [];
  const notes: string[] = [];
  const seen = new Set<number>();

  for (const requested of ladder) {
    const scope = Math.min(1, Math.max(0, requested));
    const scoped = applyScope(packets, scope);
    if (scope < 1 && scoped.deferredIds.length === 0) {
      if (!declared) continue;
      notes.push(
        `No work item is small enough to defer inside a ${Math.round((1 - scope) * 100)}% scope reduction, so this analysis plans the full backlog. Reducing scope here means removing specific items from the backlog, not delivering every item partially.`,
      );
      if (seen.has(1)) continue;
      seen.add(1);
      rungs.push({ scope: 1, scoped: applyScope(packets, 1) });
      continue;
    }
    if (seen.has(scope)) continue;
    seen.add(scope);
    rungs.push({ scope, scoped });
  }

  return { rungs, notes };
}

type TemplateBuilder = (ctx: DraftContext, scope: number) => ExecutionPlanInput | null;

/**
 * Reads as a TARGET, not a delivery claim. Whole items rarely divide to the
 * requested percentage, so "(scope 70%, lowest-priority work deferred)" sat
 * on cards next to a deferral list that added up to a different number.
 */
const scopeLabel = (scope: number) =>
  scope === 1 ? "" : ` (reduced scope — lowest-priority work deferred to fit a ${Math.round(scope * 100)}% target)`;

const templates: Array<{ id: string; build: TemplateBuilder }> = [
  {
    id: "engineer_only",
    build(ctx, scope) {
      const executor = ctx.pool.engineers[0];
      if (!executor) return null;
      const resources = [{ ref: ref(executor), profile: executor, quantity: quantityFor(executor, ctx.staffingPackets.length) }];
      const reviewChains: Record<string, ReviewStep[]> = {};
      if (ctx.pool.reviewer && ctx.pool.reviewer.label !== executor.label) {
        resources.push({ ref: ref(ctx.pool.reviewer), profile: ctx.pool.reviewer, quantity: reviewerQuantity(ctx.pool.reviewer) });
      }
      for (const packet of ctx.packets) {
        const reviewer = ctx.pool.reviewer ?? executor;
        reviewChains[packet.id] = [reviewStep(reviewer, packet, T.zero())];
      }
      return {
        id: `engineer_only@${scope}`,
        templateId: "engineer_only",
        label: `Engineer-led delivery${scopeLabel(scope)}`,
        resources,
        packets: ctx.packets,
        assignments: ctx.packets.map((p) => ({ packetId: p.id, resourceRef: ref(executor), share: 1, executionMode: "human" as const })),
        reviewChains,
        mentorships: [],
        scopePct: scope,
      };
    },
  },
  {
    id: "ai_heavy",
    build(ctx, scope) {
      const { ai, reviewer } = ctx.pool;
      const executor = ctx.pool.engineers[0];
      if (!ai || !reviewer || !executor) return null;
      const assignments: Assignment[] = [];
      const reviewChains: Record<string, ReviewStep[]> = {};
      const rerouted: string[] = [];
      for (const packet of ctx.packets) {
        if (packet.aiSuitability >= 0.5 && !ctx.aiIneligible(packet)) {
          assignments.push({ packetId: packet.id, resourceRef: ref(ai), share: 1, executionMode: "ai_generation" });
          reviewChains[packet.id] = [reviewStep(reviewer, packet, ctx.minAiReviewHours)];
        } else {
          if (packet.aiSuitability >= 0.5 && ctx.aiIneligible(packet)) rerouted.push(packet.id);
          assignments.push({ packetId: packet.id, resourceRef: ref(executor), share: 1, executionMode: "human" });
          reviewChains[packet.id] = [reviewStep(reviewer, packet, T.zero())];
        }
      }
      if (!assignments.some((a) => a.executionMode === "ai_generation")) return null;
      const resources = [
        { ref: ref(ai), profile: ai, quantity: Math.min(ai.headcount, 4) },
        { ref: ref(executor), profile: executor, quantity: 1 },
      ];
      if (reviewer.label !== executor.label) {
        resources.push({ ref: ref(reviewer), profile: reviewer, quantity: reviewerQuantity(reviewer) });
      }
      return {
        id: `ai_heavy@${scope}`,
        templateId: "ai_heavy",
        label: `AI implementation with human review${scopeLabel(scope)}`,
        resources,
        packets: ctx.packets,
        assignments,
        reviewChains,
        mentorships: [],
        aiModelId: ai.aiModel?.id,
        scopePct: scope,
        policyReroutedPacketIds: rerouted,
      };
    },
  },
  {
    id: "balanced_hybrid",
    build(ctx, scope) {
      const { ai, reviewer } = ctx.pool;
      const executor = ctx.pool.engineers[0];
      if (!ai || !reviewer || !executor) return null;
      const assignments: Assignment[] = [];
      const reviewChains: Record<string, ReviewStep[]> = {};
      let hasSplit = false;
      const rerouted: string[] = [];
      for (const packet of ctx.packets) {
        // Split execution: the AI-suitable share goes to agents, the rest to
        // engineers. Suitability below 0.2 is not worth the review overhead,
        // and policy-restricted work stays fully human-owned (rerouted, not
        // plan-invalidating).
        const ineligible = ctx.aiIneligible(packet);
        if (ineligible && packet.aiSuitability >= 0.2) rerouted.push(packet.id);
        const aiShare = !ineligible && packet.aiSuitability >= 0.2 ? Math.round(packet.aiSuitability * 10) / 10 : 0;
        if (aiShare > 0 && aiShare < 1) hasSplit = true;
        if (aiShare > 0) {
          assignments.push({ packetId: packet.id, resourceRef: ref(ai), share: aiShare, executionMode: "ai_generation" });
          reviewChains[packet.id] = [reviewStep(reviewer, packet, ctx.minAiReviewHours)];
        }
        if (aiShare < 1) {
          assignments.push({ packetId: packet.id, resourceRef: ref(executor), share: Math.round((1 - aiShare) * 10) / 10, executionMode: "human" });
          reviewChains[packet.id] = reviewChains[packet.id] ?? [reviewStep(reviewer, packet, T.zero())];
        }
      }
      if (!hasSplit) return null;
      const resources = [
        { ref: ref(ai), profile: ai, quantity: Math.min(ai.headcount, 2) },
        { ref: ref(executor), profile: executor, quantity: quantityFor(executor, ctx.staffingPackets.length) },
      ];
      if (reviewer.label !== executor.label) {
        resources.push({ ref: ref(reviewer), profile: reviewer, quantity: reviewerQuantity(reviewer) });
      }
      return {
        id: `balanced_hybrid@${scope}`,
        templateId: "balanced_hybrid",
        label: `Split execution: AI-suitable share to agents, rest to engineers${scopeLabel(scope)}`,
        resources,
        packets: ctx.packets,
        assignments,
        reviewChains,
        mentorships: [],
        aiModelId: ai.aiModel?.id,
        scopePct: scope,
        policyReroutedPacketIds: rerouted,
      };
    },
  },
  {
    id: "intern_friendly",
    build(ctx, scope) {
      const { interns, mentorCapable, reviewer } = ctx.pool;
      const executor = ctx.pool.engineers[0];
      if (!interns || !mentorCapable || !executor) return null;
      const internSkills = interns.skills;
      const suitable = ctx.packets.filter((p) => isInternSuitable(p, internSkills));
      if (suitable.length === 0) return null;
      const suitableIds = new Set(suitable.map((p) => p.id));
      const assignments: Assignment[] = ctx.packets.map((p) =>
        suitableIds.has(p.id)
          ? { packetId: p.id, resourceRef: ref(interns), share: 1, executionMode: "human" as const }
          : { packetId: p.id, resourceRef: ref(executor), share: 1, executionMode: "human" as const },
      );
      const reviewChains: Record<string, ReviewStep[]> = {};
      const effectiveReviewer = reviewer ?? mentorCapable;
      for (const packet of ctx.packets) {
        // Structured engineering review on all intern work.
        reviewChains[packet.id] = [
          reviewStep(effectiveReviewer, packet, suitableIds.has(packet.id) ? { optimistic: 1, expected: 2, pessimistic: 4 } : T.zero()),
        ];
      }
      // Staffing from the FULL backlog's suitable count (see
      // DraftContext.staffingPackets): reduced scope must never shrink the
      // pod and slow the remaining work down.
      const suitableForStaffing = ctx.staffingPackets.filter((p) =>
        isInternSuitable(p, internSkills),
      );
      const internCount = Math.min(
        interns.headcount,
        Math.max(1, Math.floor(suitableForStaffing.length / 2)),
      );
      const mentorships: MentorshipAllocation[] = [
        { menteeRef: ref(interns), mentorRef: ref(mentorCapable), hoursPerWeek: 4 * internCount },
      ];
      const resources = [
        { ref: ref(interns), profile: interns, quantity: internCount },
        { ref: ref(executor), profile: executor, quantity: 1 },
        { ref: ref(mentorCapable), profile: mentorCapable, quantity: 1 },
      ];
      if (effectiveReviewer.label !== executor.label && effectiveReviewer.label !== mentorCapable.label) {
        resources.push({ ref: ref(effectiveReviewer), profile: effectiveReviewer, quantity: reviewerQuantity(effectiveReviewer) });
      }
      return {
        id: `intern_friendly@${scope}`,
        templateId: "intern_friendly",
        label: `Intern pod (${internCount}) with mentor and structured review${scopeLabel(scope)}`,
        resources: dedupeResources(resources),
        packets: ctx.packets,
        assignments,
        reviewChains,
        mentorships,
        scopePct: scope,
      };
    },
  },
  {
    id: "contractor_boost",
    build(ctx, scope) {
      const { contractors, reviewer } = ctx.pool;
      const executor = ctx.pool.engineers[0];
      if (!contractors || !reviewer || !executor) return null;
      // Alternate by SORTED packet id, not input-list index: the split must
      // be a function of packet identity so the same backlog in a different
      // order yields the identical plan (eval finding: order-dependent
      // pricing).
      const contractorPackets = new Set(
        [...ctx.packets]
          .sort((a, b) => a.id.localeCompare(b.id))
          .filter((_, index) => index % 2 === 0)
          .map((p) => p.id),
      );
      const assignments: Assignment[] = ctx.packets.map((p) =>
        contractorPackets.has(p.id)
          ? { packetId: p.id, resourceRef: ref(contractors), share: 1, executionMode: "human" as const }
          : { packetId: p.id, resourceRef: ref(executor), share: 1, executionMode: "human" as const },
      );
      const reviewChains: Record<string, ReviewStep[]> = {};
      for (const packet of ctx.packets) {
        reviewChains[packet.id] = [reviewStep(reviewer, packet, T.zero())];
      }
      return {
        id: `contractor_boost@${scope}`,
        templateId: "contractor_boost",
        label: `Contractors plus internal engineers with internal review${scopeLabel(scope)}`,
        resources: dedupeResources([
          { ref: ref(contractors), profile: contractors, quantity: quantityFor(contractors, ctx.staffingPackets.length) },
          { ref: ref(executor), profile: executor, quantity: 1 },
          { ref: ref(reviewer), profile: reviewer, quantity: reviewerQuantity(reviewer) },
        ]),
        packets: ctx.packets,
        assignments,
        reviewChains,
        mentorships: [],
        scopePct: scope,
      };
    },
  },
];

/**
 * The ONE canonical reason each fully human-owned item is not AI-executed,
 * derived once for every draft so the hero, the plan card, and the evidence
 * section cannot tell three different stories about the same item (see
 * `HumanOwnershipReason` in types.ts).
 *
 * Scope: items with NO AI assignment at all, on plans that staff AI. A plan
 * with no AI in it has no "why not AI?" to answer, and an item with a
 * partial AI share is not human-owned.
 *
 * Exported for direct testing: the tie-break (policy beats suitability) is
 * the governance guarantee, not an implementation detail.
 */
export function deriveHumanOwnershipReasons(
  plan: ExecutionPlanInput,
  aiIneligible: (packet: WorkPacket) => boolean,
): Record<string, HumanOwnershipReason> | undefined {
  const aiPacketIds = new Set(
    plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );
  if (aiPacketIds.size === 0) return undefined;

  const reasons: Record<string, HumanOwnershipReason> = {};
  for (const packet of plan.packets) {
    if (aiPacketIds.has(packet.id)) continue;
    // Policy first, always: an item can be both restricted AND a poor fit,
    // and "policy keeps it human" is the fact the customer is owed.
    reasons[packet.id] = aiIneligible(packet) ? "policy_restricted" : "low_ai_suitability";
  }
  return reasons;
}

function dedupeResources(resources: Array<{ ref: string; profile: ResourceProfile; quantity: number }>) {
  const seen = new Map<string, { ref: string; profile: ResourceProfile; quantity: number }>();
  for (const resource of resources) {
    if (!seen.has(resource.ref)) seen.set(resource.ref, resource);
  }
  return [...seen.values()];
}

function buildCandidateDrafts(inputs: ScenarioInputs): {
  drafts: ExecutionPlanInput[];
  /** First structural-validation message when drafts failed for cause. */
  firstValidationError: string | null;
  /** Disclosures about the scope selection itself (set-level warnings). */
  scopeNotes: string[];
} {
  // Mirror of the policy gate's AI-security rule (policy.ts): templates
  // route ineligible packets to humans up front; the gate stays as the
  // safety net for compositions that cannot comply.
  const aiThresholdIndex = inputs.policy.riskTolerance === "high" ? 3 : 2; // high | medium
  const sensitivityIndex = (level: WorkPacket["securitySensitivity"]) => {
    // A level this list does not know fails CLOSED. `indexOf` alone returns
    // -1 for an unknown level, which reads as LESS sensitive than "none" and
    // silently routes the packet to AI — the worst possible default for a
    // security predicate. Contracts validation makes an unknown level
    // impossible on the API path; programmatic callers are the reason the
    // fallback exists.
    const index = ["none", "low", "medium", "high"].indexOf(level);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const aiIneligible = (packet: WorkPacket) =>
    !inputs.policy.allowAiOnSecuritySensitive &&
    sensitivityIndex(packet.securitySensitivity) >= aiThresholdIndex;
  const ctx: DraftContext = {
    pool: poolFrom(inputs.profiles, inputs.policy.aiToolingAvailable !== false),
    aiIneligible,
    packets: inputs.packets,
    staffingPackets: inputs.packets,
    minAiReviewHours: (inputs.costConfig ?? DEFAULT_PLAN_COST_CONFIG).minAiReviewHours,
  };
  const drafts: ExecutionPlanInput[] = [];
  let firstValidationError: string | null = null;
  // Deferral model: reduced-scope drafts plan only the kept packets (at
  // full effort) and carry the deferred ids. When nothing can be deferred
  // (e.g. one indivisible packet), an engine-OFFERED reduced rung adds no
  // information and is skipped rather than duplicating the @1 plan; a
  // customer-DECLARED rung falls back to full scope with a disclosure.
  const { rungs, notes } = resolveScopeRungs(
    ctx.packets,
    inputs.scopeLadder ?? DEFAULT_SCOPE_LADDER,
    inputs.scopeLadder !== undefined,
  );
  for (const { scope, scoped } of rungs) {
    const scopedCtx: DraftContext = { ...ctx, packets: scoped.kept };
    for (const template of templates) {
      const draft = template.build(scopedCtx, scope);
      if (!draft) continue;
      draft.deferredPacketIds = scoped.deferredIds;
      draft.deliveredEffortShare = scoped.deliveredEffortShare;
      draft.humanOwnershipReasons = deriveHumanOwnershipReasons(draft, aiIneligible);
      try {
        validateExecutionPlan(draft);
        drafts.push(draft);
      } catch (err) {
        // A template that produces a structurally invalid plan for these
        // inputs is not applicable; skip it — but remember why, so a
        // total wipe-out can name the actual cause.
        if (firstValidationError === null && err instanceof Error) {
          firstValidationError = err.message;
        }
      }
    }
  }
  return { drafts, firstValidationError, scopeNotes: notes };
}

// ---------------------------------------------------------------------------
// Evaluation
// ---------------------------------------------------------------------------

/**
 * What this workspace's RECORDED actuals support, split along the two routes
 * the standard requires to stay separate (see `ScenarioInputs.aiActuals`).
 *
 * Derived once per plan from a handful of samples; pure, so identical inputs
 * give an identical split.
 */
function aiActualsRoutes(actuals: AiActualsSample[] | undefined): {
  /** Layer 1. Non-null only when measured AND plausible. */
  calibration: { tokensPerAgentHour: number } | null;
  /** Layer 3. Present whenever anything was recorded, plausible or not. */
  evidence: AiScaleEvidence | null;
  note: string;
  sampleSize: number;
} {
  if (actuals === undefined || actuals.length === 0) {
    return {
      calibration: null,
      evidence: null,
      note: "No AI-usage actuals have been recorded against completed analyses in this workspace, so nothing measured stands behind the token forecast — every operating assumption below is a labeled benchmark.",
      sampleSize: 0,
    };
  }
  const derived = deriveAiCalibrationFromOutcomes(actuals);
  const evidence = deriveAiScaleEvidence(actuals);
  return {
    calibration: derived.companyCalibration,
    // Ungated ON PURPOSE. `companyCalibration` above is null when the
    // measured burn is implausible, because feeding it to Layer 1 would
    // replace a labeled benchmark with a mis-logged number. Layer 3 gets the
    // measurement regardless: suppressing a measurement because it disagrees
    // with the forecast is how a validator stops validating.
    evidence,
    note: derived.confidenceNote,
    sampleSize: Math.max(derived.sampleSize, evidence.sampleSize),
  };
}

/**
 * The AI usage estimate for a plan that staffs agents: the three-layer
 * pipeline (ai-usage.ts) fed from the plan's own staffing, the computed
 * timeline, and whatever this company has actually RECORDED about its agents
 * (`ScenarioInputs.aiActuals`). Skipped (undefined) when no token-rate source
 * exists at all (no pricing snapshot AND no customer rates) — computePlanCost
 * then uses its labeled per-effort-hour fallback instead of inventing rates.
 *
 * Returns the estimate together with its evidence ledger: the reconciliation
 * of price against token categories, and what measurement (if any) backs the
 * token volume. Both cross to the customer surface — an exact reconciliation
 * of an unvalidated volume must never read as a validated forecast.
 */
function estimatePlanAiUsage(
  plan: ExecutionPlanInput,
  durationWeeks: Triplet,
  phaseBands: PhaseBand[],
  inputs: ScenarioInputs,
  costConfig: PlanCostConfig,
  /** Already narrowed by the company's declared concurrency limit. */
  benchmarks: AiUsageBenchmarks,
): { estimate: AiUsageEstimate; ledger: NonNullable<EvaluatedPlan["aiUsageLedger"]> } | undefined {
  const aiResources = plan.resources.filter((r) => r.profile.type === "ai_agent");
  if (aiResources.length === 0) return undefined;
  const customerRates = inputs.aiCostProfile?.rates;
  const hasRateSource =
    inputs.aiPricing !== null ||
    customerRates?.inputPer1M !== undefined ||
    customerRates?.outputPer1M !== undefined;
  if (!hasRateSource) return undefined;

  const routes = aiActualsRoutes(inputs.aiActuals);
  const estimate = estimateAiUsage({
    templateId: plan.templateId,
    packets: plan.packets,
    assignments: plan.assignments,
    durationWeeks,
    // The SAME bands the execution timeline is drawn from, so the per-phase
    // workload and the per-phase costs beside it describe one partition.
    phases: phaseBands,
    agentQuantity: aiResources.reduce((sum, r) => sum + r.quantity, 0),
    modelId: aiResources[0].profile.aiModel?.id ?? plan.aiModelId,
    benchmarks,
    costProfile: inputs.aiCostProfile,
    aiPricing: inputs.aiPricing,
    ...(inputs.repositorySignals ? { repositorySignals: inputs.repositorySignals } : {}),
    ...(routes.calibration !== null ? { calibration: routes.calibration } : {}),
    ...(routes.evidence !== null ? { evidence: routes.evidence } : {}),
  });
  if (estimate === null) return undefined;

  // The same resolution Layer 2 ran, so the ledger prices the categories at
  // the rates the estimate was actually billed with.
  const profile = resolveAiCostProfile(inputs.aiPricing, inputs.aiCostProfile);
  return {
    estimate,
    ledger: {
      reconciliation: reconcileAiUsage(estimate.workload, estimate.cost, profile),
      // Read from the workload's own labeled assumptions rather than from
      // `routes.calibration !== null`: what matters to a reader is whether
      // the estimate IS calibrated, and Layer 1 is the thing that decides
      // that (a zero or non-positive measured burn is offered and ignored).
      calibrationApplied: estimate.workload.assumptions.some(
        (assumption) => assumption.source === "company_history",
      ),
      recordedSampleSize: routes.sampleSize,
      calibrationNote: routes.note,
      measured: routes.evidence,
    },
  };
}

/**
 * The benchmarks this plan is actually run at, after the company's own
 * concurrency limit is applied.
 *
 * THE DEFECT THIS CLOSES. `resolveAiPosture` computed the effective
 * concurrency — the lower of the company's declared limit and any project
 * restriction — and `describeAiEnvironment` printed it to the customer as
 * "at most N agents at once". Nothing then fed it into the engine. A company
 * that had declared a limit of two was scheduled and priced at the engine's
 * default of four: the number on the screen and the number in the arithmetic
 * were different numbers.
 *
 * Resolved ONCE, here, because `costConfig.aiUsageBenchmarks` is the single
 * input that reaches both the usage estimate and the scheduler. Lowering it
 * in one place is what makes prediction, schedule and pricing agree by
 * construction rather than by three callers remembering to.
 *
 * Only ever LOWERS. A company cannot raise the engine's cap by declaring a
 * bigger number — that ceiling exists because coordination overhead
 * outweighs added parallelism, which is a fact about agents and not a
 * preference about them.
 */
function effectiveBenchmarks(
  costConfig: PlanCostConfig,
  declaredMaxConcurrentAgents: number | undefined,
): AiUsageBenchmarks {
  const base = costConfig.aiUsageBenchmarks ?? DEFAULT_AI_USAGE_BENCHMARKS;
  if (
    declaredMaxConcurrentAgents === undefined ||
    !Number.isFinite(declaredMaxConcurrentAgents) ||
    declaredMaxConcurrentAgents <= 0 ||
    declaredMaxConcurrentAgents >= base.maxConcurrentAgents
  ) {
    return base;
  }
  return { ...base, maxConcurrentAgents: Math.floor(declaredMaxConcurrentAgents) };
}

function evaluatePlan(plan: ExecutionPlanInput, inputs: ScenarioInputs): EvaluatedPlan {
  const costConfig = inputs.costConfig ?? DEFAULT_PLAN_COST_CONFIG;
  const benchmarks = effectiveBenchmarks(costConfig, inputs.maxConcurrentAgents);
  // The schedule is built against the SAME AI staffing model the usage
  // estimate meters with, so a plan can never promise a date its agents
  // cannot deliver (timeline.ts: AiExecutionCapacity).
  const timeline = computeTimeline(
    plan,
    {
      ...DEFAULT_TIMELINE_CONFIG,
      aiExecution: aiExecutionCapacityFrom(benchmarks),
    },
    {
      // Targets, not constraints: nothing here changes a scheduled hour. They
      // let the engine answer "what review capacity would meet this deadline?"
      // with a capacity it actually ran, in the unit the customer types
      // (timeline.ts: reviewCapacityToMeetDeadline).
      deadlineWeeks: inputs.policy.deadlineWeeks,
      // Only THIS analysis's own declaration can be scaled and quoted back.
      // With none declared there is no figure to state an answer in, and the
      // engine names no capacity rather than a wrong one.
      declaredReviewHoursPerWeek:
        inputs.policy.reviewCapacityDeclared === false
          ? null
          : inputs.policy.reviewerHoursPerWeekAvailable,
    },
  );
  // Banding runs BEFORE the AI estimate and before costs, because the AI
  // estimate is phase-aware and costs depend on the AI estimate. Both this
  // call and `derivePlanPhases` below go through the same function, so the
  // phases the customer reads and the phases the forecast was built from are
  // one partition and cannot drift.
  const phaseBands = derivePhaseBands(plan, timeline.schedule);
  const aiUsageResult = estimatePlanAiUsage(
    plan,
    timeline.durationWeeks,
    phaseBands,
    inputs,
    costConfig,
    // The SAME benchmarks the scheduler above was built from, so the
    // concurrency that sets the date is the concurrency that sets the bill.
    benchmarks,
  );
  const aiUsage = aiUsageResult?.estimate;
  const cost = computePlanCost(
    plan,
    timeline.durationWeeks,
    inputs.aiPricing,
    costConfig,
    aiUsage?.cost.attributedTotal,
  );

  const reviewHoursExpected = Object.values(plan.reviewChains)
    .flat()
    .reduce((sum, step) => sum + step.hours.expected, 0);
  const reviewHoursPerWeekRequired =
    timeline.durationWeeks.expected > 0 ? reviewHoursExpected / timeline.durationWeeks.expected : reviewHoursExpected;

  const policy = evaluatePlanPolicy(
    plan,
    { costTotal: cost.total, durationWeeks: timeline.durationWeeks, reviewHoursPerWeekRequired },
    inputs.policy,
  );

  const phases = derivePlanPhases({
    plan,
    schedule: timeline.schedule,
    packetCosts: cost.packetCosts,
    overheads: { coordination: cost.coordination, mentor: cost.mentor },
    total: cost.total,
    reviewConstrainedPacketIds: timeline.capacityWait.reviewConstrainedPacketIds,
  });

  // The schedule normally ABSORBS review capacity (reviews run at the
  // reviewers' weekly budget, so a tight budget lengthens the plan and
  // required <= available by construction). If it did not — profiles and the
  // declared aggregate disagree, or the reviewer has no dedicated review
  // budget and reviewed out of execution hours — say so rather than ship a
  // duration that quietly assumes review time the team has not declared.
  const capacityGapWarnings: string[] = [];
  const declaredReviewCapacity = inputs.policy.reviewerHoursPerWeekAvailable;
  if (
    inputs.policy.reviewCapacityDeclared !== false &&
    declaredReviewCapacity > 0 &&
    reviewHoursPerWeekRequired > declaredReviewCapacity * (1 + 1e-6)
  ) {
    capacityGapWarnings.push(
      `This plan's schedule spends about ${round1(reviewHoursPerWeekRequired)} review hours a week, above the ${round1(declaredReviewCapacity)} hours a week the team declares; the timeline above does not include the extra waiting that gap would cause.`,
    );
  }

  return {
    plan,
    cost,
    aiUsage,
    aiUsageLedger: aiUsageResult?.ledger,
    timeline,
    phases,
    risk: riskScore(plan),
    confidence: confidenceScore(cost.total, timeline.durationWeeks),
    policy,
    paretoOptimal: false,
    dominatedBy: [],
    tags: [],
    warnings: [...cost.warnings, ...timeline.warnings, ...capacityGapWarnings],
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Cross-strategy AI-consumption ordering for the same scope: engineer_only
 * meters nothing (0 tokens), the balanced hybrid runs agents for the AI
 * share of the plan, and ai_heavy runs them sustained — so expected tokens
 * must be ordered engineer_only ≤ balanced_hybrid ≤ ai_heavy. A violation
 * is disclosed as a set-level warning naming the cause instead of being
 * silently shipped.
 */
export function crossStrategyTokenWarnings(evaluated: EvaluatedPlan[]): string[] {
  const warnings: string[] = [];
  const byScope = new Map<number, Map<string, EvaluatedPlan>>();
  for (const e of evaluated) {
    const scoped = byScope.get(e.plan.scopePct) ?? new Map<string, EvaluatedPlan>();
    scoped.set(e.plan.templateId, e);
    byScope.set(e.plan.scopePct, scoped);
  }
  for (const [scope, plans] of byScope) {
    const hybrid = plans.get("balanced_hybrid");
    const aiHeavy = plans.get("ai_heavy");
    // engineer_only carries no estimate (0 tokens), which cannot exceed a
    // non-negative hybrid estimate — only hybrid vs ai_heavy can invert.
    if (!hybrid?.aiUsage || !aiHeavy?.aiUsage) continue;
    const hybridTokens = hybrid.aiUsage.workload.totalTokens.expected;
    const aiHeavyTokens = aiHeavy.aiUsage.workload.totalTokens.expected;
    if (hybridTokens > aiHeavyTokens) {
      const cause =
        hybrid.aiUsage.workload.agentHours > aiHeavy.aiUsage.workload.agentHours
          ? "the hybrid schedule implies more sustained agent-hours than the AI-heavy plan"
          : "the hybrid burn rate exceeds the AI-heavy plan's at fewer agent-hours";
      warnings.push(
        `AI-consumption ordering violated at scope ${Math.round(scope * 100)}%: the balanced hybrid is estimated at ${Math.round(hybridTokens / 1e6)}M expected tokens vs ${Math.round(aiHeavyTokens / 1e6)}M for AI-heavy — ${cause}.`,
      );
    }
  }
  return warnings;
}

/**
 * Deterministic composite risk 0-1:
 *   0.30 * AI share of effort
 * + 0.25 * intern share of effort
 * + 0.30 * share of security-sensitive effort executed by AI or interns
 * + 0.15 * schedule spread (pessimistic/expected - 1, capped at 1)
 */
export function riskScore(plan: ExecutionPlanInput): number {
  const packetById = new Map(plan.packets.map((p) => [p.id, p]));
  const resourceByRef = new Map(plan.resources.map((r) => [r.ref, r]));

  let totalEffort = 0;
  let aiEffort = 0;
  let internEffort = 0;
  let sensitiveRiskyEffort = 0;
  let sensitiveEffort = 0;

  for (const assignment of plan.assignments) {
    const packet = packetById.get(assignment.packetId);
    const resource = resourceByRef.get(assignment.resourceRef);
    if (!packet || !resource) continue;
    const effort = packet.effortHours.expected * assignment.share;
    totalEffort += effort;
    const isAi = assignment.executionMode === "ai_generation";
    const isIntern = resource.profile.type === "intern";
    if (isAi) aiEffort += effort;
    if (isIntern) internEffort += effort;
    const sensitive = packet.securitySensitivity === "medium" || packet.securitySensitivity === "high";
    if (sensitive) {
      sensitiveEffort += effort;
      if (isAi || isIntern) sensitiveRiskyEffort += effort;
    }
  }
  if (totalEffort === 0) return 0;

  const spreadByPacket = plan.packets.map((p) =>
    p.effortHours.expected > 0 ? Math.min(1, p.effortHours.pessimistic / p.effortHours.expected - 1) : 0,
  );
  const scheduleSpread = spreadByPacket.length > 0 ? spreadByPacket.reduce((a, b) => a + b, 0) / spreadByPacket.length : 0;

  const risk =
    0.3 * (aiEffort / totalEffort) +
    0.25 * (internEffort / totalEffort) +
    0.3 * (sensitiveEffort > 0 ? sensitiveRiskyEffort / sensitiveEffort : 0) +
    0.15 * scheduleSpread;
  return Math.round(Math.min(1, Math.max(0, risk)) * 1000) / 1000;
}

/** Confidence from estimate spread: tighter ranges = higher confidence. */
export function confidenceScore(costTotal: Triplet, durationWeeks: Triplet): number {
  const costSpread = costTotal.expected > 0 ? (costTotal.pessimistic - costTotal.optimistic) / costTotal.expected : 0;
  const durationSpread = durationWeeks.expected > 0 ? (durationWeeks.pessimistic - durationWeeks.optimistic) / durationWeeks.expected : 0;
  const confidence = 1 - Math.min(0.4, costSpread / 6) - Math.min(0.4, durationSpread / 6);
  return Math.round(Math.min(0.95, Math.max(0.2, confidence)) * 1000) / 1000;
}

// ---------------------------------------------------------------------------
// Pareto + balanced selection
// ---------------------------------------------------------------------------

function annotatePareto(candidates: EvaluatedPlan[]): void {
  for (const a of candidates) {
    for (const b of candidates) {
      if (a === b) continue;
      // Plans at different scopes deliver different work: a 70%-scope plan
      // being cheaper/faster than a full-scope one is not dominance, it is
      // a different bargain (rescue RC4). Compare like scope with like.
      if (b.plan.scopePct !== a.plan.scopePct) continue;
      const bNoWorse =
        b.cost.total.expected <= a.cost.total.expected &&
        b.timeline.durationWeeks.expected <= a.timeline.durationWeeks.expected &&
        b.risk <= a.risk;
      const bStrictlyBetter =
        b.cost.total.expected < a.cost.total.expected ||
        b.timeline.durationWeeks.expected < a.timeline.durationWeeks.expected ||
        b.risk < a.risk;
      if (bNoWorse && bStrictlyBetter) a.dominatedBy.push(b.plan.id);
    }
    a.paretoOptimal = a.dominatedBy.length === 0;
  }
}

function selectBalanced(allowed: EvaluatedPlan[], inputs: ScenarioInputs): EvaluatedPlan {
  const weights =
    inputs.weights ??
    (inputs.policy.riskTolerance === "low"
      ? { cost: 0.3, speed: 0.25, risk: 0.45 }
      : inputs.policy.riskTolerance === "high"
        ? { cost: 0.45, speed: 0.3, risk: 0.25 }
        : { cost: 0.4, speed: 0.3, risk: 0.3 });

  const front = allowed.filter((e) => e.paretoOptimal);
  const pool = front.length > 0 ? front : allowed;

  const norm = (values: number[]) => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    return (v: number) => (max === min ? 0 : (v - min) / (max - min));
  };
  const costNorm = norm(pool.map((e) => e.cost.total.expected));
  const speedNorm = norm(pool.map((e) => e.timeline.durationWeeks.expected));
  const riskNorm = norm(pool.map((e) => e.risk));

  let best: EvaluatedPlan = pool[0];
  let bestScore = Number.POSITIVE_INFINITY;
  for (const candidate of pool) {
    const score =
      weights.cost * costNorm(candidate.cost.total.expected) +
      weights.speed * speedNorm(candidate.timeline.durationWeeks.expected) +
      weights.risk * riskNorm(candidate.risk);
    if (score < bestScore - 1e-12 || (Math.abs(score - bestScore) <= 1e-12 && candidate.risk < best.risk)) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

function minBy<Item>(items: Item[], key: (item: Item) => number): Item {
  return items.reduce((best, item) => (key(item) < key(best) ? item : best));
}
