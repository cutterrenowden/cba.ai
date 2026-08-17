/**
 * THE claude_subscription BILLING REGIME — distinct route, ~zero marginal
 * invoice, and a record that can PROVE which budget its calls went to.
 *
 * Owner-approved 2026-08-17. Six mechanisms, each tested here against the
 * fake host with no process spawned and no paid call:
 *
 *   1. `--billing=claude_subscription` is a first-class mode.
 *   2. Both paid sessions run WITHOUT ANTHROPIC_API_KEY in their child env.
 *   3. PROOF: a free login probe before spawn, plus each session's own
 *      `apiKeySource` from its init event; auth-shaped deaths fail loudly.
 *   4. Cost figures are NOTIONAL (subscription_notional), never invoiced.
 *   5. Throttle/usage-limit signals are first-class telemetry.
 *   6. The dollar ledger books $0 invoice while run-count quota is still
 *      consumed, with tokens recorded at settle.
 *
 * And one meta-property: api_credits behavior is byte-identical — no probe,
 * no strip, no billingRoute field, same costDetail as always.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import type { BenchmarkExecutionRecord } from "@cba/contracts";

import {
  AUTH_FAILURE_PATTERN,
  SUBSCRIPTION_STRIPPED_ENV_VARS,
  buildAgentInvocation,
  detectThrottleSignals,
  parseStreamJson,
  subscriptionRouteViolation,
} from "./claude-code";
import { authorizePaidExecution } from "./cost-guard";
import { buildEvaluatorInvocation } from "./evaluator";
import { createFakeHost } from "./fake-host";
import type { CommandSpec } from "./host";
import {
  committedSpendUsd,
  loadExperimentLedger,
  reserveExperimentSpend,
  settleExperimentSpend,
} from "../experiment-budget";
import { runBenchmarkPipeline } from "./pipeline";
import {
  agentStreamJson,
  evaluatorStreamJson,
  frozenRecordFixture,
  scriptFor,
} from "./test-fixtures";

const RECORD_PATH = "/repo/results/run.json";

function frozenFiles(record: BenchmarkExecutionRecord): Record<string, string> {
  return { [RECORD_PATH]: JSON.stringify(record) };
}

const subscriptionEnv = {
  RUN_PAID_BENCHMARKS: "true",
  // A key IS present in the harness environment, deliberately: the regime's
  // whole point is that the key is stripped from the children, not that it is
  // absent from the machine.
  ANTHROPIC_API_KEY: "sk-ant-not-a-real-key",
};

const baseOptions = {
  mode: "live" as const,
  recordPath: RECORD_PATH,
  repoRoot: "/repo",
  checkoutSource: "/repo",
  checkoutDestination: "/tmp/bench",
  limits: { implementationUsd: 10, evaluatorUsd: 6, combinedUsd: 20, maxLiveRuns: 1 },
};

function subscriptionOptions(record: BenchmarkExecutionRecord) {
  return {
    ...baseOptions,
    confirmation: record.runId,
    declaredBillingMode: "claude_subscription" as const,
  };
}

// ===========================================================================
// 1. The mode exists, and the guard understands its environment rules
// ===========================================================================

describe("claude_subscription as a billing mode", () => {
  const guardRequest = (overrides: Record<string, unknown>) => ({
    mode: "live" as const,
    runId: "r",
    estimatedCostUsdPessimistic: 1,
    batchSpentUsd: 0,
    limits: { implementationUsd: 10, evaluatorUsd: 6, combinedUsd: 20, maxLiveRuns: 1 },
    paidBenchmarksEnvValue: "true",
    confirmation: "r",
    declaredBillingMode: "claude_subscription" as const,
    apiKeyPresent: true,
    ...overrides,
  });

  it("is valid with an API key present (the strip handles it) AND with none (the login carries it)", () => {
    expect(authorizePaidExecution(guardRequest({ apiKeyPresent: true })).authorized).toBe(true);
    expect(authorizePaidExecution(guardRequest({ apiKeyPresent: false })).authorized).toBe(true);
  });

  it("leaves the legacy modes exactly as they were", () => {
    const legacy = authorizePaidExecution(
      guardRequest({ declaredBillingMode: "subscription" as const, apiKeyPresent: true }),
    );
    expect(legacy.authorized).toBe(false);
    expect(legacy.refusals.join(" ")).toContain("will not switch budgets");
    const credits = authorizePaidExecution(
      guardRequest({ declaredBillingMode: "api_credits" as const, apiKeyPresent: false }),
    );
    expect(credits.authorized).toBe(false);
  });
});

// ===========================================================================
// 2. The strip: both paid sessions, child env only
// ===========================================================================

describe("the API-key strip", () => {
  it("marks both paid sessions' specs, and only theirs", () => {
    const record = frozenRecordFixture();
    const implementer = buildAgentInvocation({
      agentConfig: record.preExecution.agentConfig,
      prompt: "p",
      runId: record.runId,
      cwd: "/tmp/x",
      maxTurns: 10,
      billingMode: "claude_subscription",
    });
    // The FULL token family (E's GAP-1): key, bearer, header injection, and
    // the third-party billing routers — not just the key.
    expect(implementer.spec.omitEnv).toEqual([...SUBSCRIPTION_STRIPPED_ENV_VARS]);
    expect(implementer.spec.omitEnv).toContain("ANTHROPIC_AUTH_TOKEN");
    const evaluatorSpec = buildEvaluatorInvocation({
      briefing: {
        taskTitle: "t",
        taskStatement: "s",
        acceptanceCriteria: ["c"],
        startingCommitSha: "abc1234",
        diff: "",
        changedFiles: [],
        acceptanceCommands: [],
        checkoutPath: "/tmp/x",
      },
      modelId: "m",
      runId: record.runId,
      allowedTestCommands: [],
      billingMode: "claude_subscription",
    });
    expect(evaluatorSpec.omitEnv).toEqual([...SUBSCRIPTION_STRIPPED_ENV_VARS]);

    // api_credits (and absence): untouched — the byte-identical half.
    const credits = buildAgentInvocation({
      agentConfig: record.preExecution.agentConfig,
      prompt: "p",
      runId: record.runId,
      cwd: "/tmp/x",
      maxTurns: 10,
      billingMode: "api_credits",
    });
    expect(credits.spec.omitEnv).toBeUndefined();
  });

  it("reaches every claude session the live pipeline spawns, and no other command", async () => {
    const record = frozenRecordFixture();
    const specs: CommandSpec[] = [];
    const host = createFakeHost({
      env: subscriptionEnv,
      files: frozenFiles(record),
      commands: [
        // A collector that never matches: it sees every spec and passes.
        {
          match: (r, spec) => {
            specs.push(spec);
            return false;
          },
          result: {},
        },
        ...scriptFor({
          gitClean: true,
          agentSucceeds: true,
          testsPass: true,
          authProbe: { loggedIn: true },
          agentStream: { apiKeySource: "none" },
          evaluatorApiKeySource: "none",
        }),
      ],
    });
    const result = await runBenchmarkPipeline(host, subscriptionOptions(record));
    expect(result.abortedBecause).toBeNull();

    const claudeSessions = specs.filter(
      (spec) => spec.command === "claude" && spec.args.includes("--max-turns"),
    );
    expect(claudeSessions).toHaveLength(2); // implementer + evaluator
    for (const spec of claudeSessions) {
      expect(spec.omitEnv).toEqual([...SUBSCRIPTION_STRIPPED_ENV_VARS]);
    }
    // The probe itself keeps its environment: it must SEE the machine state.
    const probes = specs.filter((spec) => spec.args[0] === "auth");
    expect(probes).toHaveLength(1);
    expect(probes[0].omitEnv).toBeUndefined();
    // Git and test commands are untouched.
    for (const spec of specs.filter((s) => s.command !== "claude")) {
      expect(spec.omitEnv).toBeUndefined();
    }
  });
});

// ===========================================================================
// 3. Proof: probe + per-session apiKeySource + loud auth failure
// ===========================================================================

describe("the billing-route proof", () => {
  it("parses the init event's apiKeySource", () => {
    const parsed = parseStreamJson(agentStreamJson({ apiKeySource: "none" }), {
      exitCode: 0,
      timedOut: false,
    });
    expect(parsed.apiKeySource).toBe("none");
    const absent = parseStreamJson(agentStreamJson(), { exitCode: 0, timedOut: false });
    expect(absent.apiKeySource).toBeNull();
  });

  it("records the full proof on a clean subscription run, PII-free, and measures it", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: subscriptionEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        authProbe: { loggedIn: true, subscriptionType: "max" },
        agentStream: { apiKeySource: "none" },
        evaluatorApiKeySource: "none",
      }),
    });
    const result = await runBenchmarkPipeline(host, subscriptionOptions(record));

    expect(result.record?.outcome.status).toBe("measured");
    const route = result.record?.execution?.billingRoute;
    expect(route?.declaredMode).toBe("claude_subscription");
    expect(route?.apiKeyOmittedFromChildEnv).toBe(true);
    expect(route?.probe).toEqual({
      attempted: true,
      loggedIn: true,
      authMethod: "claude.ai",
      subscriptionType: "max",
    });
    expect(route?.observedApiKeySources).toEqual({ implementer: "none", evaluator: "none" });
    expect(route?.violations).toBeUndefined();
    expect(result.record?.execution?.session?.apiKeySource).toBe("none");

    // The probe's stdout carried an email and org; NOTHING may keep them.
    const everything = JSON.stringify(result.record) + result.log.join("\n");
    expect(everything).not.toContain("fixture-example.com");
    expect(everything).not.toContain("org-fixture");
    expect(everything).not.toContain("Organization");
  });

  it("refuses to spawn anything when the login probe cannot confirm a login — loudly, at $0", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: subscriptionEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        testsPass: true,
        authProbe: { loggedIn: false },
      }),
    });
    const result = await runBenchmarkPipeline(host, subscriptionOptions(record));

    expect(result.abortedBecause).toBeNull();
    expect(result.record?.outcome.status).toBe("unavailable");
    // NO paid session was spawned: the only claude command is the probe.
    const claudeCommands = host.ranCommands.filter((r) => r.startsWith("claude"));
    expect(claudeCommands).toHaveLength(1);
    expect(claudeCommands[0]).toContain("auth status");
    expect(result.log.join("\n")).toContain("could not confirm a claude.ai login");
    expect(result.log.join("\n")).toContain("NO SESSION WAS STARTED");
  });

  it("treats a broken probe (older CLI, no auth subcommand) the same as no login", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: subscriptionEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, testsPass: true, authProbe: "broken" }),
    });
    const result = await runBenchmarkPipeline(host, subscriptionOptions(record));
    expect(result.record?.outcome.status).toBe("unavailable");
    expect(host.ranCommands.filter((r) => r.startsWith("claude") && r.includes("--max-turns"))).toHaveLength(0);
  });

  it("REFUSES TO MEASURE a session whose own stream says it used the API key", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: subscriptionEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        authProbe: { loggedIn: true },
        agentStream: { apiKeySource: "ANTHROPIC_API_KEY" },
        evaluatorApiKeySource: "none",
      }),
    });
    const result = await runBenchmarkPipeline(host, subscriptionOptions(record));

    const route = result.record?.execution?.billingRoute;
    expect(route?.violations?.length).toBe(1);
    expect(route?.violations?.[0]).toContain("ANTHROPIC_API_KEY");
    expect(result.record?.outcome.status).toBe("unavailable");
    const blockedOn = (result.record?.outcome as { blockedOn?: string[] }).blockedOn ?? [];
    expect(blockedOn.join(" ")).toContain("billing route");
  });

  it("is FAIL-CLOSED: an allowlist, not a blacklist (E's GAP-1 scenarios)", async () => {
    // E's constructed bypasses: an apiKeyHelper configured in settings.json,
    // and an ANTHROPIC_AUTH_TOKEN bearer — both bill API credits while the
    // stream reports a source that the old exact-match check ignored. Each
    // must be a violation that blocks measurement.
    for (const smuggledSource of ["apiKeyHelper", "ANTHROPIC_AUTH_TOKEN"]) {
      const record = frozenRecordFixture();
      const host = createFakeHost({
        env: subscriptionEnv,
        files: frozenFiles(record),
        commands: scriptFor({
          gitClean: true,
          agentSucceeds: true,
          testsPass: true,
          authProbe: { loggedIn: true },
          agentStream: { apiKeySource: smuggledSource },
          evaluatorApiKeySource: "none",
        }),
      });
      const result = await runBenchmarkPipeline(host, subscriptionOptions(record));
      const route = result.record?.execution?.billingRoute;
      expect(route?.violations?.[0]).toContain(smuggledSource);
      expect(route?.violations?.[0]).toContain("not the allowlisted");
      expect(result.record?.outcome.status).toBe("unavailable");
    }
  });

  it("treats a stream that never names its auth source as a violation — absence of proof is not proof", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: subscriptionEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        authProbe: { loggedIn: true },
        // No apiKeySource on either stream: the fail-closed default.
        evaluatorApiKeySource: undefined,
      }),
    });
    const result = await runBenchmarkPipeline(host, subscriptionOptions(record));
    const route = result.record?.execution?.billingRoute;
    expect(route?.violations?.length).toBe(2); // both sessions, both unproven
    expect(route?.violations?.[0]).toContain("never named its auth source");
    expect(result.record?.outcome.status).toBe("unavailable");
  });

  it("allowlists exactly the claude.ai login and nothing else", () => {
    expect(subscriptionRouteViolation("implementer", "none")).toBeNull();
    for (const source of ["ANTHROPIC_API_KEY", "apiKeyHelper", "ANTHROPIC_AUTH_TOKEN", "bedrock", null]) {
      expect(subscriptionRouteViolation("implementer", source)).not.toBeNull();
    }
  });

  it("names an auth-shaped death for what it is", () => {
    // The pattern the pipeline applies to a nonzero exit's output.
    expect(AUTH_FAILURE_PATTERN.test("Invalid API key · Please run /login")).toBe(true);
    expect(AUTH_FAILURE_PATTERN.test("Error: not logged in")).toBe(true);
    expect(AUTH_FAILURE_PATTERN.test("OAuth token expired")).toBe(true);
    expect(AUTH_FAILURE_PATTERN.test("Tests 2 failed | 44 passed")).toBe(false);
  });
});

// ===========================================================================
// 4. Notional cost labeling
// ===========================================================================

describe("notional cost under the subscription regime", () => {
  it("labels every dollar figure notional and never invoiced", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: subscriptionEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        authProbe: { loggedIn: true },
        agentStream: { apiKeySource: "none" },
        evaluatorApiKeySource: "none",
      }),
    });
    const result = await runBenchmarkPipeline(host, subscriptionOptions(record));

    const outcome = result.record?.outcome as {
      costDetail?: { subscriptionAllocatedUsd?: number; internalComputeUsd?: number; costBasis?: string };
      measurementNotes?: string[];
    };
    // The fixture runtime reports $4.50 implementation + $0.40 evaluator.
    expect(outcome.costDetail).toEqual({
      subscriptionAllocatedUsd: 4.5,
      costBasis: "subscription_notional",
    });
    expect(outcome.measurementNotes?.join(" ")).toContain("NOTIONAL");
    const route = result.record?.execution?.billingRoute;
    expect(route?.reportedCostUsd).toBeCloseTo(4.9, 10);
    expect(route?.notionalCostUsd).toBeCloseTo(4.9, 10);
    expect(route?.notes?.join(" ")).toContain("never money billed");
  });

  it("keeps api_credits cost labeling byte-identical, with no billingRoute at all", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: subscriptionEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
    });
    const result = await runBenchmarkPipeline(host, {
      ...baseOptions,
      confirmation: record.runId,
      declaredBillingMode: "api_credits",
    });
    expect(result.record?.outcome.status).toBe("measured");
    expect(result.record?.execution?.billingRoute).toBeUndefined();
    const outcome = result.record?.outcome as { costDetail?: Record<string, unknown> };
    expect(outcome.costDetail).toEqual({
      internalComputeUsd: 4.5,
      costBasis: "internal_compute_rate",
    });
    // And no probe ever ran: the fake host would have thrown on the
    // unscripted `claude auth status`, and the command log proves it was
    // never asked for.
    expect(host.ranCommands.some((r) => r.includes("auth status"))).toBe(false);
  });
});

// ===========================================================================
// 5. Throttle capture, first-class
// ===========================================================================

describe("throttle capture", () => {
  it("detects a usage-limit system event in the stream and records it on the telemetry", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: subscriptionEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        authProbe: { loggedIn: true },
        agentStream: { apiKeySource: "none", usageLimitWarning: true },
        evaluatorApiKeySource: "none",
      }),
    });
    const result = await runBenchmarkPipeline(host, subscriptionOptions(record));
    const session = result.record?.execution?.session;
    expect(session?.throttleEventCount).toBe(1);
    expect(session?.throttleEvents?.[0]).toContain("usage_limit_warning");
  });

  it("detects throttling on the api_credits route too — the capture is regime-independent", () => {
    const parsed = parseStreamJson(agentStreamJson({ usageLimitWarning: true }), {
      exitCode: 0,
      timedOut: false,
    });
    expect(parsed.throttleEvents).toHaveLength(1);
    expect(parsed.warnings.join(" ")).toContain("rate/usage-limit");
  });

  it("scans stderr lines without reading assistant prose", () => {
    expect(detectThrottleSignals("… 429 Too Many Requests\nfine line", "stderr")).toHaveLength(1);
    expect(detectThrottleSignals("all quiet", "stderr")).toHaveLength(0);
    // A model DISCUSSING rate limiting must not read as a throttled session.
    const chatty = parseStreamJson(
      [
        JSON.stringify({ type: "system", subtype: "init", session_id: "s" }),
        JSON.stringify({
          type: "assistant",
          session_id: "s",
          message: {
            id: "m1",
            model: "m",
            usage: { input_tokens: 1, output_tokens: 1 },
            content: [{ type: "text", text: "we should add a rate limit to this endpoint" }],
          },
        }),
      ].join("\n"),
      { exitCode: 0, timedOut: false },
    );
    expect(chatty.throttleEvents).toHaveLength(0);
  });
});

// ===========================================================================
// 6. The dollar ledger: $0 invoice, quota still real
// ===========================================================================

describe("invoice-free ledger entries", () => {
  const tempLedger = () => join(mkdtempSync(join(tmpdir(), "sub-ledger-")), "ledger.json");

  it("books $0 of dollar exposure while still occupying a ledger line", () => {
    const path = tempLedger();
    const before = committedSpendUsd(loadExperimentLedger(path));
    const reservation = reserveExperimentSpend(
      {
        kind: "benchmark",
        runId: "sub-run",
        maxExposureUsd: 0,
        invoiceFree: true,
        at: "2026-08-17T00:00:00.000Z",
        note: "claude_subscription",
      },
      path,
    );
    expect(reservation.allowed).toBe(true);
    const ledger = loadExperimentLedger(path);
    expect(committedSpendUsd(ledger)).toBe(before);
    const entry = ledger.entries.find((e) => e.id === reservation.entryId);
    expect(entry?.invoiceFree).toBe(true);
    expect(entry?.maxExposureUsd).toBe(0);
  });

  it("refuses an invoice-free reservation that claims dollar exposure, and a dollar reservation of zero", () => {
    const path = tempLedger();
    expect(
      reserveExperimentSpend(
        { kind: "benchmark", maxExposureUsd: 1, invoiceFree: true, at: "t" },
        path,
      ).allowed,
    ).toBe(false);
    expect(
      reserveExperimentSpend({ kind: "benchmark", maxExposureUsd: 0, at: "t" }, path).allowed,
    ).toBe(false);
  });

  it("records tokens consumed at settle — the quota the subscription regime is governed by", () => {
    const path = tempLedger();
    const reservation = reserveExperimentSpend(
      { kind: "benchmark", runId: "sub-run", maxExposureUsd: 0, invoiceFree: true, at: "t0" },
      path,
    );
    const settlement = settleExperimentSpend(reservation.entryId as string, 0, "t1", path, {
      tokensConsumed: 1_074_200,
      note: "claude_subscription: invoice $0; notional rate-card cost $4.90",
    });
    expect(settlement.settled).toBe(true);
    expect(settlement.reason).toContain("1,074,200 token(s)");
    const entry = loadExperimentLedger(path).entries.find((e) => e.id === reservation.entryId);
    expect(entry?.actualUsd).toBe(0);
    expect(entry?.tokensConsumed).toBe(1_074_200);
    expect(entry?.quotaNote).toContain("notional");
  });
});
