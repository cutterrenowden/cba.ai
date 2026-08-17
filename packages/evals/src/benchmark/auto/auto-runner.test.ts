/**
 * THE AUTOMATED RUNNER, EXERCISED WITHOUT SPENDING ANYTHING.
 *
 * Every test in this file runs the real pipeline code against a fake host.
 * Nothing here spawns a process, opens a socket, reads an environment variable
 * from the machine, or reads a clock — which is the only way a suite for a
 * component whose job is to spend money can be run in CI.
 */
import { existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  BenchmarkExecutionRecordSchema,
  UsageReconciliationSchema,
  type BenchmarkExecutionRecord,
} from "@cba/contracts";

import {
  BenchmarkBudget,
  DEFAULT_MAX_COMBINED_COST_USD,
  DEFAULT_MAX_EVALUATOR_COST_USD,
  DEFAULT_MAX_IMPLEMENTATION_COST_USD,
  authorizePaidExecution,
} from "./cost-guard";
import { detectCredentials, missingCapabilityStatements, redactSecrets } from "./credentials";
import { createFakeHost } from "./fake-host";
import { nodeRunnerHost, resolveExecutable } from "./node-host";
import { BENCHMARK_ROLE_ENV_VAR, BENCHMARK_RUN_ID_ENV_VAR } from "./host";
import { prepareIsolatedCheckout, verifyFrozenRecord } from "./workspace";
import { buildAgentInvocation, parseStreamJson, renderInvocation } from "./claude-code";
import { attributeUsage, readUsageRow, type AdminUsageFetch } from "./admin-usage";
import { reconcileUsage } from "./reconcile";
import { hoursBetween, measureActiveAgentHours } from "./agent-hours";
import { buildAcceptancePlan, globMatches, parseTestCount, runAcceptance } from "./acceptance";
import {
  assertNoSessionReuse,
  buildEvaluatorInvocation,
  buildEvaluatorPrompt,
  extractJsonBlock,
  parseEvaluatorVerdict,
  runIndependentEvaluation,
} from "./evaluator";
import { compareBenchmarkRecord, summarizeComparisons } from "./comparison";
import { mergeCriteria, runBenchmarkPipeline, usageWindowFor } from "./pipeline";
import {
  EVAL_TOTAL_TOKENS,
  IMPL_TOTAL_TOKENS,
  frozenRecordFixture,
  scriptFor,
} from "./test-fixtures";

// ===========================================================================
// Launching a tool at all
// ===========================================================================

describe("resolving an executable without a shell", () => {
  // The first live run of this harness died here: npm installs `pnpm` and
  // `claude` as `.cmd` shims, `CreateProcess` appends only `.exe`, and every
  // spawn failed with ENOENT before a single model call. The repair must not be
  // `shell: true` — this runner passes a task statement containing newlines and
  // quotes, and shell re-parsing would run a different task than the frozen
  // record specifies.
  const onWindows = process.platform === "win32";

  it("passes a bare command through unchanged off Windows", () => {
    if (onWindows) return;
    expect(resolveExecutable("pnpm")).toEqual({ file: "pnpm", prefixArgs: [] });
  });

  it("resolves the shims the runner actually drives", () => {
    if (!onWindows) return;
    // `npm` joined for experiment 4: the Node INSTALLER's npm.cmd is a
    // different shim dialect (SET "VAR=%~dp0\..." with no trailing percent)
    // that the original parser could not read — and it references
    // npm-prefix.js (exit-0-ignoring-arguments) before npm-cli.js, so first
    // match resolves to a script that makes every command vacuously succeed.
    for (const command of ["git", "pnpm", "claude", "npm"]) {
      const resolved = resolveExecutable(command);
      expect(resolved.file, command).not.toBe(command);
      expect(existsSync(resolved.file), `${command} -> ${resolved.file}`).toBe(true);
      for (const arg of resolved.prefixArgs) expect(existsSync(arg), arg).toBe(true);
    }
    const npm = resolveExecutable("npm");
    const entry = npm.prefixArgs[0] ?? npm.file;
    expect(entry.toLowerCase()).not.toContain("npm-prefix");
    if (npm.prefixArgs.length > 0) {
      expect(entry.toLowerCase()).toMatch(/npm(-cli)?\.c?js$/);
    }
  });

  it("runs a script shim through node rather than through a shell", () => {
    if (!onWindows) return;
    const resolved = resolveExecutable("pnpm");
    // Either a real .exe, or node plus the shim's own script. Never cmd.exe.
    expect(resolved.file.toLowerCase()).not.toContain("cmd.exe");
    if (resolved.prefixArgs.length > 0) {
      expect(resolved.file).toBe(process.execPath);
      expect(resolved.prefixArgs[0]).toMatch(/\.(cjs|js)$/);
    }
  });

  it("resolves when the child exits even though an orphaned grandchild holds the pipes", async () => {
    // Experiment 4's failure shape, reproduced: the child exits, but a
    // grandchild that inherited its stdio lives on. `close` never fires
    // while the pipe is held; completion must come from `exit` + grace.
    // Before the fix this test blocks for the grandchild's full 15 seconds.
    const host = nodeRunnerHost();
    const script =
      "const{spawn}=require('child_process');" +
      "spawn(process.execPath,['-e','setTimeout(()=>{},15000)'],{stdio:['ignore','inherit','inherit']});" +
      "console.log('parent-done');process.exit(7);";
    const started = Date.now();
    const result = await host.run({
      command: process.execPath,
      args: ["-e", script],
      timeoutMs: 60_000,
    });
    const elapsedSeconds = (Date.now() - started) / 1000;
    expect(result.exitCode).toBe(7);
    expect(result.stdout).toContain("parent-done");
    expect(result.timedOut).toBe(false);
    // Well under the grandchild's 15s lifetime: exit + ~2s grace, not close.
    expect(elapsedSeconds).toBeLessThan(10);
  }, 30_000);

  it("a timeout kill takes the grandchild down with the child", async () => {
    if (!onWindows) return;
    // The other half of the same incident: SIGKILL on the child alone left
    // mocha running for 19 hours. The timeout must kill the process TREE.
    const heartbeat = join(tmpdir(), `cba-treekill-${process.pid}.txt`);
    rmSync(heartbeat, { force: true });
    const host = nodeRunnerHost();
    const grandchild =
      `const fs=require('fs');setInterval(()=>fs.appendFileSync('${heartbeat.replace(/\\/g, "\\\\")}','x'),150);`;
    const script =
      "const{spawn}=require('child_process');" +
      `spawn(process.execPath,['-e',${JSON.stringify(grandchild)}],{stdio:'ignore'});` +
      "setTimeout(()=>{},60000);";
    const result = await host.run({
      command: process.execPath,
      args: ["-e", script],
      timeoutMs: 1_500,
    });
    expect(result.timedOut).toBe(true);
    // Give taskkill a moment, then verify the heartbeat STOPPED.
    await new Promise((r) => setTimeout(r, 1_200));
    const sizeA = existsSync(heartbeat) ? readFileSync(heartbeat, "utf8").length : 0;
    await new Promise((r) => setTimeout(r, 900));
    const sizeB = existsSync(heartbeat) ? readFileSync(heartbeat, "utf8").length : 0;
    rmSync(heartbeat, { force: true });
    expect(sizeB).toBe(sizeA);
  }, 30_000);

  it("leaves an unknown command alone, so the failure names it", () => {
    const resolved = resolveExecutable("definitely-not-installed-anywhere");
    expect(resolved.file).toBe("definitely-not-installed-anywhere");
    expect(resolved.prefixArgs).toEqual([]);
  });

  it("does not try to resolve something that is already a path", () => {
    const resolved = resolveExecutable("./node_modules/.bin/thing");
    expect(resolved.file).toBe("./node_modules/.bin/thing");
  });
});

// ===========================================================================
// The cost guard
// ===========================================================================

const baseRequest = {
  runId: "repo--task--r1",
  estimatedCostUsdPessimistic: 9.34,
  batchSpentUsd: 0,
  limits: { implementationUsd: 10, evaluatorUsd: 6, combinedUsd: 20, maxLiveRuns: 1 },
  paidBenchmarksEnvValue: "true",
  confirmation: "repo--task--r1",
  declaredBillingMode: "api_credits" as const,
  apiKeyPresent: true,
};

describe("cost guard", () => {
  it("authorises a dry run with nothing configured, and says nothing will execute", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "dry_run",
      limits: {},
      paidBenchmarksEnvValue: undefined,
      confirmation: undefined,
      declaredBillingMode: undefined,
    });
    expect(decision.authorized).toBe(true);
    expect(decision.mode).toBe("dry_run");
    expect(decision.summary).toContain("no agent will execute");
  });

  it("authorises a live run only when every condition is met", () => {
    const decision = authorizePaidExecution({ ...baseRequest, mode: "live" });
    expect(decision.authorized).toBe(true);
    expect(decision.refusals).toEqual([]);
    expect(decision.limits).toEqual({
      implementationUsd: 10,
      evaluatorUsd: 6,
      combinedUsd: 20,
      maxLiveRuns: 1,
    });
  });

  it("refuses a live run when RUN_PAID_BENCHMARKS is not exactly true", () => {
    for (const value of [undefined, "", "1", "TRUE", "yes"]) {
      const decision = authorizePaidExecution({
        ...baseRequest,
        mode: "live",
        paidBenchmarksEnvValue: value,
      });
      expect(decision.authorized).toBe(false);
      expect(decision.refusals.join(" ")).toContain("RUN_PAID_BENCHMARKS");
    }
  });

  it("REQUIRES A SEPARATE CEILING FOR EACH PAID SESSION, not just a combined one", () => {
    // The whole point: a combined figure cannot stop the implementation from
    // consuming the evaluator's budget, so supplying only the combined one is
    // refused rather than accepted as sufficient.
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      limits: { combinedUsd: 20, maxLiveRuns: 1 },
    });
    expect(decision.authorized).toBe(false);
    const said = decision.refusals.join(" ");
    expect(said).toContain("--max-implementation-cost-usd");
    expect(said).toContain("--max-evaluator-cost-usd");
    expect(said).toContain(String(DEFAULT_MAX_IMPLEMENTATION_COST_USD));
    expect(said).toContain(String(DEFAULT_MAX_EVALUATOR_COST_USD));
    expect(said).toContain("not defaulted");
  });

  it("refuses a live run with no combined ceiling", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      limits: { implementationUsd: 10, evaluatorUsd: 6, maxLiveRuns: 1 },
    });
    expect(decision.authorized).toBe(false);
    expect(decision.refusals.join(" ")).toContain(String(DEFAULT_MAX_COMBINED_COST_USD));
  });

  it("refuses a live run with no limit on how many runs may execute", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      limits: { implementationUsd: 10, evaluatorUsd: 6, combinedUsd: 20 },
    });
    expect(decision.authorized).toBe(false);
    expect(decision.refusals.join(" ")).toContain("--max-live-runs");
  });

  it("refuses ceilings that cannot fit one whole run inside the combined budget", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      limits: { implementationUsd: 10, evaluatorUsd: 6, combinedUsd: 12, maxLiveRuns: 1 },
    });
    expect(decision.authorized).toBe(false);
    expect(decision.refusals.join(" ")).toContain("could not complete both sessions");
  });

  it("stops a batch that has already run its allowance", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      liveRunsAlreadyStarted: 1,
    });
    expect(decision.authorized).toBe(false);
    expect(decision.refusals.join(" ")).toContain("already executed 1 live run");
  });

  it("refuses a confirmation that does not name this run", () => {
    for (const confirmation of [undefined, "", "yes", "some-other-run--r1"]) {
      const decision = authorizePaidExecution({ ...baseRequest, mode: "live", confirmation });
      expect(decision.authorized).toBe(false);
      expect(decision.refusals.join(" ")).toMatch(/confirm/i);
    }
  });

  it("aborts before execution when the worst case exceeds the implementation ceiling", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      estimatedCostUsdPessimistic: 12,
    });
    expect(decision.authorized).toBe(false);
    expect(decision.refusals.join(" ")).toContain("implementation ceiling");
  });

  it("RESERVES the evaluator ceiling out of the combined budget before starting", () => {
    // $9.34 implementation + $6 reserved evaluator = $15.34, which fits in $20
    // but not in $15 — and the reservation is what makes that true.
    const fits = authorizePaidExecution({ ...baseRequest, mode: "live" });
    expect(fits.authorized).toBe(true);

    const doesNot = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      limits: { ...baseRequest.limits, combinedUsd: 15 },
    });
    expect(doesNot.authorized).toBe(false);
    expect(doesNot.refusals.join(" ")).toContain("reserved for its evaluator");
  });

  it("aborts when this run would carry the batch over its combined ceiling", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      batchSpentUsd: 15,
      estimatedCostUsdPessimistic: 9,
    });
    expect(decision.authorized).toBe(false);
    expect(decision.refusals.join(" ")).toContain("combined ceiling");
  });

  it("refuses to switch from subscription usage to API credits because a key happened to be exported", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      declaredBillingMode: "subscription",
      apiKeyPresent: true,
    });
    expect(decision.authorized).toBe(false);
    expect(decision.refusals.join(" ")).toContain("will not switch budgets");
  });

  it("refuses api_credits when no key is present, rather than falling back to the subscription", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      declaredBillingMode: "api_credits",
      apiKeyPresent: false,
    });
    expect(decision.authorized).toBe(false);
    expect(decision.refusals.join(" ")).toContain("subscription usage instead");
  });

  it("requires a billing mode to be declared at all", () => {
    const decision = authorizePaidExecution({
      ...baseRequest,
      mode: "live",
      declaredBillingMode: undefined,
    });
    expect(decision.authorized).toBe(false);
    expect(decision.refusals.join(" ")).toContain("no billing mode was declared");
  });
});

describe("the batch ledger enforces each ceiling separately", () => {
  const limits = { implementationUsd: 10, evaluatorUsd: 6, combinedUsd: 20, maxLiveRuns: 1 };

  it("counts runs and refuses the second when only one is allowed", () => {
    const budget = new BenchmarkBudget(limits);
    expect(budget.authorizeRun(9.34).allowed).toBe(true);
    const second = budget.authorizeRun(9.34);
    expect(second.allowed).toBe(false);
    expect(second.refusals.join(" ")).toContain("limit is 1");
  });

  it("reserves the evaluator budget so an implementation cannot spend it", () => {
    const budget = new BenchmarkBudget({ ...limits, combinedUsd: 12, maxLiveRuns: 3 });
    const decision = budget.authorizeRun(9.34);
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.join(" ")).toContain("reserved evaluator ceiling");
  });

  it("lets the evaluator start when the implementation came in under budget", () => {
    const budget = new BenchmarkBudget(limits);
    budget.authorizeRun(9.34);
    const settled = budget.settleImplementation(4.5);
    expect(settled.withinLimit).toBe(true);
    expect(budget.spentUsd).toBeCloseTo(4.5, 6);
    expect(budget.authorizeEvaluator().allowed).toBe(true);
  });

  it("STOPS THE EVALUATOR when the implementation broke its own ceiling", () => {
    // The overrun cannot be undone. What a post-hoc check can still do is stop
    // the second paid session, and this is the test that it does.
    const budget = new BenchmarkBudget(limits);
    budget.authorizeRun(9.34);
    const settled = budget.settleImplementation(11.2);
    expect(settled.withinLimit).toBe(false);
    expect(settled.refusals.join(" ")).toContain("over its $10.00 ceiling");
    expect(budget.batchExhausted).toBe(true);

    const gate = budget.authorizeEvaluator();
    expect(gate.allowed).toBe(false);
    expect(gate.refusals.join(" ")).toContain("will not be started");
  });

  it("stops the batch when the evaluator breaks its own ceiling", () => {
    const budget = new BenchmarkBudget({ ...limits, maxLiveRuns: 3 });
    budget.authorizeRun(9.34);
    budget.settleImplementation(4.5);
    const settled = budget.settleEvaluator(7.1);
    expect(settled.withinLimit).toBe(false);
    expect(settled.refusals.join(" ")).toContain("over its $6.00 ceiling");
    expect(budget.authorizeRun(1).allowed).toBe(false);
  });

  it("stops the batch when the combined ceiling is passed even within per-session limits", () => {
    const budget = new BenchmarkBudget({ ...limits, combinedUsd: 12, maxLiveRuns: 3 });
    budget.settleImplementation(9.5);
    const settled = budget.settleEvaluator(5.5);
    expect(settled.withinLimit).toBe(false);
    expect(settled.refusals.join(" ")).toContain("combined ceiling");
    expect(budget.batchExhausted).toBe(true);
  });
});

// ===========================================================================
// Credentials
// ===========================================================================

describe("credential detection", () => {
  it("reports presence and never a value", () => {
    const report = detectCredentials((name) =>
      name === "ANTHROPIC_API_KEY" ? "sk-ant-secret-value-here" : undefined,
    );
    expect(report.presenceMap.ANTHROPIC_API_KEY).toBe(true);
    expect(report.presenceMap.ANTHROPIC_ADMIN_KEY).toBe(false);
    expect(JSON.stringify(report)).not.toContain("secret-value-here");
  });

  it("treats an exported-but-empty variable as absent", () => {
    const report = detectCredentials((name) => (name === "ANTHROPIC_ADMIN_KEY" ? "   " : undefined));
    expect(report.presenceMap.ANTHROPIC_ADMIN_KEY).toBe(false);
  });

  it("accepts a documented alias for the admin key", () => {
    const report = detectCredentials((name) =>
      name === "ANTHROPIC_ADMIN_API_KEY" ? "sk-ant-admin-x" : undefined,
    );
    const admin = report.credentials.find((c) => c.envVar === "ANTHROPIC_ADMIN_KEY");
    expect(admin?.present).toBe(true);
    expect(admin?.resolvedFrom).toBe("ANTHROPIC_ADMIN_API_KEY");
  });

  it("names the missing variable AND the consequence of its absence", () => {
    const report = detectCredentials(() => undefined);
    const statements = missingCapabilityStatements(report);
    expect(statements.join(" ")).toContain("ANTHROPIC_ADMIN_KEY");
    expect(statements.join(" ")).toContain("single_source");
  });

  it("redacts credentials that arrive in text from outside", () => {
    const redacted = redactSecrets(
      "401 unauthorized for x-api-key: sk-ant-admin-abcdefgh12345678 (Bearer abcdefghijklmnop)",
    );
    expect(redacted).not.toContain("abcdefgh12345678");
    expect(redacted).not.toContain("abcdefghijklmnop");
    expect(redacted).toContain("REDACTED");
  });
});

// ===========================================================================
// Preparation
// ===========================================================================

const RECORD_PATH = "/repo/results/run.json";

function frozenFiles(record: BenchmarkExecutionRecord): Record<string, string> {
  return { [RECORD_PATH]: JSON.stringify(record) };
}

describe("frozen-record verification", () => {
  const record = frozenRecordFixture();

  it("accepts a record git has, unmodified, with no outcome yet", async () => {
    const host = createFakeHost({
      files: frozenFiles(record),
      commands: [
        { match: (r) => r.includes("ls-files"), result: { exitCode: 0 } },
        { match: (r) => r.includes("status"), result: { exitCode: 0, stdout: "" } },
        { match: (r) => r.includes("log"), result: { exitCode: 0, stdout: "abc1234\n" } },
      ],
    });
    const verification = await verifyFrozenRecord(host, {
      recordPath: RECORD_PATH,
      repoRoot: "/repo",
    });
    expect(verification.usable).toBe(true);
    expect(verification.lastCommitSha).toBe("abc1234");
  });

  it("refuses a record git has never heard of, even though status reports it clean", async () => {
    const host = createFakeHost({
      files: frozenFiles(record),
      commands: [
        { match: (r) => r.includes("ls-files"), result: { exitCode: 1, stderr: "did not match" } },
        { match: (r) => r.includes("status"), result: { exitCode: 0, stdout: "" } },
        { match: (r) => r.includes("log"), result: { exitCode: 0, stdout: "" } },
      ],
    });
    const verification = await verifyFrozenRecord(host, {
      recordPath: RECORD_PATH,
      repoRoot: "/repo",
    });
    expect(verification.usable).toBe(false);
    expect(verification.refusals.join(" ")).toContain("not tracked by git");
  });

  it("refuses a modified record", async () => {
    const host = createFakeHost({
      files: frozenFiles(record),
      commands: [
        { match: (r) => r.includes("ls-files"), result: { exitCode: 0 } },
        { match: (r) => r.includes("status"), result: { exitCode: 0, stdout: " M results/run.json" } },
        { match: (r) => r.includes("log"), result: { exitCode: 0, stdout: "abc1234\n" } },
      ],
    });
    const verification = await verifyFrozenRecord(host, {
      recordPath: RECORD_PATH,
      repoRoot: "/repo",
    });
    expect(verification.usable).toBe(false);
    expect(verification.refusals.join(" ")).toContain("uncommitted or modified");
  });

  it("refuses to attach a second outcome to a record that already has one", async () => {
    const measured = BenchmarkExecutionRecordSchema.parse({
      ...record,
      outcome: {
        status: "measured",
        actualTotalTokens: 1000,
        actualAiCostUsd: 1,
        actualActiveAgentHours: 1,
        actualDurationHours: 1,
        completedScopeFraction: 1,
        source: "agent_telemetry",
      },
    });
    const host = createFakeHost({
      files: frozenFiles(measured),
      commands: [
        { match: (r) => r.includes("ls-files"), result: { exitCode: 0 } },
        { match: (r) => r.includes("status"), result: { exitCode: 0, stdout: "" } },
        { match: (r) => r.includes("log"), result: { exitCode: 0, stdout: "abc1234\n" } },
      ],
    });
    const verification = await verifyFrozenRecord(host, {
      recordPath: RECORD_PATH,
      repoRoot: "/repo",
    });
    expect(verification.usable).toBe(false);
    expect(verification.refusals.join(" ")).toContain("already carries a measured outcome");
  });
});

describe("isolated checkout", () => {
  it("plans every step in a dry run and runs none of them", async () => {
    const host = createFakeHost({});
    const checkout = await prepareIsolatedCheckout(host, {
      source: "/repo",
      destination: "/tmp/bench",
      commitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
      mode: "dry_run",
    });
    expect(host.ranCommands).toEqual([]);
    expect(checkout.prepared).toBe(false);
    expect(checkout.steps.map((s) => s.args.join(" ")).join("|")).toContain("--frozen-lockfile");
    expect(checkout.steps.map((s) => s.args.join(" ")).join("|")).toContain("--detach");
  });

  it("plans the optional warm-up between install and baseline, and a warm-up failure cannot refuse the run", async () => {
    // Dry run: the warm-up step is visible in the plan, after install and
    // before the baseline commit.
    const dryHost = createFakeHost({});
    const planned = await prepareIsolatedCheckout(dryHost, {
      source: "/repo",
      destination: "/tmp/bench",
      commitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
      warmupCommand: { command: "npm", args: ["test"] },
      mode: "dry_run",
    });
    const descriptions = planned.steps.map((step) => step.description);
    const warmupIndex = descriptions.findIndex((text) => text.includes("warm-up"));
    const installIndex = descriptions.findIndex((text) => text.includes("install"));
    const baselineIndex = descriptions.findIndex((text) => text.includes("baseline"));
    expect(warmupIndex).toBeGreaterThan(installIndex);
    expect(warmupIndex).toBeLessThan(baselineIndex);

    // Live: the warm-up FAILS (the cold-start flake it exists to absorb) and
    // the checkout still prepares - conditioning is not acceptance.
    const liveHost = createFakeHost({
      commands: [
        { match: (r) => r.includes("clone"), result: { exitCode: 0 } },
        { match: (r) => r.includes("--detach"), result: { exitCode: 0 } },
        {
          match: (r) => r.includes("rev-parse"),
          result: { exitCode: 0, stdout: "55b3ef16189c0dea0d74208bc4a318fef1f6a841\n" },
        },
        { match: (r) => r.includes("install"), result: { exitCode: 0 } },
        { match: (r) => r.includes("npm test"), result: { exitCode: 1, stdout: "1259 passing\n1 failing" } },
        { match: (r) => r.includes("add -A") || r.includes("add"), result: { exitCode: 0 } },
        { match: (r) => r.includes("commit"), result: { exitCode: 0 } },
      ],
    });
    const live = await prepareIsolatedCheckout(liveHost, {
      source: "/repo",
      destination: "/tmp/bench-live",
      commitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
      warmupCommand: { command: "npm", args: ["test"] },
      mode: "live",
    });
    expect(live.prepared).toBe(true);
    expect(live.refusals).toEqual([]);
    const warmupStep = live.steps.find((step) => step.description.includes("warm-up"));
    expect(warmupStep?.result?.exitCode).toBe(1);
  });

  it("refuses a destination that already exists rather than reusing or deleting it", async () => {
    const host = createFakeHost({ directories: ["/tmp/bench"] });
    const checkout = await prepareIsolatedCheckout(host, {
      source: "/repo",
      destination: "/tmp/bench",
      commitSha: "55b3ef1",
      mode: "live",
    });
    expect(checkout.prepared).toBe(false);
    expect(checkout.refusals.join(" ")).toContain("will not reuse a directory");
    expect(host.ranCommands).toEqual([]);
  });

  it("verifies HEAD rather than assuming the checkout worked", async () => {
    const host = createFakeHost({
      commands: [
        { match: (r) => r.includes("rev-parse"), result: { stdout: "deadbeef\n" } },
        { match: () => true, result: { exitCode: 0 } },
      ],
    });
    const checkout = await prepareIsolatedCheckout(host, {
      source: "/repo",
      destination: "/tmp/bench",
      commitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
      mode: "live",
    });
    expect(checkout.prepared).toBe(false);
    expect(checkout.refusals.join(" ")).toContain("is not the pinned commit");
  });
});

// ===========================================================================
// Agent invocation and output
// ===========================================================================

const agentConfig = {
  agentId: "claude-code",
  agentVersion: "2.1.222",
  modelId: "anthropic/claude-sonnet-5",
  maxConcurrentAgents: 1,
  toolsEnabled: ["read", "edit", "write", "bash", "grep", "glob"],
  promptCachingEnabled: true,
  configDigest: "0123456789abcdef",
};

describe("agent invocation", () => {
  it("passes the recorded model, tools and prompt, and asks for structured output", () => {
    const invocation = buildAgentInvocation({
      agentConfig,
      prompt: "do the thing",
      runId: "bench-run-1",
      cwd: "/tmp/bench",
      maxTurns: 40,
    });
    expect(invocation.refusals).toEqual([]);
    expect(invocation.spec.args).toContain("--model");
    expect(invocation.spec.args).toContain("anthropic/claude-sonnet-5");
    expect(invocation.spec.args).toContain("stream-json");
    expect(invocation.spec.args).toContain("--max-turns");
    expect(invocation.spec.args).toContain("do the thing");
  });

  it("refuses to run when the record says caching is off, because it cannot enforce that", () => {
    const invocation = buildAgentInvocation({
      agentConfig: { ...agentConfig, promptCachingEnabled: false },
      prompt: "do the thing",
      runId: "bench-run-1",
      cwd: "/tmp/bench",
      maxTurns: 40,
    });
    expect(invocation.refusals.join(" ")).toContain("no way to disable prompt caching");
    expect(
      invocation.mappings.find((m) => m.configField === "promptCachingEnabled")?.honouring,
    ).toBe("refused");
  });

  it("marks multi-agent concurrency declared_only rather than claiming it enforced one", () => {
    const invocation = buildAgentInvocation({
      agentConfig: { ...agentConfig, maxConcurrentAgents: 4 },
      prompt: "x",
      runId: "bench-run-1",
      cwd: "/tmp/bench",
      maxTurns: 40,
    });
    expect(
      invocation.mappings.find((m) => m.configField === "maxConcurrentAgents")?.honouring,
    ).toBe("declared_only");
  });

  it("elides the prompt when rendering the command for a human to check", () => {
    const invocation = buildAgentInvocation({
      agentConfig,
      prompt: "a very long task statement that should not be printed in full",
      runId: "bench-run-1",
      cwd: "/tmp/bench",
      maxTurns: 40,
    });
    expect(invocation.rendered).not.toContain("very long task statement");
    expect(invocation.rendered).toContain("<task statement from the frozen record>");
  });

  it("redacts a credential that turns up in an argv", () => {
    expect(
      renderInvocation({ command: "claude", args: ["--key", "sk-ant-abcdefgh12345"] }),
    ).not.toContain("abcdefgh12345");
  });
});

describe("structured output parsing", () => {
  const stream = [
    JSON.stringify({ type: "system", subtype: "init", session_id: "sess-1" }),
    JSON.stringify({
      type: "assistant",
      message: { usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: "tool_use", name: "Read" }] },
    }),
    "not json at all",
    JSON.stringify({
      type: "result",
      subtype: "success",
      is_error: false,
      num_turns: 12,
      total_cost_usd: 1.23,
      duration_ms: 600_000,
      duration_api_ms: 300_000,
      session_id: "sess-1",
      usage: {
        input_tokens: 1_000,
        cache_read_input_tokens: 900_000,
        cache_creation_input_tokens: 50_000,
        output_tokens: 20_000,
      },
    }),
  ].join("\n");

  it("prefers the result event's usage and counts unparsed lines", () => {
    const parsed = parseStreamJson(stream, { exitCode: 0, timedOut: false });
    expect(parsed.sessionId).toBe("sess-1");
    expect(parsed.turnCount).toBe(12);
    expect(parsed.reportedCostUsd).toBe(1.23);
    expect(parsed.usage?.totalTokens).toBe(971_000);
    expect(parsed.unparsedLineCount).toBe(1);
    expect(parsed.exitStatus).toBe("completed");
    expect(parsed.toolCallsByName).toEqual({ Read: 1 });
  });

  it("reports no usage as absent rather than as a row of zeroes", () => {
    const parsed = parseStreamJson(
      JSON.stringify({ type: "result", subtype: "success", session_id: "s" }),
      { exitCode: 0, timedOut: false },
    );
    expect(parsed.usage).toBeNull();
    expect(parsed.warnings.join(" ")).toContain("would read as a session that consumed nothing");
  });

  it("separates a turn-limit stop from an error", () => {
    const parsed = parseStreamJson(
      JSON.stringify({ type: "result", subtype: "error_max_turns", session_id: "s" }),
      { exitCode: 1, timedOut: false },
    );
    expect(parsed.exitStatus).toBe("limit_reached");
  });

  it("falls back to per-message usage and says it may double count", () => {
    const parsed = parseStreamJson(
      [
        JSON.stringify({ type: "assistant", session_id: "s", message: { usage: { input_tokens: 4 } } }),
        JSON.stringify({ type: "assistant", session_id: "s", message: { usage: { input_tokens: 6 } } }),
      ].join("\n"),
      { exitCode: 0, timedOut: false },
    );
    expect(parsed.usage?.totalTokens).toBe(10);
    expect(parsed.warnings.join(" ")).toContain("double count");
  });
});

// ===========================================================================
// Provider usage and contamination
// ===========================================================================

function fetched(rows: Parameters<typeof attributeUsage>[0]["rows"]): AdminUsageFetch {
  return { ok: true, attempted: true, rows, pagesFetched: 1, error: null, requests: [] };
}

const ourRow = {
  apiKeyId: "apikey_bench",
  workspaceId: "wrk_bench",
  model: "anthropic/claude-sonnet-5",
  uncachedInputTokens: 1_000,
  cacheCreationInputTokens: 50_000,
  cacheReadInputTokens: 900_000,
  outputTokens: 20_000,
};

describe("usage attribution", () => {
  it("reads a nested cache_creation split as well as a flat field", () => {
    const nested = readUsageRow({
      cache_creation: { ephemeral_5m_input_tokens: 30, ephemeral_1h_input_tokens: 12 },
      uncached_input_tokens: 1,
      output_tokens: 2,
    });
    expect(nested?.cacheCreationInputTokens).toBe(42);
    const flat = readUsageRow({ cache_creation_input_tokens: 42 });
    expect(flat?.cacheCreationInputTokens).toBe(42);
  });

  it("accepts a window containing only this run's rows", () => {
    const attribution = attributeUsage(fetched([ourRow]), {
      apiKeyId: "apikey_bench",
      workspaceId: "wrk_bench",
    });
    expect(attribution.contamination).toBe("clean");
    expect(attribution.totalTokens).toBe(971_000);
    expect(attribution.rejectionReason).toBeNull();
  });

  it("REJECTS a window that also billed somebody else's work", () => {
    const attribution = attributeUsage(
      fetched([ourRow, { ...ourRow, apiKeyId: "apikey_someone_else", outputTokens: 5 }]),
      { apiKeyId: "apikey_bench" },
    );
    expect(attribution.contamination).toBe("contaminated");
    expect(attribution.rejectionReason).toContain("belong to a different API key");
    expect(attribution.foreignTokens).toBeGreaterThan(0);
  });

  it("refuses a window with no isolating identity rather than assuming it is clean", () => {
    const attribution = attributeUsage(fetched([ourRow]), {});
    expect(attribution.contamination).toBe("unknown");
    expect(attribution.rejectionReason).toContain("neither an API key id nor a workspace id");
  });

  it("treats an empty window as a mis-set window, not a zero-token run", () => {
    const attribution = attributeUsage(fetched([]), { apiKeyId: "apikey_bench" });
    expect(attribution.contamination).toBe("unknown");
    expect(attribution.rejectionReason).toContain("not a zero-token execution");
  });

  it("carries no field for the API key's name", () => {
    const attribution = attributeUsage(fetched([ourRow]), { apiKeyId: "apikey_bench" });
    expect(JSON.stringify(attribution)).not.toContain("api_key_name");
  });
});

// ===========================================================================
// Reconciliation
// ===========================================================================

describe("usage reconciliation", () => {
  it("records both sources and chooses the provider when the window is clean", () => {
    const reconciliation = reconcileUsage({
      agentReportedTotalTokens: 971_000,
      adminApiTotalTokens: 975_000,
      attributionWindowUsable: true,
    });
    expect(reconciliation.agreement).toBe("agree");
    expect(reconciliation.agentReportedTotalTokens).toBe(971_000);
    expect(reconciliation.adminApiTotalTokens).toBe(975_000);
    expect(reconciliation.chosenTotalTokens).toBe(975_000);
    expect(reconciliation.chosenBecause).toBeTruthy();
  });

  it("records a disagreement instead of hiding it behind the chosen figure", () => {
    const reconciliation = reconcileUsage({
      agentReportedTotalTokens: 1_000_000,
      adminApiTotalTokens: 3_000_000,
      attributionWindowUsable: true,
    });
    expect(reconciliation.agreement).toBe("disagree");
    expect(reconciliation.relativeDifference).toBeCloseTo(2 / 3, 4);
    expect(reconciliation.notes?.join(" ")).toContain("none was discarded");
  });

  it("prefers the per-response ledger over both other sources when it is usable", () => {
    const reconciliation = reconcileUsage({
      directMeasuredTotalTokens: 971_000,
      directUsable: true,
      agentReportedTotalTokens: 968_000,
      adminApiTotalTokens: 975_000,
      attributionWindowUsable: true,
    });
    expect(reconciliation.chosenSource).toBe("direct_api_response");
    expect(reconciliation.chosenTotalTokens).toBe(971_000);
    // Nothing was thrown away to get there.
    expect(reconciliation.agentReportedTotalTokens).toBe(968_000);
    expect(reconciliation.adminApiTotalTokens).toBe(975_000);
    expect(reconciliation.agreement).toBe("agree");
  });

  it("reports the WIDEST pairwise gap, so an agreeing pair cannot hide a disagreeing one", () => {
    const reconciliation = reconcileUsage({
      directMeasuredTotalTokens: 1_000_000,
      directUsable: true,
      agentReportedTotalTokens: 1_000_000,
      adminApiTotalTokens: 3_000_000,
      attributionWindowUsable: true,
    });
    expect(reconciliation.relativeDifference).toBeCloseTo(2 / 3, 4);
    expect(reconciliation.agreement).toBe("disagree");
  });

  it("measures from the ledger even when the provider window was refused", () => {
    const reconciliation = reconcileUsage({
      directMeasuredTotalTokens: 971_000,
      directUsable: true,
      agentReportedTotalTokens: 971_000,
      adminApiTotalTokens: 5_000_000,
      attributionWindowUsable: false,
    });
    expect(reconciliation.chosenSource).toBe("direct_api_response");
    expect(reconciliation.adminApiTotalTokens).toBe(5_000_000);
    expect(reconciliation.notes?.join(" ")).toContain("optional cross-check that failed");
  });

  it("falls back rather than using a ledger that refused itself", () => {
    const reconciliation = reconcileUsage({
      directMeasuredTotalTokens: null,
      directUsable: false,
      directRefusal: "2 response(s) reported no usage",
      agentReportedTotalTokens: 971_000,
      adminApiTotalTokens: null,
      attributionWindowUsable: false,
    });
    expect(reconciliation.chosenSource).toBe("agent_telemetry");
    expect(reconciliation.notes?.join(" ")).toContain("reported no usage");
  });

  it("is refused by the contract when it names the ledger without carrying its number", () => {
    expect(() =>
      UsageReconciliationSchema.parse({
        directMeasuredTotalTokens: null,
        agentReportedTotalTokens: 971_000,
        adminApiTotalTokens: null,
        agreement: "single_source",
        relativeDifference: null,
        chosenTotalTokens: 971_000,
        chosenSource: "direct_api_response",
        chosenBecause: "because I said so",
      }),
    ).toThrow(/no directMeasuredTotalTokens/);
  });

  it("reports a single source as single-sourced rather than as agreement", () => {
    const reconciliation = reconcileUsage({
      agentReportedTotalTokens: 971_000,
      adminApiTotalTokens: null,
      attributionWindowUsable: false,
      adminUnavailableReason: "ANTHROPIC_ADMIN_KEY is not set",
    });
    expect(reconciliation.agreement).toBe("single_source");
    expect(reconciliation.chosenSource).toBe("agent_telemetry");
    expect(reconciliation.notes?.join(" ")).toContain("ANTHROPIC_ADMIN_KEY");
  });

  it("does not choose a provider figure whose window was refused", () => {
    const reconciliation = reconcileUsage({
      agentReportedTotalTokens: 971_000,
      adminApiTotalTokens: 5_000_000,
      attributionWindowUsable: false,
    });
    expect(reconciliation.adminApiTotalTokens).toBe(5_000_000);
    expect(reconciliation.chosenTotalTokens).toBe(971_000);
    expect(reconciliation.notes?.join(" ")).toContain("was NOT chosen");
  });

  it("chooses nothing when neither source produced a number", () => {
    const reconciliation = reconcileUsage({
      agentReportedTotalTokens: null,
      adminApiTotalTokens: null,
      attributionWindowUsable: false,
    });
    expect(reconciliation.agreement).toBe("no_source");
    expect(reconciliation.chosenTotalTokens).toBeNull();
  });
});

// ===========================================================================
// Agent-hours
// ===========================================================================

describe("active agent-hours", () => {
  it("sums concurrent sessions rather than spanning them", () => {
    const measurement = measureActiveAgentHours([
      { elapsedHours: 1, apiHours: 0.5 },
      { elapsedHours: 1, apiHours: 0.25 },
    ]);
    expect(measurement.activeAgentHours).toBe(2);
    expect(measurement.apiOnlyHours).toBe(0.75);
    expect(measurement.apiTimeShare).toBeCloseTo(0.375, 6);
    expect(measurement.notes.join(" ")).toContain("summed rather than spanned");
  });

  it("reports API-only hours as unavailable rather than as a partial sum", () => {
    const measurement = measureActiveAgentHours([{ elapsedHours: 1, apiHours: 0.5 }, { elapsedHours: 1 }]);
    expect(measurement.apiOnlyHours).toBeNull();
    expect(measurement.notes.join(" ")).toContain("partial total");
  });

  it("refuses to produce a zero denominator from no sessions", () => {
    const measurement = measureActiveAgentHours([]);
    expect(measurement.basis).toBe("declared");
    expect(measurement.notes.join(" ")).toContain("denominator");
  });

  it("refuses a span that ends before it starts", () => {
    expect(() => hoursBetween("2026-08-04T10:00:00Z", "2026-08-04T09:00:00Z")).toThrow(
      /cannot finish/,
    );
  });
});

// ===========================================================================
// Acceptance
// ===========================================================================

describe("glob matching for the change surface", () => {
  it("matches a nested file under a directory pattern", () => {
    expect(globMatches("packages/integrations/src/repository/extract.test.ts", "packages/integrations/src/repository/**")).toBe(true);
  });

  it("does not let a single star cross a separator", () => {
    expect(globMatches("a/b/c.ts", "a/*.ts")).toBe(false);
    expect(globMatches("a/b.ts", "a/*.ts")).toBe(true);
  });

  it("lets a leading **/ match zero directories", () => {
    expect(globMatches("b.ts", "**/b.ts")).toBe(true);
    expect(globMatches("a/x/b.ts", "**/b.ts")).toBe(true);
  });

  it("treats a regex metacharacter in the pattern literally", () => {
    expect(globMatches("a+b.ts", "a+b.ts")).toBe(true);
    expect(globMatches("aab.ts", "a+b.ts")).toBe(false);
  });

  it("matches everything beneath a pattern that ends in a separator", () => {
    expect(globMatches("lib/deep/nested/file.ts", "lib/")).toBe(true);
  });
});

describe("deterministic acceptance", () => {
  const record = frozenRecordFixture();

  it("registers commands and checks for the one runnable task, and one criterion only a reader can judge", () => {
    const plan = buildAcceptancePlan(record);
    expect(plan.unavailableReason).toBeNull();
    expect(plan.commands).toHaveLength(3);
    expect(plan.checks.map((c) => c.criterionIndex)).toEqual([0, 1, 2, 3]);
    expect(plan.evaluatorOnly.map((e) => e.criterionIndex)).toEqual([4]);
  });

  it("registers no plan for a task whose repository is not checked out, rather than guessing one", () => {
    const other = BenchmarkExecutionRecordSchema.parse({
      ...record,
      preExecution: {
        ...record.preExecution,
        task: { ...record.preExecution.task, id: "express-header-bugfix" },
      },
    });
    const plan = buildAcceptancePlan(other);
    expect(plan.commands).toHaveLength(0);
    expect(plan.unavailableReason).toContain("No acceptance plan is registered");
  });

  it("separates a command exiting zero from the criterion it is supposed to prove", async () => {
    const host = createFakeHost({
      commands: [
        {
          match: (r) => r.includes("@cba/integrations test"),
          result: { exitCode: 0, stdout: "Tests  46 passed (46)" },
        },
        { match: (r) => r.includes("run build"), result: { exitCode: 0 } },
        {
          match: (r) => r.includes("diff --name-only"),
          result: { exitCode: 0, stdout: "packages/integrations/src/repository/extract.test.ts\n" },
        },
      ],
    });
    const run = await runAcceptance(host, {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["packages/integrations/src/repository/extract.test.ts"],
      mode: "live",
    });
    expect(run.acceptance.allPassed).toBe(true);
    expect(run.criteria[0].status).toBe("passed");
    // The suite exited zero with 46 tests; the criterion asks for 50.
    expect(run.criteria[1].status).toBe("failed");
    expect(run.criteria[1].evidence).toContain("46");
  });

  it("passes the count criterion once the count is there", async () => {
    const host = createFakeHost({
      commands: [
        {
          match: (r) => r.includes("@cba/integrations test"),
          result: { exitCode: 0, stdout: "Tests  50 passed (50)" },
        },
        { match: (r) => r.includes("run build"), result: { exitCode: 0 } },
        {
          match: (r) => r.includes("diff --name-only"),
          result: { exitCode: 0, stdout: "packages/integrations/src/repository/extract.test.ts\n" },
        },
      ],
    });
    const run = await runAcceptance(host, {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["packages/integrations/src/repository/extract.test.ts"],
      mode: "live",
    });
    expect(run.criteria[1].status).toBe("passed");
    expect(run.criteria[2].status).toBe("passed");
    expect(run.criteria[4].status).toBe("not_evaluated");
  });

  it("fails the change-surface criterion when a second file was touched", async () => {
    const host = createFakeHost({
      commands: [
        { match: (r) => r.includes("@cba/integrations test"), result: { exitCode: 0, stdout: "Tests  51 passed (51)" } },
        { match: (r) => r.includes("run build"), result: { exitCode: 0 } },
        {
          match: (r) => r.includes("diff --name-only"),
          result: {
            exitCode: 0,
            stdout: "packages/integrations/src/repository/extract.test.ts\npackages/integrations/src/repository/extract.ts\n",
          },
        },
      ],
    });
    const run = await runAcceptance(host, {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: [
        "packages/integrations/src/repository/extract.test.ts",
        "packages/integrations/src/repository/extract.ts",
      ],
      mode: "live",
    });
    expect(run.criteria[2].status).toBe("failed");
  });

  it("runs nothing and scores nothing in a dry run", async () => {
    const host = createFakeHost({});
    const run = await runAcceptance(host, {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: [],
      mode: "dry_run",
    });
    expect(host.ranCommands).toEqual([]);
    expect(run.criteria.every((c) => c.status === "not_evaluated")).toBe(true);
    expect(run.notes.join(" ")).toContain("NOT executed");
  });

  it("reads a test count out of more than one reporter spelling", () => {
    expect(parseTestCount("Tests  51 passed (51)")).toBe(51);
    expect(parseTestCount("Tests: 12 passed, 12 total")).toBe(12);
    expect(parseTestCount("nothing here")).toBeNull();
    // Mocha spec reporter, as express prints it (with its ANSI coloring).
    expect(parseTestCount("  1224 passing (12s)\n  2 pending")).toBe(1224);
    expect(parseTestCount("[92m [0m[32m 1224 passing[0m[90m (11s)[0m")).toBe(1224);
  });

  it("counts passing assert lines in a raw TAP stream, and only in one", () => {
    // node-tap into a pipe: raw TAP, no summary line — the semver toolchain.
    // Shape captured from the real scoped run at the pin (subset.js).
    const tap = [
      "TAP version 13",
      "# Subtest: test/ranges/subset.js",
      "    # Subtest: subset",
      "        ok 1 - [ '1.2.3', '1.2.3', true ]",
      "        ok 2 - [ '^1.2.3', '1.2.3', false ]",
      "        not ok 3 - [ '1.2.3', '^1.2.3', true ]",
      "        ok 4 - reverse",
      "        1..4",
      "    ok 1 - subset # time=12.3ms",
      "    1..1",
      "ok 1 - test/ranges/subset.js # time=197.369ms",
      "1..1",
    ].join("\n");
    // 5 passing ok-lines (3 asserts + 2 rollups); "not ok" is never counted.
    expect(parseTestCount(tap)).toBe(5);
    // Without the TAP declaration the same lines count for nothing: a mocha
    // or vitest run can never be double-counted by the TAP branch.
    expect(parseTestCount(tap.split("\n").slice(1).join("\n"))).toBeNull();
    // The max-across-patterns contract holds when a TAP stream also carries
    // another reporter's summary (a runner echoing a nested mocha suite).
    expect(parseTestCount("TAP version 13\nok 1 - a\n  90 passing (2s)")).toBe(90);
  });
});

describe("deterministic acceptance for the experiment 2 feature task", () => {
  const record = frozenRecordFixture("cba-changesurface-match-feature");

  const bothPaths =
    "packages/integrations/src/repository/extract.test.ts\npackages/integrations/src/repository/extract.ts\n";
  const goodDiff = [
    "+export function matchesChangeSurface(path: string, query: ChangeSurfaceQuery): boolean {",
    "+export function filterByChangeSurface(paths: readonly string[], query: ChangeSurfaceQuery): string[] {",
  ].join("\n");

  function hostWith(overrides: { diff?: string; paths?: string; tests?: string }) {
    return createFakeHost({
      commands: [
        {
          match: (r) => r.includes("@cba/integrations test"),
          result: { exitCode: 0, stdout: overrides.tests ?? "Tests  52 passed (52)" },
        },
        { match: (r) => r.includes("run build"), result: { exitCode: 0 } },
        {
          match: (r) => r.includes("diff --name-only"),
          result: { exitCode: 0, stdout: overrides.paths ?? bothPaths },
        },
        {
          // The export-check command: `git diff <sha> -- <file>`, the only
          // diff invocation carrying a path separator after `--`.
          match: (r) => r.includes("diff") && r.includes("-- packages/"),
          result: { exitCode: 0, stdout: overrides.diff ?? goodDiff },
        },
      ],
    });
  }

  it("registers four commands, five checks, and one evaluator-only criterion", () => {
    const plan = buildAcceptancePlan(record);
    expect(plan.unavailableReason).toBeNull();
    expect(plan.commands).toHaveLength(4);
    expect(plan.checks.map((c) => c.criterionIndex)).toEqual([0, 1, 2, 3, 4]);
    expect(plan.evaluatorOnly.map((e) => e.criterionIndex)).toEqual([5]);
  });

  it("passes all five deterministic criteria on a conforming run", async () => {
    const run = await runAcceptance(hostWith({}), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: bothPaths.trim().split("\n"),
      mode: "live",
    });
    expect(run.criteria.slice(0, 5).map((c) => c.status)).toEqual([
      "passed",
      "passed",
      "passed",
      "passed",
      "passed",
    ]);
    expect(run.criteria[5].status).toBe("not_evaluated");
  });

  it("fails the export criterion when a declaration is missing from the added lines", async () => {
    const oneOnly =
      "+export function matchesChangeSurface(path: string, query: ChangeSurfaceQuery): boolean {";
    const run = await runAcceptance(hostWith({ diff: oneOnly }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: bothPaths.trim().split("\n"),
      mode: "live",
    });
    expect(run.criteria[4].status).toBe("failed");
    expect(run.criteria[4].evidence).toContain("filterByChangeSurface");
  });

  it("does not accept an export that only appears on a removed or context line", async () => {
    const notAdded =
      " export function matchesChangeSurface(path: string): boolean {\n-export function filterByChangeSurface(paths: readonly string[]): string[] {";
    const run = await runAcceptance(hostWith({ diff: notAdded }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: bothPaths.trim().split("\n"),
      mode: "live",
    });
    expect(run.criteria[4].status).toBe("failed");
  });

  it("requires both files changed, in either order, and nothing else", async () => {
    const reversed =
      "packages/integrations/src/repository/extract.ts\npackages/integrations/src/repository/extract.test.ts\n";
    const okRun = await runAcceptance(hostWith({ paths: reversed }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: reversed.trim().split("\n"),
      mode: "live",
    });
    expect(okRun.criteria[2].status).toBe("passed");

    const testOnly = "packages/integrations/src/repository/extract.test.ts\n";
    const badRun = await runAcceptance(hostWith({ paths: testOnly }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: testOnly.trim().split("\n"),
      mode: "live",
    });
    expect(badRun.criteria[2].status).toBe("failed");
  });

  it("holds the count criterion at 52, up from the pinned 46", async () => {
    const run = await runAcceptance(hostWith({ tests: "Tests  51 passed (51)" }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: bothPaths.trim().split("\n"),
      mode: "live",
    });
    expect(run.criteria[1].status).toBe("failed");
    expect(run.criteria[1].evidence).toContain("51");
  });
});

describe("deterministic acceptance for the experiment 4 express task", () => {
  const EXPRESS_PIN = "a3714473feb3d2908add734d340e7755fd85e0a3";
  const record = frozenRecordFixture("express-utils-test-expansion", EXPRESS_PIN);

  function hostWith(overrides: { tests?: string; paths?: string; lintExit?: number }) {
    return createFakeHost({
      commands: [
        {
          match: (r) => r.includes("npm test"),
          result: { exitCode: 0, stdout: overrides.tests ?? "  1264 passing (5s)" },
        },
        {
          match: (r) => r.includes("npm run lint"),
          result: { exitCode: overrides.lintExit ?? 0 },
        },
        {
          match: (r) => r.includes("diff --name-only"),
          result: { exitCode: 0, stdout: overrides.paths ?? "test/utils.js\n" },
        },
      ],
    });
  }

  it("registers npm commands, four checks, and one evaluator-only criterion", () => {
    const plan = buildAcceptancePlan(record);
    expect(plan.unavailableReason).toBeNull();
    expect(plan.commands).toHaveLength(3);
    expect(plan.commands[0].command).toBe("npm");
    expect(plan.checks.map((c) => c.criterionIndex)).toEqual([0, 1, 2, 3]);
    expect(plan.evaluatorOnly.map((e) => e.criterionIndex)).toEqual([4]);
  });

  it("passes all four deterministic criteria on a conforming run, reading mocha's count", async () => {
    const run = await runAcceptance(hostWith({}), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["test/utils.js"],
      mode: "live",
    });
    expect(run.criteria.slice(0, 4).map((c) => c.status)).toEqual([
      "passed",
      "passed",
      "passed",
      "passed",
    ]);
    expect(run.criteria[4].status).toBe("not_evaluated");
  });

  it("holds the count at 1264 and the surface at exactly test/utils.js", async () => {
    const short = await runAcceptance(hostWith({ tests: "  1263 passing (5s)" }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["test/utils.js"],
      mode: "live",
    });
    expect(short.criteria[1].status).toBe("failed");
    expect(short.criteria[1].evidence).toContain("1263");

    const widened = await runAcceptance(hostWith({ paths: "test/utils.js\nlib/utils.js\n" }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["test/utils.js", "lib/utils.js"],
      mode: "live",
    });
    expect(widened.criteria[2].status).toBe("failed");
  });
});

describe("deterministic acceptance for the semver run-1 task", () => {
  const SEMVER_PIN = "6e05b7637396ac66522cff8731f07cfe0ef49a29";
  const record = frozenRecordFixture("semver-subset-test-expansion", SEMVER_PIN);

  const COVERAGE_ROW = " subset.js | 100 | 100 | 100 | 100 | ";
  /** A raw TAP stream with `okLines` passing asserts, as tap emits into a pipe. */
  function tapStream(okLines: number, withCoverage = true): string {
    const lines = [
      "TAP version 13",
      "# Subtest: test/ranges/subset.js",
      ...Array.from({ length: okLines - 1 }, (_, i) => `        ok ${i + 1} - case ${i + 1}`),
      "ok 1 - test/ranges/subset.js # time=197.369ms",
      "1..1",
    ];
    if (withCoverage) lines.push(COVERAGE_ROW);
    return lines.join("\n");
  }

  function hostWith(overrides: {
    scoped?: string;
    fullExit?: number;
    full?: string;
    paths?: string;
  }) {
    return createFakeHost({
      commands: [
        {
          match: (r) => r.includes("tap") && r.includes("subset.js"),
          result: { exitCode: 0, stdout: overrides.scoped ?? tapStream(107) },
        },
        {
          match: (r) => r.includes("-j1"),
          result: { exitCode: overrides.fullExit ?? 0, stdout: overrides.full ?? tapStream(10_480) },
        },
        {
          match: (r) => r.includes("diff --name-only"),
          result: { exitCode: 0, stdout: overrides.paths ?? "test/ranges/subset.js\n" },
        },
      ],
    });
  }

  it("registers npx tap commands, five checks, and one evaluator-only criterion", () => {
    const plan = buildAcceptancePlan(record);
    expect(plan.unavailableReason).toBeNull();
    expect(plan.commands).toHaveLength(3);
    expect(plan.commands[0].command).toBe("npx");
    expect(plan.commands[1].args).toContain("-j1");
    expect(plan.checks.map((c) => c.criterionIndex)).toEqual([0, 1, 2, 3, 4]);
    expect(plan.evaluatorOnly.map((e) => e.criterionIndex)).toEqual([5]);
  });

  it("passes all five deterministic criteria on a conforming run, counting TAP asserts", async () => {
    const run = await runAcceptance(hostWith({}), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["test/ranges/subset.js"],
      mode: "live",
    });
    expect(run.criteria.slice(0, 5).map((c) => c.status)).toEqual([
      "passed",
      "passed",
      "passed",
      "passed",
      "passed",
    ]);
    expect(run.criteria[5].status).toBe("not_evaluated");
  });

  it("holds the scoped floor at 107: the pin's own 95 asserts fail the expansion criterion", async () => {
    const run = await runAcceptance(hostWith({ scoped: tapStream(95) }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["test/ranges/subset.js"],
      mode: "live",
    });
    expect(run.criteria[0].status).toBe("passed");
    expect(run.criteria[1].status).toBe("failed");
    expect(run.criteria[1].evidence).toContain("95");
  });

  it("fails the coverage criterion when the 100% subset.js row is absent", async () => {
    const run = await runAcceptance(hostWith({ scoped: tapStream(107, false) }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["test/ranges/subset.js"],
      mode: "live",
    });
    expect(run.criteria[1].status).toBe("passed");
    expect(run.criteria[2].status).toBe("failed");
  });

  it("fails the full-suite criterion on a nonzero exit or a shrunken count, and the surface on extra paths", async () => {
    const broken = await runAcceptance(hostWith({ fullExit: 1 }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["test/ranges/subset.js"],
      mode: "live",
    });
    expect(broken.criteria[4].status).toBe("failed");

    const shrunk = await runAcceptance(hostWith({ full: tapStream(10_000) }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: ["test/ranges/subset.js"],
      mode: "live",
    });
    expect(shrunk.criteria[4].status).toBe("failed");

    const widened = await runAcceptance(
      hostWith({ paths: "test/ranges/subset.js\nranges/subset.js\n" }),
      {
        record,
        checkoutPath: "/tmp/bench",
        changedFiles: ["test/ranges/subset.js", "ranges/subset.js"],
        mode: "live",
      },
    );
    expect(widened.criteria[3].status).toBe("failed");
  });
});

describe("deterministic acceptance for the experiment 3 size-axis task", () => {
  const record = frozenRecordFixture("cba-ignorerules-match-feature");

  const bothPaths =
    "packages/integrations/src/repository/extract.test.ts\npackages/integrations/src/repository/extract.ts\n";
  const goodDiff = [
    "+export function parseIgnoreRules(content: string): IgnoreRule[] {",
    "+export function isPathIgnored(path: string, rules: IgnoreRule[]): boolean {",
  ].join("\n");

  function hostWith(overrides: { diff?: string; tests?: string }) {
    return createFakeHost({
      commands: [
        {
          match: (r) => r.includes("@cba/integrations test"),
          result: { exitCode: 0, stdout: overrides.tests ?? "Tests  60 passed (60)" },
        },
        { match: (r) => r.includes("run build"), result: { exitCode: 0 } },
        {
          match: (r) => r.includes("diff --name-only"),
          result: { exitCode: 0, stdout: bothPaths },
        },
        {
          match: (r) => r.includes("diff") && r.includes("-- packages/"),
          result: { exitCode: 0, stdout: overrides.diff ?? goodDiff },
        },
      ],
    });
  }

  it("uses the shared feature-plan shape with its own threshold and export names", () => {
    const plan = buildAcceptancePlan(record);
    expect(plan.unavailableReason).toBeNull();
    expect(plan.commands).toHaveLength(4);
    expect(plan.checks.map((c) => c.criterionIndex)).toEqual([0, 1, 2, 3, 4]);
    expect(plan.evaluatorOnly.map((e) => e.criterionIndex)).toEqual([5]);
  });

  it("passes all five deterministic criteria on a conforming run", async () => {
    const run = await runAcceptance(hostWith({}), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: bothPaths.trim().split("\n"),
      mode: "live",
    });
    expect(run.criteria.slice(0, 5).map((c) => c.status)).toEqual([
      "passed",
      "passed",
      "passed",
      "passed",
      "passed",
    ]);
  });

  it("holds the count criterion at 60 and demands THIS task's export names", async () => {
    const shortRun = await runAcceptance(hostWith({ tests: "Tests  59 passed (59)" }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: bothPaths.trim().split("\n"),
      mode: "live",
    });
    expect(shortRun.criteria[1].status).toBe("failed");
    expect(shortRun.criteria[1].evidence).toContain("at least 60");

    // The sibling task's exports must NOT satisfy this task's check.
    const wrongExports = [
      "+export function matchesChangeSurface(path: string, query: ChangeSurfaceQuery): boolean {",
      "+export function filterByChangeSurface(paths: readonly string[], query: ChangeSurfaceQuery): string[] {",
    ].join("\n");
    const wrongRun = await runAcceptance(hostWith({ diff: wrongExports }), {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: bothPaths.trim().split("\n"),
      mode: "live",
    });
    expect(wrongRun.criteria[4].status).toBe("failed");
    expect(wrongRun.criteria[4].evidence).toContain("parseIgnoreRules");
  });
});

// ===========================================================================
// The independent evaluator
// ===========================================================================

describe("independent evaluation", () => {
  const record = frozenRecordFixture();
  const briefing = {
    taskTitle: record.preExecution.task.title,
    taskStatement: record.preExecution.task.statement,
    acceptanceCriteria: [...record.preExecution.task.acceptanceCriteria],
    startingCommitSha: "55b3ef1",
    diff: "--- a\n+++ b\n",
    changedFiles: ["packages/integrations/src/repository/extract.test.ts"],
    acceptanceCommands: ["pnpm --filter @cba/integrations test"],
    checkoutPath: "/tmp/bench",
  };

  it("tells the evaluator the implementer's account is unavailable to it", () => {
    const prompt = buildEvaluatorPrompt(briefing);
    expect(prompt).toContain("deliberately unavailable to you");
    expect(prompt).toContain("Judge the artifact, not the story");
  });

  it("gives the evaluator read tools and only the acceptance commands as bash", () => {
    const spec = buildEvaluatorInvocation({
      briefing,
      modelId: "anthropic/claude-sonnet-5",
      runId: "bench-run-1",
      allowedTestCommands: ["pnpm --filter @cba/integrations test"],
    });
    const tools = spec.args[spec.args.indexOf("--allowedTools") + 1];
    expect(tools).toContain("Read");
    expect(tools).toContain("Bash(pnpm --filter @cba/integrations test)");
    expect(tools).not.toMatch(/(^|,)Bash(,|$)/);
    expect(tools).not.toContain("Edit");
    expect(tools).not.toContain("Write");
  });

  it("PINS the no-subagents flag: the CLI auto-permits Agent/Task even when not allowlisted", () => {
    // E's sub-c1 ruling (option c): sub-c1's evaluator spawned two Agent
    // sidechains despite an allowlist that never granted them, inflating its
    // cost $0.85 -> $1.50 and breaking verifier-constancy with the
    // zero-subagent baselines. The explicit denial is what keeps the judge
    // the same shape on every run — and the no-resume guarantee must survive
    // the extra flag.
    const spec = buildEvaluatorInvocation({
      briefing,
      modelId: "anthropic/claude-sonnet-5",
      runId: "bench-run-1",
      allowedTestCommands: ["pnpm --filter @cba/integrations test"],
    });
    const at = spec.args.indexOf("--disallowedTools");
    expect(at).toBeGreaterThan(-1);
    expect(spec.args[at + 1]).toBe("Agent,Task");
    expect(() => assertNoSessionReuse(spec)).not.toThrow();
  });

  it("refuses an evaluator invocation that would attach to an existing conversation", () => {
    expect(() =>
      assertNoSessionReuse({ command: "claude", args: ["-p", "x", "--resume", "sess-1"] }),
    ).toThrow(/not independent/);
  });

  it("persists the evaluator's streams and names the terminal status when it dies at its ceiling", async () => {
    // The r2-valid incident (2026-08-14): the evaluator exited 1 at its
    // 30-turn ceiling and the only kept evidence was a stderr slice full of
    // benign CLI warnings. The streams must be persisted on EVERY exit, and
    // the failure reason must carry the stream's own terminal status.
    const stdout = [
      JSON.stringify({ type: "system", subtype: "init", session_id: "eval-sess-9" }),
      JSON.stringify({ type: "result", subtype: "error_max_turns", is_error: true, num_turns: 30 }),
    ].join("\n");
    const host = createFakeHost({
      commands: [
        {
          match: (r) => r.includes("claude"),
          result: { exitCode: 1, stdout, stderr: "benign warning noise" },
        },
      ],
    });
    const attempt = await runIndependentEvaluation(host, {
      mode: "live",
      briefing,
      modelId: "anthropic/claude-sonnet-5",
      runId: "bench-run-9",
      allowedTestCommands: ["npm test"],
      evaluatedAt: "2026-08-14T00:00:00Z",
      criteriaText: ["one criterion"],
      transcriptDir: "/tmp/eval-transcripts",
    });
    expect(attempt.evaluation).toBeNull();
    expect(attempt.unavailableReason).toContain("limit_reached");
    const stdoutPath = [...host.writtenFiles.keys()].find((k) =>
      k.includes("bench-run-9-evaluator-stdout"),
    );
    const stderrPath = [...host.writtenFiles.keys()].find((k) =>
      k.includes("bench-run-9-evaluator-stderr"),
    );
    expect(stdoutPath).toBeDefined();
    expect(stderrPath).toBeDefined();
    expect(host.writtenFiles.get(stdoutPath!)).toContain("error_max_turns");
    expect(host.writtenFiles.get(stderrPath!)).toContain("benign warning noise");
    expect(attempt.notes.join(" ")).toContain("evaluator streams persisted");
  });

  it("extracts the last fenced json block", () => {
    expect(extractJsonBlock('prose\n```json\n{"a":1}\n```\nmore\n```json\n{"a":2}\n```')).toBe(
      '{"a":2}',
    );
  });

  const verdictInputs = {
    sessionId: "eval-sess-1",
    evaluatorModelId: "anthropic/claude-sonnet-5",
    evaluatedAt: "2026-08-04T10:00:00Z",
    criteriaCount: 5,
    criteriaText: record.preExecution.task.acceptanceCriteria,
    inputsProvided: ["task_statement", "final_diff"] as const,
  };

  it("produces no evaluation when the reply carries no verdict", () => {
    const attempt = parseEvaluatorVerdict({
      ...verdictInputs,
      inputsProvided: [...verdictInputs.inputsProvided],
      replyText: "I think it looks fine overall.",
    });
    expect(attempt.evaluation).toBeNull();
    expect(attempt.unavailableReason).toContain("no JSON verdict");
  });

  it("refuses to record independence it cannot demonstrate", () => {
    const attempt = parseEvaluatorVerdict({
      ...verdictInputs,
      inputsProvided: [...verdictInputs.inputsProvided],
      sessionId: null,
      replyText: '```json\n{"taskCompleted":true,"criteria":[],"findings":["x"]}\n```',
    });
    expect(attempt.evaluation).toBeNull();
    expect(attempt.unavailableReason).toContain("separate session");
  });

  it("sets the structural fields itself and ignores what the model claims about them", () => {
    const attempt = parseEvaluatorVerdict({
      ...verdictInputs,
      inputsProvided: [...verdictInputs.inputsProvided],
      replyText: JSON.stringify({
        taskCompleted: true,
        completedScopeFraction: 1,
        reusedImplementationSession: true,
        sawImplementerSelfAssessment: true,
        criteria: [0, 1, 2, 3, 4].map((index) => ({ index, status: "passed", evidence: "checked" })),
        unrelatedFileChanges: [],
        findings: ["the diff adds four cases"],
      }),
    });
    expect(attempt.evaluation?.reusedImplementationSession).toBe(false);
    expect(attempt.evaluation?.sawImplementerSelfAssessment).toBe(false);
    expect(attempt.evaluation?.taskCompleted).toBe(true);
  });

  it("records unscored criteria rather than reporting a verdict over criteria nobody looked at", () => {
    const attempt = parseEvaluatorVerdict({
      ...verdictInputs,
      inputsProvided: [...verdictInputs.inputsProvided],
      replyText: JSON.stringify({
        taskCompleted: true,
        criteria: [{ index: 0, status: "passed", evidence: "tests exit zero" }],
        findings: ["only one criterion was checked"],
      }),
    });
    expect(attempt.evaluation?.criteria).toHaveLength(5);
    expect(attempt.evaluation?.criteria.filter((c) => c.status === "not_evaluated")).toHaveLength(4);
    expect(attempt.notes.join(" ")).toContain("not scored");
  });

  it("takes the criteria as authoritative over a contradicting verdict", () => {
    const attempt = parseEvaluatorVerdict({
      ...verdictInputs,
      inputsProvided: [...verdictInputs.inputsProvided],
      replyText: JSON.stringify({
        taskCompleted: true,
        criteria: [
          { index: 0, status: "passed", evidence: "ok" },
          { index: 1, status: "failed", evidence: "only 46 tests" },
        ],
        findings: ["the count did not move"],
      }),
    });
    expect(attempt.evaluation?.taskCompleted).toBe(false);
    expect(attempt.notes.join(" ")).toContain("criteria were taken as authoritative");
  });
});

// ===========================================================================
// Merging the two verdicts
// ===========================================================================

describe("merging deterministic and independent verdicts", () => {
  it("takes the command and records the disagreement rather than resolving it silently", () => {
    const merged = mergeCriteria(
      [
        { index: 0, criterion: "a", status: "failed", evidence: "exit 1" },
        { index: 1, criterion: "b", status: "not_evaluated", evidence: "no command" },
      ],
      {
        evaluatorId: "e",
        evaluatorSessionId: "s",
        evaluatorModelId: "m",
        evaluatedAt: "t",
        reusedImplementationSession: false,
        sawImplementerSelfAssessment: false,
        toolPolicy: "read_only_plus_tests",
        taskCompleted: false,
        criteria: [
          { index: 0, criterion: "a", status: "passed", evidence: "looks right to me" },
          { index: 1, criterion: "b", status: "passed", evidence: "the diff shows it" },
        ],
        completedScopeFraction: 1,
        unrelatedFileChanges: [],
        findings: ["x"],
        inputsProvided: ["final_diff"],
      },
    );
    expect(merged[0].status).toBe("failed");
    expect(merged[0].decidedBy).toBe("deterministic_command");
    expect(merged[0].disagreement).toContain("The command was taken");
    expect(merged[1].status).toBe("passed");
    expect(merged[1].decidedBy).toBe("independent_evaluator");
  });
});

// ===========================================================================
// The attribution window
// ===========================================================================

describe("usage window", () => {
  it("aligns to the minute without padding", () => {
    const window = usageWindowFor("2026-08-04T09:00:31.500Z", "2026-08-04T09:24:12.000Z");
    expect(window.from).toBe("2026-08-04T09:00:00.000Z");
    expect(window.to).toBe("2026-08-04T09:25:00.000Z");
  });
});

// ===========================================================================
// The pipeline
// ===========================================================================

describe("the pipeline, dry run", () => {
  it("walks every step, spawns no agent, and writes an unavailable record", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true }),
    });
    const result = await runBenchmarkPipeline(host, {
      mode: "dry_run",
      recordPath: RECORD_PATH,
      repoRoot: "/repo",
      checkoutSource: "/repo",
      checkoutDestination: "/tmp/bench",
      limits: {},
    });

    expect(result.abortedBecause).toBeNull();
    expect(result.record?.outcome.status).toBe("unavailable");
    expect(result.record?.execution?.mode).toBe("dry_run");
    // Three git checks on the frozen record, and nothing else.
    expect(host.ranCommands.filter((c) => c.startsWith("claude"))).toEqual([]);
    expect(host.requestedUrls).toEqual([]);
    expect(result.blockers.join(" ")).toContain("dry run");
    expect(result.log.join("\n")).toContain("<task statement from the frozen record>");
  });

  it("produces a record the contract refuses to call measured", () => {
    const record = frozenRecordFixture();
    expect(() =>
      BenchmarkExecutionRecordSchema.parse({
        ...record,
        execution: {
          runnerId: "r",
          runnerVersion: "1",
          mode: "dry_run",
          startingCommitSha: "55b3ef1",
        },
        outcome: {
          status: "measured",
          actualTotalTokens: 1,
          actualAiCostUsd: 1,
          actualActiveAgentHours: 1,
          actualDurationHours: 1,
          completedScopeFraction: 1,
          source: "agent_telemetry",
        },
      }),
    ).toThrow(/dry run/);
  });
});

describe("the pipeline, live", () => {
  const liveEnv = {
    RUN_PAID_BENCHMARKS: "true",
    ANTHROPIC_API_KEY: "sk-ant-not-a-real-key",
    ANTHROPIC_ADMIN_KEY: "sk-ant-admin-not-a-real-key",
    ANTHROPIC_BENCHMARK_API_KEY_ID: "apikey_bench",
    ANTHROPIC_BENCHMARK_WORKSPACE_ID: "wrk_bench",
  };

  const liveOptions = {
    mode: "live" as const,
    recordPath: RECORD_PATH,
    repoRoot: "/repo",
    checkoutSource: "/repo",
    checkoutDestination: "/tmp/bench",
    limits: { implementationUsd: 10, evaluatorUsd: 6, combinedUsd: 20, maxLiveRuns: 1 },
    declaredBillingMode: "api_credits" as const,
  };

  it("produces a measured record when every gate is satisfied", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
      requests: [{ match: (url) => url.includes("usage_report"), response: { status: 200, body: usageBody() } }],
      clock: [
        "2026-08-04T09:00:00.000Z",
        "2026-08-04T09:24:00.000Z",
        "2026-08-04T09:30:00.000Z",
        "2026-08-04T09:31:00.000Z",
      ],
    });
    const result = await runBenchmarkPipeline(host, {
      ...liveOptions,
      confirmation: record.runId,
    });

    expect(result.abortedBecause).toBeNull();
    expect(result.blockers).toEqual([]);
    expect(result.record?.outcome.status).toBe("measured");
    expect(result.record?.evidenceTier).toBe("local_same_agent");
    const outcome = result.record?.outcome as { actualTotalTokens: number; source: string };
    expect(outcome.actualTotalTokens).toBe(IMPL_TOTAL_TOKENS);
    // The harness's own count, not the admin usage report — even though the
    // admin report was available, agreed, and is on the record beside it.
    expect(outcome.source).toBe("direct_api_response");
    expect(result.record?.execution?.reconciliation?.adminApiTotalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(result.record?.execution?.evaluation?.reusedImplementationSession).toBe(false);
    expect(result.record?.execution?.attributionWindow?.contamination).toBe("clean");
  });

  it("accounts for every controlled call, including the evaluator's, and separates them", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
      requests: [{ match: (url) => url.includes("usage_report"), response: { status: 200, body: usageBody() } }],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    const ledger = result.record?.execution?.directUsage;
    expect(ledger?.completeness).toBe("complete");
    expect(ledger?.contamination).toBe("clean");
    expect(ledger?.refusals).toEqual([]);

    // Four responses: three from the implementer, one from the evaluator.
    expect(ledger?.requests).toHaveLength(4);
    expect(ledger?.requests.every((row) => row.runId === record.runId)).toBe(true);
    expect(ledger?.sessions.map((s) => s.role).sort()).toEqual(["evaluator", "implementer"]);

    // The task's tokens are the implementer's alone; the harness spent more.
    expect(ledger?.totals.totalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(ledger?.harnessTotals.totalTokens).toBe(IMPL_TOTAL_TOKENS + EVAL_TOTAL_TOKENS);
    const outcome = result.record?.outcome as { actualTotalTokens: number };
    expect(outcome.actualTotalTokens).toBe(IMPL_TOTAL_TOKENS);

    // And the rows really do sum to what the totals claim.
    const summed = (ledger?.requests ?? []).reduce((a, row) => a + row.totalTokens, 0);
    expect(summed).toBe(ledger?.harnessTotals.totalTokens);
  });

  it("stamps the run id into the environment of every session it starts", async () => {
    const record = frozenRecordFixture();
    const specs: Array<Record<string, string> | undefined> = [];
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
      requests: [{ match: (url) => url.includes("usage_report"), response: { status: 200, body: usageBody() } }],
    });
    const wrapped = {
      ...host,
      run: async (spec: Parameters<typeof host.run>[0]) => {
        if (spec.command === "claude") specs.push(spec.env);
        return host.run(spec);
      },
    };
    await runBenchmarkPipeline(wrapped, { ...liveOptions, confirmation: record.runId });

    expect(specs).toHaveLength(2);
    for (const env of specs) {
      expect(env?.[BENCHMARK_RUN_ID_ENV_VAR]).toBe(record.runId);
    }
    expect(specs.map((env) => env?.[BENCHMARK_ROLE_ENV_VAR]).sort()).toEqual([
      "evaluator",
      "implementer",
    ]);
  });

  it("MEASURES A RUN WITH NO ADMIN CREDENTIALS AT ALL, and calls no provider", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      // Only the key that decides which budget pays. No admin key, no key id,
      // no workspace id — the state of an Individual Console account, which
      // cannot create any of them.
      env: { RUN_PAID_BENCHMARKS: "true", ANTHROPIC_API_KEY: "sk-ant-not-a-real-key" },
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
      // No scripted responses: any HTTP request at all would throw.
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(host.requestedUrls).toEqual([]);
    expect(result.blockers).toEqual([]);
    expect(result.record?.outcome.status).toBe("measured");
    const outcome = result.record?.outcome as { actualTotalTokens: number; source: string };
    expect(outcome.source).toBe("direct_api_response");
    expect(outcome.actualTotalTokens).toBe(IMPL_TOTAL_TOKENS);

    // A window is not invented for a query that never ran.
    expect(result.record?.execution?.attributionWindow).toBeUndefined();
    expect(result.record?.execution?.reconciliation?.adminApiTotalTokens).toBeNull();
    expect(result.record?.execution?.reconciliation?.agreement).toBe("agree");
    // The gap is NAMED rather than hidden.
    expect(result.record?.execution?.missingCapabilities?.join(" ")).toContain(
      "ANTHROPIC_ADMIN_KEY is not set",
    );
  });

  it("refuses a run whose stream hides calls from the ledger", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        // The roll-up knows about 400k tokens the per-response events never
        // showed: model calls made outside what the harness could observe.
        agentStream: { hiddenCallTokens: 400_000 },
      }),
      requests: [{ match: (url) => url.includes("usage_report"), response: { status: 200, body: usageBody() } }],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.record?.outcome.status).toBe("unavailable");
    const outcome = result.record?.outcome as { blockedOn: string[] };
    expect(outcome.blockedOn.join(" ")).toContain("do not equal the runtime's final roll-up");
    expect(result.record?.execution?.directUsage?.completeness).toBe("incomplete");
  });

  it("refuses a run carrying a response it cannot associate with the run", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        agentStream: { foreignSessionOnOneResponse: true },
      }),
      requests: [{ match: (url) => url.includes("usage_report"), response: { status: 200, body: usageBody() } }],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.record?.outcome.status).toBe("unavailable");
    expect(result.record?.execution?.directUsage?.contamination).toBe("contaminated");
    const outcome = result.record?.outcome as { blockedOn: string[] };
    expect(outcome.blockedOn.join(" ")).toContain("session id other than");
  });

  it("passes the admin key in a header and stores it nowhere", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
      requests: [{ match: (url) => url.includes("usage_report"), response: { status: 200, body: usageBody() } }],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(host.sentHeaderValues).toContain("sk-ant-admin-not-a-real-key");
    const serialized = JSON.stringify(result.record);
    expect(serialized).not.toContain("sk-ant-admin-not-a-real-key");
    expect(serialized).not.toContain("sk-ant-not-a-real-key");
    expect(result.log.join("\n")).not.toContain("sk-ant-admin-not-a-real-key");
  });

  it("records a contaminated billing window, refuses to measure FROM it, and measures anyway", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
      requests: [
        {
          match: (url) => url.includes("usage_report"),
          response: { status: 200, body: usageBody({ contaminate: true }) },
        },
      ],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    // The window's verdict is unchanged and still on the record.
    expect(result.record?.execution?.attributionWindow?.contamination).toBe("contaminated");
    expect(result.record?.execution?.attributionWindow?.rejectionReason).toContain(
      "belong to a different API key",
    );
    // What changed is what follows from it. Somebody else's usage inside our
    // time window says nothing about the calls WE made, and those we counted
    // one by one — so the run is measured, and not from the window.
    expect(result.record?.outcome.status).toBe("measured");
    const outcome = result.record?.outcome as { source: string; actualTotalTokens: number };
    expect(outcome.source).toBe("direct_api_response");
    expect(outcome.actualTotalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(result.record?.execution?.reconciliation?.chosenSource).toBe("direct_api_response");
  });

  it("still refuses when the window is the only source there is", async () => {
    // A ledger that refused itself AND a contaminated window: nothing left.
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        agentStream: { dropUsageFromOneResponse: true },
      }),
      requests: [
        {
          match: (url) => url.includes("usage_report"),
          response: { status: 200, body: usageBody({ contaminate: true }) },
        },
      ],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.record?.outcome.status).toBe("unavailable");
    const blocked = (result.record?.outcome as { blockedOn: string[] }).blockedOn.join(" ");
    expect(blocked).toContain("reported no usage");
    expect(blocked).toContain("no usable per-response ledger to fall back on");
  });

  it("refuses to measure a run the evaluator could not judge", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true, evaluatorReplies: "no verdict here" }),
      requests: [{ match: (url) => url.includes("usage_report"), response: { status: 200, body: usageBody() } }],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.record?.outcome.status).toBe("unavailable");
    const outcome = result.record?.outcome as { blockedOn: string[] };
    expect(outcome.blockedOn.join(" ")).toContain("independent evaluation");
  });

  it("refuses to measure a session that stopped at its turn ceiling", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        agentSubtype: "error_max_turns",
      }),
      requests: [{ match: (url) => url.includes("usage_report"), response: { status: 200, body: usageBody() } }],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.record?.outcome.status).toBe("unavailable");
    const outcome = result.record?.outcome as { blockedOn: string[] };
    expect(outcome.blockedOn.join(" ")).toContain("truncation");
  });

  it("stops before cloning anything when the cost guard refuses", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: { ...liveEnv, RUN_PAID_BENCHMARKS: "false" },
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.record).toBeNull();
    expect(result.abortedBecause).toContain("cost guard refused");
    expect(host.ranCommands.some((c) => c.includes("clone"))).toBe(false);
  });
});

// ===========================================================================
// Comparison
// ===========================================================================

describe("predicted against actual", () => {
  it("decomposes the token error exactly into hours and burn", () => {
    const record = measuredRecordFixture({ tokens: 6_000_000, hours: 8 });
    const comparison = compareBenchmarkRecord(record);
    const tokens = comparison.chains.find((c) => c.terminal === "tokens");
    expect(tokens?.closes).toBe(true);
    expect(Math.abs(tokens?.residualLogRatio ?? 1)).toBeLessThan(1e-9);
    expect(tokens?.factors.map((f) => f.factor)).toEqual([
      "active_agent_hours",
      "tokens_per_agent_hour",
    ]);
  });

  it("reports every one of the five required comparisons", () => {
    const comparison = compareBenchmarkRecord(measuredRecordFixture({ tokens: 3_000_000, hours: 4 }));
    expect(comparison.metrics.map((m) => m.metric)).toEqual([
      "active_agent_hours",
      "tokens_per_agent_hour",
      "total_tokens",
      "cost_usd",
      "duration_hours",
    ]);
  });

  it("reports interval coverage alongside point error", () => {
    const record = frozenRecordFixture();
    const inside = measuredRecordFixture({
      tokens: record.preExecution.forecast.totalTokens.expected,
      hours: 4,
    });
    const tokenRow = compareBenchmarkRecord(inside).metrics.find((m) => m.metric === "total_tokens");
    expect(tokenRow?.insideBand).toBe(true);

    const outside = measuredRecordFixture({ tokens: 90_000_000, hours: 4 });
    const outsideRow = compareBenchmarkRecord(outside).metrics.find((m) => m.metric === "total_tokens");
    expect(outsideRow?.insideBand).toBe(false);
  });

  it("reports everything as unavailable, and says so, when there is no outcome", () => {
    const comparison = compareBenchmarkRecord(frozenRecordFixture());
    expect(comparison.isEvidence).toBe(false);
    expect(comparison.metrics.every((m) => m.status === "unavailable")).toBe(true);
    expect(comparison.standing).toContain("NOT EVIDENCE");
  });

  it("excludes non-evidence from a rollup", () => {
    const summary = summarizeComparisons([
      compareBenchmarkRecord(measuredRecordFixture({ tokens: 3_000_000, hours: 4 })),
      compareBenchmarkRecord(frozenRecordFixture()),
    ]);
    expect(summary.evidenceCount).toBe(1);
    expect(summary.nonEvidenceCount).toBe(1);
    expect(summary.claim).toContain("1 measured execution record");
  });

  it("says nothing may be claimed from a corpus with no evidence", () => {
    const summary = summarizeComparisons([compareBenchmarkRecord(frozenRecordFixture())]);
    expect(summary.claim).toContain("No measured execution record exists");
  });
});

// ---------------------------------------------------------------------------
// Fixtures used above
// ---------------------------------------------------------------------------

function usageBody(options: { contaminate?: boolean } = {}): string {
  const results = [
    {
      api_key_id: "apikey_bench",
      workspace_id: "wrk_bench",
      model: "anthropic/claude-sonnet-5",
      uncached_input_tokens: 1_000,
      cache_creation_input_tokens: 50_000,
      cache_read_input_tokens: 900_000,
      output_tokens: 20_000,
    },
    ...(options.contaminate
      ? [
          {
            api_key_id: "apikey_someone_else",
            workspace_id: "wrk_other",
            model: "anthropic/claude-sonnet-5",
            uncached_input_tokens: 500_000,
            output_tokens: 10_000,
          },
        ]
      : []),
  ];
  return JSON.stringify({ data: [{ results }], has_more: false });
}

function measuredRecordFixture(options: { tokens: number; hours: number }): BenchmarkExecutionRecord {
  const frozen = frozenRecordFixture();
  return BenchmarkExecutionRecordSchema.parse({
    ...frozen,
    evidenceTier: "local_same_agent",
    outcome: {
      status: "measured",
      actualTotalTokens: options.tokens,
      actualAiCostUsd: 4.5,
      actualActiveAgentHours: options.hours,
      actualDurationHours: options.hours,
      completedScopeFraction: 1,
      source: "provider_usage_export",
    },
  });
}
