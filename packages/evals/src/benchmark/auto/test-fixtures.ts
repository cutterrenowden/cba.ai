/**
 * Fixtures for the automated runner's suite.
 *
 * `frozenRecordFixture` builds the record through the REAL freeze path —
 * manifest, forecast from the real engine, `unavailableRunner` — rather than
 * hand-authoring one. A hand-authored fixture would keep passing after a
 * change to the forecast shape that would break the actual flow, which is the
 * failure mode a benchmark harness can least afford.
 *
 * `scriptFor` is the fake host's command table for a full live run. Every
 * command the pipeline can issue has an entry; anything unmatched throws, so a
 * pipeline that grew a new shell-out fails the suite instead of silently
 * getting a default.
 */
import { PLAN_ENGINE_VERSION } from "@cba/core";
import type { BenchmarkExecutionRecord } from "@cba/contracts";

import { buildRunManifest } from "../manifest";
import { forecastForManifest } from "../forecast";
import { repositorySlot } from "../repositories";
import { assembleRecord } from "../runner";
import { benchmarkTask } from "../tasks";
import type { ScriptedCommand } from "./fake-host";

export const FIXTURE_TASK_ID = "cba-globtoregexp-test-expansion";

let cached: BenchmarkExecutionRecord | null = null;

/** The frozen, pre-execution record for the one runnable benchmark task. */
export function frozenRecordFixture(): BenchmarkExecutionRecord {
  if (cached) return JSON.parse(JSON.stringify(cached)) as BenchmarkExecutionRecord;
  const task = benchmarkTask(FIXTURE_TASK_ID);
  const slot = repositorySlot(task.repositoryId);
  const commitSha = slot.ref.commitSha;
  if (!commitSha) {
    throw new Error(
      `the fixture task's repository slot "${slot.ref.id}" is not pinned; the automated runner's suite needs a pinned commit to exercise the checkout step`,
    );
  }

  const manifest = buildRunManifest({
    task,
    commitSha,
    agentConfig: {
      agentId: "claude-code",
      agentVersion: "2.1.222",
      modelId: "anthropic/claude-sonnet-5",
      maxConcurrentAgents: 1,
      toolsEnabled: ["read", "edit", "write", "bash", "grep", "glob"],
      promptCachingEnabled: true,
    },
    strategy: {
      templateId: "ai_heavy",
      plannedAgents: 1,
      plannedDurationDays: 1,
      plannedRepetitions: 1,
      humanInLoop: false,
      reviewPolicy: "tests_only",
      environment: "local_container",
    },
    repetitionIndex: 1,
    createdAt: "2026-08-04T00:00:00Z",
  });

  const { forecast } = forecastForManifest(manifest, {
    pricing: { inputPer1M: 3, outputPer1M: 15 },
    engineVersion: PLAN_ENGINE_VERSION,
  });

  // `assembleRecord` rather than `runBenchmark`: it is the synchronous half of
  // the same path (the async half is only awaiting the runner's outcome), and a
  // synchronous fixture keeps `await` out of every `describe` that needs one.
  const record = assembleRecord(
    {
      manifest,
      forecast,
      capturedAt: "2026-08-04T00:00:00Z",
      recordedAt: "2026-08-04T00:00:00Z",
    },
    {
      status: "unavailable",
      reason:
        "Frozen before execution. The inputs and the forecast in this record are final; the outcome is unavailable because no agent has been run against this checkout.",
      blockedOn: ["run the agent against the pinned checkout and attach an outcome"],
      attemptedSources: [],
    },
    { evidenceClass: "measured" },
  );
  cached = record;
  return JSON.parse(JSON.stringify(cached)) as BenchmarkExecutionRecord;
}

// ---------------------------------------------------------------------------
// The fake host's command table
// ---------------------------------------------------------------------------

export interface ScriptOptions {
  gitClean?: boolean;
  agentSucceeds?: boolean;
  /** `result.subtype`, so a turn-limit stop can be simulated. */
  agentSubtype?: string;
  testsPass?: boolean;
  /** Raw text the evaluator session replies with. */
  evaluatorReplies?: string;
}

const CHANGED_FILE = "packages/integrations/src/repository/extract.test.ts";

export function agentStreamJson(options: { subtype?: string } = {}): string {
  return [
    JSON.stringify({ type: "system", subtype: "init", session_id: "impl-session-1" }),
    JSON.stringify({
      type: "assistant",
      session_id: "impl-session-1",
      message: { content: [{ type: "tool_use", name: "Read" }, { type: "tool_use", name: "Edit" }] },
    }),
    JSON.stringify({
      type: "result",
      subtype: options.subtype ?? "success",
      is_error: (options.subtype ?? "success") !== "success",
      session_id: "impl-session-1",
      num_turns: 18,
      total_cost_usd: 4.5,
      duration_ms: 1_440_000,
      duration_api_ms: 720_000,
      usage: {
        input_tokens: 1_000,
        cache_read_input_tokens: 900_000,
        cache_creation_input_tokens: 50_000,
        output_tokens: 20_000,
      },
    }),
  ].join("\n");
}

export function evaluatorVerdictJson(): string {
  return JSON.stringify({
    type: "result",
    subtype: "success",
    session_id: "eval-session-1",
    result: [
      "```json",
      JSON.stringify({
        taskCompleted: true,
        completedScopeFraction: 1,
        criteria: [0, 1, 2, 3, 4].map((index) => ({
          index,
          status: "passed",
          evidence: "observed in the diff and the command output",
        })),
        unrelatedFileChanges: [],
        findings: ["the diff adds four table-driven cases and touches one file"],
      }),
      "```",
    ].join("\n"),
  });
}

/**
 * Matchers are anchored on the BINARY first.
 *
 * Not tidiness: an evaluator invocation carries the task's acceptance criteria
 * inside its prompt, and those criteria are themselves shell commands. A
 * matcher that looked for `@cba/integrations test` anywhere in the rendered
 * argv would capture the evaluator session and hand it a test report instead
 * of letting it reply — which is exactly the bug this ordering exists to make
 * impossible.
 */
export function scriptFor(options: ScriptOptions = {}): ScriptedCommand[] {
  const isAgent = (r: string) => r.startsWith("claude ") && r.includes("--output-format stream-json");
  const isEvaluator = (r: string) => r.startsWith("claude ") && r.includes("--output-format json");

  return [
    // ---- model sessions, matched before anything that reads a prompt ----
    {
      match: (r) => isAgent(r),
      result: {
        exitCode: options.agentSucceeds ? 0 : 1,
        stdout: agentStreamJson({ subtype: options.agentSubtype }),
      },
    },
    {
      match: (r) => isEvaluator(r),
      result: {
        exitCode: 0,
        stdout:
          options.evaluatorReplies === undefined
            ? evaluatorVerdictJson()
            : JSON.stringify({ session_id: "eval-session-1", result: options.evaluatorReplies }),
      },
    },

    // ---- frozen-record verification ----
    {
      match: (r) => r.startsWith("git ") && r.includes("ls-files --error-unmatch"),
      result: { exitCode: options.gitClean === false ? 1 : 0 },
    },
    { match: (r) => r.startsWith("git ") && r.includes("status --porcelain"), result: { exitCode: 0, stdout: "" } },
    { match: (r) => r.startsWith("git log"), result: { exitCode: 0, stdout: "abc1234\n" } },

    // ---- the isolated checkout ----
    { match: (r) => r.startsWith("git ") && r.includes("clone --no-checkout"), result: { exitCode: 0 } },
    { match: (r) => r.startsWith("git ") && r.includes("checkout --detach"), result: { exitCode: 0 } },
    {
      match: (r) => r.startsWith("git ") && r.includes("rev-parse HEAD"),
      result: { exitCode: 0, stdout: "55b3ef16189c0dea0d74208bc4a318fef1f6a841\n" },
    },
    { match: (r) => r.startsWith("pnpm install --frozen-lockfile"), result: { exitCode: 0 } },

    // ---- what changed ----
    {
      match: (r) => r.startsWith("git ") && r.includes("diff --name-only"),
      result: { exitCode: 0, stdout: `${CHANGED_FILE}\n` },
    },
    { match: (r) => r.startsWith("git ") && r.includes("ls-files --others"), result: { exitCode: 0, stdout: "" } },

    // ---- acceptance ----
    {
      match: (r) => r.startsWith("pnpm ") && r.includes("@cba/integrations test"),
      result: {
        exitCode: options.testsPass ? 0 : 1,
        stdout: options.testsPass ? "Tests  51 passed (51)" : "Tests  2 failed | 44 passed (46)",
      },
    },
    { match: (r) => r.startsWith("pnpm ") && r.includes("@cba/integrations run build"), result: { exitCode: 0 } },

    // ---- the diff the evaluator reads (`git diff <sha>` alone; matched last) ----
    {
      match: (r) => r.startsWith("git ") && r.includes(" diff "),
      result: {
        exitCode: 0,
        stdout: `--- a/${CHANGED_FILE}\n+++ b/${CHANGED_FILE}\n+  it("matches a nested file", () => {});\n`,
      },
    },
  ];
}
