/**
 * THE ONE COMMAND: prepare, execute, measure, evaluate.
 *
 * ===========================================================================
 * THE ORDER IS THE DESIGN
 * ===========================================================================
 *
 *   1. detect credentials            (booleans; no value is read)
 *   2. verify the frozen record      (committed, unmodified, unclaimed)
 *   3. authorise                     (the cost guard; four conditions)
 *   4. isolated checkout             (fresh clone, pinned commit, lockfile)
 *   5. execute the agent             (recorded model, tools, caching, prompt)
 *   6. collect the diff              (tracked and untracked)
 *   7. deterministic acceptance      (commands; no model involved)
 *   8. provider usage                (unfiltered fetch, local partition)
 *   9. reconcile                     (two sources, both recorded)
 *  10. independent evaluation        (a separate session that never met 5)
 *  11. assemble                      (measured only if nothing blocks it)
 *
 * Steps 2 and 3 come before 4 because verification is cheap and refuses, while
 * cloning is slow and costs disk. Step 10 comes after 7 because the evaluator
 * is asked to judge an artifact, and the artifact is not final until the
 * acceptance commands have stopped touching it. Step 11 cannot be reached
 * without 10: `envelopeBlockers` refuses a measured outcome with no evaluation
 * on it, so "write the measured outcome only after the independent evaluator
 * and the deterministic tests finish" is a property of the type, not of this
 * function's control flow.
 *
 * ===========================================================================
 * A DRY RUN GOES THROUGH ALL ELEVEN
 * ===========================================================================
 *
 * It plans the checkout, builds the exact agent argv, resolves the attribution
 * window, assembles the envelope and writes an `unavailable` record naming
 * every blocker. What it does not do is spawn a process or open a socket. That
 * is why the whole pipeline can be exercised in a unit test with no paid call:
 * the difference between the two modes is which branches execute, not which
 * code paths exist.
 */
import {
  BenchmarkExecutionRecordSchema,
  AgentExecutionEnvelopeSchema,
  AgentSessionTelemetrySchema,
  UsageAttributionWindowSchema,
  envelopeBlockers,
  type AcceptanceCriterionResult,
  type AgentExecutionEnvelope,
  type AgentSessionTelemetry,
  type BenchmarkExecutionRecord,
  type BenchmarkMeasuredOutcome,
  type IndependentEvaluation,
  type UsageAttributionWindow,
  type UsageReconciliation,
} from "@cba/contracts";

import { buildAcceptancePlan, runAcceptance } from "./acceptance";
import { attributeUsage, fetchAdminUsage, type UsageAttribution } from "./admin-usage";
import { hoursBetween, measureActiveAgentHours } from "./agent-hours";
import {
  DEFAULT_MAX_TURNS,
  buildAgentInvocation,
  parseStreamJson,
  type AgentInvocation,
} from "./claude-code";
import {
  authorizePaidExecution,
  type BenchmarkRunMode,
  type BillingMode,
  type CostLimits,
  type PaidExecutionDecision,
} from "./cost-guard";
import { detectCredentials, missingCapabilityStatements, redactSecrets } from "./credentials";
import { runIndependentEvaluation } from "./evaluator";
import type { RunnerHost } from "./host";
import { reconcileUsage } from "./reconcile";
import {
  collectWorkingTreeChanges,
  prepareIsolatedCheckout,
  renderStep,
  verifyFrozenRecord,
  type PlannedStep,
} from "./workspace";

export const AUTO_RUNNER_ID = "cba-benchmark-auto-runner";
export const AUTO_RUNNER_VERSION = "1.0.0";

export interface PipelineOptions {
  mode: BenchmarkRunMode;
  /** Path to the frozen record. */
  recordPath: string;
  /** Repository root, for the git checks on the frozen record. */
  repoRoot: string;
  /** Where to clone FROM for the isolated checkout. */
  checkoutSource: string;
  /** Where to clone TO. Must not exist in live mode. */
  checkoutDestination: string;
  limits: Partial<CostLimits>;
  confirmation?: string;
  declaredBillingMode?: BillingMode;
  batchSpentUsd?: number;
  /** Turn ceiling; the run's worst case is undefined without one. */
  maxTurns?: number;
  agentBinary?: string;
  agentTimeoutMs?: number;
  evaluatorTimeoutMs?: number;
  /** Model for the evaluator. Defaults to the implementer's model. */
  evaluatorModelId?: string;
  adminKeyEnvVar?: string;
}

export interface PipelineResult {
  mode: BenchmarkRunMode;
  runId: string | null;
  /** Non-null once a record has been assembled. Not yet written to disk. */
  record: BenchmarkExecutionRecord | null;
  decision: PaidExecutionDecision | null;
  invocation: AgentInvocation | null;
  envelope: AgentExecutionEnvelope | null;
  blockers: string[];
  /** Every command the pipeline planned or ran, in order. */
  steps: PlannedStep[];
  /** Human-readable trace. Never contains a credential. */
  log: string[];
  /** Set when the pipeline stopped before assembling anything. */
  abortedBecause: string | null;
}

export const DEFAULT_ADMIN_KEY_ENV_VAR = "ANTHROPIC_ADMIN_KEY";

/**
 * Floor the start and ceil the finish to the minute.
 *
 * NOT padded. A window widened "to be safe" is a window that sweeps in more of
 * whatever else was running, and the contamination check would then refuse a
 * run that was in fact clean. Minute alignment is the smallest bucket the
 * usage API reports.
 */
export function usageWindowFor(startedAt: string, finishedAt: string): { from: string; to: string } {
  const start = new Date(Date.parse(startedAt));
  const finish = new Date(Date.parse(finishedAt));
  start.setUTCSeconds(0, 0);
  finish.setUTCSeconds(0, 0);
  finish.setUTCMinutes(finish.getUTCMinutes() + 1);
  return { from: start.toISOString(), to: finish.toISOString() };
}

export async function runBenchmarkPipeline(
  host: RunnerHost,
  options: PipelineOptions,
): Promise<PipelineResult> {
  const log: string[] = [];
  const steps: PlannedStep[] = [];
  const say = (line: string) => log.push(redactSecrets(line));
  const mode = options.mode;
  const live = mode === "live";

  // ---- 1. credentials -----------------------------------------------------
  const credentials = detectCredentials((name) => host.env(name));
  say(
    `credentials present: ${Object.entries(credentials.presenceMap)
      .map(([name, present]) => `${name}=${present ? "yes" : "no"}`)
      .join(", ")} (presence only; no value was read)`,
  );

  // ---- 2. the frozen record ----------------------------------------------
  const frozen = await verifyFrozenRecord(host, {
    recordPath: options.recordPath,
    repoRoot: options.repoRoot,
  });
  steps.push(...frozen.steps);
  if (!frozen.usable || frozen.record === null) {
    return {
      mode,
      runId: frozen.record?.runId ?? null,
      record: null,
      decision: null,
      invocation: null,
      envelope: null,
      blockers: frozen.refusals,
      steps,
      log,
      abortedBecause: `the frozen record cannot be used: ${frozen.refusals.join("; ")}`,
    };
  }
  const record = frozen.record;
  const forecast = record.preExecution.forecast;
  say(`frozen record verified: ${record.runId}, committed in ${frozen.lastCommitSha ?? "unknown"}`);

  // ---- 3. authorisation ---------------------------------------------------
  const decision = authorizePaidExecution({
    mode,
    runId: record.runId,
    estimatedCostUsdPessimistic: forecast.costUsd.pessimistic,
    batchSpentUsd: options.batchSpentUsd ?? 0,
    limits: options.limits,
    paidBenchmarksEnvValue: host.env("RUN_PAID_BENCHMARKS"),
    confirmation: options.confirmation,
    declaredBillingMode: options.declaredBillingMode,
    apiKeyPresent: credentials.presenceMap.ANTHROPIC_API_KEY === true,
  });
  say(decision.summary);
  if (!decision.authorized) {
    return {
      mode,
      runId: record.runId,
      record: null,
      decision,
      invocation: null,
      envelope: null,
      blockers: decision.refusals,
      steps,
      log,
      abortedBecause: "the cost guard refused the run; nothing was executed",
    };
  }

  // ---- 4. the isolated checkout ------------------------------------------
  const commitSha = record.preExecution.repository.commitSha as string;
  const checkout = await prepareIsolatedCheckout(host, {
    source: options.checkoutSource,
    destination: options.checkoutDestination,
    commitSha,
    mode,
  });
  steps.push(...checkout.steps);
  say(
    live
      ? checkout.prepared
        ? `isolated checkout ready at ${checkout.path} (HEAD ${checkout.verifiedHeadSha})`
        : `isolated checkout FAILED: ${checkout.refusals.join("; ")}`
      : `isolated checkout planned:\n  ${checkout.steps.map(renderStep).join("\n  ")}`,
  );

  // ---- 5. the agent -------------------------------------------------------
  const invocation = buildAgentInvocation({
    agentConfig: record.preExecution.agentConfig,
    prompt: record.preExecution.task.statement,
    cwd: checkout.path,
    binary: options.agentBinary,
    maxTurns: options.maxTurns ?? DEFAULT_MAX_TURNS,
    timeoutMs: options.agentTimeoutMs,
  });
  say(`agent invocation: ${invocation.rendered}`);
  for (const mapping of invocation.mappings) {
    say(`  ${String(mapping.configField)}: ${mapping.honouring} — ${mapping.because}`);
  }

  let session: AgentSessionTelemetry | undefined;
  let sessionFailure: string | null = null;

  if (invocation.refusals.length > 0) {
    sessionFailure = `the agent configuration cannot be honoured: ${invocation.refusals.join("; ")}`;
    say(sessionFailure);
  } else if (live && checkout.prepared) {
    const startedAt = host.now();
    const result = await host.run(invocation.spec);
    const finishedAt = host.now();
    steps.push({
      description: "run the agent",
      command: invocation.spec.command,
      args: invocation.spec.args,
      cwd: invocation.spec.cwd,
      result,
    });
    const parsed = parseStreamJson(result.stdout, {
      exitCode: result.exitCode,
      timedOut: result.timedOut,
    });
    if (parsed.sessionId === null) {
      sessionFailure =
        "the agent runtime reported no session id, so the execution cannot be described or correlated with its own logs";
      say(sessionFailure);
    } else {
      const elapsedHours = hoursBetween(startedAt, finishedAt);
      session = AgentSessionTelemetrySchema.parse({
        sessionId: parsed.sessionId,
        agentId: record.preExecution.agentConfig.agentId,
        agentVersion: record.preExecution.agentConfig.agentVersion,
        modelId: record.preExecution.agentConfig.modelId,
        startedAt,
        finishedAt,
        elapsedHours,
        ...(parsed.apiDurationMs !== null
          ? { apiDurationHours: Math.min(parsed.apiDurationMs / 3_600_000, elapsedHours) }
          : {}),
        ...(parsed.turnCount !== null ? { turnCount: parsed.turnCount } : {}),
        ...(parsed.reportedCostUsd !== null ? { reportedCostUsd: parsed.reportedCostUsd } : {}),
        exitStatus: parsed.exitStatus,
        exitCode: result.exitCode,
        ...(parsed.usage ? { usage: parsed.usage } : {}),
        ...(parsed.toolCallCount !== null ? { toolCallCount: parsed.toolCallCount } : {}),
        ...(parsed.toolCallsByName ? { toolCallsByName: parsed.toolCallsByName } : {}),
        ...(parsed.warnings.length > 0 ? { notes: parsed.warnings.map(redactSecrets) } : {}),
      });
      say(
        `agent session ${session.sessionId} ${session.exitStatus} in ${session.elapsedHours.toFixed(4)}h, ${session.turnCount ?? "?"} turn(s), runtime-reported tokens ${session.usage?.totalTokens ?? "none"}`,
      );
    }
  } else if (live) {
    sessionFailure = "the isolated checkout was not prepared, so no agent was started";
  }

  // ---- 6. what changed ----------------------------------------------------
  const changes = await collectWorkingTreeChanges(host, {
    checkoutPath: checkout.path,
    baseSha: commitSha,
    mode: live && session !== undefined ? "live" : "dry_run",
  });
  steps.push(...changes.steps);
  if (changes.changedFiles.length > 0) {
    say(`the run changed ${changes.changedFiles.length} file(s): ${changes.changedFiles.join(", ")}`);
  }

  // ---- 7. deterministic acceptance ---------------------------------------
  const plan = buildAcceptancePlan(record);
  const acceptanceRun = await runAcceptance(host, {
    record,
    checkoutPath: checkout.path,
    changedFiles: changes.changedFiles,
    mode: live && session !== undefined ? "live" : "dry_run",
  });
  steps.push(
    ...plan.commands.map((command) => ({
      description: command.description,
      command: command.command,
      args: command.args,
      cwd: checkout.path,
    })),
  );
  for (const note of acceptanceRun.notes) say(note);

  // ---- 8/9. provider usage and reconciliation ----------------------------
  const adminKeyEnvVar = options.adminKeyEnvVar ?? DEFAULT_ADMIN_KEY_ENV_VAR;
  let attribution: UsageAttribution | null = null;
  let attributionWindow: UsageAttributionWindow | undefined;
  let reconciliation: UsageReconciliation | undefined;

  if (session !== undefined) {
    const window = usageWindowFor(session.startedAt, session.finishedAt);
    const apiKeyId = host.env("ANTHROPIC_BENCHMARK_API_KEY_ID");
    const workspaceId = host.env("ANTHROPIC_BENCHMARK_WORKSPACE_ID");
    const fetched = await fetchAdminUsage(
      host,
      { adminKeyEnvVar },
      {
        startingAt: window.from,
        endingAt: window.to,
        bucketWidth: "1m",
        apiKeyId,
        workspaceId,
        modelIds: [record.preExecution.agentConfig.modelId],
      },
    );
    attribution = attributeUsage(fetched, {
      apiKeyId,
      workspaceId,
      modelIds: [record.preExecution.agentConfig.modelId],
    });
    attributionWindow = UsageAttributionWindowSchema.parse({
      from: window.from,
      to: window.to,
      ...(apiKeyId ? { apiKeyId } : {}),
      ...(workspaceId ? { workspaceId } : {}),
      modelIds: [record.preExecution.agentConfig.modelId],
      isolationClaimed: apiKeyId !== undefined || workspaceId !== undefined,
      contamination: attribution.contamination,
      foreignRowCount: attribution.foreign.length,
      ...(attribution.foreignTokens > 0 ? { foreignTokens: attribution.foreignTokens } : {}),
      attributedRowCount: attribution.attributed.length,
      rejectionReason: attribution.rejectionReason,
      notes: attribution.notes,
    });
    say(
      `usage window ${window.from}..${window.to}: ${attribution.contamination}${attribution.rejectionReason ? ` — ${attribution.rejectionReason}` : ""}`,
    );

    reconciliation = reconcileUsage({
      agentReportedTotalTokens: session.usage?.totalTokens ?? null,
      adminApiTotalTokens: attribution.contamination === "unknown" && !fetched.ok ? null : attribution.totalTokens || null,
      attributionWindowUsable: attribution.contamination === "clean",
      adminUnavailableReason: fetched.error,
    });
    say(
      `token reconciliation: ${reconciliation.agreement}${reconciliation.relativeDifference !== null ? ` (${(reconciliation.relativeDifference * 100).toFixed(2)}% apart)` : ""}; chose ${reconciliation.chosenSource ?? "nothing"}`,
    );
  }

  // ---- 10. the independent evaluation ------------------------------------
  const evaluatorModelId = options.evaluatorModelId ?? record.preExecution.agentConfig.modelId;
  const evaluation = await runIndependentEvaluation(host, {
    mode: live && session !== undefined ? "live" : "dry_run",
    briefing: {
      taskTitle: record.preExecution.task.title,
      taskStatement: record.preExecution.task.statement,
      acceptanceCriteria: [...record.preExecution.task.acceptanceCriteria],
      startingCommitSha: commitSha,
      diff: changes.diff,
      changedFiles: changes.changedFiles,
      acceptanceCommands: plan.commands.map((c) => `${c.command} ${c.args.join(" ")}`),
      checkoutPath: checkout.path,
    },
    modelId: evaluatorModelId,
    binary: options.agentBinary,
    timeoutMs: options.evaluatorTimeoutMs,
    allowedTestCommands: plan.commands.map((c) => `${c.command} ${c.args.join(" ")}`),
    evaluatedAt: host.now(),
    criteriaText: [...record.preExecution.task.acceptanceCriteria],
  });
  steps.push({
    description: "run the independent evaluator in a separate session",
    command: evaluation.spec.command,
    args: evaluation.spec.args,
    cwd: evaluation.spec.cwd,
  });
  say(
    evaluation.evaluation
      ? `independent evaluation: taskCompleted=${evaluation.evaluation.taskCompleted}, scope=${evaluation.evaluation.completedScopeFraction}, session ${evaluation.evaluation.evaluatorSessionId}`
      : `independent evaluation unavailable: ${evaluation.unavailableReason}`,
  );

  // ---- 11. assemble -------------------------------------------------------
  const envelope = AgentExecutionEnvelopeSchema.parse({
    runnerId: AUTO_RUNNER_ID,
    runnerVersion: AUTO_RUNNER_VERSION,
    mode,
    ...(live ? { isolatedCheckoutPath: checkout.path } : {}),
    startingCommitSha: commitSha,
    ...(session ? { session } : {}),
    ...(attributionWindow ? { attributionWindow } : {}),
    ...(mode === "live" && reconciliation ? { reconciliation } : {}),
    acceptance: acceptanceRun.acceptance,
    ...(evaluation.evaluation ? { evaluation: evaluation.evaluation } : {}),
    credentialsPresent: credentials.presenceMap,
    missingCapabilities: [
      ...missingCapabilityStatements(credentials),
      ...(sessionFailure ? [sessionFailure] : []),
      ...(evaluation.unavailableReason ? [evaluation.unavailableReason] : []),
      ...checkout.refusals,
      ...invocation.refusals,
    ].slice(0, 40),
  });

  const blockers = envelopeBlockers(envelope);
  const merged = mergeCriteria(acceptanceRun.criteria, evaluation.evaluation);

  let assembled: BenchmarkExecutionRecord;
  if (blockers.length === 0 && reconciliation?.chosenTotalTokens !== null && session !== undefined) {
    assembled = BenchmarkExecutionRecordSchema.parse({
      ...record,
      evidenceTier: "local_same_agent",
      recordedAt: host.now(),
      execution: envelope,
      outcome: buildMeasuredOutcome({
        session,
        reconciliation: reconciliation as UsageReconciliation,
        attribution,
        criteria: merged,
        evaluation: evaluation.evaluation as IndependentEvaluation,
        acceptanceCommandCount: acceptanceRun.acceptance.commands.length,
      }),
    });
    say(`assembled a MEASURED record for ${record.runId}`);
  } else {
    const allBlockers = [
      ...blockers,
      ...(reconciliation && reconciliation.chosenTotalTokens === null
        ? ["neither source produced a token total, and none was substituted"]
        : []),
      ...checkout.refusals,
      ...invocation.refusals,
      ...(sessionFailure ? [sessionFailure] : []),
    ];
    assembled = BenchmarkExecutionRecordSchema.parse({
      ...record,
      recordedAt: host.now(),
      execution: envelope,
      outcome: {
        status: "unavailable",
        reason:
          mode === "dry_run"
            ? "DRY RUN. The pipeline planned and validated every step and executed none of them: no agent ran, no provider was called, and no number here was measured."
            : "The run did not produce a measurement. Nothing was defaulted; each blocker below names what is missing.",
        blockedOn: allBlockers.slice(0, 20),
        attemptedSources: session ? ["agent_telemetry", "provider_usage_export"] : [],
      },
    });
    say(`assembled an UNAVAILABLE record for ${record.runId}: ${allBlockers.length} blocker(s)`);
  }

  return {
    mode,
    runId: record.runId,
    record: assembled,
    decision,
    invocation,
    envelope,
    blockers,
    steps,
    log,
    abortedBecause: null,
  };
}

// ---------------------------------------------------------------------------
// Merging the two verdicts
// ---------------------------------------------------------------------------

export interface MergedCriterion extends AcceptanceCriterionResult {
  /** Where the verdict came from. */
  decidedBy: "deterministic_command" | "independent_evaluator" | "neither";
  /** Set when the two disagreed and the command was taken. */
  disagreement: string | null;
}

/**
 * Combine the deterministic score with the evaluator's.
 *
 * The COMMAND wins wherever a command decided the criterion, and a
 * disagreement is recorded rather than resolved silently: an exit code and a
 * reader's opinion are not two opinions, and when they differ the interesting
 * artifact is the difference.
 */
export function mergeCriteria(
  deterministic: AcceptanceCriterionResult[],
  evaluation: IndependentEvaluation | null,
): MergedCriterion[] {
  const byIndex = new Map<number, MergedCriterion>();
  for (const row of deterministic) {
    byIndex.set(row.index, {
      ...row,
      decidedBy: row.status === "not_evaluated" ? "neither" : "deterministic_command",
      disagreement: null,
    });
  }
  for (const row of evaluation?.criteria ?? []) {
    const existing = byIndex.get(row.index);
    if (existing && existing.decidedBy === "deterministic_command") {
      if (row.status !== "not_evaluated" && row.status !== existing.status) {
        existing.disagreement = `the independent evaluator scored this ${row.status} ("${row.evidence}") while the deterministic command scored it ${existing.status}. The command was taken.`;
      }
      continue;
    }
    if (row.status === "not_evaluated") continue;
    byIndex.set(row.index, {
      ...row,
      decidedBy: "independent_evaluator",
      disagreement: null,
    });
  }
  return [...byIndex.values()].sort((a, b) => a.index - b.index);
}

// ---------------------------------------------------------------------------
// The measured outcome
// ---------------------------------------------------------------------------

function buildMeasuredOutcome(input: {
  session: AgentSessionTelemetry;
  reconciliation: UsageReconciliation;
  attribution: UsageAttribution | null;
  criteria: MergedCriterion[];
  evaluation: IndependentEvaluation;
  acceptanceCommandCount: number;
}): BenchmarkMeasuredOutcome {
  const { session, reconciliation, attribution, criteria, evaluation } = input;
  const totalTokens = reconciliation.chosenTotalTokens as number;
  const fromProvider = reconciliation.chosenSource === "provider_usage_export";

  const hours = measureActiveAgentHours([
    { elapsedHours: session.elapsedHours, ...(session.apiDurationHours !== undefined ? { apiHours: session.apiDurationHours } : {}) },
  ]);

  const scored = criteria.filter((c) => c.status !== "not_evaluated");
  const met = scored.filter((c) => c.status === "passed").length;
  const completedScopeFraction = scored.length === 0 ? 0 : round4(met / scored.length);

  // The token breakdown must come from the SAME source as the chosen total, or
  // the contract's reconciliation check will (correctly) reject a breakdown
  // that does not sum to it.
  const tokensByType = fromProvider
    ? attribution
      ? {
          uncachedInput: attribution.byType.uncachedInput,
          cachedRead: attribution.byType.cacheRead,
          cacheWrite: attribution.byType.cacheWrite,
          output: attribution.byType.output,
        }
      : undefined
    : session.usage
      ? {
          ...(session.usage.uncachedInputTokens !== undefined
            ? { uncachedInput: session.usage.uncachedInputTokens }
            : {}),
          ...(session.usage.cacheReadInputTokens !== undefined
            ? { cachedRead: session.usage.cacheReadInputTokens }
            : {}),
          ...(session.usage.cacheCreationInputTokens !== undefined
            ? { cacheWrite: session.usage.cacheCreationInputTokens }
            : {}),
          ...(session.usage.outputTokens !== undefined ? { output: session.usage.outputTokens } : {}),
        }
      : undefined;

  const tokensByModel = fromProvider && attribution && attribution.byModel.length > 0
    ? attribution.byModel.map((row) => ({ modelId: row.modelId, totalTokens: row.totalTokens }))
    : undefined;

  const measurementNotes: string[] = [
    `Active agent-hours basis: ${hours.basis}. ${hours.definition}`,
    ...hours.notes,
    ...(reconciliation.notes ?? []),
  ];

  // The runtime's own cost figure is a CALCULATION from a rate card, not an
  // invoice. Recorded with the basis that says so, never as `provider_billed`.
  const costUsd = session.reportedCostUsd ?? 0;
  if (session.reportedCostUsd !== undefined) {
    measurementNotes.push(
      "Cost is the agent runtime's own estimate at its published rates. It is a rate multiplication, not an invoice; `costDetail.costBasis` records it as an internal compute rate, and a provider invoice would supersede it.",
    );
  }

  const disagreements = criteria.filter((c) => c.disagreement !== null);
  for (const row of disagreements) {
    measurementNotes.push(`criterion ${row.index}: ${row.disagreement as string}`);
  }

  return {
    status: "measured",
    actualTotalTokens: totalTokens,
    actualAiCostUsd: costUsd,
    actualActiveAgentHours: hours.activeAgentHours,
    // For a single-agent run, elapsed duration and active agent-hours coincide
    // by definition rather than by coincidence: one agent running for an hour
    // is one agent-hour AND one elapsed hour.
    actualDurationHours: session.elapsedHours,
    completedScopeFraction,
    source: fromProvider ? "provider_usage_export" : "agent_telemetry",
    ...(tokensByType ? { tokensByType } : {}),
    ...(tokensByModel ? { tokensByModel } : {}),
    ...(session.observedConcurrentAgents !== undefined
      ? { concurrency: { peakConcurrentAgents: session.observedConcurrentAgents } }
      : {}),
    ...(session.toolCallCount !== undefined
      ? {
          toolCalls: {
            total: session.toolCallCount,
            ...(session.toolCallsByName ? { byTool: session.toolCallsByName } : {}),
          },
        }
      : {}),
    ...(session.reportedCostUsd !== undefined
      ? { costDetail: { internalComputeUsd: session.reportedCostUsd, costBasis: "internal_compute_rate" as const } }
      : {}),
    durationDetail: {
      wallClockHours: session.elapsedHours,
      startedAt: session.startedAt,
      finishedAt: session.finishedAt,
    },
    scopeDetail: {
      acceptanceCriteriaMet: met,
      acceptanceCriteriaTotal: criteria.length,
    },
    success: {
      taskCompleted: evaluation.taskCompleted && scored.every((c) => c.status === "passed"),
      verifiedBy:
        input.acceptanceCommandCount > 0 ? ("acceptance_criteria" as const) : ("human_review" as const),
    },
    sourceByField: {
      ...(tokensByType ? { tokensByType: fromProvider ? ("provider_usage_export" as const) : ("agent_telemetry" as const) } : {}),
      ...(tokensByModel ? { tokensByModel: "provider_usage_export" as const } : {}),
      ...(session.toolCallCount !== undefined ? { toolCalls: "agent_telemetry" as const } : {}),
      ...(session.reportedCostUsd !== undefined ? { costDetail: "agent_telemetry" as const } : {}),
      durationDetail: "agent_telemetry" as const,
      scopeDetail: "agent_telemetry" as const,
      success: "agent_telemetry" as const,
    },
    measurementNotes: measurementNotes.slice(0, 40),
  };
}

function round4(value: number): number {
  return Math.round(value * 1e4) / 1e4;
}
