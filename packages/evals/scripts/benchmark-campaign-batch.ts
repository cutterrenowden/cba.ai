/**
 * CAMPAIGN BATCH RUNNER — sequential, quota-governed launches for the 69-run
 * subscription campaign (owner authorization 2026-08-18, auth-9; design:
 * docs/review/2026-08-15-calibration-phase/decision/e4-subscription-redesign.md §6).
 *
 * WHAT THIS SCRIPT IS
 *
 * A batch is at most SIX runs, one batch per day, launched ONE AT A TIME.
 * Before EVERY launch the governance gate (src/benchmark/campaign-governance)
 * checks, from the committed experiment ledger and auth file:
 *
 *   - today's cumulative subscription `tokensConsumed` + the candidate's
 *     worst case stays under 45M/day (enforced, not intended);
 *   - batch size <= 6;
 *   - the auth-9 execution counter has room (69 is structural);
 *   - NO mandatory stop flag from the batch's earlier runs (throttle or
 *     usage-limit signal, median latency > 3x the fitted law, auth event,
 *     audit miss). A stop flag ENDS the batch and pauses the program pending
 *     an owner-RECORDED decision — exit code 2, and this script will not
 *     relaunch past it.
 *
 * After each run: the deterministic gate (`benchmark:assess`) and the regime
 * sentinel (agentVersion/modelId pinned via --expect-agent-version /
 * --expect-model; drift = STOP per the design's regime-pinning rule) both
 * pass BEFORE the next launch. At batch end the results are committed in one
 * batch commit.
 *
 * Launches use the proven DETACHED recipe (scripts/run-detached.ps1): the
 * runner's stdout is a file, its parent is the WMI host, and this script
 * merely polls for completion — a dead shell cannot lose a measurement
 * (the experiment-4 attempt-3 lesson). A run exceeding the design's 2h
 * wall-clock bound is killed, recorded as partial, and ends the batch.
 *
 * Usage:
 *   pnpm --filter @cba/evals run benchmark:campaign -- \
 *     --runs=<id1,id2,...> --auth=auth-9-campaign-subscription \
 *     --worst-case-tokens=9000000 \
 *     --expect-agent-version=2.1.233 --expect-model=claude-sonnet-5 \
 *     --checkout-source=<path> [--dry-run]
 *
 * `--dry-run` walks every gate and launches nothing (the default posture of
 * this harness: the flag you did not pass is the paid one).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { readBenchmarkRecords } from "../src/benchmark/index";
import { loadExperimentLedger } from "../src/benchmark/experiment-budget";
import { readPaidRunAuthorizations } from "../src/benchmark/run-authorization";
import {
  CAMPAIGN_MAX_BATCH_SIZE,
  authorizeCampaignLaunch,
  campaignSignalsFromRecord,
  type CampaignRunSignals,
} from "../src/benchmark/campaign-governance";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(HERE, "..", "..", "..");
const RUN_TIMEOUT_MS = 2 * 60 * 60 * 1000; // design §6.1: 2h per run, then stop
const POLL_MS = 30_000;

function arg(name: string): string | undefined {
  const argv = process.argv.slice(2);
  const inline = argv.find((entry) => entry.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  const at = argv.indexOf(`--${name}`);
  return at >= 0 ? argv[at + 1] : undefined;
}
function flag(name: string): boolean {
  return process.argv.slice(2).includes(`--${name}`);
}

function fail(code: number, message: string): never {
  process.stderr.write(`\n${message}\n`);
  process.exit(code);
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function pidAlive(pid: number): boolean {
  const probe = spawnSync("tasklist", ["/FI", `PID eq ${pid}`, "/NH"], { encoding: "utf8" });
  return probe.stdout.includes(String(pid));
}

async function main(): Promise<void> {
  const runs = (arg("runs") ?? "").split(",").map((s) => s.trim()).filter((s) => s.length > 0);
  const authId = arg("auth") ?? "auth-9-campaign-subscription";
  const worstCaseTokens = Number(arg("worst-case-tokens"));
  const expectAgentVersion = arg("expect-agent-version");
  const expectModel = arg("expect-model");
  const dryRun = !flag("live"); // paid is the flag you must type, as everywhere here

  if (runs.length === 0) fail(1, "--runs=<id1,id2,...> is required");
  if (runs.length > CAMPAIGN_MAX_BATCH_SIZE) {
    fail(1, `a batch is at most ${CAMPAIGN_MAX_BATCH_SIZE} runs (design §6.1); got ${runs.length}`);
  }
  if (!Number.isFinite(worstCaseTokens) || worstCaseTokens <= 0) {
    fail(1, "--worst-case-tokens=<level's adversarial per-run figure> is required");
  }
  if (expectAgentVersion === undefined || expectModel === undefined) {
    fail(1, "--expect-agent-version and --expect-model are required (regime sentinel; drift = STOP)");
  }

  const batchSignals: CampaignRunSignals[] = [];
  let launched = 0;

  for (const runId of runs) {
    // ---- the governance gate, fresh from disk before EVERY launch ---------
    const authFile = readPaidRunAuthorizations();
    const auth = authFile.authorizations.find((entry) => entry.id === authId && entry.closed !== true);
    if (auth === undefined) fail(1, `no open authorization "${authId}"`);
    const decision = authorizeCampaignLaunch({
      runId,
      worstCaseTokens,
      now: new Date().toISOString(),
      batchLaunchesSoFar: launched,
      ledger: loadExperimentLedger(),
      authorization: { maxLiveExecutions: auth.maxLiveExecutions, consumedCount: auth.consumed.length },
      priorRunSignals: batchSignals,
    });
    process.stdout.write(
      `campaign gate for ${runId}: today ${decision.cumulativeTokensToday.toLocaleString("en-US")} tokens, projected ${decision.projectedTokensToday.toLocaleString("en-US")} of 45,000,000\n`,
    );
    if (!decision.allowed) {
      for (const refusal of decision.refusals) process.stderr.write(`  REFUSED: ${refusal}\n`);
      for (const stop of decision.stopFlags) process.stderr.write(`  STOP FLAG: ${stop}\n`);
      if (decision.stopFlags.length > 0) {
        fail(
          2,
          "MANDATORY STOP: the batch ends here and the program is paused. Record the owner's decision before any resumption — this script will not retry past a stop flag.",
        );
      }
      fail(1, "the campaign gate refused this launch; nothing was started.");
    }

    if (dryRun) {
      process.stdout.write(`  DRY RUN: ${runId} passes every gate; nothing launched (add --live to spend quota)\n`);
      launched += 1;
      continue;
    }

    // ---- launch, detached (the proven recipe), then wait ------------------
    const logPath = join(REPO_ROOT, "benchmark-checkouts", `${runId}-campaign.log`);
    const pidPath = join(REPO_ROOT, "benchmark-checkouts", `${runId}-campaign.pid`);
    const passThrough = process.argv
      .slice(2)
      .filter((entry) => entry.startsWith("--checkout-source") || entry.startsWith("--install-command") || entry.startsWith("--warmup-command") || entry.startsWith("--max-") || entry.startsWith("--forecast-admission") || entry.startsWith("--evaluator-"));
    execFileSync(
      "powershell",
      [
        "-NoProfile",
        "-File",
        join(HERE, "run-detached.ps1"),
        "-LogPath",
        logPath,
        "-PidFile",
        pidPath,
        "-SetEnv",
        "RUN_PAID_BENCHMARKS=true",
        // Everything from here is passed verbatim to `benchmark:run --`.
        `--run=${runId}`,
        "--live",
        `--confirm=${runId}`,
        "--billing=claude_subscription",
        "--max-live-runs=1",
        ...passThrough,
      ],
      { stdio: "inherit" },
    );
    launched += 1;

    const pid = Number(readFileSync(pidPath, "utf8").trim());
    const startedAt = Date.now();
    let killed = false;
    while (pidAlive(pid)) {
      if (Date.now() - startedAt > RUN_TIMEOUT_MS) {
        // Design §6.1: a run over 2h wall-clock is STOPPED and recorded with
        // its partial usage — an observation, not a retry.
        spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"]);
        killed = true;
        break;
      }
      await sleep(POLL_MS);
    }
    if (killed) {
      batchSignals.push({
        runId,
        throttleEventCount: 0,
        medianInterRequestLatencyMs: null,
        medianOutputTokensPerRequest: null,
        authOrPermissionEvent: false,
        auditPassed: false, // a killed run cannot have passed its audit
      });
      fail(2, `run ${runId} exceeded the 2h wall-clock bound and was stopped; its partial usage stands as recorded. The batch ends here (design §6.1).`);
    }

    // ---- gate + sentinel BEFORE the next launch ---------------------------
    const assess = spawnSync(
      "pnpm",
      ["--filter", "@cba/evals", "run", "benchmark:assess", "--", `--run=${runId}`],
      { cwd: REPO_ROOT, stdio: "inherit", shell: true },
    );
    const auditPassed = assess.status === 0;

    const record = readBenchmarkRecords().find((entry) => entry.runId === runId);
    if (record === undefined) {
      fail(2, `run ${runId} left no readable record; the batch ends here for an owner-recorded decision.`);
    }
    const session = (record.execution as { session?: { agentVersion?: string; modelId?: string } })
      .session;
    if (session?.agentVersion !== expectAgentVersion || session?.modelId !== expectModel) {
      fail(
        2,
        `REGIME SENTINEL: run ${runId} executed under ${session?.agentVersion ?? "?"}/${session?.modelId ?? "?"}, not the pinned ${expectAgentVersion}/${expectModel}. Version change = STOP + sentinel + new anchor trio (design §7); the batch ends here.`,
      );
    }

    const signals = campaignSignalsFromRecord(record as never, { auditPassed });
    batchSignals.push(signals);
    process.stdout.write(
      `  run ${runId} finished: audit ${auditPassed ? "passed" : "MISSED"}, throttle signals ${signals.throttleEventCount}, median latency ${signals.medianInterRequestLatencyMs === null ? "n/a" : `${Math.round(signals.medianInterRequestLatencyMs)}ms`}\n`,
    );
  }

  // ---- per-batch commit ---------------------------------------------------
  if (!dryRun && launched > 0) {
    spawnSync("git", ["add", "packages/evals/results"], { cwd: REPO_ROOT, stdio: "inherit" });
    spawnSync(
      "git",
      [
        "commit",
        "-m",
        `Campaign batch: ${launched} run(s) under ${authId}\n\n${runs.slice(0, launched).join(", ")}\n\nCo-Authored-By: Claude Fable 5 <noreply@anthropic.com>`,
      ],
      { cwd: REPO_ROOT, stdio: "inherit" },
    );
  }
  process.stdout.write(`\nbatch complete: ${launched} of ${runs.length} run(s) ${dryRun ? "gated (dry run)" : "launched"}\n`);
}

main().catch((error) => fail(1, `campaign batch failed: ${(error as Error).message}`));
