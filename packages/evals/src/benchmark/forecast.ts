/**
 * THE FORECAST-BEFORE-EXECUTION STEP.
 *
 * ===========================================================================
 * WHY THIS IS A SEPARATE, DETERMINISTIC, MANIFEST-ONLY FUNCTION
 * ===========================================================================
 *
 * The single thing a benchmark must not do is forecast with knowledge of the
 * outcome. Structure, not discipline, is what prevents it here:
 *
 *   - `forecastForManifest` takes a MANIFEST and pricing. There is no
 *     parameter through which an outcome could reach it, so it cannot use one
 *     even by mistake.
 *   - Its output carries `generatedBeforeExecution: true`, which the record
 *     contract declares as `z.literal(true)` — a post-hoc forecast is not
 *     merely discouraged, it is unrepresentable.
 *   - It is pure: same manifest, same pricing, same forecast, bit for bit.
 *     `inputsDigest` is the digest of exactly the inputs used, so "the same
 *     forecast was used for all three repetitions" is checkable rather than
 *     claimed.
 *
 * ===========================================================================
 * WHAT IT USES, AND WHAT THAT MEANS
 * ===========================================================================
 *
 * It calls the SAME `estimateAiUsage` the product calls — Layer 1 through
 * Layer 3, with the same benchmark constants and the same validation. That is
 * the point: a benchmark that ran a special estimator would measure the
 * special estimator.
 *
 * The manifest's effort estimates are human guesses (see `tasks.ts`), and the
 * forecast is proportional to them. This is not a defect of the harness — it
 * is how the product works when a customer supplies a backlog — but it does
 * mean a large forecast error could come from the effort estimate rather than
 * from the token model. `actual active agent-hours` in the measured outcome
 * is what separates the two, which is why it is one of the six required
 * fields rather than an optional detail.
 */
import {
  estimateAiUsage,
  type AiModelPricing,
  type AiUsageEstimate,
  type Assignment,
  type WorkPacket,
} from "@cba/core";
import type { BenchmarkForecast, BenchmarkRunManifest, Triplet } from "@cba/contracts";

import { digestOf } from "./digest";

/** Resource refs. Only their distinctness matters to the estimator. */
const AI_REF = "benchmark-agent";
const HUMAN_REF = "benchmark-reviewer";

/**
 * Uncertainty applied to an authored effort estimate when turning it into the
 * optimistic/pessimistic band the engine takes. 1.4 matches the ratio the
 * accuracy framework's fixtures use, so a benchmark forecast and an accuracy
 * fixture forecast are not made under different uncertainty conventions.
 */
const EFFORT_UNCERTAINTY = 1.4;

/** Working days per week, for turning planned days into the engine's weeks. */
const WORKING_DAYS_PER_WEEK = 5;

export interface ForecastOptions {
  /**
   * The rates the operator is actually billed at. REQUIRED and never
   * defaulted: a harness that silently supplied list prices would emit a cost
   * forecast nobody chose, and the first thing a real record compares against
   * is a bill.
   */
  pricing: AiModelPricing;
  /** Engine identity stamped on the forecast. */
  engineId?: string;
  engineVersion: string;
}

export function benchmarkPackets(manifest: BenchmarkRunManifest): WorkPacket[] {
  return manifest.task.backlog.map((item) => {
    const effort = item.estimatedEffortHours ?? fallbackEffortHours(manifest);
    return {
      id: item.id,
      taskRefs: [item.id],
      category: item.category ?? "feature",
      effortHours: {
        optimistic: round2(effort / EFFORT_UNCERTAINTY),
        expected: effort,
        pessimistic: round2(effort * EFFORT_UNCERTAINTY),
      },
      aiSuitability: item.aiSuitability ?? 0.8,
      reviewIntensity: item.reviewIntensity,
      requiredSkills: [],
      securitySensitivity: "none" as const,
      dependencies: [],
    };
  });
}

/**
 * Every packet is AI-executed. The benchmark measures agent consumption, so a
 * packet a human executes would contribute nothing to compare against — and
 * mixing the two would make the forecast error a blend of two things.
 */
export function benchmarkAssignments(manifest: BenchmarkRunManifest): Assignment[] {
  return manifest.task.backlog.map((item) => ({
    packetId: item.id,
    resourceRef: AI_REF,
    share: 1,
    executionMode: "ai_generation" as const,
  }));
}

/**
 * Effort for a backlog item that carries no estimate: the task-level estimate
 * spread evenly, or — if the task carries none either — a refusal. There is
 * no default hour count in this file, because a defaulted effort estimate
 * produces a forecast that looks measured.
 */
function fallbackEffortHours(manifest: BenchmarkRunManifest): number {
  const total = manifest.task.humanEquivalentEffortHours;
  if (total === undefined) {
    throw new Error(
      `task "${manifest.task.id}" has a backlog item with no estimatedEffortHours and no task-level humanEquivalentEffortHours; ` +
        "the harness will not invent one.",
    );
  }
  return round2(total / manifest.task.backlog.length);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function tripletOf(estimate: Triplet): Triplet {
  return {
    optimistic: estimate.optimistic,
    expected: estimate.expected,
    pessimistic: estimate.pessimistic,
  };
}

/** The exact inputs the forecast was computed from. Digested, not described. */
export function forecastInputs(manifest: BenchmarkRunManifest, options: ForecastOptions) {
  const durationWeeksExpected = Math.max(
    0.2,
    round2(manifest.executionStrategy.plannedDurationDays / WORKING_DAYS_PER_WEEK),
  );
  return {
    templateId: manifest.executionStrategy.templateId,
    packets: benchmarkPackets(manifest),
    assignments: benchmarkAssignments(manifest),
    durationWeeks: {
      optimistic: round2(durationWeeksExpected / EFFORT_UNCERTAINTY),
      expected: durationWeeksExpected,
      pessimistic: round2(durationWeeksExpected * EFFORT_UNCERTAINTY),
    } satisfies Triplet,
    agentQuantity: manifest.executionStrategy.plannedAgents,
    modelId: manifest.agentConfig.modelId,
    /**
     * The scanned repository signals, when there are any. `unavailable` is
     * passed through as ABSENT rather than as an empty object, so the
     * estimator keeps its labeled benchmark and says so — which is the
     * correct behaviour for a repository nobody has scanned.
     */
    repositorySignals:
      manifest.repositorySignals.provenance === "unavailable"
        ? undefined
        : {
            provenance:
              manifest.repositorySignals.provenance === "scanned"
                ? ("connected_repository" as const)
                : ("fixture" as const),
            capturedAt: manifest.repositorySignals.capturedAt,
            sourceFileCount: manifest.repositorySignals.sourceFileCount,
            totalLinesOfCode: manifest.repositorySignals.totalLinesOfCode,
            linesOfCodeByLanguage: manifest.repositorySignals.linesOfCodeByLanguage,
            packageCount: manifest.repositorySignals.packageCount,
            deployableServiceCount: manifest.repositorySignals.deployableServiceCount,
            monorepo: manifest.repositorySignals.monorepo,
            dependencyCount: manifest.repositorySignals.dependencyCount,
            dependencyDepth: manifest.repositorySignals.dependencyDepth,
            testFileCount: manifest.repositorySignals.testFileCount,
            testCoverage: manifest.repositorySignals.testCoverage,
            buildSystems: manifest.repositorySignals.buildSystems,
            changedLinesLast90Days: manifest.repositorySignals.changedLinesLast90Days,
            changeSurfaceFileCount: manifest.repositorySignals.changeSurfaceFileCount,
            notes: manifest.repositorySignals.notes,
          },
    aiPricing: options.pricing,
  };
}

export interface BenchmarkForecastResult {
  forecast: BenchmarkForecast;
  /** The full estimate, for callers that want the audit trail and drivers. */
  estimate: AiUsageEstimate;
}

/**
 * Produce the forecast for a manifest. Deterministic and outcome-free.
 *
 * Throws when the plan has no AI-executed work: a benchmark task with nothing
 * for an agent to do is a setup error, and returning a zero forecast would
 * hide it until the comparison.
 */
export function forecastForManifest(
  manifest: BenchmarkRunManifest,
  options: ForecastOptions,
): BenchmarkForecastResult {
  const inputs = forecastInputs(manifest, options);
  const estimate = estimateAiUsage(inputs);
  if (!estimate) {
    throw new Error(
      `no AI-executed work in benchmark task "${manifest.task.id}"; nothing to forecast`,
    );
  }

  const forecast: BenchmarkForecast = {
    engineId: options.engineId ?? "cba-core-estimate-ai-usage",
    engineVersion: options.engineVersion,
    generatedBeforeExecution: true,
    totalTokens: tripletOf(estimate.workload.totalTokens),
    costUsd: tripletOf(estimate.cost.attributedTotal),
    agentHours: tripletOf(estimate.workload.agentHoursRange),
    loops: tripletOf(estimate.workload.loopsRange),
    aiItemCount: estimate.workload.aiItemCount,
    durationDays: {
      optimistic: round2(inputs.durationWeeks.optimistic * WORKING_DAYS_PER_WEEK),
      expected: round2(inputs.durationWeeks.expected * WORKING_DAYS_PER_WEEK),
      pessimistic: round2(inputs.durationWeeks.pessimistic * WORKING_DAYS_PER_WEEK),
    },
    validationStatus: estimate.validation.status,
    assumptions: estimate.assumptions.map((assumption) => ({
      text: assumption.text.slice(0, 1000),
      source: assumption.source,
    })),
    inputsDigest: digestOf(inputs),
  };

  return { forecast, estimate };
}
