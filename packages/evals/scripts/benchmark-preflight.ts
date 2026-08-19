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
 * reports each declared credential as `set` or `missing`. That is the entire
 * output vocabulary. No value is printed, returned, written to a file, or
 * interpolated into a message — `validateBenchmarkEnv` reports names and
 * statuses, and there is no field on what it returns that a secret could
 * occupy, so this script cannot leak one even if it tried to.
 *
 * ===========================================================================
 * `missing` IS NOT `blocked`, AND THE DIFFERENCE IS MOST OF THE POINT
 * ===========================================================================
 *
 * Three of the four credentials buy a provider-side cross-check of a number the
 * runner already measures for itself, response by response. An organisation
 * Admin key cannot even be created on an Individual Console account, and a
 * preflight that failed on its absence would be reporting that this harness can
 * never measure anything here — which is false.
 *
 * So the exit code follows the INTENDED RUN — one provider, one billing mode —
 * and nothing else:
 *
 *   --provider=anthropic --billing=api_credits  (default) needs ANTHROPIC_API_KEY
 *   --provider=anthropic --billing=subscription needs no credential at all
 *   --provider=openai                           needs OPENAI_API_KEY
 *
 * A run targets ONE provider, so the other provider's key being absent is not a
 * finding about this run. Everything else is reported as `missing (optional)`
 * with the consequence spelled out, and does not fail the check.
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
 * The exit code is still a gate, not a formality: 0 when everything the
 * intended billing mode requires is present and the credential file is
 * protected, 1 otherwise, so a wrapper script can refuse to go on to a paid run.
 */
import { dirname } from "node:path";

import {
  BENCHMARK_ENV_EXAMPLE_NAME,
  BENCHMARK_ENV_FILE_NAME,
  DIRECT_MEASUREMENT_NEEDS_NO_CREDENTIAL,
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

/** `--provider=openai`, or the default. A run targets one provider. */
function intendedProvider(argv: string[]): "anthropic" | "openai" {
  const inline = argv.find((arg) => arg.startsWith("--provider="))?.split("=")[1];
  const spaced = argv[argv.indexOf("--provider") + 1];
  const value = inline ?? (argv.includes("--provider") ? spaced : undefined);
  if (value === "openai") return "openai";
  if (value === "anthropic" || value === undefined) return "anthropic";
  throw new Error("--provider must be anthropic or openai");
}

/** `--billing=subscription`, `--billing api_credits`, or the default. */
function intendedBillingMode(argv: string[]): "subscription" | "api_credits" {
  const inline = argv.find((arg) => arg.startsWith("--billing="))?.split("=")[1];
  const spaced = argv[argv.indexOf("--billing") + 1];
  const value = inline ?? (argv.includes("--billing") ? spaced : undefined);
  if (value === "subscription") return "subscription";
  if (value === "api_credits" || value === undefined) return "api_credits";
  throw new Error("--billing must be subscription or api_credits");
}

async function main(): Promise<void> {
  const flagAt = process.argv.indexOf("--repo-root");
  const startDir = (flagAt >= 0 ? process.argv[flagAt + 1] : undefined) ?? process.cwd();
  const billingMode = intendedBillingMode(process.argv.slice(2));
  const provider = intendedProvider(process.argv.slice(2));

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
      `  Checking against intended run: provider=${provider}, billing=${billingMode}`,
      "",
      `  ${DIRECT_MEASUREMENT_NEEDS_NO_CREDENTIAL}`,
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
  // Scoped to the provider this run targets. Another provider's missing key
  // blocks nothing, and demanding every provider's credentials for every run
  // would make the preflight fail for reasons unrelated to what will execute.
  const requiredNow = validation.statuses.filter(
    (entry) =>
      entry.provider === provider &&
      entry.requirement === "required_for_api_billing" &&
      // Only Anthropic has a subscription path; an OpenAI run has none.
      (billingMode === "api_credits" || provider === "openai"),
  );
  const blocking = requiredNow.filter((entry) => entry.status === "missing");

  process.stdout.write(`\n${RULE}\nCREDENTIALS\n${RULE}\n`);
  for (const entry of validation.statuses) {
    const optional =
      entry.requirement === "optional_reconciliation" || entry.provider !== provider;
    const tag = entry.status === "set" ? "[set]    " : optional ? "[missing]" : "[MISSING]";
    const via =
      entry.resolvedFrom !== null && entry.resolvedFrom !== entry.envVar
        ? `  (via ${entry.resolvedFrom})`
        : "";
    const kind = entry.isSecret ? "secret" : "identifier, not a secret";
    const need =
      entry.provider !== provider
        ? `for ${entry.provider} runs; not needed here`
        : entry.requirement === "optional_reconciliation"
          ? "optional"
          : billingMode === "api_credits" || provider === "openai"
            ? "required for this run"
            : "not needed for subscription billing";
    process.stdout.write(
      `  ${tag} ${entry.envVar.padEnd(width)}  ${kind}; ${need}${via}\n`,
    );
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

  // ---- what the measurement will actually be ------------------------------
  process.stdout.write(`\n${RULE}\nMEASUREMENT\n${RULE}\n`);
  process.stdout.write(
    "  [ready]   direct_api_response — every model response this run controls,\n" +
      "            counted at the response and associated with the run id.\n",
  );
  process.stdout.write(
    validation.missingOptional.length === 0
      ? "  [ready]   provider_usage_export — an optional second opinion from the\n" +
          "            Admin Usage API, recorded beside the direct count.\n"
      : `  [absent]  provider_usage_export — needs ${validation.missingOptional.join(", ")}.\n` +
          "            The run is measured from the direct count alone and the record\n" +
          "            says `single_source` rather than implying two sources agreed.\n",
  );

  // ---- the verdict --------------------------------------------------------
  const blocked = blocking.length > 0 || ignoreState !== "ignored";
  process.stdout.write(`\n${RULE}\n`);
  if (blocking.length > 0) {
    process.stdout.write(
      `RESULT: BLOCKED. ${billingMode} billing requires ${blocking.map((e) => e.envVar).join(", ")}, which is missing.\n\n` +
        "  Either set it, or declare --billing=subscription and spend subscription usage\n" +
        "  instead. This runner will not switch budgets on your behalf.\n",
    );
  } else if (validation.complete) {
    process.stdout.write(
      "RESULT: ready. Every declared credential is present, so the run is measured\n" +
        "  directly AND cross-checked against the provider.\n\n" +
        "  Presence is not authorisation. A live run still requires RUN_PAID_BENCHMARKS=true,\n" +
        "  --max-implementation-cost-usd, --max-evaluator-cost-usd, --max-combined-cost-usd,\n" +
        "  --max-live-runs, --billing and --confirm=<runId>, all typed per run.\n",
    );
  } else {
    process.stdout.write(
      `RESULT: ready. ${validation.missingOptional.length} optional credential(s) are missing —\n` +
        `  ${validation.missingOptional.join(", ")}\n\n` +
        "  Nothing is blocked by that. The run measures itself from every response it\n" +
        "  issues; what is lost is the provider-side second opinion, and the record will\n" +
        "  say so rather than implying it had one.\n\n" +
        "  Presence is not authorisation. A live run still requires RUN_PAID_BENCHMARKS=true,\n" +
        "  --max-implementation-cost-usd, --max-evaluator-cost-usd, --max-combined-cost-usd,\n" +
        "  --max-live-runs, --billing and --confirm=<runId>, all typed per run.\n",
    );
  }
  process.stdout.write(`${RULE}\n`);

  if (blocked) process.exitCode = 1;
}

main().catch((error: unknown) => {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
});
