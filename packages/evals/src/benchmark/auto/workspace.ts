/**
 * PREPARATION — proving the forecast was frozen, and building the checkout the
 * agent runs against.
 *
 * ===========================================================================
 * TWO JOBS, ONE ORDER
 * ===========================================================================
 *
 * 1. VERIFY THE FROZEN RECORD. "We forecast that beforehand" is only checkable
 *    if the beforehand version is in git history. A frozen record that is
 *    untracked, modified, or already carries a measured outcome fails here —
 *    before anything is cloned, installed or billed.
 *
 * 2. CREATE THE ISOLATED CHECKOUT. A fresh clone at the exact recorded commit,
 *    in a directory that did not exist a moment ago, with dependencies
 *    installed from the lockfile. Never the working copy the operator is
 *    sitting in: a run in the live tree cannot tell the agent's edits from the
 *    operator's, which is precisely the signal the evaluator is later asked
 *    to score.
 *
 * The order matters. Verification is cheap and refuses; cloning is slow and
 * costs disk. Doing them the other way round means discovering the record was
 * uncommitted after a three-minute install.
 *
 * ===========================================================================
 * EVERY STEP IS PLANNED BEFORE IT IS RUN
 * ===========================================================================
 *
 * Each function returns the exact commands it would execute, and executes them
 * only when the mode is live. A dry run therefore produces the complete,
 * copy-pasteable command sequence for the run without performing any of it —
 * which is both how this module is tested and what a human gets when they want
 * to do it by hand.
 */
import {
  BenchmarkExecutionRecordSchema,
  type BenchmarkExecutionRecord,
} from "@cba/contracts";

import type { CommandResult, RunnerHost } from "./host";
import { redactSecrets } from "./credentials";

export interface PlannedStep {
  /** What this step is for, in a clause. */
  description: string;
  command: string;
  args: string[];
  cwd?: string;
  /** Result, present only when the step actually ran. */
  result?: CommandResult;
}

/**
 * One planned step as a readable line.
 *
 * A `-p` prompt is ELIDED. The evaluator's prompt carries the task statement,
 * every acceptance criterion and the whole diff, so printing it verbatim buries
 * the flags an operator is reading this output to check — which is the only
 * reason the line exists before a paid run.
 */
export function renderStep(step: PlannedStep): string {
  const prefix = step.cwd ? `(in ${step.cwd}) ` : "";
  const args: string[] = [];
  for (let index = 0; index < step.args.length; index += 1) {
    if (step.args[index] === "-p" && index + 1 < step.args.length) {
      args.push("-p", "<prompt elided>");
      index += 1;
      continue;
    }
    args.push(step.args[index]);
  }
  return `${prefix}${step.command} ${args.join(" ")}`;
}

// ---------------------------------------------------------------------------
// 1. The frozen record
// ---------------------------------------------------------------------------

export interface FrozenRecordVerification {
  recordPath: string;
  record: BenchmarkExecutionRecord | null;
  /** Tracked by git, unmodified, and not already measured. */
  usable: boolean;
  tracked: boolean;
  unmodified: boolean;
  /** Commit that last touched the record file. Null when unknown. */
  lastCommitSha: string | null;
  /** Every reason the record cannot be used. Empty when `usable`. */
  refusals: string[];
  steps: PlannedStep[];
}

/**
 * Prove the frozen forecast is in history, unmodified, and unclaimed.
 *
 * `git status --porcelain -- <path>` printing nothing means the file on disk
 * is the file git has. `git ls-files --error-unmatch` distinguishes "clean
 * because tracked and identical" from "clean because git has never heard of
 * it" — status alone reports an ignored file as clean, and an ignored frozen
 * record would sail through a check that only asked about modification.
 */
export async function verifyFrozenRecord(
  host: RunnerHost,
  options: { recordPath: string; repoRoot: string },
): Promise<FrozenRecordVerification> {
  const { recordPath, repoRoot } = options;
  const refusals: string[] = [];
  const steps: PlannedStep[] = [];

  const git = async (description: string, args: string[]): Promise<CommandResult> => {
    const step: PlannedStep = { description, command: "git", args, cwd: repoRoot };
    const result = await host.run({ command: "git", args, cwd: repoRoot });
    step.result = result;
    steps.push(step);
    return result;
  };

  let record: BenchmarkExecutionRecord | null = null;
  if (!host.exists(recordPath)) {
    refusals.push(`the frozen record ${recordPath} does not exist`);
  } else {
    try {
      record = BenchmarkExecutionRecordSchema.parse(JSON.parse(host.readTextFile(recordPath)));
    } catch (error) {
      refusals.push(`the frozen record ${recordPath} is not a valid benchmark record: ${(error as Error).message}`);
    }
  }

  const trackedResult = await git("is the frozen record tracked by git", [
    "ls-files",
    "--error-unmatch",
    "--",
    recordPath,
  ]);
  const tracked = trackedResult.exitCode === 0;
  if (!tracked) {
    refusals.push(
      `${recordPath} is not tracked by git. A frozen forecast that is not in history could have been written at any point, including after the run; "forecast before execution" would be an assertion rather than a fact.`,
    );
  }

  const statusResult = await git("is the frozen record unmodified", [
    "status",
    "--porcelain",
    "--",
    recordPath,
  ]);
  const unmodified = statusResult.exitCode === 0 && statusResult.stdout.trim().length === 0;
  if (!unmodified) {
    refusals.push(
      `${recordPath} is uncommitted or modified (git says: ${statusResult.stdout.trim() || `exit ${statusResult.exitCode}`}). Commit it as it was BEFORE the run.`,
    );
  }

  const logResult = await git("which commit froze the record", [
    "log",
    "-1",
    "--format=%H",
    "--",
    recordPath,
  ]);
  const lastCommitSha = logResult.exitCode === 0 ? logResult.stdout.trim() || null : null;
  if (tracked && lastCommitSha === null) {
    refusals.push(`git reports no commit touching ${recordPath}`);
  }

  if (record && record.supersededBy !== undefined) {
    refusals.push(
      `run "${record.runId}" was superseded by "${record.supersededBy}" and is invalid for execution: ${record.supersededReason ?? "no reason recorded"}. Run the record that replaced it.`,
    );
  }
  if (record && record.outcome.status === "measured") {
    refusals.push(
      `run "${record.runId}" already carries a measured outcome. Attaching a second one would overwrite a measurement; run the next repetition instead, which gets its own record.`,
    );
  }
  if (record && record.preExecution.repository.commitSha === null) {
    refusals.push(
      `run "${record.runId}" has no pinned commit; an unpinned checkout cannot be reproduced or re-forecast`,
    );
  }

  return {
    recordPath,
    record,
    usable: refusals.length === 0,
    tracked,
    unmodified,
    lastCommitSha,
    refusals,
    steps,
  };
}

// ---------------------------------------------------------------------------
// 2. The isolated checkout
// ---------------------------------------------------------------------------

export interface CheckoutOptions {
  /** Where to clone FROM. A local path is fine and avoids the network. */
  source: string;
  /** Where to clone TO. Must not already exist; see `prepareIsolatedCheckout`. */
  destination: string;
  commitSha: string;
  /** Install command, split. Defaults to a frozen-lockfile pnpm install. */
  installCommand?: { command: string; args: string[] };
  /**
   * Optional environment warm-up, run INSIDE setup after install and before
   * the baseline commit. Recorded but NEVER fatal: conditioning is not
   * acceptance. Added for experiment 4, where the first post-install
   * `npm test` fails ~50% of the time on a cold-cache 2s timeout while warm
   * runs pass 9/9 - the warmup makes the first COUNTED run a warm run.
   */
  warmupCommand?: { command: string; args: string[] };
  warmupTimeoutMs?: number;
  mode: "dry_run" | "live";
  installTimeoutMs?: number;
}

export interface IsolatedCheckout {
  path: string;
  commitSha: string;
  /** HEAD as the clone actually reports it. Null in a dry run. */
  verifiedHeadSha: string | null;
  /**
   * The measurement baseline: a local commit capturing the checkout AFTER
   * dependency installation, BEFORE the agent starts. Null in a dry run and
   * when preparation failed. See `AgentExecutionEnvelopeSchema.setupCommitSha`.
   */
  setupCommitSha: string | null;
  prepared: boolean;
  refusals: string[];
  steps: PlannedStep[];
}

export const DEFAULT_INSTALL_COMMAND = { command: "pnpm", args: ["install", "--frozen-lockfile"] };

/**
 * The identity the baseline commit is authored under. A constant, not a
 * person: this commit exists so a diff has somewhere honest to start, and
 * attributing it to whoever's laptop ran the benchmark would put a name on an
 * artifact no human wrote.
 */
export const SETUP_COMMIT_IDENTITY = ["-c", "user.name=benchmark-setup", "-c", "user.email=benchmark-setup@invalid"];

/**
 * A fresh clone at the exact commit, with dependencies from the lockfile.
 *
 * Refuses a destination that already exists rather than reusing or deleting
 * it. Reuse would carry a previous run's artifacts into this one; deleting
 * somebody's directory because it was in the way is not a decision a benchmark
 * runner gets to make on its own.
 *
 * `--frozen-lockfile` is not a preference. A run that resolved a different
 * dependency tree than the pinned commit describes is not a run of that
 * commit, and the token cost of an agent reading a different version of a
 * library is exactly the kind of variance this harness exists to exclude.
 *
 * AFTER install, the whole tree is committed locally as the MEASUREMENT
 * BASELINE. Dependency setup mutates files — in this repository it rewrites
 * hundreds of tracked package-store entries — and a diff taken against the
 * pinned commit would attribute all of that to the agent. The baseline commit
 * makes the attribution structural: everything before it is setup, everything
 * after it is the run. `--no-verify` on that commit is deliberate; a hook
 * firing inside the measurement environment would be setup contaminating the
 * measurement a second way.
 */
export async function prepareIsolatedCheckout(
  host: RunnerHost,
  options: CheckoutOptions,
): Promise<IsolatedCheckout> {
  const install = options.installCommand ?? DEFAULT_INSTALL_COMMAND;
  const refusals: string[] = [];
  const steps: PlannedStep[] = [];
  const live = options.mode === "live";

  const plan: PlannedStep[] = [
    {
      description: "clone the repository without checking anything out yet",
      command: "git",
      args: ["clone", "--no-checkout", options.source, options.destination],
    },
    {
      description: "check out the exact pinned commit",
      command: "git",
      args: ["-C", options.destination, "checkout", "--detach", options.commitSha],
    },
    {
      description: "read back HEAD, so the pinned commit is verified rather than assumed",
      command: "git",
      args: ["-C", options.destination, "rev-parse", "HEAD"],
    },
    {
      description: "install dependencies from the lockfile",
      command: install.command,
      args: install.args,
      cwd: options.destination,
    },
  ];

  const warmupPlan: PlannedStep[] = options.warmupCommand
    ? [
        {
          description:
            "environment warm-up (recorded, never fatal): condition cold caches so the first counted acceptance run behaves like every later one",
          command: options.warmupCommand.command,
          args: options.warmupCommand.args,
          cwd: options.destination,
        },
      ]
    : [];

  // The baseline steps, planned separately so the pinned-commit verification
  // reads the FIRST rev-parse and the baseline the SECOND — a single loop
  // keyed on "args include rev-parse" would let the setup commit overwrite the
  // verification of the commit the whole record is pinned to.
  const baselinePlan: PlannedStep[] = [
    {
      description: "stage everything dependency setup touched or created",
      command: "git",
      args: ["-C", options.destination, "add", "-A"],
    },
    {
      description: "commit the post-setup tree as the measurement baseline",
      command: "git",
      args: [
        "-C",
        options.destination,
        ...SETUP_COMMIT_IDENTITY,
        "-c",
        "commit.gpgsign=false",
        "commit",
        "--allow-empty",
        "--no-verify",
        "-m",
        "benchmark setup baseline: dependency install artifacts; everything after this commit is the run",
      ],
    },
    {
      description: "read back the baseline commit the change surface will be measured against",
      command: "git",
      args: ["-C", options.destination, "rev-parse", "HEAD"],
    },
  ];

  if (!live) {
    return {
      path: options.destination,
      commitSha: options.commitSha,
      verifiedHeadSha: null,
      setupCommitSha: null,
      prepared: false,
      refusals: [],
      steps: [...plan, ...warmupPlan, ...baselinePlan],
    };
  }

  if (host.exists(options.destination)) {
    return {
      path: options.destination,
      commitSha: options.commitSha,
      verifiedHeadSha: null,
      setupCommitSha: null,
      prepared: false,
      refusals: [
        `${options.destination} already exists. This runner will not reuse a directory (a previous run's artifacts would travel into this one) and will not delete one it did not create. Choose a fresh path or remove it deliberately.`,
      ],
      steps: [...plan, ...warmupPlan, ...baselinePlan],
    };
  }

  let verifiedHeadSha: string | null = null;
  for (const planned of plan) {
    const result = await host.run({
      command: planned.command,
      args: planned.args,
      cwd: planned.cwd,
      timeoutMs: planned.command === install.command ? options.installTimeoutMs : undefined,
    });
    steps.push({ ...planned, result });
    if (result.exitCode !== 0) {
      refusals.push(
        `${planned.description} failed (exit ${result.exitCode}): ${redactSecrets(result.stderr.trim() || result.stdout.trim()).slice(0, 600)}`,
      );
      break;
    }
    if (planned.args.includes("rev-parse")) {
      verifiedHeadSha = result.stdout.trim();
    }
  }

  if (
    verifiedHeadSha !== null &&
    !verifiedHeadSha.startsWith(options.commitSha) &&
    !options.commitSha.startsWith(verifiedHeadSha)
  ) {
    refusals.push(
      `the checkout reports HEAD ${verifiedHeadSha}, which is not the pinned commit ${options.commitSha}`,
    );
  }

  // Warm-up executes only on a verified checkout, and its exit code cannot
  // refuse the run: a cold-start failure here is exactly the condition the
  // warm-up exists to absorb before anything is counted.
  if (refusals.length === 0) {
    for (const planned of warmupPlan) {
      const result = await host.run({
        command: planned.command,
        args: planned.args,
        cwd: planned.cwd,
        timeoutMs: options.warmupTimeoutMs ?? options.installTimeoutMs,
      });
      steps.push({ ...planned, result });
    }
  }

  // The baseline is created only on a checkout that verified. A baseline on
  // top of the wrong commit would be a well-measured run of the wrong thing.
  let setupCommitSha: string | null = null;
  if (refusals.length === 0) {
    for (const planned of baselinePlan) {
      const result = await host.run({ command: planned.command, args: planned.args });
      steps.push({ ...planned, result });
      if (result.exitCode !== 0) {
        refusals.push(
          `${planned.description} failed (exit ${result.exitCode}): ${redactSecrets(result.stderr.trim() || result.stdout.trim()).slice(0, 600)}. Without a baseline, setup artifacts and agent work cannot be told apart, so the run is refused rather than measured against the wrong base.`,
        );
        break;
      }
      if (planned.args.includes("rev-parse")) {
        setupCommitSha = result.stdout.trim();
      }
    }
  }

  return {
    path: options.destination,
    commitSha: options.commitSha,
    verifiedHeadSha,
    setupCommitSha,
    prepared: refusals.length === 0,
    refusals,
    steps,
  };
}

// ---------------------------------------------------------------------------
// 3. What the run changed
// ---------------------------------------------------------------------------

export interface WorkingTreeChange {
  changedFiles: string[];
  /** Unified diff, bounded. Empty in a dry run. */
  diff: string;
  steps: PlannedStep[];
}

/** Cap on the diff handed to an evaluator. A benchmark task that produces more than this is not the small controlled change the harness is for. */
export const MAX_DIFF_CHARS = 200_000;

/**
 * Files the run touched, tracked and untracked.
 *
 * Untracked files are included deliberately: an agent that wrote a scratch
 * file, a log, or a second implementation it forgot to delete has changed the
 * repository, and a change-surface check that only looked at tracked files
 * would report a clean run.
 */
export async function collectWorkingTreeChanges(
  host: RunnerHost,
  options: { checkoutPath: string; baseSha: string; mode: "dry_run" | "live" },
): Promise<WorkingTreeChange> {
  const at = (args: string[]): { command: string; args: string[] } => ({
    command: "git",
    args: ["-C", options.checkoutPath, ...args],
  });

  const plan: PlannedStep[] = [
    { description: "tracked files the run modified", ...at(["diff", "--name-only", options.baseSha]) },
    {
      description: "files the run added but never staged",
      ...at(["ls-files", "--others", "--exclude-standard"]),
    },
    { description: "the diff an evaluator will read", ...at(["diff", options.baseSha]) },
  ];

  if (options.mode !== "live") {
    return { changedFiles: [], diff: "", steps: plan };
  }

  const steps: PlannedStep[] = [];
  const outputs: string[] = [];
  for (const planned of plan) {
    const result = await host.run({ command: planned.command, args: planned.args });
    steps.push({ ...planned, result });
    outputs.push(result.exitCode === 0 ? result.stdout : "");
  }

  const changedFiles = [
    ...new Set(
      [...outputs[0].split("\n"), ...outputs[1].split("\n")]
        .map((line) => line.trim())
        .filter((line) => line.length > 0),
    ),
  ].sort();

  return {
    changedFiles,
    diff: redactSecrets(outputs[2]).slice(0, MAX_DIFF_CHARS),
    steps,
  };
}
