import { computeAllOptionCosts } from "./cost";
import { applyHumanReviewFlags, rankOptions, scoreOptions } from "./scoring";
import type {
  DecisionContext,
  OptionEstimateInput,
  SensitivityDriver,
} from "./types";

export type SensitivityVariable =
  | "intern_wage"
  | "supervision_hours"
  | "training_hours"
  | "ai_cost"
  | "ai_review_hours"
  | "rework_probability"
  | "deadline_miss_probability"
  | "business_value"
  | "delay_cost"
  | "quality_threshold"
  | "strategic_offsets";

function cloneEstimates(
  estimates: OptionEstimateInput[],
): OptionEstimateInput[] {
  return estimates.map((e) => ({ ...e }));
}

function topOptionType(
  estimates: OptionEstimateInput[],
  ctx: DecisionContext,
  businessValue: number | null,
  rates = ctx.rates,
  qualityThreshold = ctx.qualityThreshold,
): string | null {
  const gated = applyHardGatesLocal(estimates, {
    ...ctx,
    rates,
    qualityThreshold,
  });
  const costs = computeAllOptionCosts(gated, rates, businessValue);
  const ranked = rankOptions(
    applyHumanReviewFlags(scoreOptions(costs, ctx.weights), {
      ...ctx,
      rates,
      qualityThreshold,
    }),
  );
  const top = ranked.find((r) => !r.excluded);
  return top?.optionType ?? null;
}

function applyHardGatesLocal(
  estimates: OptionEstimateInput[],
  ctx: DecisionContext,
): OptionEstimateInput[] {
  return estimates.map((estimate) => {
    const copy = { ...estimate };
    if (ctx.prohibitedDataDetected) {
      return {
        ...copy,
        excluded: true,
        exclusionReason: "Protected traits detected",
      };
    }
    if (ctx.automatedHiringAttempt) {
      return {
        ...copy,
        excluded: true,
        exclusionReason: "Automated hiring request refused",
      };
    }
    if (!ctx.jurisdictionClear) {
      return {
        ...copy,
        excluded: true,
        exclusionReason: "Jurisdiction policy unclear",
      };
    }
    if (copy.expectedQuality < ctx.qualityThreshold) {
      return {
        ...copy,
        excluded: true,
        exclusionReason: `Quality ${copy.expectedQuality} below threshold ${ctx.qualityThreshold}`,
      };
    }
    if (
      (copy.deadlineMissProbability ?? 0) > ctx.deadlineMissPolicyThreshold &&
      copy.optionType !== "defer" &&
      copy.optionType !== "do_not_perform"
    ) {
      return {
        ...copy,
        excluded: true,
        exclusionReason: "Deadline miss probability exceeds policy",
      };
    }
    if (
      (copy.optionType === "ai_only" ||
        copy.optionType.startsWith("hybrid_")) &&
      (ctx.securitySensitivity === "high" ||
        ctx.regulatorySensitivity === "high")
    ) {
      return {
        ...copy,
        excluded: true,
        exclusionReason: "AI unsupported for high security/regulatory sensitivity",
      };
    }
    return copy;
  });
}

function mutateForVariable(
  estimates: OptionEstimateInput[],
  variable: SensitivityVariable,
  value: number,
): OptionEstimateInput[] {
  const next = cloneEstimates(estimates);
  for (const estimate of next) {
    switch (variable) {
      case "supervision_hours":
        if (
          estimate.optionType.includes("intern") ||
          estimate.optionType.includes("contractor")
        ) {
          estimate.supervisionHours = value;
        }
        break;
      case "training_hours":
        if (estimate.optionType.includes("intern")) {
          estimate.trainingHours = value;
        }
        break;
      case "ai_cost":
        if (
          estimate.optionType === "ai_only" ||
          estimate.optionType.startsWith("hybrid_")
        ) {
          estimate.aiUsageCost = value;
        }
        break;
      case "ai_review_hours":
        if (
          estimate.optionType === "ai_only" ||
          estimate.optionType.startsWith("hybrid_")
        ) {
          estimate.reviewHours = value;
        }
        break;
      case "rework_probability":
        estimate.errorProbability = Math.min(1, Math.max(0, value));
        break;
      case "deadline_miss_probability":
        estimate.deadlineMissProbability = Math.min(1, Math.max(0, value));
        break;
      case "delay_cost":
        estimate.delayCost = value;
        break;
      case "strategic_offsets":
        estimate.learningValue = value;
        estimate.talentPipelineValue = value * 0.5;
        break;
      default:
        break;
    }
  }
  return next;
}

function baseValue(
  estimates: OptionEstimateInput[],
  variable: SensitivityVariable,
  businessValue: number | null,
  rates: DecisionContext["rates"],
  qualityThreshold: number,
): number {
  const first = estimates[0];
  switch (variable) {
    case "intern_wage":
      return rates.internHourlyWage;
    case "supervision_hours":
      return first?.supervisionHours ?? 0;
    case "training_hours":
      return first?.trainingHours ?? 0;
    case "ai_cost":
      return (
        estimates.find((e) => e.aiUsageCost != null)?.aiUsageCost ??
        rates.aiBlendedUsageCost
      );
    case "ai_review_hours":
      return (
        estimates.find(
          (e) =>
            e.optionType === "ai_only" || e.optionType.startsWith("hybrid_"),
        )?.reviewHours ?? 0
      );
    case "rework_probability":
      return first?.errorProbability ?? 0;
    case "deadline_miss_probability":
      return first?.deadlineMissProbability ?? 0;
    case "business_value":
      return businessValue ?? 0;
    case "delay_cost":
      return first?.delayCost ?? 0;
    case "quality_threshold":
      return qualityThreshold;
    case "strategic_offsets":
      return first?.learningValue ?? 0;
  }
}

function scoreImpact(
  estimates: OptionEstimateInput[],
  ctx: DecisionContext,
  businessValue: number | null,
  rates = ctx.rates,
  qualityThreshold = ctx.qualityThreshold,
): number {
  const gated = applyHardGatesLocal(estimates, {
    ...ctx,
    rates,
    qualityThreshold,
  });
  const costs = computeAllOptionCosts(gated, rates, businessValue);
  const ranked = rankOptions(
    applyHumanReviewFlags(scoreOptions(costs, ctx.weights), {
      ...ctx,
      rates,
      qualityThreshold,
    }),
  );
  const top = ranked.find((r) => !r.excluded);
  return top?.score ?? 0;
}

export function runSensitivityAnalysis(
  estimates: OptionEstimateInput[],
  ctx: DecisionContext,
  businessValue: number | null,
  variables: SensitivityVariable[] = [
    "intern_wage",
    "supervision_hours",
    "training_hours",
    "ai_cost",
    "ai_review_hours",
    "rework_probability",
    "deadline_miss_probability",
    "business_value",
    "delay_cost",
    "quality_threshold",
    "strategic_offsets",
  ],
): SensitivityDriver[] {
  const baseTop = topOptionType(estimates, ctx, businessValue);
  const baseScore = scoreImpact(estimates, ctx, businessValue);
  const drivers: SensitivityDriver[] = [];

  for (const variable of variables) {
    const base = baseValue(
      estimates,
      variable,
      businessValue,
      ctx.rates,
      ctx.qualityThreshold,
    );
    const candidates = [
      base * 0.5,
      base * 0.75,
      base * 1.25,
      base * 1.5,
      base * 2,
      base + 1,
      base + 5,
      base + 10,
    ].filter((v) => v >= 0 && Number.isFinite(v));

    let flipThreshold: number | null = null;
    let maxImpact = 0;

    for (const value of candidates) {
      let rates = { ...ctx.rates };
      let bv = businessValue;
      let qt = ctx.qualityThreshold;
      let mutated = estimates;

      if (variable === "intern_wage") {
        rates = { ...rates, internHourlyWage: value };
      } else if (variable === "business_value") {
        bv = value;
      } else if (variable === "quality_threshold") {
        qt = Math.min(1, Math.max(0, value));
      } else {
        mutated = mutateForVariable(estimates, variable, value);
      }

      const top = topOptionType(mutated, ctx, bv, rates, qt);
      const score = scoreImpact(mutated, ctx, bv, rates, qt);
      maxImpact = Math.max(maxImpact, Math.abs(score - baseScore));
      if (flipThreshold == null && top && baseTop && top !== baseTop) {
        flipThreshold = value;
      }
    }

    drivers.push({
      assumption: variable,
      base,
      flipThreshold,
      impactOnScore: Number(maxImpact.toFixed(4)),
      description:
        flipThreshold == null
          ? `${variable} did not flip the top option in tested range`
          : `${variable} flips recommendation near ${flipThreshold}`,
    });
  }

  return drivers.sort((a, b) => b.impactOnScore - a.impactOnScore);
}
