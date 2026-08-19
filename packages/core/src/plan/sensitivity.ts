/**
 * Plan-level sensitivity analysis: vary one parameter at a time, re-run the
 * full scenario pipeline, and report which assumptions can flip the
 * recommendation and how strongly they move cost/duration.
 *
 * Same flip-threshold approach as the original option-level sensitivity
 * module, generalized to execution plans.
 */
import { DEFAULT_PLAN_COST_CONFIG } from "./cost";
import { generateScenarios, type ScenarioInputs } from "./scenario";

export type PlanSensitivityVariable =
  | "labor_rates"
  | "effort_estimates"
  | "ai_suitability"
  | "ai_model_price"
  | "ai_orchestration"
  | "reviewer_capacity"
  | "mentor_capacity"
  | "scope_pct"
  | "uncertainty_spread";

export const DEFAULT_PLAN_SENSITIVITY_VARIABLES: PlanSensitivityVariable[] = [
  "labor_rates",
  "effort_estimates",
  "ai_suitability",
  "ai_model_price",
  "ai_orchestration",
  "reviewer_capacity",
  "mentor_capacity",
  "uncertainty_spread",
];

export interface PlanSensitivityDriver {
  variable: PlanSensitivityVariable;
  description: string;
  /** Multiplier at which the recommended plan changes; null if none found. */
  flipMultiplier: number | null;
  /** Max relative change in recommended-plan expected cost across probes. */
  maxCostImpactPct: number;
  /** Max relative change in recommended-plan expected duration across probes. */
  maxDurationImpactPct: number;
}

const PROBE_MULTIPLIERS = [0.5, 0.75, 1.25, 1.5, 2];

const DESCRIPTIONS: Record<PlanSensitivityVariable, string> = {
  labor_rates: "Loaded hourly labor rates",
  effort_estimates: "Work-packet effort estimates",
  ai_suitability: "Share of work suitable for AI execution",
  ai_model_price: "AI model token pricing",
  ai_orchestration: "Human orchestration hours per AI effort-hour",
  reviewer_capacity: "Available reviewer hours per week",
  mentor_capacity: "Available mentor hours per week",
  scope_pct: "Scope percentage",
  uncertainty_spread: "Estimate uncertainty spread",
};

export function runPlanSensitivity(
  inputs: ScenarioInputs,
  variables: PlanSensitivityVariable[] = DEFAULT_PLAN_SENSITIVITY_VARIABLES,
): PlanSensitivityDriver[] {
  const base = generateScenarios(inputs);
  const baseRecommendedTemplate = templateOf(base.recommendedPlanId);
  const baseCost = base.candidates.find((c) => c.plan.id === base.recommendedPlanId)?.cost.total.expected ?? 0;
  const baseDuration =
    base.candidates.find((c) => c.plan.id === base.recommendedPlanId)?.timeline.durationWeeks.expected ?? 0;

  const drivers: PlanSensitivityDriver[] = [];

  for (const variable of variables) {
    let flipMultiplier: number | null = null;
    let maxCostImpactPct = 0;
    let maxDurationImpactPct = 0;

    for (const multiplier of PROBE_MULTIPLIERS) {
      const probed = generateScenarios(applyMultiplier(inputs, variable, multiplier));
      const probedTemplate = templateOf(probed.recommendedPlanId);
      if (flipMultiplier === null && probedTemplate !== baseRecommendedTemplate) {
        flipMultiplier = multiplier;
      }
      const probedRecommended = probed.candidates.find((c) => c.plan.id === probed.recommendedPlanId);
      if (probedRecommended && baseCost > 0) {
        maxCostImpactPct = Math.max(
          maxCostImpactPct,
          Math.abs(probedRecommended.cost.total.expected - baseCost) / baseCost,
        );
      }
      if (probedRecommended && baseDuration > 0) {
        maxDurationImpactPct = Math.max(
          maxDurationImpactPct,
          Math.abs(probedRecommended.timeline.durationWeeks.expected - baseDuration) / baseDuration,
        );
      }
    }

    drivers.push({
      variable,
      description: DESCRIPTIONS[variable],
      flipMultiplier,
      maxCostImpactPct: Math.round(maxCostImpactPct * 1000) / 1000,
      maxDurationImpactPct: Math.round(maxDurationImpactPct * 1000) / 1000,
    });
  }

  return drivers.sort(
    (a, b) =>
      b.maxCostImpactPct + b.maxDurationImpactPct - (a.maxCostImpactPct + a.maxDurationImpactPct) ||
      a.variable.localeCompare(b.variable),
  );
}

function templateOf(planId: string | null): string | null {
  return planId ? planId.split("@")[0] : null;
}

/** Pure input transformation per variable; never mutates the original. */
export function applyMultiplier(
  inputs: ScenarioInputs,
  variable: PlanSensitivityVariable,
  multiplier: number,
): ScenarioInputs {
  switch (variable) {
    case "labor_rates":
      return {
        ...inputs,
        profiles: inputs.profiles.map((p) =>
          p.hourlyCostUsd
            ? { ...p, hourlyCostUsd: scaleTriplet(p.hourlyCostUsd, multiplier) }
            : p,
        ),
      };
    case "effort_estimates":
      return {
        ...inputs,
        packets: inputs.packets.map((p) => ({
          ...p,
          effortHours: scaleTriplet(p.effortHours, multiplier),
        })),
      };
    case "ai_suitability":
      return {
        ...inputs,
        packets: inputs.packets.map((p) => ({
          ...p,
          aiSuitability: clamp01(p.aiSuitability * multiplier),
        })),
      };
    case "ai_model_price":
      return {
        ...inputs,
        aiPricing: inputs.aiPricing
          ? {
              inputPer1M: inputs.aiPricing.inputPer1M * multiplier,
              outputPer1M: inputs.aiPricing.outputPer1M * multiplier,
            }
          : null,
      };
    case "ai_orchestration": {
      // The orchestration fraction is an asserted constant, not a calibrated
      // fact. Probing it 0.5x-2x bounds the assumption per analysis: the
      // sensitivity output reports whether the recommendation would flip
      // anywhere in [half, double] the default, instead of the constant
      // silently reading as company-confirmed.
      const base = inputs.costConfig ?? DEFAULT_PLAN_COST_CONFIG;
      return {
        ...inputs,
        costConfig: { ...base, aiOrchestrationFraction: base.aiOrchestrationFraction * multiplier },
      };
    }
    case "reviewer_capacity":
      return {
        ...inputs,
        policy: {
          ...inputs.policy,
          reviewerHoursPerWeekAvailable: inputs.policy.reviewerHoursPerWeekAvailable * multiplier,
        },
        profiles: inputs.profiles.map((p) =>
          p.reviewHoursPerWeek !== undefined
            ? { ...p, reviewHoursPerWeek: p.reviewHoursPerWeek * multiplier }
            : p,
        ),
      };
    case "mentor_capacity":
      return {
        ...inputs,
        policy: {
          ...inputs.policy,
          mentorHoursPerWeekAvailable: inputs.policy.mentorHoursPerWeekAvailable * multiplier,
        },
        profiles: inputs.profiles.map((p) =>
          p.mentorHoursPerWeek !== undefined
            ? { ...p, mentorHoursPerWeek: p.mentorHoursPerWeek * multiplier }
            : p,
        ),
      };
    case "scope_pct":
      // Scope selects whole DELIVERABLES; it never thins an item. Probing
      // it pins the engine's scope ladder to the probed rung so the same
      // `applyScope` selection runs — scaling packet effort here (what this
      // case used to do) modelled "do all the work for less", which is a
      // productivity assumption, not a scope decision. Multipliers at or
      // above 1 clamp to the full backlog: there is no scope above 100%.
      return { ...inputs, scopeLadder: [Math.min(1, Math.max(0.01, multiplier))] };
    case "uncertainty_spread": {
      // Widen/narrow ranges around the expected value without moving it.
      return {
        ...inputs,
        packets: inputs.packets.map((p) => ({
          ...p,
          effortHours: widenTriplet(p.effortHours, multiplier),
        })),
      };
    }
  }
}

function scaleTriplet(t: { optimistic: number; expected: number; pessimistic: number }, k: number) {
  return { optimistic: t.optimistic * k, expected: t.expected * k, pessimistic: t.pessimistic * k };
}

function widenTriplet(t: { optimistic: number; expected: number; pessimistic: number }, k: number) {
  return {
    optimistic: Math.max(0, t.expected - (t.expected - t.optimistic) * k),
    expected: t.expected,
    pessimistic: t.expected + (t.pessimistic - t.expected) * k,
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
