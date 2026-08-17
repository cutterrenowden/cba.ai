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
 *   8. provider usage                (OPTIONAL: unfiltered fetch, local partition)
 *   9. independent evaluation        (a separate session that never met 5)
 *  10. count and reconcile           (the ledger over 5 and 9; then the sources)
 *  11. assemble                      (measured only if nothing blocks it)
 *
 * Steps 2 and 3 come before 4 because verification is cheap and refuses, while
 * cloning is slow and costs disk. Step 9 comes after 7 because the evaluator is
 * asked to judge an artifact, and the artifact is not final until the
 * acceptance commands have stopped touching it. Step 11 cannot be reached
 * without 9: `envelopeBlockers` refuses a measured outcome with no evaluation
 * on it, so "write the measured outcome only after the independent evaluator
 * and the deterministic tests finish" is a property of the type, not of this
 * function's control flow.
 *
 * Step 10 comes after 9 rather than beside 8, and that ordering is the point of
 * this pass: the evaluator is a paid session the harness started, so it belongs
 * in the ledger, so the ledger cannot be closed until it has finished.
 *
 * ===========================================================================
 * STEP 8 IS OPTIONAL AND STEP 10 IS NOT
 * ===========================================================================
 *
 * The provider-side query needs an organisation Admin key, which an Individual
 * Console account cannot create; when it is absent, step 8 issues no request
 * and writes no attribution window, because a window recorded for a check that
 * never ran would be a finding about nothing. The measurement comes from step
 * 10, which counts every model response the harness controlled — and refuses
 * the run when it cannot show that it counted them all.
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
import { join } from "node:path";

import {
  BenchmarkExecutionRecordSchema,
  AgentExecutionEnvelopeSchema,
  AgentSessionTelemetrySchema,
  UsageAttributionWindowSchema,
  directUsageIsMeasurable,
  envelopeBlockers,
  type AcceptanceCriterionResult,
  type AgentExecutionEnvelope,
  type AgentSessionTelemetry,
  type BenchmarkExecutionRecord,
  type BenchmarkMeasuredOutcome,
  type BillingRoute,
  type DirectUsageLedger,
  type IndependentEvaluation,
  type UsageAttributionWindow,
  type UsageReconciliation,
} from "@cba/contracts";

import { buildAcceptancePlan, runAcceptance } from "./acceptance";
import { attributeUsage, fetchAdminUsage, type UsageAttribution } from "./admin-usage";
import { hoursBetween, measureActiveAgentHours } from "./agent-hours";
import {
  AUTH_FAILURE_PATTERN,
  DEFAULT_MAX_TURNS,
  buildAgentInvocation,
  detectThrottleSignals,
  parseStreamJson,
  subscriptionRouteViolation,
  type AgentInvocation,
} from "./claude-code";
import {
  authorizePaidExecution,
  type BenchmarkBudget,
  type BenchmarkRunMode,
  type BillingMode,
  type CostLimits,
  type PaidExecutionDecision,
} from "./cost-guard";
import { detectCredentials, missingCapabilityStatements, redactSecrets } from "./credentials";
import { anthropicTokenUsage, scaffoldDifferences } from "./provider-mapping";
import {
  collectDirectUsage,
  describeDirectUsage,
  type ControlledSessionCapture,
} from "./direct-usage";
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
// 1.1.0 (2026-08-15): per-request timestamps/latency and tool attribution on
// the ledger rows, implementer stream persistence on EVERY exit, and the
// harness's own Node version on the envelope. Additive; no closed record
// changes meaning under it.
export const AUTO_RUNNER_VERSION = "1.1.0";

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
  /**
   * Dependency-install command for the checkout. Defaults to the frozen
   * pnpm install; a second repository with a different toolchain (e.g.
   * express: npm) passes its own. Part of the setup baseline either way.
   */
  installCommand?: { command: string; args: string[] };
  /** Optional never-fatal setup warm-up (see workspace.ts). */
  warmupCommand?: { command: string; args: string[] };
  limits: Partial<CostLimits>;
  confirmation?: string;
  declaredBillingMode?: BillingMode;
  batchSpentUsd?: number;
  /**
   * The batch ledger, when one is threading through a loop.
   *
   * Optional so a single-run caller and the suite need not construct one. When
   * present it is what makes the per-session ceilings terminal: the
   * implementation's ACTUAL cost is settled against it before the evaluator is
   * asked for, and a breach stops the evaluator from starting at all.
   */
  budget?: BenchmarkBudget;
  /** How many live runs this batch has already started. */
  liveRunsAlreadyStarted?: number;
  /** Turn ceiling for the evaluator session. Its only advance bound. */
  evaluatorMaxTurns?: number;
  /**
   * Directory where the evaluator's raw streams are persisted regardless of
   * its exit code. Observability only; see runIndependentEvaluation.
   */
  evaluatorTranscriptDir?: string;
  /**
   * Directory where the IMPLEMENTER's raw streams are persisted, redacted,
   * REGARDLESS of exit code — the same guarantee the evaluator got after the
   * r2-valid incident. A session that crashed, timed out or hit a limit is
   * exactly the one whose stream matters most, because the failure record is
   * built from it. Persistence failures are logged and never fatal.
   */
  implementerTranscriptDir?: string;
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
    liveRunsAlreadyStarted: options.liveRunsAlreadyStarted ?? options.budget?.liveRunsStarted ?? 0,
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
    installCommand: options.installCommand,
    warmupCommand: options.warmupCommand,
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
  //
  // The billing route the guard authorised. `claude_subscription` strips
  // ANTHROPIC_API_KEY from BOTH paid sessions' child environments so the CLI
  // uses the machine's claude.ai login; the proof (probe result, each
  // session's own apiKeySource, any violation) lands on the envelope's
  // `billingRoute` and violations block a measured outcome.
  const subscriptionRoute = live && decision.billingMode === "claude_subscription";
  let billingProbe: NonNullable<BillingRoute["probe"]> | undefined;
  let routeAuthFailure: string | null = null;
  const billingViolations: string[] = [];
  const observedApiKeySources: Record<string, string> = {};

  const invocation = buildAgentInvocation({
    agentConfig: record.preExecution.agentConfig,
    prompt: record.preExecution.task.statement,
    runId: record.runId,
    cwd: checkout.path,
    binary: options.agentBinary,
    maxTurns: options.maxTurns ?? DEFAULT_MAX_TURNS,
    timeoutMs: options.agentTimeoutMs,
    ...(decision.billingMode ? { billingMode: decision.billingMode } : {}),
  });
  say(`agent invocation: ${invocation.rendered}`);
  for (const mapping of invocation.mappings) {
    say(`  ${String(mapping.configField)}: ${mapping.honouring} — ${mapping.because}`);
  }

  let session: AgentSessionTelemetry | undefined;
  let sessionFailure: string | null = null;
  let implementerCapture: ControlledSessionCapture | null = null;

  if (invocation.refusals.length > 0) {
    sessionFailure = `the agent configuration cannot be honoured: ${invocation.refusals.join("; ")}`;
    say(sessionFailure);
  } else if (live && checkout.prepared) {
    // ---- billing-route preflight, claude_subscription only ----------------
    //
    // A FREE probe (`claude auth status --json`, no model call) BEFORE the
    // paid session: if the machine has no claude.ai login, the run is refused
    // loudly at $0 instead of spawning a session that would either die for
    // want of auth or silently bill a route the record does not declare.
    // The probe's stdout carries the account email; it is parsed for three
    // PII-free fields and never logged or stored raw.
    if (subscriptionRoute) {
      billingProbe = { attempted: true, loggedIn: null, authMethod: null, subscriptionType: null };
      try {
        const probe = await host.run({
          command: options.agentBinary ?? "claude",
          args: ["auth", "status", "--json"],
          timeoutMs: 60_000,
        });
        try {
          const status = JSON.parse(probe.stdout) as Record<string, unknown>;
          billingProbe.loggedIn = typeof status.loggedIn === "boolean" ? status.loggedIn : null;
          billingProbe.authMethod =
            typeof status.authMethod === "string" ? status.authMethod.slice(0, 60) : null;
          billingProbe.subscriptionType =
            typeof status.subscriptionType === "string" ? status.subscriptionType.slice(0, 60) : null;
        } catch {
          /* unparseable output reads as loggedIn: null, which refuses below */
        }
      } catch {
        /* a probe that cannot even run reads as loggedIn: null */
      }
      if (billingProbe.loggedIn === true) {
        say(
          `billing route claude_subscription: login probe confirms a ${billingProbe.authMethod ?? "unknown-method"} login (subscription: ${billingProbe.subscriptionType ?? "unknown"}); the token family is stripped from the IMPLEMENTER's child environment only — the evaluator is the verifier constant and bills api_credits`,
        );
      } else {
        sessionFailure = `billing mode claude_subscription was declared, but the login probe could not confirm a claude.ai login (loggedIn: ${String(billingProbe.loggedIn)}). NO SESSION WAS STARTED: spawning would either fail for want of auth or silently bill a route this record does not declare.`;
        say(sessionFailure);
      }
    }
    if (sessionFailure === null) {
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
    // The raw streams are persisted FIRST, before any parsing or validation
    // can throw, and regardless of how the process exited: an abnormal exit is
    // precisely when the transcript is the only evidence left. Never fatal —
    // a failure to persist observability must not take down the run it was
    // observing.
    if (options.implementerTranscriptDir !== undefined) {
      try {
        host.makeDirectory(options.implementerTranscriptDir);
        const stdoutPath = join(
          options.implementerTranscriptDir,
          `${record.runId}-implementer-stdout.jsonl`,
        );
        const stderrPath = join(
          options.implementerTranscriptDir,
          `${record.runId}-implementer-stderr.log`,
        );
        host.writeTextFile(stdoutPath, redactSecrets(result.stdout));
        host.writeTextFile(stderrPath, redactSecrets(result.stderr));
        say(
          `implementer streams persisted (exit ${result.exitCode}${result.timedOut ? ", timed out" : ""}): stdout ${stdoutPath}, stderr ${stderrPath}`,
        );
      } catch (error) {
        say(
          `implementer stream persistence FAILED (observability only; the run continues): ${(error as Error).message}`,
        );
      }
    }
    const parsed = parseStreamJson(result.stdout, {
      exitCode: result.exitCode,
      timedOut: result.timedOut,
    });
    // Captured before the session-id check below, so that a session that spent
    // money and then failed to identify itself is still visible as consumption
    // rather than vanishing from the accounting along with its telemetry.
    implementerCapture = {
      role: "implementer",
      sessionId: parsed.sessionId,
      responses: parsed.responses,
      responsesWithoutUsage: parsed.responsesWithoutUsage,
      rollupTotalTokens: parsed.rollupTotalTokens,
      rollupUsage: parsed.rollupUsage,
      modelUsageRollup: parsed.modelUsageRollup,
      reportedCostUsd: parsed.reportedCostUsd,
      declaredModelId: record.preExecution.agentConfig.modelId,
    };

    // ---- billing-route evidence from the session's own stream -------------
    //
    // FAIL-CLOSED (agent E, GAP-1): the subscription route requires the
    // ALLOWLISTED claude.ai login to be observed. Any other source — key,
    // bearer token, apiKeyHelper — or no source at all is a violation.
    if (parsed.apiKeySource !== null) {
      observedApiKeySources.implementer = parsed.apiKeySource.slice(0, 60);
    }
    if (subscriptionRoute) {
      const violation = subscriptionRouteViolation("implementer", parsed.apiKeySource);
      if (violation !== null) {
        billingViolations.push(violation);
        say(`BILLING ROUTE VIOLATION: ${violation}`);
      }
    }
    // FAIL LOUDLY on an auth-shaped death under the subscription route: a
    // session that died for want of a login must say so on the record, not
    // read as a generic nonzero exit.
    if (
      subscriptionRoute &&
      result.exitCode !== 0 &&
      AUTH_FAILURE_PATTERN.test(`${result.stderr} ${parsed.resultText ?? ""}`)
    ) {
      routeAuthFailure = `claude_subscription AUTH FAILURE: the implementer session exited ${result.exitCode} with auth-error output. The machine's claude.ai login did not carry the session; nothing about this run may be read as a subscription-regime measurement.`;
      say(routeAuthFailure);
    }
    // Throttle signals are recorded whatever the billing route: stderr's are
    // detected here, the stream's were detected by the parser.
    const throttleSignals = [
      ...parsed.throttleEvents,
      ...detectThrottleSignals(result.stderr, "stderr"),
    ]
      .map((entry) => redactSecrets(entry).slice(0, 600))
      .slice(0, 20);

    if (parsed.sessionId === null) {
      sessionFailure =
        "the agent runtime reported no session id, so the execution cannot be described or correlated with its own logs";
      say(sessionFailure);
    } else {
      const elapsedHours = hoursBetween(startedAt, finishedAt);
      // A crashed CLI on Windows reports exit codes like 3221225477, outside
      // the contract's [-256, 256]. Clamped, with the raw value in the notes:
      // an out-of-range code must not throw HERE, after the money is spent and
      // before the salvage boundary opens.
      const exitCodeInRange = Math.max(-256, Math.min(256, result.exitCode));
      const exitCodeNote =
        exitCodeInRange !== result.exitCode
          ? [`the process reported exit code ${result.exitCode}, outside the recordable range; stored clamped as ${exitCodeInRange}`]
          : [];
      try {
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
        exitCode: exitCodeInRange,
        ...(parsed.usage ? { usage: parsed.usage } : {}),
        ...(parsed.toolCallCount !== null ? { toolCallCount: parsed.toolCallCount } : {}),
        ...(parsed.toolCallsByName ? { toolCallsByName: parsed.toolCallsByName } : {}),
        // Always recorded, including as zero: "no denial was seen" and "nobody
        // looked" must not share a spelling, and the validity gate reads this.
        toolDenialCount: parsed.toolDenialCount,
        ...(parsed.toolDenialCount > 0 ? { toolDenialsByName: parsed.toolDenialsByName } : {}),
        // The session's own account of its auth route, and any throttle the
        // stream or stderr surfaced. Absent when nothing was reported.
        ...(parsed.apiKeySource !== null ? { apiKeySource: parsed.apiKeySource.slice(0, 60) } : {}),
        ...(throttleSignals.length > 0
          ? { throttleEventCount: throttleSignals.length, throttleEvents: throttleSignals }
          : {}),
        ...(parsed.warnings.length > 0 || exitCodeNote.length > 0 || parsed.lastRateLimitStatus !== null
          ? {
              notes: [
                ...exitCodeNote,
                ...(parsed.lastRateLimitStatus !== null
                  ? [`rate-limit status (last stream event): ${parsed.lastRateLimitStatus}`]
                  : []),
                ...parsed.warnings.map(redactSecrets),
              ].slice(0, 40),
            }
          : {}),
      });
      say(
        `agent session ${session.sessionId} ${session.exitStatus} in ${session.elapsedHours.toFixed(4)}h, ${session.turnCount ?? "?"} turn(s), runtime-reported tokens ${session.usage?.totalTokens ?? "none"}`,
      );
      } catch (error) {
        // Telemetry that cannot be RECORDED must not take the run down with
        // it: the ledger is built from the capture, not from this object, and
        // an unavailable record that says why beats an unhandled throw.
        session = undefined;
        sessionFailure = redactSecrets(
          `the agent session ran but its telemetry could not be recorded: ${(error as Error).message}`,
        ).slice(0, 590);
        say(sessionFailure);
      }
    }
    } // closes the billing-route preflight guard (`sessionFailure === null`)
  } else if (live) {
    sessionFailure = "the isolated checkout was not prepared, so no agent was started";
  }

  // Everything after the paid session is wrapped so a defect downstream —
  // exactly what killed the first paid execution — produces a DURABLE failure
  // record carrying the session and its usage, instead of an unhandled throw
  // that erases the evidence that money was spent.
  try {

  // ---- 6. what changed ----------------------------------------------------
  // Diffed against the SETUP BASELINE when one exists: everything before that
  // commit is dependency installation, everything after it is the run.
  const changeBaseSha = checkout.setupCommitSha ?? commitSha;
  const changes = await collectWorkingTreeChanges(host, {
    checkoutPath: checkout.path,
    baseSha: changeBaseSha,
    mode: live && session !== undefined ? "live" : "dry_run",
  });
  steps.push(...changes.steps);
  if (changes.changedFiles.length > 0) {
    say(
      `the run changed ${changes.changedFiles.length} file(s) relative to the setup baseline: ${changes.changedFiles.slice(0, 40).join(", ")}${changes.changedFiles.length > 40 ? ", ..." : ""}`,
    );
  }

  // ---- 7. deterministic acceptance ---------------------------------------
  const plan = buildAcceptancePlan(record, { changeBaseSha });
  const acceptanceRun = await runAcceptance(host, {
    record,
    checkoutPath: checkout.path,
    changedFiles: changes.changedFiles,
    mode: live && session !== undefined ? "live" : "dry_run",
    changeBaseSha,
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

  // ---- 8. the OPTIONAL provider-side cross-check -------------------------
  const adminKeyEnvVar = options.adminKeyEnvVar ?? DEFAULT_ADMIN_KEY_ENV_VAR;
  let attribution: UsageAttribution | null = null;
  let attributionWindow: UsageAttributionWindow | undefined;
  let adminUnavailableReason: string | null = null;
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
    adminUnavailableReason = fetched.error;

    if (!fetched.attempted) {
      // No key, so no query, so NO WINDOW. Recording one with `contamination:
      // "unknown"` would be a stated finding about a check that never ran, and
      // `envelopeBlockers` would then have to distinguish "unknown because we
      // looked and could not tell" from "unknown because we never looked".
      say(
        `provider-side cross-check not attempted: ${fetched.error ?? "no admin credential"} The run is measured from its own per-response ledger.`,
      );
    } else {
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
    }
  }

  // ---- 8b. settle the implementation, then gate the SECOND paid session ---
  //
  // This is the point at which the implementation ceiling stops being a
  // forecast check and becomes an enforced one: its real cost is known, and a
  // breach here prevents the evaluator session rather than merely annotating
  // the record after both have been paid for.
  const budget = options.budget;
  const budgetRefusals: string[] = [];
  let evaluatorAuthorized = true;

  if (live && session !== undefined && budget) {
    const settlement = budget.settleImplementation(session.reportedCostUsd ?? 0);
    say(
      settlement.withinLimit
        ? `implementation settled at $${settlement.actualUsd.toFixed(2)} of its $${settlement.ceilingUsd.toFixed(2)} ceiling; $${budget.remainingCombinedUsd.toFixed(2)} of the combined budget remains`
        : `IMPLEMENTATION CEILING BREACHED: ${settlement.refusals.join("; ")}`,
    );
    budgetRefusals.push(...settlement.refusals);

    const evaluatorGate = budget.authorizeEvaluator();
    evaluatorAuthorized = evaluatorGate.allowed;
    if (!evaluatorAuthorized) {
      budgetRefusals.push(...evaluatorGate.refusals);
      say(`evaluator NOT started: ${evaluatorGate.refusals.join("; ")}`);
    }
  }

  // ---- 9. the independent evaluation --------------------------------------
  const evaluatorModelId = options.evaluatorModelId ?? record.preExecution.agentConfig.modelId;
  const evaluation = await runIndependentEvaluation(host, {
    mode: live && session !== undefined && evaluatorAuthorized ? "live" : "dry_run",
    runId: record.runId,
    maxTurns: options.evaluatorMaxTurns,
    transcriptDir: options.evaluatorTranscriptDir,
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
    // The evaluator is the second PAID session; it runs under the same
    // billing route as the implementer, strip and all.
    ...(decision.billingMode ? { billingMode: decision.billingMode } : {}),
  });
  if (evaluation.apiKeySource !== null) {
    observedApiKeySources.evaluator = evaluation.apiKeySource.slice(0, 60);
  }
  // Same fail-closed allowlist for the second paid session — but only when it
  // actually RAN (capture non-null): a dry-run evaluator made no billable
  // call, so it has no route to violate.
  if (subscriptionRoute && evaluation.capture !== null) {
    const violation = subscriptionRouteViolation("evaluator", evaluation.apiKeySource);
    if (violation !== null) {
      billingViolations.push(violation);
      say(`BILLING ROUTE VIOLATION: ${violation}`);
    }
  }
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
  for (const note of evaluation.notes.filter((n) => n.includes("evaluator stream"))) {
    say(note);
  }

  // ---- 10. count every controlled call, then reconcile the sources -------
  //
  // Gated on the CAPTURE, not on the parsed telemetry: a session whose
  // telemetry could not be recorded still spent money, and the ledger is built
  // from what the stream carried, not from the telemetry object.
  let directUsage: DirectUsageLedger | undefined;
  if (implementerCapture !== null) {
    directUsage = collectDirectUsage({
      runId: record.runId,
      sessions: [implementerCapture, ...(evaluation.capture ? [evaluation.capture] : [])],
    });
    say(describeDirectUsage(directUsage));

    // The evaluator's own ceiling, settled the same way. Its overrun cannot be
    // undone either, and recording it is what stops the next run in the batch.
    if (live && budget && evaluation.capture?.reportedCostUsd != null) {
      const settlement = budget.settleEvaluator(evaluation.capture.reportedCostUsd);
      say(
        settlement.withinLimit
          ? `evaluator settled at $${settlement.actualUsd.toFixed(2)} of its $${settlement.ceilingUsd.toFixed(2)} ceiling`
          : `EVALUATOR CEILING BREACHED: ${settlement.refusals.join("; ")}`,
      );
      budgetRefusals.push(...settlement.refusals);
    }

    const directOk = directUsageIsMeasurable(directUsage);
    reconciliation = reconcileUsage({
      directMeasuredTotalTokens: directOk ? directUsage.totals.totalTokens : null,
      directUsable: directOk,
      directRefusal: directUsage.refusals[0] ?? null,
      agentReportedTotalTokens: session?.usage?.totalTokens ?? null,
      adminApiTotalTokens:
        attribution === null || (attribution.contamination === "unknown" && attribution.totalTokens === 0)
          ? null
          : attribution.totalTokens || null,
      attributionWindowUsable: attribution?.contamination === "clean",
      adminUnavailableReason: adminUnavailableReason,
    });
    say(
      `token reconciliation: ${reconciliation.agreement}${reconciliation.relativeDifference !== null ? ` (${(reconciliation.relativeDifference * 100).toFixed(2)}% apart)` : ""}; chose ${reconciliation.chosenSource ?? "nothing"}`,
    );
  }

  // ---- 10b. the billing route, with its evidence --------------------------
  //
  // Assembled ONLY for the subscription regime: api_credits records carry no
  // billingRoute and mean exactly what they always did. `reportedCostUsd` is
  // whatever the runtime said (a rate multiplication under any auth route);
  // `notionalCostUsd` restates a positive figure as the regime's comparable
  // number and stays null when the runtime reported zero or nothing — the
  // composition x pricing-snapshot derivation is an offline step, not a
  // substitution.
  let billingRoute: BillingRoute | undefined;
  if (subscriptionRoute) {
    // Per-role cost separation (sub-c1): the IMPLEMENTER's figure is the
    // notional one — its calls rode the login. The EVALUATOR's is a real
    // invoice on api_credits, the verifier constant.
    const implementerReported = implementerCapture?.reportedCostUsd ?? null;
    const evaluatorInvoiced = evaluation.capture?.reportedCostUsd ?? null;
    const reported = directUsage?.reportedCostUsd ?? session?.reportedCostUsd ?? null;
    billingRoute = {
      declaredMode: "claude_subscription",
      apiKeyOmittedFromChildEnv: true,
      ...(billingProbe !== undefined ? { probe: billingProbe } : {}),
      ...(Object.keys(observedApiKeySources).length > 0 ? { observedApiKeySources } : {}),
      reportedCostUsd: reported,
      notionalCostUsd: implementerReported !== null && implementerReported > 0 ? implementerReported : null,
      evaluatorInvoicedUsd: evaluatorInvoiced,
      ...(billingViolations.length > 0 ? { violations: billingViolations.slice(0, 10) } : {}),
      notes: [
        "PER-ROLE BILLING: the implementer's calls rode the machine's claude.ai login (~zero marginal invoice; its dollar figure is NOTIONAL, a rate-card multiplication). The evaluator is the verifier constant: it billed api_credits and evaluatorInvoicedUsd is a real invoice-basis figure.",
        ...(implementerReported !== null && implementerReported > 0
          ? ["notionalCostUsd restates the implementer runtime's own rate-card figure; a composition x pricing-snapshot derivation may refine it offline."]
          : ["The implementer runtime reported no positive cost figure under the login route; the notional cost must be derived offline as composition x pricing snapshot, and null here is that absence, not zero."]),
        ...(routeAuthFailure !== null ? [routeAuthFailure] : []),
        ...(evaluation.throttleEvents.length > 0
          ? [`evaluator throttle signals: ${evaluation.throttleEvents.map((entry) => redactSecrets(entry)).join(" | ").slice(0, 900)}`]
          : []),
      ].slice(0, 20),
    };
    say(
      `billing route recorded: claude_subscription (implementer on login, evaluator on api_credits), observed sources ${JSON.stringify(observedApiKeySources)}, ${billingViolations.length} violation(s)`,
    );
  }

  // ---- 11. assemble -------------------------------------------------------
  const envelope = AgentExecutionEnvelopeSchema.parse({
    runnerId: AUTO_RUNNER_ID,
    runnerVersion: AUTO_RUNNER_VERSION,
    // The harness's own runtime, when the host can name it. Provenance for
    // the measurement apparatus, beside the agent's version on the session.
    ...(host.nodeVersion !== undefined ? { harnessNodeVersion: host.nodeVersion() } : {}),
    mode,
    ...(live ? { isolatedCheckoutPath: checkout.path } : {}),
    startingCommitSha: commitSha,
    ...(checkout.setupCommitSha ? { setupCommitSha: checkout.setupCommitSha } : {}),
    ...(session ? { session } : {}),
    ...(mode === "live" && directUsage ? { directUsage } : {}),
    ...(attributionWindow ? { attributionWindow } : {}),
    ...(mode === "live" && reconciliation ? { reconciliation } : {}),
    acceptance: acceptanceRun.acceptance,
    ...(evaluation.evaluation ? { evaluation: evaluation.evaluation } : {}),
    ...(billingRoute !== undefined ? { billingRoute } : {}),
    credentialsPresent: credentials.presenceMap,
    // Sliced to the contract's 600-char item cap AT ASSEMBLY, because several
    // producers legitimately build longer sentences (a checkout refusal quotes
    // 600 chars of stderr AFTER its own prefix), and an annotation that
    // overflows its field must degrade to a truncated annotation — not turn an
    // orderly record into a schema failure on the failure path.
    missingCapabilities: [
      ...missingCapabilityStatements(credentials),
      ...budgetRefusals,
      ...(sessionFailure ? [sessionFailure] : []),
      ...(routeAuthFailure ? [routeAuthFailure] : []),
      ...(evaluation.unavailableReason ? [evaluation.unavailableReason] : []),
      ...checkout.refusals,
      ...invocation.refusals,
    ]
      .map((entry) => entry.slice(0, 600))
      .slice(0, 40),
  });

  const blockers = envelopeBlockers(envelope);
  const merged = mergeCriteria(acceptanceRun.criteria, evaluation.evaluation);

  let assembled: BenchmarkExecutionRecord;
  if (
    blockers.length === 0 &&
    // A run that broke a cost ceiling does not become evidence. The money is
    // spent either way; what a measured record would add is the implication
    // that the run was the one that was authorised, and it was not.
    budgetRefusals.length === 0 &&
    session !== undefined &&
    reconciliation !== undefined &&
    reconciliation.chosenTotalTokens !== null
  ) {
    assembled = BenchmarkExecutionRecordSchema.parse({
      ...record,
      evidenceTier: "local_same_agent",
      recordedAt: host.now(),
      execution: envelope,
      outcome: buildMeasuredOutcome({
        session,
        reconciliation,
        attribution,
        directUsage,
        subscriptionRoute: billingRoute !== undefined,
        criteria: merged,
        evaluation: evaluation.evaluation as IndependentEvaluation,
        acceptanceCommandCount: acceptanceRun.acceptance.commands.length,
        acceptancePassed: acceptanceRun.acceptance.commands.length > 0
          ? acceptanceRun.acceptance.allPassed
          : null,
        record,
      }),
    });
    say(`assembled a MEASURED record for ${record.runId}`);
  } else {
    const allBlockers = [
      ...blockers,
      ...budgetRefusals,
      ...(reconciliation && reconciliation.chosenTotalTokens === null
        ? ["no source produced a token total, and none was substituted"]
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
        blockedOn: allBlockers.map((entry) => entry.slice(0, 600)).slice(0, 20),
        attemptedSources: session
          ? [
              ...(directUsage ? (["direct_api_response"] as const) : []),
              "agent_telemetry" as const,
              ...(attributionWindow ? (["provider_usage_export"] as const) : []),
            ]
          : [],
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

  } catch (error) {
    // ---- SALVAGE: the pipeline broke AFTER the paid session -----------------
    //
    // Whatever threw, the money is spent and the session evidence exists in
    // this function's scope. The first paid execution lost all of it to a
    // schema exception three stages downstream; this path writes what survived
    // into a durable UNAVAILABLE record instead. Nothing here can become
    // measured evidence — the outcome is unavailable by construction and the
    // blocker names the failure.
    // 580, not more: the message travels as `pipeline_failure: <message>` into
    // fields whose items cap at 600 characters, and an oversized explanation
    // of a failure must not itself become a second failure.
    const message = redactSecrets(
      error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    ).slice(0, 580);
    say(`PIPELINE FAILURE after the paid session: ${message}`);

    let salvagedLedger: DirectUsageLedger | undefined;
    if (live && implementerCapture !== null) {
      try {
        salvagedLedger = collectDirectUsage({
          runId: record.runId,
          sessions: [implementerCapture],
        });
      } catch {
        salvagedLedger = undefined;
      }
    }

    let salvageEnvelope: AgentExecutionEnvelope | undefined;
    try {
      salvageEnvelope = AgentExecutionEnvelopeSchema.parse({
        runnerId: AUTO_RUNNER_ID,
        runnerVersion: AUTO_RUNNER_VERSION,
        ...(host.nodeVersion !== undefined ? { harnessNodeVersion: host.nodeVersion() } : {}),
        mode,
        ...(live ? { isolatedCheckoutPath: checkout.path } : {}),
        startingCommitSha: commitSha,
        ...(checkout.setupCommitSha ? { setupCommitSha: checkout.setupCommitSha } : {}),
        ...(live && session ? { session } : {}),
        ...(live && salvagedLedger ? { directUsage: salvagedLedger } : {}),
        credentialsPresent: credentials.presenceMap,
        missingCapabilities: [`pipeline_failure: ${message}`].slice(0, 40),
      });
    } catch {
      salvageEnvelope = undefined;
    }

    let salvageRecord: BenchmarkExecutionRecord | null = null;
    try {
      salvageRecord = BenchmarkExecutionRecordSchema.parse({
        ...record,
        recordedAt: host.now(),
        ...(salvageEnvelope ? { execution: salvageEnvelope } : {}),
        outcome: {
          status: "unavailable",
          reason:
            "The pipeline failed AFTER the paid agent session, so this run has execution evidence and no measurement. The failure is a harness defect, named below; the session usage that could be salvaged is on the execution envelope, and none of it may be read as forecast accuracy.",
          blockedOn: [
            `pipeline_failure: ${message}`,
            ...(session === undefined ? ["no agent session telemetry was captured before the failure"] : []),
          ].slice(0, 20),
          attemptedSources: session ? (["direct_api_response", "agent_telemetry"] as const) : [],
        },
      });
    } catch {
      salvageRecord = null;
    }

    return {
      mode,
      runId: record.runId,
      record: salvageRecord,
      decision,
      invocation,
      envelope: salvageEnvelope ?? null,
      blockers: [`pipeline_failure: ${message}`],
      steps,
      log,
      abortedBecause: salvageRecord === null ? `pipeline failure: ${message}` : null,
    };
  }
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
  directUsage: DirectUsageLedger | undefined;
  /**
   * TRUE when the run billed a claude.ai subscription: every cost figure is
   * then NOTIONAL (a rate-card multiplication with a ~zero marginal invoice),
   * and the cost detail says so via `subscription_notional` rather than
   * claiming billed compute.
   */
  subscriptionRoute: boolean;
  criteria: MergedCriterion[];
  evaluation: IndependentEvaluation;
  acceptanceCommandCount: number;
  acceptancePassed: boolean | null;
  record: BenchmarkExecutionRecord;
}): BenchmarkMeasuredOutcome {
  const { session, reconciliation, attribution, directUsage, criteria, evaluation } = input;
  const totalTokens = reconciliation.chosenTotalTokens as number;
  const chosenSource = reconciliation.chosenSource ?? "agent_telemetry";
  const fromDirect = chosenSource === "direct_api_response" && directUsage !== undefined;
  const fromProvider = chosenSource === "provider_usage_export";

  const hours = measureActiveAgentHours([
    { elapsedHours: session.elapsedHours, ...(session.apiDurationHours !== undefined ? { apiHours: session.apiDurationHours } : {}) },
  ]);

  const scored = criteria.filter((c) => c.status !== "not_evaluated");
  const met = scored.filter((c) => c.status === "passed").length;
  const completedScopeFraction = scored.length === 0 ? 0 : round4(met / scored.length);

  // The token breakdown must come from the SAME source as the chosen total, or
  // the contract's reconciliation check will (correctly) reject a breakdown
  // that does not sum to it.
  const tokensByType = fromDirect
    ? {
        uncachedInput: directUsage.totals.uncachedInputTokens,
        cachedRead: directUsage.totals.cacheReadInputTokens,
        cacheWrite: directUsage.totals.cacheCreationInputTokens,
        output: directUsage.totals.outputTokens,
      }
    : fromProvider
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

  const tokensByModel = fromDirect
    ? directUsage.byModel.length > 0
      ? directUsage.byModel.map((row) => ({ modelId: row.modelId, totalTokens: row.totalTokens }))
      : undefined
    : fromProvider && attribution && attribution.byModel.length > 0
      ? attribution.byModel.map((row) => ({ modelId: row.modelId, totalTokens: row.totalTokens }))
      : undefined;

  const measurementNotes: string[] = [
    `Active agent-hours basis: ${hours.basis}. ${hours.definition}`,
    ...hours.notes,
    ...(fromDirect
      ? [
          `Measured from ${directUsage.harnessTotals.requestCount} individual model response(s) across ${directUsage.sessions.length} session(s) the harness started, each associated with run ${directUsage.runId} at the moment it was issued. Source: direct_api_response, not an admin usage report.`,
          ...(directUsage.notes ?? []),
        ]
      : []),
    ...(reconciliation.notes ?? []),
  ];

  // The runtime's own cost figure is a CALCULATION from a rate card, not an
  // invoice. Recorded with the basis that says so, never as `provider_billed`.
  const costUsd = session.reportedCostUsd ?? 0;
  if (input.subscriptionRoute) {
    measurementNotes.push(
      "BILLING ROUTE: claude_subscription. The sessions authenticated with the machine's claude.ai login, so the marginal invoice is ~zero and every dollar figure on this outcome is NOTIONAL — the runtime's rate-card multiplication at list prices, recorded for cross-regime comparison. `costDetail.costBasis` is subscription_notional; nothing here is money anyone was billed.",
    );
  } else if (session.reportedCostUsd !== undefined) {
    measurementNotes.push(
      "Cost is the agent runtime's own estimate at its published rates. It is a rate multiplication, not an invoice; `costDetail.costBasis` records it as an internal compute rate, and a provider invoice would supersede it.",
    );
  }
  if (directUsage?.reportedCostUsd != null && directUsage.reportedCostUsd > costUsd) {
    measurementNotes.push(
      `The figure above is the TASK's cost. Every controlled session together — the implementation and the independent evaluation — reported $${directUsage.reportedCostUsd.toFixed(2)}, which is what the batch ceiling is spent against. The forecast is scored on the task's share alone.`,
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
    source: chosenSource,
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
      ? {
          costDetail: input.subscriptionRoute
            ? {
                subscriptionAllocatedUsd: session.reportedCostUsd,
                costBasis: "subscription_notional" as const,
              }
            : {
                internalComputeUsd: session.reportedCostUsd,
                costBasis: "internal_compute_rate" as const,
              },
        }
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
      ...(tokensByType ? { tokensByType: chosenSource } : {}),
      ...(tokensByModel ? { tokensByModel: chosenSource } : {}),
      ...(session.toolCallCount !== undefined ? { toolCalls: "agent_telemetry" as const } : {}),
      ...(session.reportedCostUsd !== undefined ? { costDetail: "agent_telemetry" as const } : {}),
      durationDetail: "agent_telemetry" as const,
      scopeDetail: "agent_telemetry" as const,
      success: "agent_telemetry" as const,
    },
    measurementNotes: measurementNotes.slice(0, 40),

    // The provider-neutral block: the same execution, in the shape another
    // provider's run of this task can be laid beside. Written only when the
    // ledger is the source, because it is the only source that decomposes into
    // per-response rows and names a model version.
    ...(fromDirect
      ? {
          providerExecution: {
            runId: input.record.runId,
            taskId: input.record.preExecution.task.id,
            repositoryId: input.record.preExecution.repository.id,
            startingCommitSha: input.record.preExecution.repository.commitSha as string,
            repetitionIndex: input.record.preExecution.executionStrategy.repetitionIndex,
            identity: {
              provider: "anthropic" as const,
              modelId: session.modelId,
              // The runtime reports the model it served on each response; the
              // ledger's rows carry it, and a run that served more than one is
              // a fact worth keeping rather than averaging away.
              resolvedModelId: directUsage.byModel[0]?.modelId ?? null,
              modelVersion: null,
              agentFramework: session.agentId,
              agentFrameworkVersion: session.agentVersion,
            },
            usage: anthropicTokenUsage({
              uncachedInputTokens: directUsage.totals.uncachedInputTokens,
              cacheCreationInputTokens: directUsage.totals.cacheCreationInputTokens,
              cacheReadInputTokens: directUsage.totals.cacheReadInputTokens,
              outputTokens: directUsage.totals.outputTokens,
            }),
            cost: {
              amountUsd: session.reportedCostUsd ?? null,
              basis:
                session.reportedCostUsd === undefined
                  ? ("unpriced" as const)
                  : ("provider_reported" as const),
              snapshotId: null,
              snapshotCapturedAt: null,
              notes: [
                session.reportedCostUsd === undefined
                  ? "The runtime published no cost for this session and none was computed."
                  : "The agent runtime's own estimate at its published rates. A rate multiplication, not an invoice.",
              ],
            },
            elapsedHours: session.elapsedHours,
            activeAgentHours: hours.activeAgentHours,
            acceptancePassed: input.acceptancePassed,
            completedScopeFraction,
            evaluatorTaskCompleted: evaluation.taskCompleted,
            measuredRequestCount: directUsage.totals.requestCount,
            measurementSource: "direct_api_response" as const,
            // Empty for the provider this harness was built around. The
            // OpenAI side fills it in, because its tooling cannot be identical.
            configurationDifferences: scaffoldDifferences("anthropic"),
          },
        }
      : {}),
  };
}

function round4(value: number): number {
  return Math.round(value * 1e4) / 1e4;
}
