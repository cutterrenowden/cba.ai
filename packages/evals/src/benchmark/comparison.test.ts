/**
 * THE COMPARISON VIEW, AND THE THINGS IT IS NOT ALLOWED TO DRAW.
 *
 * Two properties matter more than any aggregate here:
 *
 *   A SYNTHETIC FIXTURE MUST NEVER RENDER AS A MEASURED BAR. The corpus is
 *   mostly fixtures, the chart is customer-facing, and the failure mode is a
 *   screenshot of invented numbers. Tested by feeding fixtures in and asserting
 *   the view stays empty.
 *
 *   ONE RUN MUST NOT LOOK LIKE A RESULT. Agentic runs of one task vary widely,
 *   so a single execution is labelled `Preliminary — one measured execution`
 *   and the spread travels beside every median.
 */
import { describe, expect, it } from "vitest";

import {
  BenchmarkExecutionRecordSchema,
  type BenchmarkExecutionRecord,
  type ProviderExecution,
} from "@cba/contracts";

import { anthropicTokenUsage, openAiTokenUsage } from "./auto/provider-mapping";
import {
  COMPARISON_CHART_TITLE,
  EMPTY_STATE_MESSAGE,
  PRELIMINARY_LABEL,
  absolutePercentageError,
  buildComparisonView,
  median,
} from "./comparison-view";
import { renderComparisonChart } from "./comparison-chart";
import { frozenRecordFixture } from "./auto/test-fixtures";

// ---------------------------------------------------------------------------
// Building measured records without going near a live run
// ---------------------------------------------------------------------------

function providerExecution(options: {
  provider: "anthropic" | "openai";
  runId: string;
  taskId: string;
  totalTokens: number;
  repetitionIndex: number;
  completed?: boolean;
}): ProviderExecution {
  const usage =
    options.provider === "anthropic"
      ? anthropicTokenUsage({
          uncachedInputTokens: Math.round(options.totalTokens * 0.02),
          cacheCreationInputTokens: Math.round(options.totalTokens * 0.05),
          cacheReadInputTokens: Math.round(options.totalTokens * 0.91),
          outputTokens:
            options.totalTokens -
            Math.round(options.totalTokens * 0.02) -
            Math.round(options.totalTokens * 0.05) -
            Math.round(options.totalTokens * 0.91),
        })
      : openAiTokenUsage({
          input_tokens: Math.round(options.totalTokens * 0.9),
          output_tokens: options.totalTokens - Math.round(options.totalTokens * 0.9),
          input_tokens_details: { cached_tokens: Math.round(options.totalTokens * 0.7) },
          output_tokens_details: { reasoning_tokens: 100 },
        }).usage;

  return {
    runId: options.runId,
    taskId: options.taskId,
    repositoryId: "cba-ai-layer1",
    startingCommitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
    repetitionIndex: options.repetitionIndex,
    identity: {
      provider: options.provider,
      modelId: options.provider === "anthropic" ? "claude-sonnet-5" : "gpt-5-codex",
      resolvedModelId: options.provider === "anthropic" ? "claude-sonnet-5" : "gpt-5-codex-2026-05-01",
      modelVersion: null,
      agentFramework: options.provider === "anthropic" ? "claude-code" : "openai-agents",
      agentFrameworkVersion: "1.0.0",
    },
    usage,
    cost: {
      amountUsd: options.totalTokens / 200_000,
      basis: "provider_reported",
      snapshotId: null,
      snapshotCapturedAt: null,
    },
    elapsedHours: 0.4,
    activeAgentHours: 0.4,
    acceptancePassed: true,
    completedScopeFraction: options.completed === false ? 0.5 : 1,
    evaluatorTaskCompleted: options.completed !== false,
    measuredRequestCount: 12,
    measurementSource: "direct_api_response",
    configurationDifferences: options.provider === "openai" ? ["Tooling is not identical: …"] : [],
  };
}

/**
 * A measured record, assembled through the real schema.
 *
 * Built here rather than loaded from disk because there ARE no measured records
 * in this repository — which is the point of the empty-state test, and would
 * otherwise make every populated assertion untestable.
 */
function measuredRecord(options: {
  provider: "anthropic" | "openai";
  taskId?: string;
  totalTokens: number;
  repetitionIndex: number;
  completed?: boolean;
}): BenchmarkExecutionRecord {
  const frozen = frozenRecordFixture();
  const taskId = options.taskId ?? frozen.preExecution.task.id;
  const runId = `${frozen.runId}--${options.provider}-${options.repetitionIndex}`;
  const execution = providerExecution({
    provider: options.provider,
    runId,
    taskId,
    totalTokens: options.totalTokens,
    repetitionIndex: options.repetitionIndex,
    completed: options.completed,
  });

  return BenchmarkExecutionRecordSchema.parse({
    ...frozen,
    runId,
    recordId: runId,
    evidenceTier: "local_same_agent",
    preExecution: {
      ...frozen.preExecution,
      task: { ...frozen.preExecution.task, id: taskId },
    },
    execution: {
      runnerId: "test",
      runnerVersion: "1.0.0",
      mode: "live",
      startingCommitSha: "55b3ef1",
    },
    outcome: {
      status: "measured",
      actualTotalTokens: execution.usage.totalTokens,
      actualAiCostUsd: execution.cost.amountUsd ?? 0,
      actualActiveAgentHours: 0.4,
      actualDurationHours: 0.4,
      completedScopeFraction: execution.completedScopeFraction,
      source: "direct_api_response",
      providerExecution: execution,
    },
  });
}

// ===========================================================================
// The empty state
// ===========================================================================

describe("with nothing measured, the chart says so", () => {
  it("is empty for an empty corpus", () => {
    const view = buildComparisonView([]);
    expect(view.isEmpty).toBe(true);
    expect(view.tasks).toEqual([]);
    expect(view.emptyStateMessage).toBe(EMPTY_STATE_MESSAGE);
    expect(view.title).toBe(COMPARISON_CHART_TITLE);
  });

  it("STAYS EMPTY when handed the repository's real, unmeasured corpus", () => {
    // The frozen record is `evidenceClass: measured` with an `unavailable`
    // outcome — the exact shape a careless filter would let through.
    const view = buildComparisonView([frozenRecordFixture()]);
    expect(view.isEmpty).toBe(true);
    expect(view.totalMeasuredRuns).toBe(0);
  });

  it("renders the empty state verbatim, and draws no chart", () => {
    const html = renderComparisonChart(buildComparisonView([]));
    expect(html).toContain(EMPTY_STATE_MESSAGE);
    expect(html).toContain(COMPARISON_CHART_TITLE);
    expect(html).not.toContain("<svg");
    // And it does not claim to be about winning.
    expect(html).not.toMatch(/vs\.? ChatGPT/i);
    expect(html).not.toMatch(/our model vs/i);
  });

  it("is a self-contained document with no external asset", () => {
    const html = renderComparisonChart(buildComparisonView([]));
    expect(html).not.toMatch(/<script\b/);
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toMatch(/<link\b/);
  });
});

// ===========================================================================
// Aggregation over repetitions
// ===========================================================================

describe("repetitions are aggregated, and a single run is labelled", () => {
  it("labels a lone execution preliminary, in those words", () => {
    const view = buildComparisonView([
      measuredRecord({ provider: "anthropic", totalTokens: 3_000_000, repetitionIndex: 1 }),
    ]);
    const pair = view.tasks[0].providers[0];
    expect(pair.runCount).toBe(1);
    expect(pair.preliminary).toBe(true);
    expect(pair.preliminaryLabel).toBe(PRELIMINARY_LABEL);
    expect(view.caveats.join(" ")).toContain(PRELIMINARY_LABEL);
    expect(renderComparisonChart(view)).toContain(PRELIMINARY_LABEL);
  });

  it("reports median, min and max over three runs and stops calling it preliminary", () => {
    const view = buildComparisonView([
      measuredRecord({ provider: "anthropic", totalTokens: 2_000_000, repetitionIndex: 1 }),
      measuredRecord({ provider: "anthropic", totalTokens: 3_000_000, repetitionIndex: 2 }),
      measuredRecord({ provider: "anthropic", totalTokens: 7_000_000, repetitionIndex: 3 }),
    ]);
    const pair = view.tasks[0].providers[0];
    expect(pair.runCount).toBe(3);
    expect(pair.preliminary).toBe(false);
    expect(pair.belowRepetitionTarget).toBe(false);
    expect(pair.medianActualTokens).toBeCloseTo(3_000_000, -3);
    expect(pair.minActualTokens).toBeCloseTo(2_000_000, -3);
    expect(pair.maxActualTokens).toBeCloseTo(7_000_000, -3);
    // The spread is carried beside the median rather than hidden behind it.
    expect(pair.spreadRatio).toBeCloseTo(5 / 3, 1);
  });

  it("puts two providers on the same task side by side", () => {
    const view = buildComparisonView([
      measuredRecord({ provider: "anthropic", totalTokens: 3_000_000, repetitionIndex: 1 }),
      measuredRecord({ provider: "openai", totalTokens: 4_000_000, repetitionIndex: 1 }),
    ]);
    expect(view.tasks).toHaveLength(1);
    expect(view.tasks[0].providers.map((p) => p.provider)).toEqual(["anthropic", "openai"]);
    expect(view.providers).toEqual(["anthropic", "openai"]);
    const html = renderComparisonChart(view);
    expect(html).toContain("Claude measured");
    expect(html).toContain("OpenAI measured");
    expect(html).toContain("ARCHITECT predicted");
  });

  it("carries the OpenAI tooling difference onto the chart rather than eliding it", () => {
    const view = buildComparisonView([
      measuredRecord({ provider: "openai", totalTokens: 4_000_000, repetitionIndex: 1 }),
    ]);
    expect(view.caveats.join(" ")).toContain("Tooling is not identical");
  });

  it("computes completion rate over the pair's runs", () => {
    const view = buildComparisonView([
      measuredRecord({ provider: "anthropic", totalTokens: 3_000_000, repetitionIndex: 1 }),
      measuredRecord({
        provider: "anthropic",
        totalTokens: 3_000_000,
        repetitionIndex: 2,
        completed: false,
      }),
    ]);
    expect(view.tasks[0].providers[0].completionRate).toBeCloseTo(0.5, 6);
  });

  it("says so when only one provider has run anything", () => {
    const view = buildComparisonView([
      measuredRecord({ provider: "anthropic", totalTokens: 3_000_000, repetitionIndex: 1 }),
    ]);
    expect(view.caveats.join(" ")).toContain("nothing here is a cross-provider comparison yet");
  });
});

// ===========================================================================
// Accuracy
// ===========================================================================

describe("forecast error", () => {
  it("divides by the ACTUAL, per the definition", () => {
    expect(absolutePercentageError(150, 100)).toBeCloseTo(0.5, 6);
    expect(absolutePercentageError(50, 100)).toBeCloseTo(0.5, 6);
  });

  it("is undefined rather than infinite when nothing was consumed", () => {
    expect(absolutePercentageError(100, 0)).toBeNull();
  });

  it("uses the median actual across repetitions", () => {
    const view = buildComparisonView([
      measuredRecord({ provider: "anthropic", totalTokens: 2_000_000, repetitionIndex: 1 }),
      measuredRecord({ provider: "anthropic", totalTokens: 3_000_000, repetitionIndex: 2 }),
      measuredRecord({ provider: "anthropic", totalTokens: 10_000_000, repetitionIndex: 3 }),
    ]);
    const pair = view.tasks[0].providers[0];
    const expected = Math.abs(pair.predictedTotalTokens - 3_000_000) / 3_000_000;
    expect(pair.absolutePercentageError).toBeCloseTo(expected, 4);
  });

  it("takes the middle of an even count", () => {
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([5])).toBe(5);
    expect(median([])).toBe(0);
  });
});

// ===========================================================================
// Comparability
// ===========================================================================

describe("a task whose executions started from different commits is flagged", () => {
  it("refuses to present them as a like-for-like comparison", () => {
    const a = measuredRecord({ provider: "anthropic", totalTokens: 3_000_000, repetitionIndex: 1 });
    const b = measuredRecord({ provider: "openai", totalTokens: 4_000_000, repetitionIndex: 1 });
    const moved = BenchmarkExecutionRecordSchema.parse({
      ...b,
      preExecution: {
        ...b.preExecution,
        repository: { ...b.preExecution.repository, commitSha: "aaaaaaaaaaaa1111" },
      },
    });
    const view = buildComparisonView([a, moved]);
    expect(view.tasks[0].incomparable).toContain("not a provider difference");
  });
});
