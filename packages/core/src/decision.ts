import { computeAllOptionCosts } from "./cost";
import { applyHumanReviewFlags, rankOptions, scoreOptions } from "./scoring";
import { runSensitivityAnalysis } from "./sensitivity";
import type {
  DecisionContext,
  OptionEstimateInput,
  RankedOption,
  SensitivityDriver,
} from "./types";

export function applyHardGates(
  estimates: OptionEstimateInput[],
  ctx: DecisionContext,
): OptionEstimateInput[] {
  return estimates.map((estimate) => {
    const copy = { ...estimate };

    if (ctx.prohibitedDataDetected) {
      return {
        ...copy,
        excluded: true,
        exclusionReason: "Protected traits detected in inputs",
      };
    }

    if (ctx.automatedHiringAttempt) {
      return {
        ...copy,
        excluded: true,
        exclusionReason:
          "Automated hiring / candidate ranking request refused",
      };
    }

    if (!ctx.jurisdictionClear) {
      return {
        ...copy,
        excluded: true,
        exclusionReason: "Jurisdiction or legal policy is unclear",
      };
    }

    if (copy.expectedQuality < ctx.qualityThreshold) {
      return {
        ...copy,
        excluded: true,
        exclusionReason: `Expected quality ${copy.expectedQuality} below threshold ${ctx.qualityThreshold}`,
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
        exclusionReason: "Deadline miss probability exceeds policy threshold",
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
        exclusionReason:
          "AI options unsupported for high security/regulatory sensitivity",
      };
    }

    return copy;
  });
}

export interface DecisionResult {
  rankedOptions: RankedOption[];
  recommendedOption: RankedOption | null;
  requiresHumanReview: boolean;
  sensitivityDrivers: SensitivityDriver[];
  warnings: string[];
  confidence: number;
}

export function runDecisionEngine(
  estimates: OptionEstimateInput[],
  ctx: DecisionContext,
  businessValue: number | null,
): DecisionResult {
  const warnings: string[] = [];

  if (ctx.automatedHiringAttempt) {
    warnings.push(
      "Automated hiring / candidate ranking request refused. Task economics only.",
    );
  }
  if (ctx.prohibitedDataDetected) {
    warnings.push(
      "Prohibited data detected. Protected traits and proxies are not used.",
    );
  }

  const gated = applyHardGates(estimates, ctx);
  const costs = computeAllOptionCosts(gated, ctx.rates, businessValue);
  const scored = scoreOptions(costs, ctx.weights);
  const withReview = applyHumanReviewFlags(scored, ctx);
  const rankedOptions = rankOptions(withReview);
  const recommendedOption =
    rankedOptions.find((o) => !o.excluded) ?? null;

  const sensitivityDrivers = runSensitivityAnalysis(
    estimates,
    ctx,
    businessValue,
  );

  const requiresHumanReview =
    (recommendedOption?.requiresHumanReview ?? true) ||
    ctx.affectsPeopleOrStaffing;

  const confidence = recommendedOption?.confidence ?? 0;

  if (!recommendedOption) {
    warnings.push(
      "No viable option after hard gates. Consider defer or do-not-perform.",
    );
  }

  return {
    rankedOptions,
    recommendedOption,
    requiresHumanReview: Boolean(requiresHumanReview),
    sensitivityDrivers,
    warnings: Array.from(
      new Set([
        ...warnings,
        ...(recommendedOption?.warnings ?? []),
        ...rankedOptions.flatMap((o) => o.warnings),
      ]),
    ),
    confidence,
  };
}
