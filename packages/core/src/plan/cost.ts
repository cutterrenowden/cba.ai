/**
 * Deterministic plan cost engine. Prices an execution plan per work packet
 * and assignment, in USD triplets. Every user-visible number comes from
 * here (never from an LLM); assumptions and fallbacks are reported, never
 * silent.
 */
import type { Triplet } from "@cba/contracts";

import { T } from "./triplet";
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
  /** Token throughput assumption per human-equivalent effort hour. */
  aiTokensPerEffortHour: { input: number; output: number };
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
  /** Blended $/effort-hour when model pricing is unavailable. */
  fallbackAiUsdPerEffortHour: number;
  /** Rate used for review steps whose resource has no configured rate. */
  fallbackReviewerHourlyUsd: number;
}

export const DEFAULT_PLAN_COST_CONFIG: PlanCostConfig = {
  coordinationFactorK: 0.05,
  minAiReviewHours: { optimistic: 1, expected: 2, pessimistic: 4 },
  internEffortMultiplier: 1.5,
  reworkProbabilityByCategory: {},
  defaultReworkProbability: 0.15,
  reworkFraction: 0.3,
  aiTokensPerEffortHour: { input: 30_000, output: 15_000 },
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
  assumptions: string[];
  warnings: string[];
}

export function computePlanCost(
  plan: ExecutionPlanInput,
  durationWeeks: Triplet,
  aiPricing: AiModelPricing | null,
  config: PlanCostConfig = DEFAULT_PLAN_COST_CONFIG,
): PlanCostBreakdown {
  const resourceByRef = new Map(plan.resources.map((r) => [r.ref, r]));
  const assumptions: string[] = [];
  const warnings: string[] = [];

  let labor = T.zero();
  let ai = T.zero();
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

  let plansHasAiWork = false;
  let totalOrchestrationHours = 0;
  for (const packet of plan.packets) {
    let packetLabor = T.zero();
    let packetAi = T.zero();
    let packetAiHours = T.zero();
    let hasAiWork = false;

    for (const assignment of plan.assignments.filter((a) => a.packetId === packet.id)) {
      const resource = resourceByRef.get(assignment.resourceRef);
      if (!resource) continue; // validateExecutionPlan guarantees existence
      const shareHours = T.scale(packet.effortHours, assignment.share * plan.scopePct);

      if (assignment.executionMode === "ai_generation") {
        hasAiWork = true;
        plansHasAiWork = true;
        packetAiHours = T.add(packetAiHours, shareHours);
        const reliability = resource.profile.aiModel?.reliability ?? 0.9;
        const retryFactor = 1 / reliability;
        if (aiPricing) {
          const inputCost = T.scale(shareHours, (config.aiTokensPerEffortHour.input / 1_000_000) * aiPricing.inputPer1M);
          const outputCost = T.scale(shareHours, (config.aiTokensPerEffortHour.output / 1_000_000) * aiPricing.outputPer1M);
          packetAi = T.add(packetAi, T.scale(T.add(inputCost, outputCost), retryFactor));
          assumptions.push(
            `AI cost for ${packet.id}: ${config.aiTokensPerEffortHour.input / 1000}k in / ${config.aiTokensPerEffortHour.output / 1000}k out tokens per effort hour, retry factor ${retryFactor.toFixed(2)} from model reliability ${reliability}.`,
          );
        } else {
          packetAi = T.add(packetAi, T.scale(shareHours, config.fallbackAiUsdPerEffortHour * retryFactor));
          warnings.push(
            `Model pricing unavailable for ${packet.id}; used fallback blended rate $${config.fallbackAiUsdPerEffortHour}/effort-hour.`,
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
      if (step.kind === "qa") qa = T.add(qa, cost);
      else if (step.kind === "security_review") securityReview = T.add(securityReview, cost);
      else {
        reviewer = T.add(reviewer, cost);
        humanReviewHours = T.add(humanReviewHours, step.hours);
      }
    }

    if (hasAiWork && humanReviewHours.expected < config.minAiReviewHours.expected) {
      const shortfall = {
        optimistic: Math.max(0, config.minAiReviewHours.optimistic - humanReviewHours.optimistic),
        expected: Math.max(0, config.minAiReviewHours.expected - humanReviewHours.expected),
        pessimistic: Math.max(0, config.minAiReviewHours.pessimistic - humanReviewHours.pessimistic),
      };
      reviewer = T.add(reviewer, T.scale(shortfall, config.fallbackReviewerHourlyUsd));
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
    rework = T.add(rework, T.scale(reworkBase, reworkProbability * config.reworkFraction));

    labor = T.add(labor, packetLabor);
    ai = T.add(ai, packetAi);
  }

  if (plansHasAiWork) {
    assumptions.push(
      "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
    );
    if (config.aiOrchestrationFraction > 0) {
      assumptions.push(
        `AI orchestration: ${config.aiOrchestrationFraction} human hours per AI effort-hour (~${Math.round(totalOrchestrationHours)}h at avg $${avgHumanRate.toFixed(0)}/h) priced as engineering labor — specification, steering, integration, and acceptance beyond formal review. Asserted constant, not yet calibrated.`,
      );
    }
    const aiModelIds = [
      ...new Set(
        plan.resources
          .filter((r) => r.profile.type === "ai_agent" && r.profile.aiModel?.id)
          .map((r) => r.profile.aiModel!.id),
      ),
    ];
    if (aiPricing && aiModelIds.length > 0) {
      assumptions.push(
        `AI usage priced for ${aiModelIds.join(", ")} at $${aiPricing.inputPer1M}/1M input and $${aiPricing.outputPer1M}/1M output tokens (pricing snapshot; effective date on the analysis). Cached-token discounts are not modeled.`,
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
    assumptions,
    warnings,
  };
}
