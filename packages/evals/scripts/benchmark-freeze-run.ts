/**
 * FREEZE A BENCHMARK RUN — BEFORE THE AGENT IS STARTED.
 *
 * ===========================================================================
 * WHAT THIS WRITES, AND WHY IT MUST BE WRITTEN FIRST
 * ===========================================================================
 *
 * One file, under `packages/evals/results/benchmark/`, containing:
 *
 *   - the project inputs: repository, pinned commit, scanned repository
 *     counts, task statement, backlog, agent configuration, strategy;
 *   - the FORECAST the real engine produced from exactly those inputs;
 *   - `forecast.inputsDigest` and `preExecution.manifestDigest`, so a reader
 *     can check that a later record forecast the same thing rather than
 *     believe it;
 *   - an outcome of `unavailable`, with the list of what a human must do.
 *
 * It is written before the run because a forecast made after the outcome is
 * known is not a forecast. The record contract spells that as
 * `generatedBeforeExecution: z.literal(true)` — the shape has no way to say
 * otherwise — and this script is the only thing in the repository that
 * produces one.
 *
 * COMMIT THE FROZEN FILE BEFORE STARTING THE AGENT. `benchmark:record`
 * refuses to attach an outcome to a frozen file that git does not have,
 * because "we forecast that beforehand" is only checkable if the beforehand
 * version is in history.
 *
 * ===========================================================================
 * WHY EVERY INPUT IS A REQUIRED ARGUMENT
 * ===========================================================================
 *
 * There is no default agent, no default model and no default price. A
 * defaulted input produces a forecast that reads as though somebody chose it,
 * and the first thing a real record gets compared against is a bill. If you
 * change the agent, the model or the rates, re-run this script and commit the
 * new frozen file: it is deterministic, so re-running with identical inputs
 * reproduces the same bytes.
 *
 * ===========================================================================
 * USAGE
 * ===========================================================================
 *
 *   pnpm --filter @cba/evals run benchmark:freeze -- \
 *     --task=cba-globtoregexp-test-expansion \
 *     --repetition=1 \
 *     --created-at=2026-08-04T00:00:00Z \
 *     --captured-at=2026-08-04T00:00:00Z \
 *     --recorded-at=2026-08-04T00:00:00Z \
 *     --agent-id=claude-code --agent-version=2.1.222 \
 *     --model-id=anthropic/claude-sonnet-5 \
 *     --max-concurrent-agents=1 \
 *     --tools=read,edit,write,bash,grep,glob \
 *     --prompt-caching=true \
 *     --input-per-1m=3 --output-per-1m=15 \
 *     --pricing-basis="packages/contracts/fixtures/pricing-models.json snapshot" \
 *     --planned-agents=1 --planned-duration-days=1 --planned-repetitions=1 \
 *     --human-in-loop=false --review-policy=tests_only --environment=local_container
 *
 * Every timestamp is an argument. Nothing in the benchmark harness reads a
 * clock, so two runs of this script with the same arguments produce the same
 * file, and a diff between two frozen records shows what changed in the RUN.
 */
import { PLAN_ENGINE_VERSION } from "@cba/core";

import {
  BENCHMARK_RESULTS_DIR,
  benchmarkTask,
  buildBenchmarkIndex,
  buildRunManifest,
  forecastForManifest,
  manifestDigest,
  readBenchmarkRecords,
  recordRelativePath,
  repositorySlot,
  runBenchmark,
  unavailableRunnerWith,
  writeBenchmarkIndex,
  writeBenchmarkRecord,
} from "../src/benchmark/index";

interface Args {
  task: string;
  repetition: number;
  commitSha: string | null;
  createdAt: string;
  capturedAt: string;
  recordedAt: string;
  agentId: string;
  agentVersion: string;
  modelId: string;
  maxConcurrentAgents: number;
  tools: string[];
  promptCaching: boolean;
  extendedThinking: boolean | undefined;
  inputPer1M: number;
  outputPer1M: number;
  pricingBasis: string;
  plannedAgents: number;
  plannedDurationDays: number;
  plannedRepetitions: number;
  humanInLoop: boolean;
  reviewPolicy: "none" | "tests_only" | "human_review" | "tests_and_human_review";
  environment: "local_container" | "ci_runner" | "hosted_sandbox" | "unspecified";
  dir: string;
  note: string | null;
  runId: string | null;
}

function requireArg(map: Map<string, string>, key: string): string {
  const value = map.get(key);
  if (value === undefined || value.length === 0) {
    throw new Error(`--${key}=... is required and has no default`);
  }
  return value;
}

function requireNumber(map: Map<string, string>, key: string): number {
  const value = Number(requireArg(map, key));
  if (!Number.isFinite(value)) throw new Error(`--${key} must be a number`);
  return value;
}

function requireBool(map: Map<string, string>, key: string): boolean {
  const value = requireArg(map, key);
  if (value !== "true" && value !== "false") throw new Error(`--${key} must be true or false`);
  return value === "true";
}

function parseArgs(argv: string[]): Args {
  const map = new Map<string, string>();
  for (const arg of argv) {
    if (arg === "--") continue;
    if (!arg.startsWith("--")) throw new Error(`unrecognised argument "${arg}"`);
    const eq = arg.indexOf("=");
    if (eq < 0) throw new Error(`argument "${arg}" needs a value: --name=value`);
    map.set(arg.slice(2, eq), arg.slice(eq + 1));
  }

  const reviewPolicy = requireArg(map, "review-policy");
  const environment = requireArg(map, "environment");
  const allowedReview = ["none", "tests_only", "human_review", "tests_and_human_review"];
  const allowedEnv = ["local_container", "ci_runner", "hosted_sandbox", "unspecified"];
  if (!allowedReview.includes(reviewPolicy)) {
    throw new Error(`--review-policy must be one of ${allowedReview.join(", ")}`);
  }
  if (!allowedEnv.includes(environment)) {
    throw new Error(`--environment must be one of ${allowedEnv.join(", ")}`);
  }

  const extended = map.get("extended-thinking");

  return {
    task: requireArg(map, "task"),
    repetition: map.has("repetition") ? Number(map.get("repetition")) : 1,
    commitSha: map.get("commit-sha") ?? null,
    createdAt: requireArg(map, "created-at"),
    capturedAt: requireArg(map, "captured-at"),
    recordedAt: requireArg(map, "recorded-at"),
    agentId: requireArg(map, "agent-id"),
    agentVersion: requireArg(map, "agent-version"),
    modelId: requireArg(map, "model-id"),
    maxConcurrentAgents: requireNumber(map, "max-concurrent-agents"),
    tools: requireArg(map, "tools")
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0),
    promptCaching: requireBool(map, "prompt-caching"),
    extendedThinking: extended === undefined ? undefined : extended === "true",
    inputPer1M: requireNumber(map, "input-per-1m"),
    outputPer1M: requireNumber(map, "output-per-1m"),
    pricingBasis: requireArg(map, "pricing-basis"),
    plannedAgents: requireNumber(map, "planned-agents"),
    plannedDurationDays: requireNumber(map, "planned-duration-days"),
    plannedRepetitions: requireNumber(map, "planned-repetitions"),
    humanInLoop: requireBool(map, "human-in-loop"),
    reviewPolicy: reviewPolicy as Args["reviewPolicy"],
    environment: environment as Args["environment"],
    dir: map.get("dir") ?? BENCHMARK_RESULTS_DIR,
    note: map.get("note") ?? null,
    runId: map.get("run-id") ?? null,
  };
}

/**
 * The six measurements a record needs, and where each one comes from.
 *
 * Written into the frozen record's `blockedOn` rather than into a README,
 * because the person collecting them will have the record open and may never
 * have seen the README. Two of the six arrive from a provider usage export;
 * four are a human with a stopwatch and a diff, and no amount of telemetry
 * changes that.
 */
const MEASUREMENT_SOURCES: string[] = [
  "actualTotalTokens — AUTOMATIC from a provider usage export, if and only if the export window covers this run and nothing else",
  "actualAiCostUsd — AUTOMATIC from the same export when it carries a cost column; otherwise it is a rate multiplication and must be recorded as such",
  "actualActiveAgentHours — MANUAL. No usage export contains it. Record agents-running time, not wall-clock",
  "actualDurationHours — MANUAL. Elapsed start to finish, from the run log",
  "completedScopeFraction — MANUAL. Check the acceptance criteria in this record's task and report the fraction met",
  "success.taskCompleted and verifiedBy — MANUAL. The acceptance criteria here are shell commands; run them and record which passed",
];

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  const task = benchmarkTask(args.task);
  const slot = repositorySlot(task.repositoryId);
  const commitSha = args.commitSha ?? slot.ref.commitSha;
  if (!commitSha) {
    throw new Error(
      `repository "${slot.ref.id}" is not pinned in the catalog; pass --commit-sha=<sha of the checkout you will run against>`,
    );
  }

  const manifest = buildRunManifest({
    task,
    commitSha,
    agentConfig: {
      agentId: args.agentId,
      agentVersion: args.agentVersion,
      modelId: args.modelId,
      maxConcurrentAgents: args.maxConcurrentAgents,
      toolsEnabled: args.tools,
      promptCachingEnabled: args.promptCaching,
      ...(args.extendedThinking === undefined ? {} : { extendedThinking: args.extendedThinking }),
    },
    strategy: {
      templateId: "ai_heavy",
      plannedAgents: args.plannedAgents,
      plannedDurationDays: args.plannedDurationDays,
      plannedRepetitions: args.plannedRepetitions,
      humanInLoop: args.humanInLoop,
      reviewPolicy: args.reviewPolicy,
      environment: args.environment,
    },
    repetitionIndex: args.repetition,
    createdAt: args.createdAt,
    // A supersession id (e.g. `...--r1-valid`) keeps the repetition index
    // truthful while giving the confirmatory run its own immutable record,
    // leaving the superseded record's file untouched.
    ...(args.runId ? { runId: args.runId } : {}),
  });

  const { forecast } = forecastForManifest(manifest, {
    pricing: { inputPer1M: args.inputPer1M, outputPer1M: args.outputPer1M },
    engineVersion: PLAN_ENGINE_VERSION,
  });

  const runner = unavailableRunnerWith({
    id: "frozen-pre-execution",
    reason:
      "Frozen before execution. The inputs and the forecast in this record are final; the outcome is unavailable because no agent has been run against this checkout. Attach an outcome with `pnpm --filter @cba/evals run benchmark:record`, which will refuse to invent any measurement it is not given.",
    blockedOn: [
      `verify the task's acceptance criteria after the run; every one of them is a shell command with a yes-or-no answer (see preExecution.task.acceptanceCriteria)`,
      "isolate the workspace or API key for the run window: a usage export covering shared traffic cannot be attributed to this task and the ingester's window will not save you from it",
      ...MEASUREMENT_SOURCES,
    ],
  });

  const record = await runBenchmark(runner, {
    manifest,
    forecast,
    capturedAt: args.capturedAt,
    recordedAt: args.recordedAt,
    notes: [
      `Forecast priced at $${args.inputPer1M}/M input and $${args.outputPer1M}/M output. Basis: ${args.pricingBasis}. These are NOT necessarily the rates this run will be billed at; if they are not, re-freeze with the real rates before comparing the cost half of this forecast against an invoice.`,
      `Engine ${forecast.engineId} ${forecast.engineVersion}. Forecast inputs digest ${forecast.inputsDigest}; manifest digest ${manifestDigest(manifest)}.`,
      "Repository signals in this record were produced by scanning a git-archive extraction of the pinned commit, not the working tree. See packages/evals/src/benchmark/measured-repositories.ts.",
      "No engine constant was changed to produce this record. It becomes a calibration input only if its execution passes the deterministic validity gate (assessCalibrationValidity); until then it is a frozen forecast awaiting a run.",
      // An owner-supplied provenance note (e.g. a supersession statement)
      // belongs inside the frozen record, not only in a design doc: the
      // record is what a later reader opens.
      ...(args.note ? [args.note] : []),
    ],
  });

  const path = writeBenchmarkRecord(record, { dir: args.dir });
  writeBenchmarkIndex(buildBenchmarkIndex(readBenchmarkRecords(args.dir)), { dir: args.dir });

  process.stdout.write(
    [
      `frozen: ${recordRelativePath(record)}`,
      `runId: ${record.runId}`,
      `manifestDigest: ${record.preExecution.manifestDigest}`,
      `inputsDigest: ${forecast.inputsDigest}`,
      `forecast tokens (o/e/p): ${forecast.totalTokens.optimistic} / ${forecast.totalTokens.expected} / ${forecast.totalTokens.pessimistic}`,
      `forecast cost usd (o/e/p): ${forecast.costUsd.optimistic} / ${forecast.costUsd.expected} / ${forecast.costUsd.pessimistic}`,
      `forecast agent-hours (o/e/p): ${forecast.agentHours.optimistic} / ${forecast.agentHours.expected} / ${forecast.agentHours.pessimistic}`,
      `outcome: ${record.outcome.status}`,
      "",
      "COMMIT THIS FILE BEFORE STARTING THE AGENT.",
      `  git add ${path}`,
      "",
    ].join("\n"),
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
});
