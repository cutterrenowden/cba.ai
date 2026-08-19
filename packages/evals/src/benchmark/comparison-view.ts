/**
 * FORECAST AGAINST MEASURED EXECUTIONS — the data behind the comparison chart.
 *
 * ===========================================================================
 * WHAT IS BEING COMPARED, AND WHAT IS NOT
 * ===========================================================================
 *
 * ARCHITECT FORECASTS. Claude Code and an OpenAI agent EXECUTE. Those are not
 * the same activity, and the chart this feeds is titled accordingly: it is not
 * "our model versus Claude versus ChatGPT", because a forecast and an execution
 * cannot win against each other. The only meaningful quantity is how far the
 * forecast was from what each execution actually consumed.
 *
 * ===========================================================================
 * ONE RUN IS NOT A RESULT
 * ===========================================================================
 *
 * A single execution proves the pipeline works. It says almost nothing about a
 * model, because agentic runs of the same task vary enormously between
 * attempts — the same task, the same commit and the same prompt can differ by a
 * factor of two on tokens depending on which file the agent reads first.
 *
 * So every figure here is an aggregate over REPETITIONS, the spread is carried
 * beside the median rather than hidden behind it, and a pair with only one
 * measured run is labelled `preliminary` so a reader cannot mistake it for a
 * finding. `PRELIMINARY_LABEL` is the exact string the chart renders.
 *
 * ===========================================================================
 * NOTHING SYNTHETIC REACHES THIS FILE
 * ===========================================================================
 *
 * `selectMeasuredExecutions` filters on `isBenchmarkEvidence` — measured class
 * AND measured outcome — before anything is aggregated. A fixture cannot be
 * rendered as a measured bar, because it never enters the dataset. With no
 * measured records the view is EMPTY and carries the empty-state sentence
 * rather than an axis with nothing on it.
 */
import {
  isBenchmarkEvidence,
  type AgentProvider,
  type BenchmarkExecutionRecord,
  type ProviderExecution,
} from "@cba/contracts";

/** Rendered verbatim when a task/provider pair has exactly one measured run. */
export const PRELIMINARY_LABEL = "Preliminary — one measured execution";

/** Rendered verbatim when there are no measured executions at all. */
export const EMPTY_STATE_MESSAGE =
  "No measured benchmark executions yet. Run identical tasks through each provider to compare forecast accuracy.";

/** The chart's title. Deliberately about forecasting, not about winning. */
export const COMPARISON_CHART_TITLE = "ARCHITECT Forecast vs. Measured Agent Usage";

/** Minimum repetitions before a task/provider pair is more than indicative. */
export const REPETITIONS_FOR_A_RESULT = 3;

// ---------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------

/** One measured execution, flattened to what the view needs. */
export interface MeasuredExecution {
  runId: string;
  taskId: string;
  taskTitle: string;
  repositoryId: string;
  startingCommitSha: string | null;
  provider: AgentProvider;
  modelId: string;
  resolvedModelId: string | null;
  agentFramework: string;
  agentFrameworkVersion: string;
  repetitionIndex: number;
  /** What ARCHITECT predicted, frozen before the run. */
  predictedTotalTokens: number;
  /** What the execution actually consumed. */
  actualTotalTokens: number;
  actualCostUsd: number;
  durationHours: number;
  activeAgentHours: number;
  completedScopeFraction: number;
  taskCompleted: boolean;
  acceptancePassed: boolean | null;
  configurationDifferences: string[];
}

/**
 * Pull the measured executions out of a record set.
 *
 * A record without a `providerExecution` block is still measured and still
 * calibrates a forecast; it just cannot say WHICH provider produced it, so it
 * cannot appear in a per-provider comparison. Those are counted and reported
 * rather than silently skipped — see `ComparisonView.recordsWithoutProvider`.
 */
export function selectMeasuredExecutions(records: BenchmarkExecutionRecord[]): {
  executions: MeasuredExecution[];
  measuredWithoutProvider: number;
} {
  const executions: MeasuredExecution[] = [];
  let measuredWithoutProvider = 0;

  for (const record of records) {
    if (!isBenchmarkEvidence(record)) continue;
    if (record.outcome.status !== "measured") continue;
    const provider: ProviderExecution | undefined = record.outcome.providerExecution;
    if (!provider) {
      measuredWithoutProvider += 1;
      continue;
    }
    executions.push({
      runId: record.runId,
      taskId: record.preExecution.task.id,
      taskTitle: record.preExecution.task.title,
      repositoryId: record.preExecution.repository.id,
      startingCommitSha: record.preExecution.repository.commitSha,
      provider: provider.identity.provider,
      modelId: provider.identity.modelId,
      resolvedModelId: provider.identity.resolvedModelId,
      agentFramework: provider.identity.agentFramework,
      agentFrameworkVersion: provider.identity.agentFrameworkVersion,
      repetitionIndex: provider.repetitionIndex,
      predictedTotalTokens: record.preExecution.forecast.totalTokens.expected,
      actualTotalTokens: record.outcome.actualTotalTokens,
      actualCostUsd: record.outcome.actualAiCostUsd,
      durationHours: record.outcome.actualDurationHours,
      activeAgentHours: record.outcome.actualActiveAgentHours,
      completedScopeFraction: record.outcome.completedScopeFraction,
      taskCompleted: provider.evaluatorTaskCompleted === true,
      acceptancePassed: provider.acceptancePassed,
      configurationDifferences: [...provider.configurationDifferences],
    });
  }

  return { executions, measuredWithoutProvider };
}

// ---------------------------------------------------------------------------
// Aggregation
// ---------------------------------------------------------------------------

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Absolute percentage error of the forecast against what was measured.
 *
 * Denominator is the ACTUAL, per the definition this pass was given:
 * |predicted − actual| / actual. Undefined at actual = 0, which is returned as
 * null rather than as Infinity or as a large number — a run that consumed
 * nothing is a broken measurement, and dividing by it would produce a headline
 * error figure out of it.
 */
export function absolutePercentageError(predicted: number, actual: number): number | null {
  if (!Number.isFinite(actual) || actual <= 0) return null;
  return Math.abs(predicted - actual) / actual;
}

/** One task/provider pair, aggregated over its repetitions. */
export interface ProviderTaskAggregate {
  taskId: string;
  taskTitle: string;
  provider: AgentProvider;
  modelId: string;
  /** Distinct resolved model ids seen. More than one means mixed versions. */
  resolvedModelIds: string[];
  agentFramework: string;
  runCount: number;

  predictedTotalTokens: number;
  medianActualTokens: number;
  minActualTokens: number;
  maxActualTokens: number;
  /** (max − min) / median. Null when the median is zero. */
  spreadRatio: number | null;

  /** APE of the forecast against the MEDIAN actual. */
  absolutePercentageError: number | null;

  /** Fraction of runs the evaluator judged complete. */
  completionRate: number;
  medianCostUsd: number;
  medianDurationHours: number;

  /** True when one run backs this row. The chart must label it. */
  preliminary: boolean;
  /** The label to render when `preliminary`. */
  preliminaryLabel: string | null;
  /** Set when the pair has fewer than `REPETITIONS_FOR_A_RESULT` runs. */
  belowRepetitionTarget: boolean;
  /** Configuration differences, deduplicated across the pair's runs. */
  configurationDifferences: string[];
}

function aggregatePair(executions: MeasuredExecution[]): ProviderTaskAggregate {
  const first = executions[0];
  const tokens = executions.map((row) => row.actualTotalTokens);
  const medianTokens = median(tokens);
  const min = Math.min(...tokens);
  const max = Math.max(...tokens);

  return {
    taskId: first.taskId,
    taskTitle: first.taskTitle,
    provider: first.provider,
    modelId: first.modelId,
    resolvedModelIds: [
      ...new Set(executions.map((row) => row.resolvedModelId).filter((id): id is string => id !== null)),
    ].sort(),
    agentFramework: first.agentFramework,
    runCount: executions.length,

    // The forecast is a property of the frozen task, so every repetition
    // carries the same one; taking the median guards against a corpus where
    // that stops being true rather than asserting it silently.
    predictedTotalTokens: median(executions.map((row) => row.predictedTotalTokens)),
    medianActualTokens: medianTokens,
    minActualTokens: min,
    maxActualTokens: max,
    spreadRatio: medianTokens > 0 ? (max - min) / medianTokens : null,

    absolutePercentageError: absolutePercentageError(
      median(executions.map((row) => row.predictedTotalTokens)),
      medianTokens,
    ),

    completionRate: executions.filter((row) => row.taskCompleted).length / executions.length,
    medianCostUsd: median(executions.map((row) => row.actualCostUsd)),
    medianDurationHours: median(executions.map((row) => row.durationHours)),

    preliminary: executions.length === 1,
    preliminaryLabel: executions.length === 1 ? PRELIMINARY_LABEL : null,
    belowRepetitionTarget: executions.length < REPETITIONS_FOR_A_RESULT,
    configurationDifferences: [
      ...new Set(executions.flatMap((row) => row.configurationDifferences)),
    ],
  };
}

// ---------------------------------------------------------------------------
// The view
// ---------------------------------------------------------------------------

export interface ComparisonTaskRow {
  taskId: string;
  taskTitle: string;
  predictedTotalTokens: number;
  /** One entry per provider that has at least one measured run of this task. */
  providers: ProviderTaskAggregate[];
  /**
   * Set when the providers did not all start from the same commit. A token
   * difference between two commits is not a provider difference, and a chart
   * that plotted them side by side would say it was.
   */
  incomparable: string | null;
}

export interface ComparisonView {
  title: string;
  /** True when there is nothing measured to show. */
  isEmpty: boolean;
  /** Rendered verbatim when empty. */
  emptyStateMessage: string;
  tasks: ComparisonTaskRow[];
  /** Every provider appearing anywhere in the view. */
  providers: AgentProvider[];
  totalMeasuredRuns: number;
  /** Measured records that named no provider and so could not be placed. */
  recordsWithoutProvider: number;
  /** Sentences the chart must show near the data. */
  caveats: string[];
}

/**
 * Build the view.
 *
 * Pure, and takes records rather than reading a directory, so the empty state
 * and every populated state are equally testable — the empty one being the
 * state this repository is actually in, and therefore the one most likely to
 * ship.
 */
export function buildComparisonView(records: BenchmarkExecutionRecord[]): ComparisonView {
  const { executions, measuredWithoutProvider } = selectMeasuredExecutions(records);

  const byTask = new Map<string, MeasuredExecution[]>();
  for (const row of executions) {
    byTask.set(row.taskId, [...(byTask.get(row.taskId) ?? []), row]);
  }

  const tasks: ComparisonTaskRow[] = [...byTask.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([taskId, rows]) => {
      const byProvider = new Map<AgentProvider, MeasuredExecution[]>();
      for (const row of rows) {
        byProvider.set(row.provider, [...(byProvider.get(row.provider) ?? []), row]);
      }
      const commits = [...new Set(rows.map((row) => row.startingCommitSha))];
      return {
        taskId,
        taskTitle: rows[0].taskTitle,
        predictedTotalTokens: median(rows.map((row) => row.predictedTotalTokens)),
        providers: [...byProvider.values()]
          .map(aggregatePair)
          .sort((a, b) => (a.provider < b.provider ? -1 : 1)),
        incomparable:
          commits.length > 1
            ? `these executions started from ${commits.length} different commits, so the difference between them is not a provider difference`
            : null,
      };
    });

  const providers = [...new Set(executions.map((row) => row.provider))].sort();
  const caveats: string[] = [];

  if (executions.length > 0) {
    const preliminary = tasks.flatMap((task) => task.providers).filter((row) => row.preliminary);
    if (preliminary.length > 0) {
      caveats.push(
        `${preliminary.length} of ${tasks.flatMap((t) => t.providers).length} task/provider pairs rest on a single execution and are labelled "${PRELIMINARY_LABEL}". One run validates the pipeline; it does not measure a model.`,
      );
    }
    const below = tasks
      .flatMap((task) => task.providers)
      .filter((row) => row.belowRepetitionTarget && !row.preliminary);
    if (below.length > 0) {
      caveats.push(
        `${below.length} pair(s) have fewer than ${REPETITIONS_FOR_A_RESULT} repetitions. Agentic runs of one task vary widely between attempts, so a median over two is still indicative rather than settled.`,
      );
    }
    if (providers.length < 2) {
      caveats.push(
        "Only one provider has measured executions, so nothing here is a cross-provider comparison yet. The forecast error shown is against that provider's runs alone.",
      );
    }
    const differences = [...new Set(tasks.flatMap((t) => t.providers).flatMap((p) => p.configurationDifferences))];
    caveats.push(...differences);
  }
  if (measuredWithoutProvider > 0) {
    caveats.push(
      `${measuredWithoutProvider} measured record(s) carry no provider block and are excluded from this comparison. They still calibrate the forecast; they just cannot say which agent produced them.`,
    );
  }

  return {
    title: COMPARISON_CHART_TITLE,
    isEmpty: executions.length === 0,
    emptyStateMessage: EMPTY_STATE_MESSAGE,
    tasks,
    providers,
    totalMeasuredRuns: executions.length,
    recordsWithoutProvider: measuredWithoutProvider,
    caveats,
  };
}
