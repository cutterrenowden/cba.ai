/**
 * ONE COMMAND: PREPARE, EXECUTE, MEASURE, EVALUATE.
 *
 * ===========================================================================
 * IT IS A DRY RUN UNLESS YOU SAY OTHERWISE
 * ===========================================================================
 *
 *   pnpm --filter @cba/evals run benchmark:run -- \
 *     --run=cba-ai-layer1--cba-globtoregexp-test-expansion--r1
 *
 * That walks the whole flow — verifies the frozen record is committed and
 * unmodified, plans the isolated checkout, builds the exact agent argv,
 * resolves the attribution window, plans the acceptance commands, plans the
 * evaluator session, and writes an `unavailable` record listing every blocker
 * — and spawns nothing, calls nothing, and bills nothing.
 *
 * READ THE PRINTED ARGV BEFORE PAYING FOR IT. Flag spellings drift between CLI
 * versions and this repository cannot verify them against an installed binary.
 * The dry run prints the command; check it against your `claude --help`.
 *
 * ===========================================================================
 * A LIVE RUN NEEDS ALL FOUR
 * ===========================================================================
 *
 *   RUN_PAID_BENCHMARKS=true \
 *   pnpm --filter @cba/evals run benchmark:run -- \
 *     --run=cba-ai-layer1--cba-globtoregexp-test-expansion--r1 \
 *     --live \
 *     --max-implementation-cost-usd=10 \
 *     --max-evaluator-cost-usd=6 \
 *     --max-combined-cost-usd=20 \
 *     --max-live-runs=1 \
 *     --billing=api_credits \
 *     --confirm=cba-ai-layer1--cba-globtoregexp-test-expansion--r1
 *
 * The confirmation is the run id typed back, and it is checked against the
 * cost estimate that was computed from the frozen forecast's PESSIMISTIC
 * value. There is no `--yes`.
 *
 * ===========================================================================
 * FOUR CEILINGS, BECAUSE ONE RUN IS TWO PAID SESSIONS
 * ===========================================================================
 *
 * Each run starts an implementation session and then an evaluator session that
 * judges it. A single combined figure cannot tell them apart, so a runaway
 * implementation would eat the evaluator's budget and the batch's at once.
 *
 *   --max-implementation-cost-usd  one implementation session
 *   --max-evaluator-cost-usd       one evaluator session
 *   --max-combined-cost-usd        every session of every run
 *   --max-live-runs                how many runs may execute at all
 *
 * The evaluator's ceiling is RESERVED out of the combined budget before the
 * implementation starts, its actual cost is checked when it finishes, and a
 * breach of either per-session ceiling stops the batch — including this run's
 * own evaluator, which is the one session a post-hoc check can still prevent.
 *
 * ===========================================================================
 * OPTIONAL: --forecast-admission-usd — admissibility is not spend authority
 * ===========================================================================
 *
 * The frozen forecast's pessimistic cost is the MODEL-UNDER-TEST's number, and
 * it can be high precisely when the forecast is the thing being measured.
 * Without this flag, admitting such a run means raising the real ceilings to
 * fit a figure nobody intends to spend. With it, the pessimistic forecast is
 * tested against the ADMISSION ceiling alone, while every real bound stays:
 * the implementation session is hard-capped at --max-implementation-cost-usd,
 * the evaluator at --max-evaluator-cost-usd, and the combined budget and the
 * experiment ledger book implementation + evaluator ceilings, exactly as
 * before. The admission value is booked in no reservation and settles
 * nothing — it cannot authorize a cent. Absent, behavior is unchanged.
 *
 * ===========================================================================
 * --billing=claude_subscription IS PER-ROLE (sub-c1 protocol)
 * ===========================================================================
 *
 * The IMPLEMENTER runs with the token family stripped from its child env and
 * bills the machine's claude.ai login (~zero marginal invoice; its dollar
 * figures are notional). The EVALUATOR is the verifier constant: it keeps
 * the api_credits environment, is invoiced normally, and its ceiling is the
 * run's booked invoice exposure. Sub-c1's evaluator, granted 60 turns, spent
 * $1.50 at rate card (55 responses, two CLI-spawned subagent tasks, 31
 * permission denials); the earlier 30-turn express evaluators cost
 * $0.51-0.72. Pair --evaluator-max-turns=60 with a ceiling of at least
 * $1.75, or keep the default 30 turns under a $1.00 ceiling.
 *
 * ===========================================================================
 * NO ADMIN API KEY IS NEEDED
 * ===========================================================================
 *
 * The run measures itself: every model response it controls is counted at the
 * response, associated with the run id, and checked against the runtime's own
 * roll-up so a call the harness could not see is a REFUSAL rather than a
 * quietly smaller number. `ANTHROPIC_ADMIN_KEY` and the two attribution
 * identifiers add a provider-side second opinion when they exist — and an
 * Individual Console account cannot create them, which no longer matters.
 *
 * Check what is set, without printing anything:
 *
 *   pnpm --filter @cba/evals run benchmark:preflight
 *
 * ===========================================================================
 * REPEATED RUNS
 * ===========================================================================
 *
 * `--run` may be given more than once, or as a comma-separated list. Each id
 * is a SEPARATE frozen record with its own file, its own fresh checkout, and
 * its own outcome; nothing is averaged and nothing is overwritten. The batch
 * ceiling is shared across them, and a run that would breach it aborts the
 * batch rather than being trimmed.
 */
import { join } from "node:path";

import { existsSync } from "node:fs";

import {
  AUTO_RUNNER_VERSION,
  BenchmarkBudget,
  BENCHMARK_RESULTS_DIR,
  buildBenchmarkIndex,
  compareBenchmarkRecord,
  DEFAULT_MAX_COMBINED_COST_USD,
  DEFAULT_MAX_EVALUATOR_COST_USD,
  DEFAULT_MAX_IMPLEMENTATION_COST_USD,
  DEFAULT_MAX_LIVE_RUNS,
  describeEnvFileApplication,
  envFileWarnings,
  findRepoRoot,
  aggregateGroupState,
  consumePaidRunAuthorization,
  loadBenchmarkEnvFile,
  loadExperimentLedger,
  readPaidRunAuthorizations,
  nodeRunnerHost,
  reserveExperimentSpend,
  settleExperimentSpend,
  readBenchmarkRecords,
  recordRelativePath,
  renderStep,
  runBenchmarkPipeline,
  serializeBenchmarkRecord,
  writeBenchmarkIndex,
  writeBenchmarkRecord,
  type BillingMode,
} from "../src/benchmark/index";

function parseArgs(argv: string[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const arg of argv) {
    if (arg === "--") continue;
    if (!arg.startsWith("--")) throw new Error(`unrecognised argument "${arg}"`);
    const eq = arg.indexOf("=");
    const key = eq < 0 ? arg.slice(2) : arg.slice(2, eq);
    const value = eq < 0 ? "true" : arg.slice(eq + 1);
    map.set(key, [...(map.get(key) ?? []), value]);
  }
  return map;
}

function one(map: Map<string, string[]>, key: string): string | undefined {
  return map.get(key)?.[0];
}

function numberOrUndefined(map: Map<string, string[]>, key: string): number | undefined {
  const raw = one(map, key);
  if (raw === undefined) return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`--${key} must be a number`);
  return value;
}

async function main(): Promise<void> {
  const map = parseArgs(process.argv.slice(2));
  const dir = one(map, "dir") ?? BENCHMARK_RESULTS_DIR;
  // NOT `process.cwd()`. Under `pnpm --filter @cba/evals` the cwd is the
  // PACKAGE, and the isolated checkout clones from the repo root — `git clone`
  // of a subdirectory is not a repository and fails at the first live run,
  // after the cost guard has already authorised it. Walk up to the workspace
  // marker, exactly as the credential file loader does.
  const repoRoot =
    one(map, "repo-root") ?? findRepoRoot(process.cwd(), (path) => existsSync(path)) ?? process.cwd();

  // Credentials are loaded BEFORE anything reads the environment: the host,
  // the cost guard and the Admin query all read `process.env` at the moment
  // they need it, so filling gaps here reaches all three. This cannot turn a
  // dry run into a paid one — the file may carry credentials and nothing else,
  // and `RUN_PAID_BENCHMARKS` in it is refused loudly rather than applied.
  const envFile = loadBenchmarkEnvFile(repoRoot);
  for (const warning of envFileWarnings(envFile)) process.stderr.write(`${warning}\n`);

  const live = map.has("live");
  const mode = live ? ("live" as const) : ("dry_run" as const);

  const runIds = (map.get("run") ?? [])
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
  if (runIds.length === 0) {
    throw new Error(
      "--run=<runId> is required (repeat it, or comma-separate, to run a batch). Each id is a separate frozen record with its own file; nothing is averaged and nothing is overwritten.",
    );
  }

  // `--max-cost-usd` is accepted as the old spelling of the implementation
  // ceiling, which is what it always meant. It is NOT read as the combined
  // figure: silently widening an operator's known limit is the one migration
  // this file must not perform.
  const implementationUsd =
    numberOrUndefined(map, "max-implementation-cost-usd") ?? numberOrUndefined(map, "max-cost-usd");
  const evaluatorUsd = numberOrUndefined(map, "max-evaluator-cost-usd");
  const combinedUsd =
    numberOrUndefined(map, "max-combined-cost-usd") ?? numberOrUndefined(map, "batch-max-cost-usd");
  const maxLiveRuns = numberOrUndefined(map, "max-live-runs");
  // Optional: admissibility ceiling for the frozen PESSIMISTIC forecast.
  // Authorizes no spend (see the header); absent means the old behavior.
  const forecastAdmissionUsd = numberOrUndefined(map, "forecast-admission-usd");

  if (
    live &&
    (implementationUsd === undefined ||
      evaluatorUsd === undefined ||
      combinedUsd === undefined ||
      maxLiveRuns === undefined)
  ) {
    throw new Error(
      [
        "a live run requires all four ceilings explicitly:",
        `  --max-implementation-cost-usd  (recommended ${DEFAULT_MAX_IMPLEMENTATION_COST_USD})`,
        `  --max-evaluator-cost-usd       (recommended ${DEFAULT_MAX_EVALUATOR_COST_USD})`,
        `  --max-combined-cost-usd        (recommended ${DEFAULT_MAX_COMBINED_COST_USD})`,
        `  --max-live-runs                (recommended ${DEFAULT_MAX_LIVE_RUNS})`,
        "",
        "None is applied for you, because a limit nobody typed is a limit nobody chose.",
        "The implementation and the evaluator are separate paid sessions and need separate",
        "ceilings; a combined figure alone cannot stop one from consuming the other's budget.",
      ].join("\n"),
    );
  }

  const billing = one(map, "billing");
  if (
    billing !== undefined &&
    billing !== "subscription" &&
    billing !== "api_credits" &&
    billing !== "claude_subscription"
  ) {
    throw new Error("--billing must be subscription, api_credits, or claude_subscription");
  }
  // The subscription REGIME: the paid sessions run without ANTHROPIC_API_KEY
  // in their child env (the machine's claude.ai login carries them), the
  // invoice exposure is $0, and every dollar figure is notional. Run-count
  // quota is still consumed; tokens are recorded at settle for quota
  // governance.
  const subscriptionBilling = billing === "claude_subscription";

  const host = nodeRunnerHost();
  const limits = {
    implementationUsd: implementationUsd ?? Number.POSITIVE_INFINITY,
    evaluatorUsd: evaluatorUsd ?? Number.POSITIVE_INFINITY,
    combinedUsd: combinedUsd ?? Number.POSITIVE_INFINITY,
    maxLiveRuns: maxLiveRuns ?? Number.MAX_SAFE_INTEGER,
    // Absent stays absent: the budget and the guard treat "no admission
    // ceiling" as the historical behavior, and an undefined here must not
    // become a default anybody could mistake for a chosen one.
    ...(forecastAdmissionUsd !== undefined ? { forecastAdmissionUsd } : {}),
  };
  const budget = new BenchmarkBudget(limits);
  const records = readBenchmarkRecords(dir);
  // A DOTLESS checkout root, deliberately. The original ".benchmark-checkouts"
  // put every checkout under a dot-directory, and express's `send` module
  // 404s any absolute-path sendFile whose path contains a dot-segment
  // (dotfiles policy) - 55 deterministic acceptance failures whose leaked
  // servers then wedged mocha (no --exit). Proven by experiment 4's
  // diagnosis; a junction is NOT sufficient (__dirname realpaths through
  // it), so the real directory must be dotless.
  const checkoutRoot = one(map, "checkout-root") ?? join(repoRoot, "benchmark-checkouts");

  process.stdout.write(
    [
      "",
      `MODE: ${mode.toUpperCase()}${live ? "" : "  (nothing will be executed, called, or billed)"}`,
      `runs: ${runIds.join(", ")}`,
      `runner: ${AUTO_RUNNER_VERSION}`,
      describeEnvFileApplication(envFile),
      "",
    ].join("\n"),
  );

  let failures = 0;

  for (const runId of runIds) {
    const frozen = records.find((record) => record.runId === runId);
    if (!frozen) {
      process.stderr.write(`no frozen record with runId "${runId}" under ${dir}\n`);
      failures += 1;
      continue;
    }
    const recordPath = join(dir, recordRelativePath(frozen));

    process.stdout.write(`\n${"=".repeat(78)}\n${runId}\n${"=".repeat(78)}\n`);

    // ---- the EXPERIMENT budget, enforced in code before anything spawns ----
    //
    // Distinct from the per-run cost guard: that bounds one run, this bounds
    // the accumulation of paid attempts across process invocations. The
    // reservation books this run's WORST CASE (both session ceilings) to disk
    // before the pipeline may start, and a refusal here means no paid call.
    let experimentEntryId: string | null = null;
    // Captured BEFORE authorizeRun increments it: the guard checks "how many
    // had started before this one", and handing it the post-increment count
    // would refuse the first run of a --max-live-runs=1 batch.
    const liveRunsBefore = budget.liveRunsStarted;
    if (live) {
      // The owner's RUN-COUNT grant, consumed before a cent is reserved. A
      // dollar ceiling bounds how much one run may cost; this bounds how many
      // runs exist at all, and it is a disk-backed counter, not a reading of
      // any design document. See run-authorization.ts for why.
      // The aggregate settled-spend cap (owner grants naming a group, e.g.
      // auth-6's hard $10) is checked BEFORE a slot is consumed: the design's
      // pre-registered rule — refuse at or over the cap; stop early when the
      // remaining planned runs times the largest settled cost cannot fit.
      const grantPreview = readPaidRunAuthorizations().authorizations.find(
        (auth) =>
          auth.closed !== true &&
          auth.scopeTaskIds.includes(frozen.preExecution.task.id) &&
          auth.consumed.length < auth.maxLiveExecutions,
      );
      if (grantPreview?.aggregateGroupId !== undefined) {
        const group = aggregateGroupState(grantPreview.aggregateGroupId, loadExperimentLedger());
        if (group.settledUsd >= group.capUsd) {
          process.stderr.write(
            `  AGGREGATE CAP: group "${group.groupId}" has settled $${group.settledUsd.toFixed(2)} of its $${group.capUsd.toFixed(2)} cap; refusing.\n`,
          );
          failures += 1;
          break;
        }
        const worstRemaining = group.remainingPlannedExecutions * group.largestSettledUsd;
        if (group.settledRunCount > 0 && worstRemaining > group.capUsd - group.settledUsd) {
          process.stderr.write(
            `  AGGREGATE CAP: cannot complete within cap — ${group.remainingPlannedExecutions} planned execution(s) x largest settled $${group.largestSettledUsd.toFixed(2)} exceeds the remaining $${(group.capUsd - group.settledUsd).toFixed(2)}. Stopping rather than reducing the pre-registered run count.\n`,
          );
          failures += 1;
          break;
        }
      }

      const grant = consumePaidRunAuthorization({
        taskId: frozen.preExecution.task.id,
        runId,
        startedAt: new Date().toISOString(),
      });
      if (!grant.allowed) {
        process.stderr.write(`  ${grant.refusal}\n`);
        failures += 1;
        break;
      }
      process.stdout.write(
        `  paid-run authorization: consumed one slot of "${grant.authorizationId}" (${grant.remainingAfter} remaining)\n`,
      );

      // The batch ledger's run counter and per-run reservation. Without this
      // call the counter never moves and --max-live-runs cannot bite on the
      // second run of a batch: the guard only sees the number handed to it.
      const runGate = budget.authorizeRun(frozen.preExecution.forecast.costUsd.pessimistic);
      if (!runGate.allowed) {
        for (const reason of runGate.refusals) process.stderr.write(`  ${reason}\n`);
        failures += 1;
        break;
      }

      const reservation = reserveExperimentSpend({
        kind: "benchmark",
        runId,
        // Subscription runs (per-role since sub-c1): the IMPLEMENTER bills
        // the machine's claude.ai login (invoice-free), but the EVALUATOR is
        // the verifier constant on api_credits — so the run's INVOICE worst
        // case is the evaluator ceiling, and that is what gets booked. The
        // implementer's tokens are recorded at settle for quota governance.
        maxExposureUsd: subscriptionBilling
          ? (evaluatorUsd ?? 0)
          : (implementationUsd ?? 0) + (evaluatorUsd ?? 0),
        at: new Date().toISOString(),
        note: subscriptionBilling
          ? "claude_subscription: invoice worst case = evaluator ceiling only (implementer rides the machine claude.ai login, ~zero marginal invoice); run-count quota consumed; implementer tokens recorded at settle for quota governance"
          : "worst case = implementation ceiling + evaluator ceiling",
      });
      process.stdout.write(`  experiment budget: ${reservation.reason}\n`);
      if (!reservation.allowed) {
        failures += 1;
        break;
      }
      experimentEntryId = reservation.entryId;
    }

    const result = await runBenchmarkPipeline(host, {
      mode,
      recordPath,
      repoRoot,
      checkoutSource: one(map, "checkout-source") ?? repoRoot,
      // `--install-command="npm install --no-audit"`: space-split verbatim.
      // Absent means the default frozen-lockfile pnpm install.
      installCommand: (() => {
        const raw = one(map, "install-command");
        if (raw === undefined) return undefined;
        const parts = raw.split(/\s+/).filter((part) => part.length > 0);
        if (parts.length === 0) throw new Error("--install-command must not be empty");
        return { command: parts[0], args: parts.slice(1) };
      })(),
      // `--warmup-command="npm test"`: optional never-fatal setup warm-up.
      warmupCommand: (() => {
        const raw = one(map, "warmup-command");
        if (raw === undefined) return undefined;
        const parts = raw.split(/\s+/).filter((part) => part.length > 0);
        if (parts.length === 0) throw new Error("--warmup-command must not be empty");
        return { command: parts[0], args: parts.slice(1) };
      })(),
      // A fresh directory per run. Repeated executions of the same task never
      // share a checkout: the second one would start from the first one's
      // edits, and its token count would describe a different task.
      checkoutDestination: join(checkoutRoot, runId),
      limits: { implementationUsd, evaluatorUsd, combinedUsd, maxLiveRuns, forecastAdmissionUsd },
      confirmation: one(map, "confirm"),
      declaredBillingMode: billing as BillingMode | undefined,
      batchSpentUsd: budget.spentUsd,
      budget: live ? budget : undefined,
      liveRunsAlreadyStarted: liveRunsBefore,
      maxTurns: numberOrUndefined(map, "max-turns"),
      evaluatorMaxTurns: numberOrUndefined(map, "evaluator-max-turns"),
      // Always on: the r2-valid incident lost the evaluator's terminal event
      // because nothing persisted its streams on a nonzero exit.
      evaluatorTranscriptDir: join(checkoutRoot, "evaluator-transcripts"),
      // Same guarantee for the implementer: its raw streams survive every
      // exit, including the abnormal ones the failure record is built from.
      implementerTranscriptDir: join(checkoutRoot, "implementer-transcripts"),
      agentBinary: one(map, "agent-binary"),
      evaluatorModelId: one(map, "evaluator-model"),
    });

    for (const line of result.log) process.stdout.write(`  ${line}\n`);

    // Settle the reservation from what the run really cost. Three cases:
    //   - the harness accounted for both sessions → settle to that actual;
    //   - nothing was ever spawned (guard/verify refused) → settle to zero;
    //   - a session ran but the actual is unknown → LEAVE the worst case
    //     booked. Unknown settles conservative; it never settles cheap.
    if (live && experimentEntryId !== null) {
      const ledger = result.record?.execution?.directUsage;
      const sessionRan = result.record?.execution?.session !== undefined;
      // A pipeline failure may have spent money it could not account for, so
      // it never settles to zero. A refusal before anything spawned does.
      const possiblySpentUnaccounted =
        sessionRan || result.abortedBecause?.startsWith("pipeline failure") === true;
      const actual =
        ledger?.reportedCostUsd ??
        result.record?.execution?.session?.reportedCostUsd ??
        (possiblySpentUnaccounted ? null : 0);
      // A subscription run's INVOICE is the evaluator's actual (the verifier
      // constant bills api_credits); the implementer's share is invoice-free
      // by construction — unless the record carries a route violation, in
      // which case the conservative figure is the FULL rate-card actual.
      const routeViolated =
        (result.record?.execution?.billingRoute?.violations?.length ?? 0) > 0;
      const evaluatorInvoiced =
        result.record?.execution?.directUsage?.sessions.find((s) => s.role === "evaluator")
          ?.reportedCostUsd ?? null;
      const subscriptionSettle = subscriptionBilling
        ? routeViolated
          ? actual // conservative: everything at rate card
          : evaluatorInvoiced ?? (possiblySpentUnaccounted ? null : 0)
        : actual;
      const settlement = settleExperimentSpend(
        experimentEntryId,
        subscriptionSettle,
        new Date().toISOString(),
        undefined,
        subscriptionBilling
          ? {
              tokensConsumed: ledger?.totals.totalTokens ?? null,
              note: routeViolated
                ? `claude_subscription ROUTE VIOLATION: settled at the full rate-card actual as the conservative figure`
                : `claude_subscription: invoice = evaluator actual${evaluatorInvoiced !== null ? ` $${evaluatorInvoiced.toFixed(2)}` : " (unknown)"}; implementer rode the login (notional rate-card ${actual === null ? "unknown" : `$${actual.toFixed(2)}`} combined); tokensConsumed is the implementer's subscription-quota share`,
            }
          : undefined,
      );
      process.stdout.write(`  experiment budget: ${settlement.reason}\n`);
    }

    if (!live && map.has("print-steps")) {
      process.stdout.write("\n  planned steps:\n");
      for (const step of result.steps) process.stdout.write(`    ${renderStep(step)}\n`);
    }

    if (result.abortedBecause) {
      process.stderr.write(`\n  ABORTED: ${result.abortedBecause}\n`);
      failures += 1;
      continue;
    }

    if (result.record === null) {
      failures += 1;
      continue;
    }

    // The ledger settles inside the pipeline, where the ACTUAL per-session
    // costs are known. A batch that breached a ceiling stops here rather than
    // starting the next run.
    if (budget.batchExhausted) {
      for (const reason of budget.breachReasons) process.stderr.write(`
  ${reason}
`);
      failures += 1;
      break;
    }

    if (map.has("dry-write") || !live) {
      // A dry run does not overwrite the frozen record on disk. Printing it is
      // enough to see what would have been written, and rewriting a committed
      // frozen forecast from a run that executed nothing is exactly the thing
      // the whole freeze/verify mechanism exists to prevent.
      process.stdout.write(`\n  (dry run: the record below was NOT written to ${recordPath})\n`);
      if (map.has("print-record")) {
        process.stdout.write(serializeBenchmarkRecord(result.record));
      }
    } else {
      const written = writeBenchmarkRecord(result.record, { dir });
      writeBenchmarkIndex(buildBenchmarkIndex(readBenchmarkRecords(dir)), { dir });
      process.stdout.write(`\n  written: ${written}\n`);
    }

    const comparison = compareBenchmarkRecord(result.record);
    process.stdout.write("\n  predicted against actual:\n");
    for (const statement of comparison.statements) {
      process.stdout.write(`    ${statement}\n`);
    }

    if (result.record.outcome.status !== "measured") failures += 1;
  }

  process.stdout.write(
    // ACTUAL, not an authorised worst case. The ledger settles inside the
    // pipeline from each session's real reported cost, so this is what the
    // batch spent — and in a dry run it is zero because nothing was spent.
    `\n${"=".repeat(78)}\nbatch spend (actual, implementation + evaluator): $${budget.spentUsd.toFixed(2)}` +
      // Reported against the ceilings the OPERATOR typed, not against the
      // sentinels a dry run stands in for them — "of at most 9007199254740991"
      // is a number nobody chose and reads as a limit.
      `${combinedUsd !== undefined ? ` of $${combinedUsd.toFixed(2)}` : ""}` +
      `; live runs started ${budget.liveRunsStarted}` +
      `${maxLiveRuns !== undefined ? ` of at most ${maxLiveRuns}` : ""}\n`,
  );

  if (failures > 0) {
    process.stderr.write(
      `\n${failures} run(s) produced no measurement. In dry-run mode that is the expected outcome: a dry run measures nothing by design.\n`,
    );
    if (live) process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
});
