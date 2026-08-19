/**
 * Deterministic plan cost engine. Prices an execution plan per work packet
 * and assignment, in USD triplets. Every user-visible number comes from
 * here (never from an LLM); assumptions and fallbacks are reported, never
 * silent.
 *
 * AI compute is NOT priced here anymore: the retired tokens-per-effort-hour
 * formula (30k in / 15k out per human-equivalent hour ⇒ ~$0.35/effort-hour)
 * modeled agents as one call-stream per task and produced $2–17 "AI-heavy"
 * projects. The three-layer estimate in ai-usage.ts owns AI compute; its
 * attributed total is passed in as `aiCompute` and becomes the `ai` bucket.
 * The blended per-effort-hour fallback survives ONLY for plans with no
 * usable estimate (keyless/no-pricing), always labeled.
 */
import type { Triplet } from "@cba/contracts";

import { T } from "./triplet";
import type { AiUsageBenchmarks } from "./ai-usage";
import type { ExecutionPlanInput } from "./types";

/** Minimal pricing view; the API layer maps @cba/pricing into this. */
export interface AiModelPricing {
  inputPer1M: number;
  outputPer1M: number;
}

export interface PlanCostConfig {
  /** Coordination overhead factor k in k * n(n-1)/2 * avgRate * weeks. */
  coordinationFactorK: number;
  /**
   * Review floor for AI-produced work. Cannot be zeroed: AI output without
   * human review is a policy violation, so the engine floors review hours
   * up to this and warns.
   */
  minAiReviewHours: Triplet;
  /** Interns take longer per effective hour while ramping. */
  internEffortMultiplier: number;
  reworkProbabilityByCategory: Record<string, number>;
  defaultReworkProbability: number;
  /** Fraction of (labor + ai) cost incurred when rework happens. */
  reworkFraction: number;
  /**
   * Human orchestration per AI-executed effort hour: specifying the task,
   * steering the agent, integrating and accepting the result — work that
   * exists on top of formal review and is priced into the LABOR bucket at
   * the plan's average human rate. Without it, agent-executed plans showed
   * ~$0 engineering labor (tokens are cheap), which every blind reviewer
   * read as a missing cost rather than a bargain. An asserted constant,
   * reported as an assumption; not yet calibrated from real usage.
   */
  aiOrchestrationFraction: number;
  /**
   * Blended $/effort-hour used ONLY when no AI usage estimate is available
   * (keyless/no-pricing). Always labeled with a warning.
   */
  fallbackAiUsdPerEffortHour: number;
  /** Rate used for review steps whose resource has no configured rate. */
  fallbackReviewerHourlyUsd: number;
  /** Layer-1 operating benchmarks for the AI usage estimate (ai-usage.ts). */
  aiUsageBenchmarks?: AiUsageBenchmarks;
}

export const DEFAULT_PLAN_COST_CONFIG: PlanCostConfig = {
  coordinationFactorK: 0.05,
  minAiReviewHours: { optimistic: 1, expected: 2, pessimistic: 4 },
  internEffortMultiplier: 1.5,
  reworkProbabilityByCategory: {},
  defaultReworkProbability: 0.15,
  reworkFraction: 0.3,
  aiOrchestrationFraction: 0.15,
  fallbackAiUsdPerEffortHour: 4,
  fallbackReviewerHourlyUsd: 90,
};

export interface PlanCostBreakdown {
  labor: Triplet;
  ai: Triplet;
  mentor: Triplet;
  reviewer: Triplet;
  qa: Triplet;
  securityReview: Triplet;
  coordination: Triplet;
  rework: Triplet;
  total: Triplet;
  /**
   * Per-packet rollup: the packet's labor + review + qa + security review
   * + rework, plus its allocated share of the plan-level AI bucket
   * (proportional to the packet's AI share-hours). Invariant:
   * sum(packetCosts) + coordination + mentor = total (within rounding).
   */
  packetCosts: Record<string, Triplet>;
  assumptions: string[];
  warnings: string[];
}

export function computePlanCost(
  plan: ExecutionPlanInput,
  durationWeeks: Triplet,
  aiPricing: AiModelPricing | null,
  config: PlanCostConfig = DEFAULT_PLAN_COST_CONFIG,
  /**
   * Attributed AI compute from the three-layer usage estimate
   * (ai-usage.ts). When provided it BECOMES the ai bucket; when absent the
   * labeled per-effort-hour fallback prices AI work.
   */
  aiCompute?: Triplet,
): PlanCostBreakdown {
  const resourceByRef = new Map(plan.resources.map((r) => [r.ref, r]));
  const assumptions: string[] = [];
  const warnings: string[] = [];

  let labor = T.zero();
  let reviewer = T.zero();
  let qa = T.zero();
  let securityReview = T.zero();
  let rework = T.zero();

  // Average human rate on the plan (also used by coordination below);
  // prices AI-orchestration hours. Falls back to the reviewer fallback so
  // agent work is never oversight-free even on an unrated plan.
  const humanResourcesForRate = plan.resources.filter((r) => r.profile.type !== "ai_agent");
  const ratedHumansForRate = humanResourcesForRate.filter((r) => r.profile.hourlyCostUsd);
  const avgHumanRate =
    ratedHumansForRate.length > 0
      ? ratedHumansForRate.reduce((sum, r) => sum + (r.profile.hourlyCostUsd?.expected ?? 0), 0) /
        ratedHumansForRate.length
      : config.fallbackReviewerHourlyUsd;

  interface PacketAccumulator {
    nonAi: Triplet; // labor + review + qa + security + rework
    aiFallback: Triplet;
    aiShareHoursExpected: number;
  }
  const perPacket = new Map<string, PacketAccumulator>();

  let plansHasAiWork = false;
  let totalOrchestrationHours = 0;
  let totalAiShareHoursExpected = 0;
  let aiFallbackTotal = T.zero();

  for (const packet of plan.packets) {
    let packetLabor = T.zero();
    let packetAiFallback = T.zero();
    let packetAiHours = T.zero();
    let hasAiWork = false;

    for (const assignment of plan.assignments.filter((a) => a.packetId === packet.id)) {
      const resource = resourceByRef.get(assignment.resourceRef);
      if (!resource) continue; // validateExecutionPlan guarantees existence
      const shareHours = T.scale(packet.effortHours, assignment.share);

      if (assignment.executionMode === "ai_generation") {
        hasAiWork = true;
        plansHasAiWork = true;
        packetAiHours = T.add(packetAiHours, shareHours);
        if (!aiCompute) {
          // No usage estimate: labeled blended fallback, never the retired
          // token formula.
          const reliability = resource.profile.aiModel?.reliability ?? 0.9;
          const retryFactor = 1 / reliability;
          packetAiFallback = T.add(
            packetAiFallback,
            T.scale(shareHours, config.fallbackAiUsdPerEffortHour * retryFactor),
          );
          warnings.push(
            aiPricing
              ? `No AI usage estimate available for ${packet.id}; used fallback blended rate $${config.fallbackAiUsdPerEffortHour}/effort-hour.`
              : `Model pricing unavailable for ${packet.id}; used fallback blended rate $${config.fallbackAiUsdPerEffortHour}/effort-hour.`,
          );
        }
        // Human orchestration of agent work — specification, steering,
        // integration, acceptance — is engineering labor, priced as labor.
        // Without it, agent-executed packets carried ~$0 labor and blind
        // reviewers uniformly read the plan as missing a material cost.
        if (config.aiOrchestrationFraction > 0) {
          const orchestrationHours = T.scale(shareHours, config.aiOrchestrationFraction);
          packetLabor = T.add(packetLabor, T.scale(orchestrationHours, avgHumanRate));
          totalOrchestrationHours += orchestrationHours.expected;
        }
      } else {
        const rate = resource.profile.hourlyCostUsd;
        if (!rate) {
          warnings.push(`Resource ${resource.ref} has no hourly rate; its labor on ${packet.id} is unpriced.`);
          continue;
        }
        const rampFactor = resource.profile.type === "intern" ? config.internEffortMultiplier : 1;
        const hours = T.scale(shareHours, rampFactor);
        packetLabor = T.add(packetLabor, T.mul(hours, rate));
        if (rampFactor !== 1) {
          assumptions.push(
            `Intern effort on ${packet.id} multiplied by ramp factor ${rampFactor}.`,
          );
        }
      }
    }

    // Review chain, with the AI-review floor.
    const chain = plan.reviewChains[packet.id] ?? [];
    let packetReviewer = T.zero();
    let packetQa = T.zero();
    let packetSecurity = T.zero();
    let humanReviewHours = T.zero();
    for (const step of chain) {
      const resource = resourceByRef.get(step.resourceRef);
      const rate: Triplet =
        resource?.profile.hourlyCostUsd ?? T.fromNumber(config.fallbackReviewerHourlyUsd, 1);
      if (!resource?.profile.hourlyCostUsd) {
        assumptions.push(
          `Review step on ${packet.id} uses fallback reviewer rate $${config.fallbackReviewerHourlyUsd}/h.`,
        );
      }
      const cost = T.mul(step.hours, rate);
      if (step.kind === "qa") packetQa = T.add(packetQa, cost);
      else if (step.kind === "security_review") packetSecurity = T.add(packetSecurity, cost);
      else {
        packetReviewer = T.add(packetReviewer, cost);
        humanReviewHours = T.add(humanReviewHours, step.hours);
      }
    }

    if (hasAiWork && humanReviewHours.expected < config.minAiReviewHours.expected) {
      const shortfall = {
        optimistic: Math.max(0, config.minAiReviewHours.optimistic - humanReviewHours.optimistic),
        expected: Math.max(0, config.minAiReviewHours.expected - humanReviewHours.expected),
        pessimistic: Math.max(0, config.minAiReviewHours.pessimistic - humanReviewHours.pessimistic),
      };
      packetReviewer = T.add(packetReviewer, T.scale(shortfall, config.fallbackReviewerHourlyUsd));
      warnings.push(
        `Packet ${packet.id} has AI-generated work with insufficient human review; review hours floored to the policy minimum.`,
      );
    }

    // Rework is performed by HUMANS regardless of who produced the work, so
    // the AI-generated share is repriced at the human fix rate (the packet's
    // reviewer, else the fallback) - never at token rates. Without this,
    // AI-heavy plans would show near-zero rework cost, which understates
    // them relative to human plans (the cost accounting must be symmetric).
    const reworkProbability =
      config.reworkProbabilityByCategory[packet.category] ?? config.defaultReworkProbability;
    const humanFixRate: Triplet =
      chain
        .map((step) => resourceByRef.get(step.resourceRef)?.profile.hourlyCostUsd)
        .find((rate): rate is Triplet => rate !== undefined) ??
      T.fromNumber(config.fallbackReviewerHourlyUsd, 1);
    const reworkBase = T.add(packetLabor, T.mul(packetAiHours, humanFixRate));
    const packetRework = T.scale(reworkBase, reworkProbability * config.reworkFraction);

    labor = T.add(labor, packetLabor);
    reviewer = T.add(reviewer, packetReviewer);
    qa = T.add(qa, packetQa);
    securityReview = T.add(securityReview, packetSecurity);
    rework = T.add(rework, packetRework);
    aiFallbackTotal = T.add(aiFallbackTotal, packetAiFallback);
    totalAiShareHoursExpected += packetAiHours.expected;

    perPacket.set(packet.id, {
      nonAi: T.sum([packetLabor, packetReviewer, packetQa, packetSecurity, packetRework]),
      aiFallback: packetAiFallback,
      aiShareHoursExpected: packetAiHours.expected,
    });
  }

  // AI bucket: the three-layer estimate's attributed total when available,
  // else the accumulated labeled fallback.
  const ai = plansHasAiWork && aiCompute ? aiCompute : aiFallbackTotal;

  if (plansHasAiWork) {
    if (aiCompute) {
      assumptions.push(
        "AI compute from the three-layer usage estimate; see the AI operating plan.",
      );
    }
    assumptions.push(
      "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
    );
    if (config.aiOrchestrationFraction > 0) {
      assumptions.push(
        `AI orchestration: ${config.aiOrchestrationFraction} human hours per AI effort-hour (~${Math.round(totalOrchestrationHours)}h at avg $${avgHumanRate.toFixed(0)}/h) priced as engineering labor — specification, steering, integration, and acceptance beyond formal review. Asserted constant, not yet calibrated.`,
      );
    }
  }

  // Mentorship: hours/week over the plan duration at the mentor's rate.
  let mentor = T.zero();
  for (const m of plan.mentorships) {
    const mentorResource = resourceByRef.get(m.mentorRef);
    const rate = mentorResource?.profile.hourlyCostUsd;
    if (!rate) {
      warnings.push(`Mentor ${m.mentorRef} has no hourly rate; mentorship cost unpriced.`);
      continue;
    }
    mentor = T.add(mentor, T.mul(T.scale(durationWeeks, m.hoursPerWeek), rate));
  }

  // Coordination: k * n(n-1)/2 * avgHumanRate * weeks, n = human heads.
  const humanResources = plan.resources.filter((r) => r.profile.type !== "ai_agent");
  const humanHeads = humanResources.reduce((sum, r) => sum + r.quantity, 0);
  const ratedHumans = humanResources.filter((r) => r.profile.hourlyCostUsd);
  const avgRate =
    ratedHumans.length > 0
      ? ratedHumans.reduce((sum, r) => sum + (r.profile.hourlyCostUsd?.expected ?? 0), 0) / ratedHumans.length
      : 0;
  const pairs = (humanHeads * (humanHeads - 1)) / 2;
  const coordination = T.scale(durationWeeks, config.coordinationFactorK * pairs * avgRate);
  if (pairs > 0) {
    assumptions.push(
      `Coordination overhead: k=${config.coordinationFactorK} across ${humanHeads} people at avg $${avgRate.toFixed(0)}/h.`,
    );
  }

  // Per-packet rollup: the plan-level AI bucket is allocated across the
  // AI-assigned packets proportionally to their AI share-hours, so
  // sum(packetCosts) + coordination + mentor reconciles to total exactly
  // (before rounding).
  const packetCosts: Record<string, Triplet> = {};
  const aiAssignedPackets = new Set(
    plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );
  for (const packet of plan.packets) {
    const acc = perPacket.get(packet.id)!;
    let packetAi: Triplet;
    if (plansHasAiWork && aiCompute) {
      // Weight by expected AI share-hours; when every AI-assigned packet
      // has zero expected effort (degenerate input), split evenly so the
      // bucket still reconciles.
      const weight =
        totalAiShareHoursExpected > 0
          ? acc.aiShareHoursExpected / totalAiShareHoursExpected
          : aiAssignedPackets.has(packet.id)
            ? 1 / aiAssignedPackets.size
            : 0;
      packetAi = T.scale(ai, weight);
    } else {
      packetAi = acc.aiFallback;
    }
    packetCosts[packet.id] = T.round(T.add(acc.nonAi, packetAi));
  }

  const buckets = {
    labor: T.round(labor),
    ai: T.round(ai),
    mentor: T.round(mentor),
    reviewer: T.round(reviewer),
    qa: T.round(qa),
    securityReview: T.round(securityReview),
    coordination: T.round(coordination),
    rework: T.round(rework),
  };

  return {
    ...buckets,
    total: T.round(
      T.sum([
        buckets.labor,
        buckets.ai,
        buckets.mentor,
        buckets.reviewer,
        buckets.qa,
        buckets.securityReview,
        buckets.coordination,
        buckets.rework,
      ]),
    ),
    packetCosts,
    assumptions,
    warnings,
  };
}
