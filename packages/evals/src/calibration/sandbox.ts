/**
 * CALIBRATION SANDBOX: candidate constants against the current model, on
 * identical inputs, WITHOUT becoming the production default.
 *
 * A candidate here is an `AiUsageBenchmarks` object — the engine's designed
 * override seam (`PlanCostConfig.aiUsageBenchmarks`), which `evaluatePlan`
 * feeds to BOTH the estimator and the scheduler, exactly as a shipped
 * recalibration would. The sandbox runs CURRENT vs CANDIDATE over:
 *
 *   1. the three benchmark TASKS, through the same `estimateAiUsage` inputs
 *      the frozen forecasts used (`forecastInputs`), scored against the
 *      CONFIRMATORY measured medians (governance-ineligible runs excluded);
 *   2. the three large-plan FIXTURES, through `generateScenarios`, reporting
 *      every quantity the safety mandate lists (tokens, AI cost, agent
 *      hours, duration, human workload, review, routing, scope, bands,
 *      validation status) per comparable plan;
 *   3. the plan-level invariant battery under the candidate.
 *
 * Deterministic: no clock, no randomness; identical inputs give identical
 * reports. Nothing in here mutates any default.
 */
import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  DEFAULT_PLAN_COST_CONFIG,
  estimateAiUsage,
  generateScenarios,
  type AiUsageBenchmarks,
  type ScenarioInputs,
} from "@cba/core";
import { isBenchmarkEvidence, type BenchmarkExecutionRecord } from "@cba/contracts";

import { checkScenarioSet } from "../support/checks";
import { LARGE_PLAN_FIXTURES } from "../datasets/large-plans";
import { forecastInputs, type ForecastOptions } from "../benchmark/forecast";
import { buildRunManifest } from "../benchmark/manifest";
import { benchmarkTask } from "../benchmark/tasks";
import { measuredRepositorySlot } from "../benchmark/measured-repositories";
import { evidenceEligibility } from "../benchmark/evidence-eligibility";

export interface SandboxCandidate {
  id: string;
  name: string;
  /** Which model layer the change claims to inform (A–F in the phase map). */
  layer: string;
  rationale: string;
  benchmarks: AiUsageBenchmarks;
}

export interface TaskSideComparison {
  taskId: string;
  humanEquivalentEffortHours: number;
  current: TaskForecastSummary;
  candidate: TaskForecastSummary;
  /** Confirmatory measured medians; absent when no eligible run exists. */
  measured?: { tokens: number; hours: number; costUsd: number; runCount: number };
}

export interface TaskForecastSummary {
  tokensExpected: number;
  tokensBand: [number, number];
  costUsdExpected: number;
  agentHoursExpected: number;
  validationStatus: "passed" | "revised" | "unresolved";
  unresolved: string[];
}

export interface PlanMetricRow {
  metric: string;
  current: number;
  candidate: number;
}

export interface PlanSideComparison {
  fixture: string;
  planId: string;
  rows: PlanMetricRow[];
  routingIdentical: boolean;
  validationCurrent: string | null;
  validationCandidate: string | null;
}

export interface CandidateReport {
  candidate: SandboxCandidate;
  tasks: TaskSideComparison[];
  plans: PlanSideComparison[];
  /** Invariant-battery failures per fixture under the candidate. */
  invariantFailures: Array<{ fixture: string; failures: string[] }>;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

// ---------------------------------------------------------------------------
// Task side: the exact freeze-path inputs, with candidate benchmarks injected
// ---------------------------------------------------------------------------

/** The manifest parameters every experiment froze with (r4–r8, exp 2, exp 3). */
const EXPERIMENT_AGENT_CONFIG = {
  agentId: "claude-code",
  agentVersion: "2.1.226",
  modelId: "anthropic/claude-sonnet-5",
  maxConcurrentAgents: 1,
  toolsEnabled: ["Read", "Edit", "Write", "Bash", "Grep", "Glob"],
  promptCachingEnabled: true,
};
const EXPERIMENT_STRATEGY = {
  templateId: "ai_heavy" as const,
  plannedAgents: 1,
  plannedDurationDays: 1,
  plannedRepetitions: 1,
  humanInLoop: false,
  reviewPolicy: "tests_only" as const,
  environment: "local_container" as const,
};
const EXPERIMENT_PRICING: ForecastOptions = {
  pricing: { inputPer1M: 3, outputPer1M: 15 },
  engineVersion: "sandbox",
};

export const SANDBOX_TASK_IDS = [
  "cba-globtoregexp-test-expansion",
  "cba-changesurface-match-feature",
  "cba-ignorerules-match-feature",
] as const;

function taskForecastWith(taskId: string, benchmarks?: AiUsageBenchmarks): TaskForecastSummary {
  const task = benchmarkTask(taskId);
  const commitSha = measuredRepositorySlot(task.repositoryId).ref.commitSha;
  if (!commitSha) throw new Error(`repository "${task.repositoryId}" is not pinned`);
  const manifest = buildRunManifest({
    task,
    commitSha,
    agentConfig: EXPERIMENT_AGENT_CONFIG,
    strategy: EXPERIMENT_STRATEGY,
    repetitionIndex: 1,
    createdAt: "2026-08-10T00:00:00Z",
  });
  const inputs = { ...forecastInputs(manifest, EXPERIMENT_PRICING), benchmarks };
  const estimate = estimateAiUsage(inputs);
  if (!estimate) throw new Error(`no AI work in task "${taskId}"`);
  return {
    tokensExpected: Math.round(estimate.workload.totalTokens.expected),
    tokensBand: [
      Math.round(estimate.workload.totalTokens.optimistic),
      Math.round(estimate.workload.totalTokens.pessimistic),
    ],
    costUsdExpected: Math.round(estimate.cost.providerTotal.expected * 100) / 100,
    agentHoursExpected: estimate.workload.agentHours,
    validationStatus: estimate.validation.status,
    unresolved: estimate.validation.unresolved,
  };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function measuredMedians(
  records: BenchmarkExecutionRecord[],
  taskId: string,
): TaskSideComparison["measured"] {
  const outcomes = records
    .filter(
      (record) =>
        record.preExecution.task.id === taskId &&
        isBenchmarkEvidence(record) &&
        evidenceEligibility(record.runId).confirmatoryEligible,
    )
    .map((record) => record.outcome)
    .filter(
      (outcome): outcome is Extract<typeof outcome, { status: "measured" }> =>
        outcome.status === "measured",
    )
    .filter(
      (outcome) =>
        outcome.actualTotalTokens !== undefined &&
        outcome.actualActiveAgentHours !== undefined &&
        outcome.actualAiCostUsd !== undefined,
    );
  if (outcomes.length === 0) return undefined;
  return {
    tokens: median(outcomes.map((outcome) => outcome.actualTotalTokens!)),
    hours: median(outcomes.map((outcome) => outcome.actualActiveAgentHours!)),
    costUsd: median(outcomes.map((outcome) => outcome.actualAiCostUsd!)),
    runCount: outcomes.length,
  };
}

// ---------------------------------------------------------------------------
// Plan side
// ---------------------------------------------------------------------------

function withBenchmarks(inputs: ScenarioInputs, benchmarks: AiUsageBenchmarks): ScenarioInputs {
  return {
    ...inputs,
    costConfig: { ...DEFAULT_PLAN_COST_CONFIG, aiUsageBenchmarks: benchmarks },
  };
}

function planComparisons(
  fixtureName: string,
  inputs: ScenarioInputs,
  benchmarks: AiUsageBenchmarks,
): PlanSideComparison[] {
  const current = generateScenarios(inputs);
  const candidate = generateScenarios(withBenchmarks(inputs, benchmarks));
  const candidateById = new Map(candidate.candidates.map((entry) => [entry.plan.id, entry]));

  const comparisons: PlanSideComparison[] = [];
  for (const entry of current.candidates) {
    const after = candidateById.get(entry.plan.id);
    if (!after) continue;
    const humanUsd = (side: typeof entry) =>
      side.cost.labor.expected +
      side.cost.reviewer.expected +
      side.cost.mentor.expected +
      side.cost.rework.expected;
    const rows: PlanMetricRow[] = [
      {
        metric: "aiTokensExpected",
        current: entry.aiUsage ? Math.round(entry.aiUsage.workload.totalTokens.expected) : 0,
        candidate: after.aiUsage ? Math.round(after.aiUsage.workload.totalTokens.expected) : 0,
      },
      {
        metric: "aiCostUsdExpected",
        current: round1(entry.cost.ai.expected),
        candidate: round1(after.cost.ai.expected),
      },
      {
        metric: "agentHours",
        current: entry.aiUsage ? round1(entry.aiUsage.workload.agentHours) : 0,
        candidate: after.aiUsage ? round1(after.aiUsage.workload.agentHours) : 0,
      },
      {
        metric: "durationWeeksExpected",
        current: entry.timeline.durationWeeks.expected,
        candidate: after.timeline.durationWeeks.expected,
      },
      {
        metric: "humanCostUsdExpected",
        current: round1(humanUsd(entry)),
        candidate: round1(humanUsd(after)),
      },
      {
        metric: "reviewerCostUsdExpected",
        current: round1(entry.cost.reviewer.expected),
        candidate: round1(after.cost.reviewer.expected),
      },
      {
        metric: "criticalPathLength",
        current: entry.timeline.criticalPath.length,
        candidate: after.timeline.criticalPath.length,
      },
      {
        metric: "policyReroutedCount",
        current: (entry.plan.policyReroutedPacketIds ?? []).length,
        candidate: (after.plan.policyReroutedPacketIds ?? []).length,
      },
      {
        metric: "durationBandRatio",
        current:
          Math.round(
            (entry.timeline.durationWeeks.pessimistic /
              Math.max(1e-9, entry.timeline.durationWeeks.optimistic)) *
              100,
          ) / 100,
        candidate:
          Math.round(
            (after.timeline.durationWeeks.pessimistic /
              Math.max(1e-9, after.timeline.durationWeeks.optimistic)) *
              100,
          ) / 100,
      },
    ];
    comparisons.push({
      fixture: fixtureName,
      planId: entry.plan.id,
      rows,
      routingIdentical:
        JSON.stringify(entry.plan.assignments) === JSON.stringify(after.plan.assignments) &&
        JSON.stringify(entry.plan.policyReroutedPacketIds ?? []) ===
          JSON.stringify(after.plan.policyReroutedPacketIds ?? []),
      validationCurrent: entry.aiUsage?.validation.status ?? null,
      validationCandidate: after.aiUsage?.validation.status ?? null,
    });
  }
  return comparisons;
}

// ---------------------------------------------------------------------------
// The report
// ---------------------------------------------------------------------------

export function runCalibrationSandbox(
  candidates: SandboxCandidate[],
  options: { records: BenchmarkExecutionRecord[] },
): CandidateReport[] {
  return candidates.map((candidate) => {
    const tasks: TaskSideComparison[] = SANDBOX_TASK_IDS.map((taskId) => ({
      taskId,
      humanEquivalentEffortHours: benchmarkTask(taskId).spec.humanEquivalentEffortHours ?? 0,
      current: taskForecastWith(taskId, undefined),
      candidate: taskForecastWith(taskId, candidate.benchmarks),
      measured: measuredMedians(options.records, taskId),
    }));

    const plans: PlanSideComparison[] = [];
    const invariantFailures: CandidateReport["invariantFailures"] = [];
    for (const fixture of LARGE_PLAN_FIXTURES) {
      const inputs = fixture.build();
      plans.push(...planComparisons(fixture.name, inputs, candidate.benchmarks));
      const candidateSet = generateScenarios(withBenchmarks(inputs, candidate.benchmarks));
      const failures = checkScenarioSet(withBenchmarks(inputs, candidate.benchmarks), candidateSet);
      invariantFailures.push({
        fixture: fixture.name,
        failures: failures.map((failure) => `${failure.check}: ${failure.detail}`),
      });
    }

    return { candidate, tasks, plans, invariantFailures };
  });
}

export { DEFAULT_AI_USAGE_BENCHMARKS };
