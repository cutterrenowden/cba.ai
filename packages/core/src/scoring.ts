import type {
  CostResult,
  DecisionContext,
  RankedOption,
  ScoringWeights,
} from "./types";
import { DEFAULT_SCORING_WEIGHTS } from "./types";

function normalizeHigherBetter(
  value: number,
  min: number,
  max: number,
): number {
  if (max === min) return 0.5;
  return (value - min) / (max - min);
}

function normalizeLowerBetter(
  value: number,
  min: number,
  max: number,
): number {
  if (max === min) return 0.5;
  return 1 - (value - min) / (max - min);
}

export function scoreOptions(
  results: CostResult[],
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
): RankedOption[] {
  const eligible = results.filter((r) => !r.excluded);
  if (eligible.length === 0) {
    return results.map((r) => ({
      ...r,
      score: 0,
      scoreBreakdown: {},
      requiresHumanReview: true,
      mainDrivers: [r.exclusionReason ?? "Excluded by hard gate"],
    }));
  }

  const costs = eligible.map((r) => r.expectedTotalCost);
  const times = eligible.map((r) => r.expectedTimeHours);
  const strategic = eligible.map(
    (r) => r.components.strategicValueOffset,
  );
  const learning = eligible.map((r) => r.components.strategicValueOffset);
  const minCost = Math.min(...costs);
  const maxCost = Math.max(...costs);
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);
  const maxStrategic = Math.max(...strategic, 1);
  const maxLearning = Math.max(...learning, 1);

  const weightSum =
    weights.cost +
    weights.speed +
    weights.quality +
    weights.risk +
    weights.strategic +
    weights.learning +
    weights.confidence;

  return results.map((r) => {
    if (r.excluded) {
      return {
        ...r,
        score: -1,
        scoreBreakdown: {},
        requiresHumanReview: true,
        mainDrivers: [r.exclusionReason ?? "Excluded"],
      };
    }

    const costScore = normalizeLowerBetter(
      r.expectedTotalCost,
      minCost,
      maxCost,
    );
    const speedScore = normalizeLowerBetter(
      r.expectedTimeHours,
      minTime,
      maxTime,
    );
    const qualityScore = r.expectedQuality;
    const riskScore = 1 - r.riskScore;
    const strategicScore =
      r.components.strategicValueOffset / maxStrategic;
    const learningScore =
      r.components.strategicValueOffset / maxLearning;
    const confidenceScore = r.confidence;

    const scoreBreakdown = {
      cost: costScore,
      speed: speedScore,
      quality: qualityScore,
      risk: riskScore,
      strategic: strategicScore,
      learning: learningScore,
      confidence: confidenceScore,
    };

    const score =
      (weights.cost * costScore +
        weights.speed * speedScore +
        weights.quality * qualityScore +
        weights.risk * riskScore +
        weights.strategic * strategicScore +
        weights.learning * learningScore +
        weights.confidence * confidenceScore) /
      (weightSum || 1);

    const mainDrivers = Object.entries(scoreBreakdown)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, v]) => `${k}=${v.toFixed(2)}`);

    return {
      ...r,
      score,
      scoreBreakdown,
      requiresHumanReview: false,
      mainDrivers,
    };
  });
}

export function applyHumanReviewFlags(
  ranked: RankedOption[],
  ctx: DecisionContext,
): RankedOption[] {
  return ranked.map((option) => {
    const reasons: string[] = [];
    if (ctx.affectsPeopleOrStaffing) {
      reasons.push("Recommendation may affect staffing or task assignment.");
    }
    if (option.confidence < ctx.confidenceReviewThreshold) {
      reasons.push(
        `Confidence ${option.confidence.toFixed(2)} below review threshold ${ctx.confidenceReviewThreshold}.`,
      );
    }
    if (
      ctx.regulatorySensitivity === "medium" ||
      ctx.regulatorySensitivity === "high" ||
      ctx.securitySensitivity === "medium" ||
      ctx.securitySensitivity === "high"
    ) {
      reasons.push("Medium/high regulatory or security sensitivity.");
    }
    if (ctx.prohibitedDataDetected) {
      reasons.push("Prohibited data was detected in inputs.");
    }
    if (option.components.strategicValueOffset > 0) {
      reasons.push("Strategic offsets materially affect economics.");
    }
    if (option.warnings.length > 0) {
      reasons.push(...option.warnings);
    }

    const requiresHumanReview =
      option.requiresHumanReview ||
      reasons.length > 0 ||
      option.optionType.includes("intern") ||
      option.optionType.includes("employee") ||
      option.optionType.includes("contractor") ||
      option.optionType === "defer";

    return {
      ...option,
      requiresHumanReview,
      mainDrivers: [...option.mainDrivers, ...reasons.slice(0, 2)],
      warnings: Array.from(new Set([...option.warnings, ...reasons])),
    };
  });
}

export function rankOptions(ranked: RankedOption[]): RankedOption[] {
  return [...ranked].sort((a, b) => {
    if (a.excluded !== b.excluded) return a.excluded ? 1 : -1;
    return b.score - a.score;
  });
}
