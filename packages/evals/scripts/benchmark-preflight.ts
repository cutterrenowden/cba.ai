/**
 * CREDENTIAL PREFLIGHT — what is set, what is missing, and nothing else.
 *
 *   pnpm --filter @cba/evals run benchmark:preflight
 *
 * ===========================================================================
 * WHAT IT DOES, AND WHAT IT CANNOT DO
 * ===========================================================================
 *
 * It loads `.env.benchmark.local` exactly the way `benchmark:run` will, then
 * reports each required credential as `set` or `missing`. That is the entire
 * output vocabulary. No value is printed, returned, written to a file, or
 * interpolated into a message — `validateBenchmarkEnv` reports names and
 * statuses, and there is no field on what it returns that a secret could
 * occupy, so this script cannot leak one even if it tried to.
 *
 * It spawns exactly one process, `git check-ignore`, to confirm that the
 * credential file is actually protected. It makes NO network request, calls no
 * provider, executes no agent, and bills nothing. Running it costs nothing and
 * is safe to run at any time.
 *
 * ===========================================================================
 * WHY IT VERIFIES ITS OWN GITIGNORE
 * ===========================================================================
 *
 * The whole risk this file exists to manage is a real key reaching a commit.
 * `.gitignore` protection is one deleted line away from being gone, and the
 * failure is silent until the day it is catastrophic — so the check runs every
 * time, and an unprotected file is an ERROR, not a note.
 *
 * The exit code is a gate, not a formality: 0 when all four credentials are
 * present and the file is protected, 1 otherwise, so a wrapper script can
 * refuse to go on to a paid run.
 */
import { dirname } from "node:path";

import {
  BENCHMARK_ENV_EXAMPLE_NAME,
  BENCHMARK_ENV_FILE_NAME,
  describeEnvFileApplication,
  detectCredentials,
  envFileWarnings,
  loadBenchmarkEnvFile,
  missingCapabilityStatements,
  nodeRunnerHost,
  validateBenchmarkEnv,
} from "../src/benchmark/index";

const RULE = "=".repeat(78);

/**
 * Is the credential file actually ignored by git?
 *
 * `git check-ignore --quiet` exits 0 when the path is ignored and 1 when it is
 * not. Anything else (128 — not a repository, git absent) is reported as
 * unknown rather than as safe: the one answer this must never invent is "yes".
 */
async function gitIgnoreState(repoRoot: string): Promise<"ignored" | "NOT ignored" | "unknown"> {
  try {
    const result = await nodeRunnerHost().run({
      command: "git",
      args: ["check-ignore", "--quiet", BENCHMARK_ENV_FILE_NAME],
      cwd: repoRoot,
      timeoutMs: 15_000,
    });
    if (result.exitCode === 0) return "ignored";
    if (result.exitCode === 1) return "NOT ignored";
    return "unknown";
  } catch {
    return "unknown";
  }
}

async function main(): Promise<void> {
  const flagAt = process.argv.indexOf("--repo-root");
  const startDir = (flagAt >= 0 ? process.argv[flagAt + 1] : undefined) ?? process.cwd();

  const application = loadBenchmarkEnvFile(startDir);
  // The loader already resolved the repository root by walking up to the
  // workspace marker; take the directory back off its answer rather than
  // repeating the walk with a second, subtly different rule.
  const repoRoot = dirname(application.path);

  process.stdout.write(
    [
      "",
      RULE,
      "BENCHMARK CREDENTIAL PREFLIGHT",
      RULE,
      "  Reports presence only. No credential value is read, printed or stored.",
      "  Executes no agent, calls no provider, bills nothing.",
      "",
    ].join("\n"),
  );

  // ---- the file -----------------------------------------------------------
  process.stdout.write(`\n${describeEnvFileApplication(application)}\n`);

  const warnings = envFileWarnings(application);
  for (const warning of warnings) process.stdout.write(`\n  ${warning}\n`);

  if (!application.found) {
    process.stdout.write(
      `\n  To create one:  cp ${BENCHMARK_ENV_EXAMPLE_NAME} ${BENCHMARK_ENV_FILE_NAME}\n` +
        "  Exporting the variables in your shell instead is equally supported;\n" +
        "  the environment always wins over the file.\n",
    );
  }

  // ---- the protection -----------------------------------------------------
  const ignoreState = await gitIgnoreState(repoRoot);
  process.stdout.write(`\n${BENCHMARK_ENV_FILE_NAME} is ${ignoreState} by git\n`);
  if (ignoreState !== "ignored") {
    process.stdout.write(
      `\n  STOP. ${BENCHMARK_ENV_FILE_NAME} is not protected by .gitignore, so a filled-in\n` +
        "  copy could be committed. Restore the .gitignore entry before putting a real\n" +
        "  credential in it. (`unknown` means the check could not run — treat it as unsafe.)\n",
    );
  }

  // ---- the credentials ----------------------------------------------------
  const validation = validateBenchmarkEnv((name) => process.env[name]);
  const width = Math.max(...validation.statuses.map((entry) => entry.envVar.length));

  process.stdout.write(`\n${RULE}\nREQUIRED CREDENTIALS\n${RULE}\n`);
  for (const entry of validation.statuses) {
    const tag = entry.status === "set" ? "[set]    " : "[missing]";
    const via =
      entry.resolvedFrom !== null && entry.resolvedFrom !== entry.envVar
        ? `  (via ${entry.resolvedFrom})`
        : "";
    const kind = entry.isSecret ? "secret" : "identifier, not a secret";
    process.stdout.write(`  ${tag} ${entry.envVar.padEnd(width)}  ${kind}${via}\n`);
    if (entry.status === "missing") {
      process.stdout.write(`             -> ${entry.consequence}\n`);
    }
  }

  // ---- the capabilities ---------------------------------------------------
  const report = detectCredentials((name) => process.env[name]);
  process.stdout.write(`\n${RULE}\nCAPABILITIES\n${RULE}\n`);
  process.stdout.write(`  available:   ${report.available.join(", ") || "(none)"}\n`);
  const gaps = missingCapabilityStatements(report);
  if (gaps.length > 0) {
    process.stdout.write("  unavailable:\n");
    for (const statement of gaps) process.stdout.write(`    - ${statement}\n`);
  }

  // ---- the verdict --------------------------------------------------------
  const blocked = !validation.complete || ignoreState !== "ignored";
  process.stdout.write(`\n${RULE}\n`);
  if (validation.complete) {
    process.stdout.write(
      "RESULT: all four required credentials are present.\n\n" +
        "  Presence is not authorisation. A live run still requires RUN_PAID_BENCHMARKS=true,\n" +
        "  --max-cost-usd, --batch-max-cost-usd and --confirm=<runId>, typed per run.\n",
    );
  } else {
    process.stdout.write(
      `RESULT: ${validation.missing.length} of ${validation.statuses.length} required credentials are missing:\n` +
        `  ${validation.missing.join(", ")}\n\n` +
        "  The runner still runs. It will produce an `unavailable` record naming each\n" +
        "  gap rather than inventing usage — see the consequences listed above.\n",
    );
  }
  process.stdout.write(`${RULE}\n`);

  if (blocked) process.exitCode = 1;
}

main().catch((error: unknown) => {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
});
