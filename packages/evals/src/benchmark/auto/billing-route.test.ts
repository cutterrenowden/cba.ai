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
import { collectDirectUsage } from "./direct-usage";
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

  it("requires an API key: the implementer's is stripped, but the evaluator (verifier constant) bills credits", () => {
    expect(authorizePaidExecution(guardRequest({ apiKeyPresent: true })).authorized).toBe(true);
    const refused = authorizePaidExecution(guardRequest({ apiKeyPresent: false }));
    expect(refused.authorized).toBe(false);
    expect(refused.refusals.join(" ")).toContain("verifier constant");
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
  it("marks the IMPLEMENTER's spec only; the evaluator keeps the api_credits env (verifier constant)", () => {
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
    // Per-role (sub-c1): the evaluator is NEVER stripped — it must bill
    // api_credits so the judge is identical across regimes.
    expect(evaluatorSpec.omitEnv).toBeUndefined();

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
          evaluatorApiKeySource: "ANTHROPIC_API_KEY",
        }),
      ],
    });
    const result = await runBenchmarkPipeline(host, subscriptionOptions(record));
    expect(result.abortedBecause).toBeNull();

    const claudeSessions = specs.filter(
      (spec) => spec.command === "claude" && spec.args.includes("--max-turns"),
    );
    expect(claudeSessions).toHaveLength(2); // implementer + evaluator
    const isEvaluatorSpec = (spec: CommandSpec) =>
      spec.args.some((arg) => arg.startsWith("Read,Grep,Glob"));
    for (const spec of claudeSessions) {
      if (isEvaluatorSpec(spec)) {
        // The verifier constant: full api_credits environment.
        expect(spec.omitEnv).toBeUndefined();
      } else {
        expect(spec.omitEnv).toEqual([...SUBSCRIPTION_STRIPPED_ENV_VARS]);
      }
    }
    expect(claudeSessions.filter(isEvaluatorSpec)).toHaveLength(1);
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
        // The verifier constant: the evaluator bills api_credits.
        evaluatorApiKeySource: "ANTHROPIC_API_KEY",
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
    expect(route?.observedApiKeySources).toEqual({
      implementer: "none",
      evaluator: "ANTHROPIC_API_KEY",
    });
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
        evaluatorApiKeySource: "ANTHROPIC_API_KEY",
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
          evaluatorApiKeySource: "ANTHROPIC_API_KEY",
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

  it("allowlists exactly one source PER ROLE: login for the implementer, api key for the evaluator", () => {
    expect(subscriptionRouteViolation("implementer", "none")).toBeNull();
    for (const source of ["ANTHROPIC_API_KEY", "apiKeyHelper", "ANTHROPIC_AUTH_TOKEN", "bedrock", null]) {
      expect(subscriptionRouteViolation("implementer", source)).not.toBeNull();
    }
    // The evaluator's allowed source is the OPPOSITE: it must bill credits,
    // and an evaluator that slid onto the login is also a violation.
    expect(subscriptionRouteViolation("evaluator", "ANTHROPIC_API_KEY")).toBeNull();
    for (const source of ["none", "apiKeyHelper", "ANTHROPIC_AUTH_TOKEN", null]) {
      expect(subscriptionRouteViolation("evaluator", source)).not.toBeNull();
    }
    expect(subscriptionRouteViolation("evaluator", "none")).toContain("verifier constant");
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
        evaluatorApiKeySource: "ANTHROPIC_API_KEY",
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
    // Per-role: the NOTIONAL figure is the implementer's alone; the
    // evaluator's $0.40 is a real api_credits invoice, recorded separately.
    expect(route?.reportedCostUsd).toBeCloseTo(4.9, 10);
    expect(route?.notionalCostUsd).toBeCloseTo(4.5, 10);
    expect(route?.evaluatorInvoicedUsd).toBeCloseTo(0.4, 10);
    expect(route?.notes?.join(" ")).toContain("PER-ROLE BILLING");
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
        evaluatorApiKeySource: "ANTHROPIC_API_KEY",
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
// Sidechain accounting: the sub-c1 ledger-identity finding
// ===========================================================================

describe("subagent sidechain accounting (sub-c1 root cause)", () => {
  /**
   * A stream shaped exactly like the persisted sub-c1 evaluator's: main-chain
   * responses that match `result.usage` token for token, sidechain responses
   * (parent_tool_use_id set) that result.usage does NOT cover, and a
   * `result.modelUsage` that covers everything — plus, optionally, background
   * consumption (the haiku title call) that produced no stream rows at all.
   */
  function sidechainStream(options: { unsurfacedBackground?: boolean } = {}): string {
    const session = "sub-c1-eval-session";
    const main = { input_tokens: 66, cache_creation_input_tokens: 35_319, cache_read_input_tokens: 1_650_214, output_tokens: 14_591 };
    const side = { input_tokens: 44, cache_creation_input_tokens: 62_956, cache_read_input_tokens: 553_565, output_tokens: 10_441 };
    const back = options.unsurfacedBackground === true
      ? { in: 2_265, out: 16 }
      : { in: 0, out: 0 };
    return [
      JSON.stringify({ type: "system", subtype: "init", session_id: session, apiKeySource: "ANTHROPIC_API_KEY" }),
      JSON.stringify({
        type: "assistant", session_id: session, parent_tool_use_id: null,
        message: { id: "msg_main", model: "claude-sonnet-5", usage: main, content: [] },
      }),
      JSON.stringify({
        type: "assistant", session_id: session, parent_tool_use_id: "toolu_task_1",
        message: { id: "msg_side", model: "claude-sonnet-5", usage: side, content: [] },
      }),
      JSON.stringify({
        type: "result", subtype: "success", is_error: false, session_id: session,
        num_turns: 33, total_cost_usd: 1.4969, duration_ms: 720_000, duration_api_ms: 600_000,
        usage: main, // covers the MAIN CHAIN ONLY — the sub-c1 fact
        modelUsage: {
          "claude-sonnet-5": {
            inputTokens: main.input_tokens + side.input_tokens,
            cacheCreationInputTokens: main.cache_creation_input_tokens + side.cache_creation_input_tokens,
            cacheReadInputTokens: main.cache_read_input_tokens + side.cache_read_input_tokens,
            outputTokens: main.output_tokens + side.output_tokens,
            costUSD: 1.4969,
          },
          ...(options.unsurfacedBackground === true
            ? { "claude-haiku-4-5": { inputTokens: back.in, cacheCreationInputTokens: 0, cacheReadInputTokens: 0, outputTokens: back.out, costUSD: 0.0023 } }
            : {}),
        },
      }),
    ].join("\n");
  }

  function captureOf(stdout: string): Parameters<typeof collectDirectUsage>[0]["sessions"][number] {
    const parsed = parseStreamJson(stdout, { exitCode: 0, timedOut: false });
    return {
      role: "implementer",
      sessionId: parsed.sessionId,
      responses: parsed.responses,
      responsesWithoutUsage: parsed.responsesWithoutUsage,
      rollupTotalTokens: parsed.rollupTotalTokens,
      rollupUsage: parsed.rollupUsage,
      modelUsageRollup: parsed.modelUsageRollup,
      reportedCostUsd: parsed.reportedCostUsd,
      declaredModelId: "claude-sonnet-5",
    };
  }

  it("tags sidechain responses and parses the per-model whole-session roll-up", () => {
    const parsed = parseStreamJson(sidechainStream(), { exitCode: 0, timedOut: false });
    expect(parsed.responses.map((r) => r.parentToolUseId)).toEqual([null, "toolu_task_1"]);
    expect(parsed.modelUsageRollup).toEqual([
      {
        modelId: "claude-sonnet-5",
        uncachedInputTokens: 110,
        cacheCreationInputTokens: 98_275,
        cacheReadInputTokens: 2_203_779,
        outputTokens: 25_032,
        reportedCostUsd: 1.4969,
      },
    ]);
  });

  it("PROVES a sidechain-bearing session complete when the stream surfaced everything — the sub-c1 shape no longer misreads consumption as phantom calls", () => {
    const ledger = collectDirectUsage({ runId: "sub-c1", sessions: [captureOf(sidechainStream())] });
    expect(ledger.completeness).toBe("complete");
    expect(ledger.refusals).toEqual([]);
    // The totals carry BOTH chains: main + sidechain, with output finalized
    // from the per-model figure (the only one that includes the sidechain's).
    expect(ledger.totals.uncachedInputTokens).toBe(110);
    expect(ledger.totals.cacheCreationInputTokens).toBe(98_275);
    expect(ledger.totals.cacheReadInputTokens).toBe(2_203_779);
    expect(ledger.totals.outputTokens).toBe(25_032);
    expect((ledger.notes ?? []).join(" ")).toContain("subagent tasks");
    // And the row keeps its attribution on the record.
    expect(ledger.requests.find((r) => r.parentToolUseId === "toolu_task_1")).toBeDefined();
  });

  it("still REFUSES when the per-model roll-up exceeds every streamed row — unsurfaced background calls are a hole, not a rounding error", () => {
    const ledger = collectDirectUsage({
      runId: "sub-c1",
      sessions: [captureOf(sidechainStream({ unsurfacedBackground: true }))],
    });
    expect(ledger.completeness).toBe("incomplete");
    expect(ledger.refusals.join(" ")).toContain("NO stream events");
    expect(ledger.refusals.join(" ")).toContain("2,265");
  });

  it("refuses a sidechain with no per-model roll-up to verify it against", () => {
    // Same stream, but the runtime published no modelUsage.
    const parsed = parseStreamJson(sidechainStream(), { exitCode: 0, timedOut: false });
    const ledger = collectDirectUsage({
      runId: "sub-c1",
      sessions: [
        {
          role: "implementer",
          sessionId: parsed.sessionId,
          responses: parsed.responses,
          responsesWithoutUsage: 0,
          rollupTotalTokens: parsed.rollupTotalTokens,
          rollupUsage: parsed.rollupUsage,
          modelUsageRollup: null,
          reportedCostUsd: parsed.reportedCostUsd,
          declaredModelId: "claude-sonnet-5",
        },
      ],
    });
    expect(ledger.completeness).toBe("incomplete");
    expect(ledger.refusals.join(" ")).toContain("sidechain remains unproven");
  });

  it("captures a rate_limit_event: telemetry when allowed, a throttle when not", () => {
    const session = "s";
    const base = [
      JSON.stringify({ type: "system", subtype: "init", session_id: session }),
      JSON.stringify({
        type: "rate_limit_event",
        session_id: session,
        rate_limit_info: { status: "allowed", resetsAt: 1_786_992_600, rateLimitType: "five_hour", overageStatus: "rejected", isUsingOverage: false },
      }),
    ];
    const allowed = parseStreamJson(base.join("\n"), { exitCode: 0, timedOut: false });
    expect(allowed.lastRateLimitStatus).toContain("status allowed");
    expect(allowed.lastRateLimitStatus).toContain("five_hour");
    expect(allowed.throttleEvents).toHaveLength(0); // telemetry, not a throttle

    const throttled = parseStreamJson(
      [
        base[0],
        JSON.stringify({
          type: "rate_limit_event",
          session_id: session,
          rate_limit_info: { status: "rejected", rateLimitType: "five_hour" },
        }),
      ].join("\n"),
      { exitCode: 0, timedOut: false },
    );
    expect(throttled.throttleEvents).toHaveLength(1);
    expect(throttled.throttleEvents[0]).toContain("rate_limit_event");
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
