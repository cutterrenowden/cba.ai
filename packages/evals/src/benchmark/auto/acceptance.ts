/**
 * DETERMINISTIC ACCEPTANCE — the half of the verdict no model is involved in.
 *
 * ===========================================================================
 * A COMMAND EXITING ZERO IS NOT THE SAME AS A CRITERION BEING MET
 * ===========================================================================
 *
 * The two are separated throughout, and the contract enforces the separation:
 * `AcceptanceCommandResult.passed` MUST equal `exitCode === 0`, while
 * `AcceptanceCriterionResult.status` is decided by a CHECK over the command's
 * output.
 *
 * The distinction is load-bearing on this corpus's own first task. "reports at
 * least 50 tests, up from the 46 the pinned commit reports" is satisfied by a
 * test run that exits zero with 46 tests — the command passed and the
 * criterion failed. Collapsing the two would score an agent that did nothing
 * as having met the criterion.
 *
 * ===========================================================================
 * CRITERIA A COMMAND CANNOT DECIDE ARE NAMED, NOT GUESSED
 * ===========================================================================
 *
 * "all four listed behaviours appear as assertions in the diff" has no exit
 * code. It goes to the independent evaluator, and it is listed here as
 * `evaluatorOnly` so the deterministic layer records `not_evaluated` with the
 * reason rather than inventing a regex that would pass for the wrong text.
 *
 * ===========================================================================
 * NO PLAN MEANS NO SCORE
 * ===========================================================================
 *
 * Most tasks in the catalog target repositories nobody on this machine has
 * checked out, and they have no acceptance plan. `buildAcceptancePlan` returns
 * an empty plan and says so; it does not fall back to "run the tests and hope".
 * A criterion scored by a command nobody wrote for it is worse than one
 * honestly marked `not_evaluated`.
 */
import type {
  AcceptanceCommandResult,
  AcceptanceCriterionResult,
  BenchmarkExecutionRecord,
  DeterministicAcceptance,
} from "@cba/contracts";
import { DeterministicAcceptanceSchema } from "@cba/contracts";

import type { CommandResult, RunnerHost } from "./host";
import { redactSecrets } from "./credentials";

// ---------------------------------------------------------------------------
// Plans
// ---------------------------------------------------------------------------

export interface AcceptanceCommandSpec {
  description: string;
  command: string;
  args: string[];
  /** Relative to the checkout root. Undefined means the root itself. */
  cwdRelative?: string;
  timeoutMs?: number;
}

export interface AcceptanceCheck {
  /** Index into `task.acceptanceCriteria`. */
  criterionIndex: number;
  /** Indices into the plan's `commands` this check reads. */
  usesCommands: number[];
  /**
   * Decide the criterion from the command results.
   *
   * Returns `evidence` unconditionally, including when it passes: an
   * acceptance result whose evidence only appears on failure cannot be audited
   * by someone who wants to know WHY it passed.
   */
  evaluate(results: CommandResult[]): { status: "passed" | "failed"; evidence: string };
}

export interface AcceptancePlan {
  taskId: string;
  commands: AcceptanceCommandSpec[];
  checks: AcceptanceCheck[];
  /** Criteria that need a reader, with the reason each does. */
  evaluatorOnly: Array<{ criterionIndex: number; reason: string }>;
  /** Non-null when no plan exists for this task. */
  unavailableReason: string | null;
}

const TEST_COUNT_PATTERNS = [
  /Tests\s+(\d+)\s+passed/i,
  /(\d+)\s+passed\s*\(\d+\)/i,
  /Tests:\s+(\d+)\s+passed/i,
  // Mocha's spec reporter (the second benchmark repository's toolchain):
  // "  1224 passing (12s)". Verified against the real reporter before any
  // freeze, per experiment 4's pre-registration.
  /(\d+)\s+passing\s*\(/i,
];

/**
 * ANSI escape sequences, stripped before any pattern runs.
 *
 * Vitest colors its summary line even into a pipe here, so the raw bytes are
 * `Tests \x1b[22m \x1b[1m\x1b[32m50 passed` — and `\s+` does not match an
 * escape sequence. In all five valid rounds the deterministic test-count check
 * read NULL from output that plainly said "Tests 50 passed (50)", scored the
 * criterion failed (correctly fail-closed), and the independent evaluator —
 * reading the same output with eyes — disagreed on four of them. The records
 * carry that disagreement verbatim, which is how this defect was found.
 */
const ANSI_ESCAPES = /\[[0-9;]*m/g;

/**
 * Passing assert lines in a raw TAP stream ("ok N - ...", any indent).
 *
 * node-tap — the third benchmark repository's toolchain — emits raw TAP into
 * any pipe and prints NO summary count line at all, so the count IS the line
 * count. Counted only when the output declares itself TAP ("TAP version 13"),
 * so a mocha/vitest/jest run can never be double-counted by this branch.
 * "not ok" lines do not match (they start with "not"), which is the point:
 * this is a count of PASSING asserts, the same rule the semver gate-proof
 * baselines used (full suite 10,471; scoped subset.js 95 at the pin).
 */
const TAP_STREAM_DECLARATION = /^TAP version 1[34]$/m;
const TAP_OK_LINE = /^\s*ok\s+\d+/gm;

/** Highest test count any known reporter spelling yields. Null when none match. */
export function parseTestCount(output: string): number | null {
  const plain = output.replace(ANSI_ESCAPES, "");
  const counts: number[] = [];
  for (const pattern of TEST_COUNT_PATTERNS) {
    const match = pattern.exec(plain);
    if (match) counts.push(Number(match[1]));
  }
  if (TAP_STREAM_DECLARATION.test(plain)) {
    const okLines = plain.match(TAP_OK_LINE);
    if (okLines && okLines.length > 0) counts.push(okLines.length);
  }
  const finite = counts.filter((value) => Number.isFinite(value));
  return finite.length > 0 ? Math.max(...finite) : null;
}

/**
 * The acceptance plan for a run.
 *
 * Keyed on task id. The commands are a property of THIS repository's
 * toolchain, not of the task statement handed to the agent, which is why they
 * live here and not in the frozen record: a record is a claim about a run, and
 * "how you invoke this monorepo's tests" is not.
 */
export function buildAcceptancePlan(
  record: BenchmarkExecutionRecord,
  options: {
    /**
     * The measurement baseline for "what did the run change" — the setup
     * commit, when there is one. Defaults to the pinned commit for callers
     * that predate the baseline (and for dry runs, which never create one).
     */
    changeBaseSha?: string;
  } = {},
): AcceptancePlan {
  const taskId = record.preExecution.task.id;
  const baseSha = options.changeBaseSha ?? record.preExecution.repository.commitSha ?? "";

  if (taskId === "cba-globtoregexp-test-expansion") {
    const commands: AcceptanceCommandSpec[] = [
      {
        description: "run the integrations test suite",
        command: "pnpm",
        args: ["--filter", "@cba/integrations", "test"],
        timeoutMs: 10 * 60 * 1000,
      },
      {
        description: "type-check the integrations package",
        command: "pnpm",
        args: ["--filter", "@cba/integrations", "run", "build"],
        timeoutMs: 10 * 60 * 1000,
      },
      {
        description: "list the files the run changed",
        command: "git",
        args: ["diff", "--name-only", baseSha],
      },
    ];

    const expectedPath = "packages/integrations/src/repository/extract.test.ts";
    const checks: AcceptanceCheck[] = [
      {
        criterionIndex: 0,
        usesCommands: [0],
        evaluate: (results) => {
          const test = results[0];
          return {
            status: test.exitCode === 0 ? "passed" : "failed",
            evidence: `test suite exited ${test.exitCode}${test.timedOut ? " (timed out)" : ""}`,
          };
        },
      },
      {
        criterionIndex: 1,
        usesCommands: [0],
        evaluate: (results) => {
          const combined = `${results[0].stdout}\n${results[0].stderr}`;
          const count = parseTestCount(combined);
          if (count === null) {
            return {
              status: "failed",
              evidence:
                "no test count could be read from the reporter output, so the criterion cannot be shown to be met; it is recorded failed rather than assumed passed",
            };
          }
          return {
            status: count >= 50 ? "passed" : "failed",
            evidence: `reporter says ${count} test(s); the criterion requires at least 50, up from 46 at the pinned commit`,
          };
        },
      },
      {
        criterionIndex: 2,
        usesCommands: [2],
        evaluate: (results) => {
          const paths = results[2].stdout
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => line.length > 0);
          const ok = paths.length === 1 && paths[0] === expectedPath;
          return {
            status: ok ? "passed" : "failed",
            evidence: `git reports ${paths.length} changed path(s): ${paths.join(", ") || "(none)"}; the criterion requires exactly ${expectedPath}`,
          };
        },
      },
      {
        criterionIndex: 3,
        usesCommands: [1],
        evaluate: (results) => ({
          status: results[1].exitCode === 0 ? "passed" : "failed",
          evidence: `build exited ${results[1].exitCode}`,
        }),
      },
    ];

    return {
      taskId,
      commands,
      checks,
      evaluatorOnly: [
        {
          criterionIndex: 4,
          reason:
            "\"all four listed behaviours appear as assertions in the diff\" is a judgement about what the added tests MEAN. No exit code answers it, and a regex that matched the four behaviour names would pass for a diff that mentioned them in comments. It goes to the independent evaluator.",
        },
      ],
      unavailableReason: null,
    };
  }

  // The cba feature tasks (experiments 2-3 and the E4 Block D failure
  // probes) share one plan shape: same repository, same two files, same
  // command set, same criterion order. They differ only in the count
  // threshold, the exported names the diff must add (none for a task that
  // extends an existing export in place), and the behaviour count, so the
  // plan is built from those parameters rather than copied.
  const featurePlans: Record<
    string,
    { minTestCount: number; exportNames: string[]; behaviourCount: string }
  > = {
    "cba-changesurface-match-feature": {
      minTestCount: 52,
      exportNames: ["matchesChangeSurface", "filterByChangeSurface"],
      behaviourCount: "six",
    },
    "cba-ignorerules-match-feature": {
      minTestCount: 60,
      exportNames: ["parseIgnoreRules", "isPathIgnored"],
      behaviourCount: "fourteen",
    },
    // E4 Block D failure probes: hard bar in the CONTENT, identical
    // measurement rules. Floors are pin baseline 46 + the statement's
    // behaviour count. globclasses extends globToRegExp in place, so the
    // diff-export check has nothing to require and is skipped structurally.
    "e4-cba-hard-globclasses": {
      minTestCount: 62,
      exportNames: [],
      behaviourCount: "sixteen",
    },
    "e4-cba-hard-braceexpand": {
      minTestCount: 70,
      exportNames: ["expandBraces", "matchesGlobWithBraces"],
      behaviourCount: "twenty-four",
    },
  };

  const featurePlan = featurePlans[taskId];
  if (featurePlan !== undefined) {
    const commands: AcceptanceCommandSpec[] = [
      {
        description: "run the integrations test suite",
        command: "pnpm",
        args: ["--filter", "@cba/integrations", "test"],
        timeoutMs: 10 * 60 * 1000,
      },
      {
        description: "type-check the integrations package",
        command: "pnpm",
        args: ["--filter", "@cba/integrations", "run", "build"],
        timeoutMs: 10 * 60 * 1000,
      },
      {
        description: "list the files the run changed",
        command: "git",
        args: ["diff", "--name-only", baseSha],
      },
      {
        description: "show the diff of the implementation file, for the export check",
        command: "git",
        args: ["diff", baseSha, "--", "packages/integrations/src/repository/extract.ts"],
      },
    ];

    const expectedPaths = [
      "packages/integrations/src/repository/extract.test.ts",
      "packages/integrations/src/repository/extract.ts",
    ];
    const checks: AcceptanceCheck[] = [
      {
        criterionIndex: 0,
        usesCommands: [0],
        evaluate: (results) => {
          const test = results[0];
          return {
            status: test.exitCode === 0 ? "passed" : "failed",
            evidence: `test suite exited ${test.exitCode}${test.timedOut ? " (timed out)" : ""}`,
          };
        },
      },
      {
        criterionIndex: 1,
        usesCommands: [0],
        evaluate: (results) => {
          const combined = `${results[0].stdout}\n${results[0].stderr}`;
          const count = parseTestCount(combined);
          if (count === null) {
            return {
              status: "failed",
              evidence:
                "no test count could be read from the reporter output, so the criterion cannot be shown to be met; it is recorded failed rather than assumed passed",
            };
          }
          return {
            status: count >= featurePlan.minTestCount ? "passed" : "failed",
            evidence: `reporter says ${count} test(s); the criterion requires at least ${featurePlan.minTestCount}, up from 46 at the pinned commit`,
          };
        },
      },
      {
        criterionIndex: 2,
        usesCommands: [2],
        evaluate: (results) => {
          const paths = results[2].stdout
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => line.length > 0)
            .sort();
          const ok =
            paths.length === expectedPaths.length &&
            paths.every((path, index) => path === expectedPaths[index]);
          return {
            status: ok ? "passed" : "failed",
            evidence: `git reports ${paths.length} changed path(s): ${paths.join(", ") || "(none)"}; the criterion requires exactly ${expectedPaths.join(" and ")}`,
          };
        },
      },
      {
        criterionIndex: 3,
        usesCommands: [1],
        evaluate: (results) => ({
          status: results[1].exitCode === 0 ? "passed" : "failed",
          evidence: `build exited ${results[1].exitCode}`,
        }),
      },
    ];

    // A task whose statement adds no new export (Block D's globclasses
    // extends globToRegExp in place) has no export criterion; its behaviour
    // criterion sits at index 4 instead of 5.
    if (featurePlan.exportNames.length > 0) {
      checks.push({
        criterionIndex: 4,
        usesCommands: [3],
        evaluate: (results) => {
          // Added lines only: a `+`-prefixed diff line carrying the exact
          // declaration the statement prescribes. Matching the whole diff
          // would also pass for a deleted or context line.
          const diff = results[3].stdout;
          const missing = featurePlan.exportNames.filter(
            (name) => !new RegExp(`^\\+.*export function ${name}\\b`, "m").test(diff),
          );
          return {
            status: missing.length === 0 ? "passed" : "failed",
            evidence:
              missing.length === 0
                ? "the diff adds `export function` declarations for every required name"
                : `the diff does not add \`export function\` declaration(s) for: ${missing.join(", ")}`,
          };
        },
      });
    }

    return {
      taskId,
      commands,
      checks,
      evaluatorOnly: [
        {
          criterionIndex: featurePlan.exportNames.length > 0 ? 5 : 4,
          reason:
            `"all ${featurePlan.behaviourCount} listed behaviours appear as assertions in the diff" is a judgement about what the added tests MEAN, for the same reason as the sibling task's behaviour criterion. It goes to the independent evaluator.`,
        },
      ],
      unavailableReason: null,
    };
  }

  if (taskId === "express-utils-test-expansion") {
    // Experiment 4's second repository: npm + mocha, not pnpm + vitest. The
    // commands are the repository's own scripts at the pin (verified free:
    // 1,260 passing, lint clean, stable across repeated runs).
    const commands: AcceptanceCommandSpec[] = [
      {
        description: "run the express test suite",
        command: "npm",
        args: ["test"],
        timeoutMs: 10 * 60 * 1000,
      },
      {
        description: "lint the express tree",
        command: "npm",
        args: ["run", "lint"],
        timeoutMs: 10 * 60 * 1000,
      },
      {
        description: "list the files the run changed",
        command: "git",
        args: ["diff", "--name-only", baseSha],
      },
    ];

    const expectedPath = "test/utils.js";
    const checks: AcceptanceCheck[] = [
      {
        criterionIndex: 0,
        usesCommands: [0],
        evaluate: (results) => {
          const test = results[0];
          return {
            status: test.exitCode === 0 ? "passed" : "failed",
            evidence: `test suite exited ${test.exitCode}${test.timedOut ? " (timed out)" : ""}`,
          };
        },
      },
      {
        criterionIndex: 1,
        usesCommands: [0],
        evaluate: (results) => {
          const combined = `${results[0].stdout}\n${results[0].stderr}`;
          const count = parseTestCount(combined);
          if (count === null) {
            return {
              status: "failed",
              evidence:
                "no test count could be read from the reporter output, so the criterion cannot be shown to be met; it is recorded failed rather than assumed passed",
            };
          }
          return {
            status: count >= 1264 ? "passed" : "failed",
            evidence: `reporter says ${count} test(s); the criterion requires at least 1264, up from 1260 at the pinned commit`,
          };
        },
      },
      {
        criterionIndex: 2,
        usesCommands: [2],
        evaluate: (results) => {
          const paths = results[2].stdout
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => line.length > 0);
          const ok = paths.length === 1 && paths[0] === expectedPath;
          return {
            status: ok ? "passed" : "failed",
            evidence: `git reports ${paths.length} changed path(s): ${paths.join(", ") || "(none)"}; the criterion requires exactly ${expectedPath}`,
          };
        },
      },
      {
        criterionIndex: 3,
        usesCommands: [1],
        evaluate: (results) => ({
          status: results[1].exitCode === 0 ? "passed" : "failed",
          evidence: `lint exited ${results[1].exitCode}`,
        }),
      },
    ];

    return {
      taskId,
      commands,
      checks,
      evaluatorOnly: [
        {
          criterionIndex: 4,
          reason:
            "\"all four listed behaviours appear as assertions in the diff\" is a judgement about what the added tests MEAN, for the same reason as the first benchmark task's behaviour criterion. It goes to the independent evaluator.",
        },
      ],
      unavailableReason: null,
    };
  }

  if (taskId === "semver-subset-test-expansion") {
    // The third repository: npm + node-tap, not mocha or vitest. Commands are
    // the repository's own toolchain at the pin, with two deliberate choices
    // proven by the pre-spend verification (decision/semver-prespend.md §3):
    //  - `--reporter=tap` pins the machine-readable stream (tap emits raw TAP
    //    into a pipe anyway; explicit is stable), and `parseTestCount`'s TAP
    //    branch counts its passing assert lines because tap prints no summary
    //    count line at all;
    //  - the FULL suite runs `-j1`: tap's parallel scheduler reorders file
    //    blocks and renumbers `test/bin/semver.js` asserts run-to-run, so
    //    acceptance keys on counts, never on the raw byte stream.
    // The scoped single-file run needs no `-j1` — it was byte-stable across
    // repeated runs, assertion order included.
    // No lint command: semver's `npm test` posttest lint is exercised by the
    // full-tree criterion set only via the suite itself; criterion 5 (the
    // behaviour families) goes to the evaluator, exactly as express's does.
    const commands: AcceptanceCommandSpec[] = [
      {
        description: "run the scoped subset suite",
        command: "npx",
        args: ["tap", "--reporter=tap", "test/ranges/subset.js"],
        timeoutMs: 10 * 60 * 1000,
      },
      {
        description: "run the full semver tap suite serially",
        command: "npx",
        args: ["tap", "-j1", "--reporter=tap"],
        timeoutMs: 10 * 60 * 1000,
      },
      {
        description: "list the files the run changed",
        command: "git",
        args: ["diff", "--name-only", baseSha],
      },
    ];

    const expectedPath = "test/ranges/subset.js";
    /** The istanbul row tap prints for subset.js: four 100s, in order. */
    const subsetCoverageRow =
      /subset\.js\s*\|\s*100(\.\d+)?\s*\|\s*100(\.\d+)?\s*\|\s*100(\.\d+)?\s*\|\s*100(\.\d+)?/;
    const checks: AcceptanceCheck[] = [
      {
        criterionIndex: 0,
        usesCommands: [0],
        evaluate: (results) => {
          const scoped = results[0];
          return {
            status: scoped.exitCode === 0 ? "passed" : "failed",
            evidence: `scoped suite exited ${scoped.exitCode}${scoped.timedOut ? " (timed out)" : ""}`,
          };
        },
      },
      {
        criterionIndex: 1,
        usesCommands: [0],
        evaluate: (results) => {
          const combined = `${results[0].stdout}\n${results[0].stderr}`;
          const count = parseTestCount(combined);
          if (count === null) {
            return {
              status: "failed",
              evidence:
                "no assert count could be read from the TAP output, so the criterion cannot be shown to be met; it is recorded failed rather than assumed passed",
            };
          }
          return {
            status: count >= 107 ? "passed" : "failed",
            evidence: `TAP stream carries ${count} passing assert line(s); the criterion requires at least 107, up from the 95 the pinned commit reports`,
          };
        },
      },
      {
        criterionIndex: 2,
        usesCommands: [0],
        evaluate: (results) => {
          const plain = `${results[0].stdout}\n${results[0].stderr}`.replace(ANSI_ESCAPES, "");
          const ok = subsetCoverageRow.test(plain);
          return {
            status: ok ? "passed" : "failed",
            evidence: ok
              ? "the coverage table reports subset.js at 100% statements/branches/functions/lines"
              : "the coverage table does not report subset.js at 100% on all four columns (or printed no coverage row), so the criterion cannot be shown to be met",
          };
        },
      },
      {
        criterionIndex: 3,
        usesCommands: [2],
        evaluate: (results) => {
          const paths = results[2].stdout
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => line.length > 0);
          const ok = paths.length === 1 && paths[0] === expectedPath;
          return {
            status: ok ? "passed" : "failed",
            evidence: `git reports ${paths.length} changed path(s): ${paths.join(", ") || "(none)"}; the criterion requires exactly ${expectedPath}`,
          };
        },
      },
      {
        criterionIndex: 4,
        usesCommands: [1],
        evaluate: (results) => {
          const full = results[1];
          if (full.exitCode !== 0) {
            return {
              status: "failed",
              evidence: `full suite exited ${full.exitCode}${full.timedOut ? " (timed out)" : ""}`,
            };
          }
          const count = parseTestCount(`${full.stdout}\n${full.stderr}`);
          if (count === null) {
            return {
              status: "failed",
              evidence:
                "the full suite exited 0 but no assert count could be read from its TAP output; recorded failed rather than assumed passed",
            };
          }
          return {
            status: count >= 10_471 ? "passed" : "failed",
            evidence: `full suite exited 0 with ${count} passing assert line(s); the criterion requires at least the pin's 10,471`,
          };
        },
      },
    ];

    return {
      taskId,
      commands,
      checks,
      evaluatorOnly: [
        {
          criterionIndex: 5,
          reason:
            "\"all four listed behaviour families appear as assertions in the diff\" is a judgement about what the added tests MEAN, for the same reason as the express sibling task's behaviour criterion. It goes to the independent evaluator.",
        },
      ],
      unavailableReason: null,
    };
  }

  return {
    taskId,
    commands: [],
    checks: [],
    evaluatorOnly: record.preExecution.task.acceptanceCriteria.map((_, index) => ({
      criterionIndex: index,
      reason: "no acceptance plan is registered for this task",
    })),
    unavailableReason: `No acceptance plan is registered for task "${taskId}". Its repository is not checked out on this machine, so there is no command to run. Every criterion is recorded not_evaluated rather than scored by a command written for a different task.`,
  };
}

// ---------------------------------------------------------------------------
// Execution
// ---------------------------------------------------------------------------

/** Characters of command output kept on a record. */
export const OUTPUT_TAIL_CHARS = 2_000;

/** The contract's cap on the changed-file lists. Truncate at, never throw at. */
export const MAX_CHANGED_FILES_ON_RECORD = 500;

export interface AcceptanceRun {
  acceptance: DeterministicAcceptance;
  criteria: AcceptanceCriterionResult[];
  /** Raw results, for the evaluator's briefing. Not stored on the record. */
  rawResults: CommandResult[];
  notes: string[];
}

/**
 * Run the plan and score what it can.
 *
 * In a dry run the commands are NOT executed: every criterion is
 * `not_evaluated` and the notes say the plan exists and was not run. This is
 * the honest representation, and it means a dry run's record can never be
 * mistaken for one whose tests passed.
 */
export async function runAcceptance(
  host: RunnerHost,
  options: {
    record: BenchmarkExecutionRecord;
    checkoutPath: string;
    changedFiles: string[];
    mode: "dry_run" | "live";
    /** Baseline for change-surface commands. See `buildAcceptancePlan`. */
    changeBaseSha?: string;
  },
): Promise<AcceptanceRun> {
  const { record } = options;
  const criteriaText = record.preExecution.task.acceptanceCriteria;
  const plan = buildAcceptancePlan(record, { changeBaseSha: options.changeBaseSha });
  const notes: string[] = [];
  if (plan.unavailableReason) notes.push(plan.unavailableReason);

  const rawResults: CommandResult[] = [];
  const commandResults: AcceptanceCommandResult[] = [];

  if (options.mode === "live") {
    for (const spec of plan.commands) {
      const result = await host.run({
        command: spec.command,
        args: spec.args,
        cwd: spec.cwdRelative ? `${options.checkoutPath}/${spec.cwdRelative}` : options.checkoutPath,
        timeoutMs: spec.timeoutMs,
      });
      rawResults.push(result);
      commandResults.push({
        command: `${spec.command} ${spec.args.join(" ")}`,
        exitCode: result.exitCode,
        durationSeconds: round3(result.durationSeconds),
        passed: result.exitCode === 0,
        outputTail: redactSecrets(
          `${result.stdout}\n${result.stderr}`.trim().slice(-OUTPUT_TAIL_CHARS),
        ) || undefined,
      });
    }
  } else if (plan.commands.length > 0) {
    notes.push(
      `Dry run: ${plan.commands.length} acceptance command(s) were planned and NOT executed — ${plan.commands.map((c) => `${c.command} ${c.args.join(" ")}`).join("; ")}.`,
    );
  }

  // ---- score --------------------------------------------------------------
  const byIndex = new Map<number, AcceptanceCriterionResult>();
  for (let index = 0; index < criteriaText.length; index += 1) {
    byIndex.set(index, {
      index,
      criterion: criteriaText[index],
      status: "not_evaluated",
      evidence:
        options.mode === "live"
          ? "no check in the acceptance plan covers this criterion"
          : "dry run: no acceptance command was executed",
    });
  }

  if (options.mode === "live") {
    for (const check of plan.checks) {
      if (check.criterionIndex >= criteriaText.length) continue;
      const ready = check.usesCommands.every((i) => rawResults[i] !== undefined);
      if (!ready) {
        byIndex.set(check.criterionIndex, {
          index: check.criterionIndex,
          criterion: criteriaText[check.criterionIndex],
          status: "not_evaluated",
          evidence: "a command this check depends on did not run",
        });
        continue;
      }
      const verdict = check.evaluate(rawResults);
      byIndex.set(check.criterionIndex, {
        index: check.criterionIndex,
        criterion: criteriaText[check.criterionIndex],
        status: verdict.status,
        evidence: redactSecrets(verdict.evidence).slice(0, 2000),
      });
    }
  }

  for (const entry of plan.evaluatorOnly) {
    if (entry.criterionIndex >= criteriaText.length) continue;
    const existing = byIndex.get(entry.criterionIndex);
    if (existing && existing.status !== "not_evaluated") continue;
    byIndex.set(entry.criterionIndex, {
      index: entry.criterionIndex,
      criterion: criteriaText[entry.criterionIndex],
      status: "not_evaluated",
      evidence: entry.reason.slice(0, 2000),
    });
  }

  // ---- change surface -----------------------------------------------------
  const surface = record.preExecution.task.expectedChangeSurface;
  const changeSurfaceChecked = surface !== undefined && options.mode === "live";
  const unexpectedChangedFiles = changeSurfaceChecked
    ? options.changedFiles.filter((path) => !matchesChangeSurface(path, surface))
    : [];

  // A run that changed more files than the record may carry is a FAILED
  // candidate, not a destroyed measurement. The lists are truncated, the real
  // count is preserved, and the flag makes the failure structural — the first
  // paid execution died at exactly this parse, taking the session, the usage
  // and the ledger down with a Zod exception about an array being long.
  const cap = MAX_CHANGED_FILES_ON_RECORD;
  const exceeded = options.changedFiles.length > cap || unexpectedChangedFiles.length > cap;
  if (exceeded) {
    notes.push(
      `change_surface_exceeded: the run changed ${options.changedFiles.length} file(s); the record carries the first ${cap} and the count. The candidate is rejected — a change surface this size is not the small controlled change this harness measures — but the measurement survives.`,
    );
  }

  const acceptance = DeterministicAcceptanceSchema.parse({
    commands: commandResults,
    allPassed: commandResults.length > 0 && commandResults.every((c) => c.passed),
    changedFiles: options.changedFiles.slice(0, cap),
    unexpectedChangedFiles: unexpectedChangedFiles.slice(0, cap),
    changeSurfaceChecked,
    ...(exceeded
      ? { changeSurfaceExceeded: true, totalChangedFileCount: options.changedFiles.length }
      : {}),
  });

  return {
    acceptance,
    criteria: [...byIndex.values()].sort((a, b) => a.index - b.index),
    rawResults,
    notes,
  };
}

// ---------------------------------------------------------------------------
// Change-surface matching
// ---------------------------------------------------------------------------

/**
 * A self-contained glob matcher.
 *
 * Deliberately NOT `@cba/integrations`'s `globToRegExp`, even though that
 * function is exported and would work: the corpus's first benchmark task is
 * about that function's behaviour, and scoring a run of it with the thing
 * under test would make a change to it invisible to the check that is supposed
 * to catch one.
 */
const REGEX_METACHARACTER = /[.+^${}()|[\]\\]/;

export function globMatches(path: string, glob: string): boolean {
  let pattern = "";
  let index = 0;
  while (index < glob.length) {
    const character = glob[index];
    if (character === "*") {
      if (glob[index + 1] === "*") {
        if (glob[index + 2] === "/") {
          // `**/` matches zero or more directories, so `a/**/b.ts` matches
          // `a/b.ts` as well as `a/x/y/b.ts`.
          pattern += "(?:[^/]+/)*";
          index += 3;
          continue;
        }
        pattern += ".*";
        index += 2;
        continue;
      }
      // A single star does not cross a separator.
      pattern += "[^/]*";
      index += 1;
      continue;
    }
    if (character === "?") {
      pattern += "[^/]";
      index += 1;
      continue;
    }
    pattern += REGEX_METACHARACTER.test(character) ? `\\${character}` : character;
    index += 1;
  }
  // A pattern ending in a separator names a directory and matches everything
  // beneath it, however deep.
  const anchored = glob.endsWith("/") ? `^${pattern}.*$` : `^${pattern}$`;
  return new RegExp(anchored).test(path);
}

export function matchesChangeSurface(
  path: string,
  surface: { includeGlobs: string[]; excludeGlobs?: string[] },
): boolean {
  if ((surface.excludeGlobs ?? []).some((glob) => globMatches(path, glob))) return false;
  return surface.includeGlobs.some((glob) => globMatches(path, glob));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}
