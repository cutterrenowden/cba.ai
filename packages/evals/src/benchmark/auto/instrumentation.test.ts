/**
 * HARNESS INSTRUMENTATION — per-request timing, tool attribution, and
 * failure-outcome capture (2026-08-15).
 *
 * The calibration loop named three gaps in the measurement apparatus: no
 * per-request timestamps (which blocks the hours/latency model), no
 * first-class failure capture (14/14 recorded runs succeeded, so nothing had
 * ever proven the harness keeps its evidence when a session dies), and no
 * per-request tool attribution. Every test here exercises one of those against
 * the fake host — no process, no socket, no clock, no paid call.
 *
 * Two rules these tests enforce that are easy to lose in a refactor:
 *
 *   ABSENCE IS NOT ZERO. A stream with no timestamps produces null fields and
 *   no latency, never epoch zero or a fabricated gap. A message whose content
 *   was never surfaced has toolUseCount null, which is a different claim from
 *   0.
 *
 *   FAILURES MUST LEAVE EVIDENCE. A nonzero exit, a timeout mid-stream, or an
 *   outright crash still produces persisted transcripts, session telemetry
 *   where the stream allows it, and a ledger — inside a durable record, not an
 *   exception.
 */
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  DirectRequestUsageSchema,
  DirectUsageLedgerSchema,
  type BenchmarkExecutionRecord,
} from "@cba/contracts";

import { parseStreamJson } from "./claude-code";
import { collectDirectUsage, type ControlledSessionCapture } from "./direct-usage";
import { createFakeHost } from "./fake-host";
import type { RunnerHost } from "./host";
import { runBenchmarkPipeline, AUTO_RUNNER_VERSION } from "./pipeline";
import { readBenchmarkRecords } from "../store";
import {
  EVAL_TOTAL_TOKENS,
  IMPL_MODEL_ID,
  IMPL_SESSION_ID,
  IMPL_TOTAL_TOKENS,
  agentStreamJson,
  evaluatorStreamJson,
  fixtureEventAt,
  frozenRecordFixture,
  scriptFor,
} from "./test-fixtures";

const RUN_ID = "cba-ai-layer1--fixture-task--r1";
const RECORD_PATH = "/repo/results/run.json";

function frozenFiles(record: BenchmarkExecutionRecord): Record<string, string> {
  return { [RECORD_PATH]: JSON.stringify(record) };
}

function captureFrom(stdout: string, role: "implementer" | "evaluator"): ControlledSessionCapture {
  const parsed = parseStreamJson(stdout, { exitCode: 0, timedOut: false });
  return {
    role,
    sessionId: parsed.sessionId,
    responses: parsed.responses,
    responsesWithoutUsage: parsed.responsesWithoutUsage,
    rollupTotalTokens: parsed.rollupTotalTokens,
    rollupUsage: parsed.rollupUsage,
    modelUsageRollup: parsed.modelUsageRollup,
    reportedCostUsd: parsed.reportedCostUsd,
    declaredModelId: IMPL_MODEL_ID,
  };
}

/** A three-response stream with chosen per-message timestamps (null = none). */
function streamWithTimestamps(stamps: Array<string | null>): string {
  const usages = [
    { input_tokens: 400, cache_creation_input_tokens: 50_000, cache_read_input_tokens: 0, output_tokens: 5_000 },
    { input_tokens: 300, cache_creation_input_tokens: 0, cache_read_input_tokens: 450_000, output_tokens: 7_000 },
    { input_tokens: 300, cache_creation_input_tokens: 0, cache_read_input_tokens: 450_000, output_tokens: 8_000 },
  ];
  const lines = [JSON.stringify({ type: "system", subtype: "init", session_id: IMPL_SESSION_ID })];
  usages.forEach((usage, index) => {
    lines.push(
      JSON.stringify({
        type: "assistant",
        session_id: IMPL_SESSION_ID,
        ...(stamps[index] !== null ? { timestamp: stamps[index] } : {}),
        message: { id: `msg_${index}`, model: IMPL_MODEL_ID, usage, content: [] },
      }),
    );
  });
  lines.push(
    JSON.stringify({
      type: "result",
      subtype: "success",
      is_error: false,
      session_id: IMPL_SESSION_ID,
      num_turns: 3,
      total_cost_usd: 4.5,
      duration_ms: 1_440_000,
      duration_api_ms: 720_000,
      usage: {
        input_tokens: 1_000,
        cache_creation_input_tokens: 50_000,
        cache_read_input_tokens: 900_000,
        output_tokens: 20_000,
      },
    }),
  );
  return lines.join("\n");
}

// ===========================================================================
// Per-request timestamps
// ===========================================================================

describe("per-request timestamps", () => {
  it("brackets each response by the first and last stream event that carried it", () => {
    // Three copies per message: the real stream emits one event per content
    // block, each with its own timestamp, and the bracket must span them.
    const parsed = parseStreamJson(agentStreamJson({ duplicateEventsPerMessage: 3 }), {
      exitCode: 0,
      timedOut: false,
    });
    expect(parsed.responses).toHaveLength(3);
    expect(parsed.responses[0].firstEventAt).toBe(fixtureEventAt(0, 0));
    expect(parsed.responses[0].lastEventAt).toBe(fixtureEventAt(0, 2));
    expect(parsed.responses[2].firstEventAt).toBe(fixtureEventAt(2, 0));
    expect(parsed.responses[2].lastEventAt).toBe(fixtureEventAt(2, 2));
  });

  it("records a stream with no timestamps as null, never as a fabricated time", () => {
    const parsed = parseStreamJson(streamWithTimestamps([null, null, null]), {
      exitCode: 0,
      timedOut: false,
    });
    for (const row of parsed.responses) {
      expect(row.firstEventAt).toBeNull();
      expect(row.lastEventAt).toBeNull();
    }
  });

  it("derives per-request latency between consecutive counted rows, and the rows satisfy the contract", () => {
    const ledger = collectDirectUsage({
      runId: RUN_ID,
      sessions: [captureFrom(agentStreamJson(), "implementer")],
    });
    expect(ledger.requests).toHaveLength(3);
    // First response of a session: nothing before it to measure from.
    expect(ledger.requests[0].interResponseLatencyMs).toBeUndefined();
    // Fixture events are one minute apart.
    expect(ledger.requests[1].interResponseLatencyMs).toBe(60_000);
    expect(ledger.requests[2].interResponseLatencyMs).toBe(60_000);
    for (const row of ledger.requests) {
      expect(() => DirectRequestUsageSchema.parse(row)).not.toThrow();
      expect(row.firstEventAt).toBeDefined();
      expect(row.lastEventAt).toBeDefined();
    }
  });

  it("omits latency where a timestamp is missing, and measures the next gap from the last COUNTED evidence", () => {
    const ledger = collectDirectUsage({
      runId: RUN_ID,
      sessions: [
        captureFrom(
          streamWithTimestamps([fixtureEventAt(0), null, fixtureEventAt(2)]),
          "implementer",
        ),
      ],
    });
    expect(ledger.requests[1].firstEventAt).toBeUndefined();
    expect(ledger.requests[1].interResponseLatencyMs).toBeUndefined();
    // msg_1 carried no timestamp, so the msg_2 gap reaches back to msg_0's
    // last event: two minutes, honestly spanning the unstamped response.
    expect(ledger.requests[2].interResponseLatencyMs).toBe(120_000);
  });

  it("refuses to record a negative latency when the stream's clock runs backwards, and says so", () => {
    const ledger = collectDirectUsage({
      runId: RUN_ID,
      sessions: [
        captureFrom(
          streamWithTimestamps([fixtureEventAt(2), fixtureEventAt(0), fixtureEventAt(1)]),
          "implementer",
        ),
      ],
    });
    for (const row of ledger.requests) {
      expect(row.interResponseLatencyMs === undefined || row.interResponseLatencyMs >= 0).toBe(true);
    }
    expect((ledger.notes ?? []).join(" ")).toContain("not monotonic");
  });
});

// ===========================================================================
// Per-request tool attribution
// ===========================================================================

describe("per-request tool attribution", () => {
  it("attributes tool_use blocks to the response that issued them", () => {
    const parsed = parseStreamJson(agentStreamJson(), { exitCode: 0, timedOut: false });
    expect(parsed.responses[0].toolUseCount).toBe(2);
    expect(parsed.responses[0].toolUseByName).toEqual({ Read: 1, Edit: 1 });
    // Content was OBSERVED for these messages and carried no tool call: a
    // known zero, not an unknown.
    expect(parsed.responses[1].toolUseCount).toBe(0);
    expect(parsed.responses[2].toolUseCount).toBe(0);
  });

  it("deduplicates a re-emitted tool_use block by its id instead of counting it twice", () => {
    const lines = [
      JSON.stringify({ type: "system", subtype: "init", session_id: IMPL_SESSION_ID }),
      ...[0, 1].map(() =>
        JSON.stringify({
          type: "assistant",
          session_id: IMPL_SESSION_ID,
          message: {
            id: "msg_0",
            model: IMPL_MODEL_ID,
            usage: { input_tokens: 10, output_tokens: 5 },
            content: [{ type: "tool_use", id: "tu_same", name: "Bash" }],
          },
        }),
      ),
    ];
    const parsed = parseStreamJson(lines.join("\n"), { exitCode: 0, timedOut: false });
    expect(parsed.responses).toHaveLength(1);
    expect(parsed.responses[0].toolUseCount).toBe(1);
    expect(parsed.responses[0].toolUseByName).toEqual({ Bash: 1 });
  });

  it("keeps 'content never observed' distinct from 'no tool call'", () => {
    // streamWithTimestamps carries content: [] -> observed, zero. A message
    // whose events never surfaced content at all must read as unknown.
    const noContent = JSON.stringify({
      type: "assistant",
      session_id: IMPL_SESSION_ID,
      message: { id: "msg_x", model: IMPL_MODEL_ID, usage: { input_tokens: 10, output_tokens: 5 } },
    });
    const parsed = parseStreamJson(noContent, { exitCode: 1, timedOut: false });
    expect(parsed.responses[0].toolUseCount).toBeNull();
    expect(parsed.responses[0].toolUseByName).toBeNull();

    const ledger = collectDirectUsage({
      runId: RUN_ID,
      sessions: [
        {
          role: "implementer",
          sessionId: IMPL_SESSION_ID,
          responses: parsed.responses,
          responsesWithoutUsage: 0,
          rollupTotalTokens: null,
          rollupUsage: null,
          modelUsageRollup: null,
          reportedCostUsd: null,
          declaredModelId: IMPL_MODEL_ID,
        },
      ],
    });
    // Unknown stays ABSENT on the row rather than becoming a zero.
    expect(ledger.requests[0].toolUseCount).toBeUndefined();
    expect(ledger.requests[0].toolUseByName).toBeUndefined();
  });
});

// ===========================================================================
// Implementer failure capture: the evidence survives every exit
// ===========================================================================

const liveEnv = {
  RUN_PAID_BENCHMARKS: "true",
  ANTHROPIC_API_KEY: "sk-ant-not-a-real-key",
};

const liveOptions = {
  mode: "live" as const,
  recordPath: RECORD_PATH,
  repoRoot: "/repo",
  checkoutSource: "/repo",
  checkoutDestination: "/tmp/bench",
  limits: { implementationUsd: 10, evaluatorUsd: 6, combinedUsd: 20, maxLiveRuns: 1 },
  declaredBillingMode: "api_credits" as const,
  implementerTranscriptDir: "/transcripts",
};

describe("implementer failure capture", () => {
  it("persists the streams and keeps the full capture when the session exits nonzero with an error result", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: false,
        agentSubtype: "error_during_execution",
        testsPass: true,
      }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    // The streams are on disk regardless of the exit code, redacted. Paths
    // are built with `join` exactly as the pipeline builds them, so this
    // holds on both separators.
    const stdoutPath = join("/transcripts", `${record.runId}-implementer-stdout.jsonl`);
    expect(host.writtenFiles.has(stdoutPath)).toBe(true);
    expect(host.writtenFiles.get(stdoutPath)).toContain("msg_0");
    expect(host.writtenFiles.has(join("/transcripts", `${record.runId}-implementer-stderr.log`))).toBe(true);
    expect(result.log.join("\n")).toContain("implementer streams persisted (exit 1");

    // The failure is FIRST-CLASS: telemetry, ledger and evaluation all exist,
    // the exit status names the failure, and nothing threw.
    expect(result.abortedBecause).toBeNull();
    expect(result.record?.execution?.session?.exitStatus).toBe("error");
    expect(result.record?.execution?.directUsage?.completeness).toBe("complete");
    expect(result.record?.execution?.directUsage?.contamination).toBe("clean");
    // Bad runs are data: a session that errored after doing the work is still
    // measurable; what was truncated (limit_reached) is what is refused.
    expect(result.record?.outcome.status).toBe("measured");
  });

  it("captures usage, telemetry and transcripts when the session TIMES OUT mid-stream with no result event", async () => {
    const record = frozenRecordFixture();
    const truncated = agentStreamJson().split("\n").slice(0, 3).join("\n"); // init + msg_0 + msg_1, no result
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: [
        {
          match: (r) => r.startsWith("claude ") && r.includes("--max-turns") && !r.includes("--allowedTools Read,Grep,Glob"),
          result: { exitCode: -1, timedOut: true, stdout: truncated },
        },
        ...scriptFor({ gitClean: true, testsPass: true }),
      ],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.abortedBecause).toBeNull();
    expect(
      host.writtenFiles.has(join("/transcripts", `${record.runId}-implementer-stdout.jsonl`)),
    ).toBe(true);
    expect(result.record?.execution?.session?.exitStatus).toBe("timeout");
    // What the stream did surface is counted; what it could not prove is a
    // stated refusal, and the outcome is unavailable rather than invented.
    const ledger = result.record?.execution?.directUsage;
    // Both usage-bearing events the truncated stream surfaced are counted
    // (the third row is the evaluator's, which still ran and is accounted).
    expect(ledger?.requests.filter((row) => row.role === "implementer")).toHaveLength(2);
    expect(ledger?.completeness).not.toBe("complete");
    expect(ledger?.refusals.join(" ")).toContain("roll-up");
    expect(result.record?.outcome.status).toBe("unavailable");
  });

  it("survives an outright crash that emits garbage: durable unavailable record, transcripts, no throw", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: [
        {
          match: (r) => r.startsWith("claude ") && r.includes("--max-turns") && !r.includes("--allowedTools Read,Grep,Glob"),
          result: { exitCode: 139, stdout: "Segmentation fault\n" },
        },
        ...scriptFor({ gitClean: true, testsPass: true }),
      ],
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.abortedBecause).toBeNull();
    expect(
      host.writtenFiles.get(join("/transcripts", `${record.runId}-implementer-stdout.jsonl`)),
    ).toContain("Segmentation fault");
    expect(result.record?.outcome.status).toBe("unavailable");
    const blockedOn = (result.record?.outcome as { blockedOn?: string[] }).blockedOn ?? [];
    expect(blockedOn.join(" ")).toContain("no session id");
    // The capture still exists on the envelope — a crash is not an excuse for
    // the ledger to vanish; it is a ledger with refusals.
    expect(result.record?.execution?.directUsage?.refusals.length).toBeGreaterThan(0);
  });

  it("never lets transcript persistence take the run down", async () => {
    const record = frozenRecordFixture();
    const inner = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
    });
    const host: RunnerHost = {
      ...inner,
      writeTextFile: (path, content) => {
        if (path.includes("transcripts")) throw new Error("disk full");
        inner.writeTextFile(path, content);
      },
    };
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.log.join("\n")).toContain("implementer stream persistence FAILED");
    expect(result.abortedBecause).toBeNull();
    expect(result.record?.outcome.status).toBe("measured");
  });

  it("records the harness's own runtime beside the runner version, and omits it when the host cannot say", async () => {
    const record = frozenRecordFixture();
    const withVersion = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
      nodeVersion: "v20.17.0",
    });
    const result = await runBenchmarkPipeline(withVersion, {
      ...liveOptions,
      confirmation: record.runId,
    });
    expect(result.record?.execution?.runnerVersion).toBe(AUTO_RUNNER_VERSION);
    expect(result.record?.execution?.harnessNodeVersion).toBe("v20.17.0");

    const without = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
    });
    const bare = await runBenchmarkPipeline(without, { ...liveOptions, confirmation: record.runId });
    expect(bare.record?.execution?.harnessNodeVersion).toBeUndefined();
  });
});

// ===========================================================================
// Implementer/evaluator separation survives the new fields
// ===========================================================================

describe("separation of implementer and evaluator under instrumentation", () => {
  it("keeps evaluator rows — timestamps, tools and all — out of the task's totals, numerically", () => {
    const ledger = collectDirectUsage({
      runId: RUN_ID,
      sessions: [
        captureFrom(agentStreamJson(), "implementer"),
        captureFrom(evaluatorStreamJson(), "evaluator"),
      ],
    });
    expect(() => DirectUsageLedgerSchema.parse(ledger)).not.toThrow();

    // The evaluator's rows carry the new instrumentation...
    const evaluatorRows = ledger.requests.filter((row) => row.role === "evaluator");
    expect(evaluatorRows).toHaveLength(1);
    expect(evaluatorRows[0].firstEventAt).toBe("2026-08-04T09:20:00.000Z");

    // ...and none of it moves the task's numbers. The identity is numeric:
    // implementer rows alone reproduce `totals`, and the evaluator's tokens
    // appear ONLY in harnessTotals.
    const implementerRows = ledger.requests.filter((row) => row.role === "implementer");
    const sum = (f: (row: (typeof ledger.requests)[number]) => number) =>
      implementerRows.reduce((a, row) => a + f(row), 0);
    expect(ledger.totals.uncachedInputTokens).toBe(sum((r) => r.uncachedInputTokens));
    expect(ledger.totals.cacheCreationInputTokens).toBe(sum((r) => r.cacheCreationInputTokens));
    expect(ledger.totals.cacheReadInputTokens).toBe(sum((r) => r.cacheReadInputTokens));
    expect(ledger.totals.totalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(ledger.harnessTotals.totalTokens).toBe(IMPL_TOTAL_TOKENS + EVAL_TOTAL_TOKENS);
    // Latency never crosses sessions: the evaluator's single row has no
    // implementer row before it to measure from.
    expect(evaluatorRows[0].interResponseLatencyMs).toBeUndefined();
  });

  it("still accepts every committed record and the old row shape without the new fields", () => {
    // The exact shape of every row measured before 2026-08-15.
    expect(() =>
      DirectRequestUsageSchema.parse({
        index: 0,
        runId: RUN_ID,
        sessionId: IMPL_SESSION_ID,
        role: "implementer",
        messageId: "msg_old",
        modelId: "claude-sonnet-5",
        uncachedInputTokens: 2,
        cacheCreationInputTokens: 10_210,
        cacheReadInputTokens: 29_272,
        outputTokens: 5,
        totalTokens: 39_489,
      }),
    ).not.toThrow();

    // And the committed store still reads in full: the read path parses every
    // record against the contract, so a non-additive change would surface as
    // a shrunken store here.
    const measured = readBenchmarkRecords().filter((r) => r.outcome.status === "measured");
    expect(measured.length).toBeGreaterThanOrEqual(14);
  });
});
