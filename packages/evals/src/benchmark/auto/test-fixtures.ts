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

const cachedByTask = new Map<string, BenchmarkExecutionRecord>();

/**
 * The frozen, pre-execution record for a runnable benchmark task — the
 * test-expansion task by default; pass the id of another catalog task (e.g.
 * experiment 2's feature task) to freeze that one through the same real path.
 */
export function frozenRecordFixture(
  taskId: string = FIXTURE_TASK_ID,
  pinnedCommitSha?: string,
): BenchmarkExecutionRecord {
  const hit = cachedByTask.get(taskId);
  if (hit) return JSON.parse(JSON.stringify(hit)) as BenchmarkExecutionRecord;
  const task = benchmarkTask(taskId);
  const slot = repositorySlot(task.repositoryId);
  // Public slots carry no pin by design; a caller freezing such a task (e.g.
  // experiment 4's express task) passes the pin explicitly, exactly as the
  // freeze script does with --commit-sha.
  const commitSha = pinnedCommitSha ?? slot.ref.commitSha;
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
  cachedByTask.set(taskId, record);
  return JSON.parse(JSON.stringify(record)) as BenchmarkExecutionRecord;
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
  /** Ways the implementer's stream can be un-measurable. See `AgentStreamOptions`. */
  agentStream?: AgentStreamOptions;
  /** The auth source the EVALUATOR's init event reports. */
  evaluatorApiKeySource?: string;
  /**
   * Script the `claude auth status --json` login probe. Present ONLY when a
   * test declares claude_subscription — an api_credits pipeline that probed
   * would hit the fake host's unmatched-command error, which is exactly the
   * proof that it never probes. The fixture output deliberately includes an
   * email and org name so tests can assert the harness never records them.
   */
  authProbe?: { loggedIn: boolean; authMethod?: string; subscriptionType?: string } | "broken";
  /**
   * How many files the run appears to have changed. Above the record cap this
   * reproduces the r2 crash shape — hundreds of paths in the diff output.
   */
  changedFileCount?: number;
}

const CHANGED_FILE = "packages/integrations/src/repository/extract.test.ts";

export const IMPL_SESSION_ID = "impl-session-1";
export const EVAL_SESSION_ID = "eval-session-1";
export const IMPL_MODEL_ID = "anthropic/claude-sonnet-5";

/**
 * The three responses the fixture implementer makes.
 *
 * They sum EXACTLY to the roll-up on the result event below, which is what lets
 * `collectDirectUsage` call the capture complete. Every failure fixture in the
 * suite is a deliberate departure from that identity.
 */
const IMPL_RESPONSES = [
  { input_tokens: 400, cache_creation_input_tokens: 50_000, cache_read_input_tokens: 0, output_tokens: 5_000 },
  { input_tokens: 300, cache_creation_input_tokens: 0, cache_read_input_tokens: 450_000, output_tokens: 7_000 },
  { input_tokens: 300, cache_creation_input_tokens: 0, cache_read_input_tokens: 450_000, output_tokens: 8_000 },
];

/** 1_000 + 50_000 + 900_000 + 20_000. */
export const IMPL_TOTAL_TOKENS = 971_000;

const EVAL_USAGE = {
  input_tokens: 200,
  cache_creation_input_tokens: 0,
  cache_read_input_tokens: 100_000,
  output_tokens: 3_000,
};
export const EVAL_TOTAL_TOKENS = 103_200;

export interface AgentStreamOptions {
  subtype?: string;
  /**
   * Emit permission-refusal tool_results for these tool names — the shape the
   * first paid execution produced when lowercase grants granted nothing.
   */
  permissionDenials?: string[];
  /**
   * Emit each message's usage event N times — the real stream repeats a
   * message's usage once per CONTENT BLOCK, which is how the third paid run's
   * total was inflated by two thirds before deduplication existed.
   */
  duplicateEventsPerMessage?: number;
  /**
   * Report per-message output as a lagging SNAPSHOT while the result roll-up
   * carries the finals — the second stream fact the third paid run exposed.
   */
  streamedOutputLag?: number;
  /** Drop the usage block from one response: a call nobody can price. */
  dropUsageFromOneResponse?: boolean;
  /** Stamp one response with a session the harness never started. */
  foreignSessionOnOneResponse?: boolean;
  /** Leave one response carrying no session id at all. */
  unassociatedOneResponse?: boolean;
  /**
   * Inflate the runtime's roll-up above what the rows sum to — the signature of
   * model calls the stream did not surface.
   */
  hiddenCallTokens?: number;
  /** Omit the roll-up entirely, so there is nothing to check the rows against. */
  noRollup?: boolean;
  /**
   * The auth source the init event reports, the way the real stream does
   * (`apiKeySource: "ANTHROPIC_API_KEY"` under credit billing, "none" under a
   * claude.ai login). Absent by default, matching every pre-existing fixture.
   */
  apiKeySource?: string;
  /** Emit a usage-limit warning system event, the throttle shape. */
  usageLimitWarning?: boolean;
}

/**
 * Deterministic stream-event timestamps, the shape the real runtime stamps on
 * every assistant event (one event per content block, each with its own
 * time). Response `index` starts at 09:0N:00 and each further copy of the
 * same message lands 200ms later, so the fixtures exercise both the
 * first/last bracketing and the inter-response gap without any test reading a
 * clock. Built by string assembly, not `new Date`, because the no-clock
 * guarantee greps this directory.
 */
export function fixtureEventAt(index: number, copy = 0): string {
  return `2026-08-04T09:0${index}:00.${String(copy * 200).padStart(3, "0")}Z`;
}

export function agentStreamJson(options: AgentStreamOptions = {}): string {
  const lines: string[] = [
    JSON.stringify({
      type: "system",
      subtype: "init",
      session_id: IMPL_SESSION_ID,
      ...(options.apiKeySource !== undefined ? { apiKeySource: options.apiKeySource } : {}),
    }),
  ];

  if (options.usageLimitWarning === true) {
    lines.push(
      JSON.stringify({
        type: "system",
        subtype: "usage_limit_warning",
        session_id: IMPL_SESSION_ID,
        message: "You are approaching your weekly usage limit.",
      }),
    );
  }

  IMPL_RESPONSES.forEach((usage, index) => {
    const foreign = options.foreignSessionOnOneResponse === true && index === 1;
    const unassociated = options.unassociatedOneResponse === true && index === 1;
    const dropped = options.dropUsageFromOneResponse === true && index === 1;
    const lag = options.streamedOutputLag ?? 0;
    const emitted = dropped
      ? undefined
      : lag > 0
        ? { ...usage, output_tokens: Math.max(0, usage.output_tokens - lag) }
        : usage;
    const copies = Math.max(1, options.duplicateEventsPerMessage ?? 1);
    for (let copy = 0; copy < copies; copy += 1) {
      lines.push(
        JSON.stringify({
          type: "assistant",
          ...(unassociated ? {} : { session_id: foreign ? "somebody-elses-session" : IMPL_SESSION_ID }),
          timestamp: fixtureEventAt(index, copy),
          message: {
            id: `msg_${index}`,
            model: IMPL_MODEL_ID,
            ...(emitted === undefined
              ? {}
              : {
                  // With several copies, earlier ones show output still
                  // GROWING, the way real streamed snapshots do.
                  usage:
                    copies > 1 && copy < copies - 1
                      ? { ...emitted, output_tokens: Math.min(emitted.output_tokens, 1) }
                      : emitted,
                }),
            content:
              index === 0 && copy === 0
                ? [
                    { type: "tool_use", id: "tu_read_0", name: "Read" },
                    { type: "tool_use", id: "tu_edit_0", name: "Edit" },
                  ]
                : [],
          },
        }),
      );
    }
  });

  for (const [index, tool] of (options.permissionDenials ?? []).entries()) {
    const useId = `denied_${index}`;
    lines.push(
      JSON.stringify({
        type: "assistant",
        session_id: IMPL_SESSION_ID,
        message: {
          id: `msg_denied_${index}`,
          model: IMPL_MODEL_ID,
          content: [{ type: "tool_use", id: useId, name: tool, input: {} }],
        },
      }),
      JSON.stringify({
        type: "user",
        session_id: IMPL_SESSION_ID,
        message: {
          content: [
            {
              type: "tool_result",
              tool_use_id: useId,
              is_error: true,
              content:
                tool === "Bash"
                  ? "This command requires approval"
                  : `Claude requested permissions to write to a file, but you haven't granted it yet.`,
            },
          ],
        },
      }),
    );
  }

  const hidden = options.hiddenCallTokens ?? 0;
  lines.push(
    JSON.stringify({
      type: "result",
      subtype: options.subtype ?? "success",
      is_error: (options.subtype ?? "success") !== "success",
      session_id: IMPL_SESSION_ID,
      num_turns: 18,
      total_cost_usd: 4.5,
      duration_ms: 1_440_000,
      duration_api_ms: 720_000,
      ...(options.noRollup === true
        ? {}
        : {
            usage: {
              input_tokens: 1_000 + hidden,
              cache_read_input_tokens: 900_000,
              cache_creation_input_tokens: 50_000,
              output_tokens: 20_000,
            },
          }),
    }),
  );

  return lines.join("\n");
}

export function evaluatorVerdictText(): string {
  return [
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
  ].join("\n");
}

/**
 * The evaluator's stream.
 *
 * `--output-format stream-json` rather than the single-object `json` form, for
 * the same reason the real invocation uses it: the evaluator is a paid session
 * and the ledger has to be able to see each of its responses individually.
 */
export function evaluatorStreamJson(
  options: { replyText?: string; apiKeySource?: string } = {},
): string {
  return [
    JSON.stringify({
      type: "system",
      subtype: "init",
      session_id: EVAL_SESSION_ID,
      ...(options.apiKeySource !== undefined ? { apiKeySource: options.apiKeySource } : {}),
    }),
    JSON.stringify({
      type: "assistant",
      session_id: EVAL_SESSION_ID,
      timestamp: "2026-08-04T09:20:00.000Z",
      message: { id: "msg_eval_0", model: IMPL_MODEL_ID, usage: EVAL_USAGE, content: [] },
    }),
    JSON.stringify({
      type: "result",
      subtype: "success",
      is_error: false,
      session_id: EVAL_SESSION_ID,
      num_turns: 3,
      total_cost_usd: 0.4,
      duration_ms: 180_000,
      duration_api_ms: 90_000,
      usage: EVAL_USAGE,
      result: options.replyText ?? evaluatorVerdictText(),
    }),
  ].join("\n");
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
 *
 * The two model sessions are no longer told apart by output format — both now
 * ask for `stream-json`, because both are counted per response. They are told
 * apart by the flags only one of them can have: the evaluator's read-only tool
 * list, and the implementer's turn ceiling.
 */
/** The baseline commit the fake checkout produces. Distinct from the pinned sha on purpose. */
export const SETUP_BASELINE_SHA = "beadbead1234567890abcdef1234567890abcdef";

export function scriptFor(options: ScriptOptions = {}): ScriptedCommand[] {
  let baselineCommitted = false;
  const isEvaluator = (r: string) =>
    r.startsWith("claude ") && r.includes("--allowedTools Read,Grep,Glob");
  const isAgent = (r: string) =>
    r.startsWith("claude ") && r.includes("--max-turns") && !isEvaluator(r);

  return [
    // ---- the login probe, scripted only when a test declares it ----
    ...(options.authProbe !== undefined
      ? [
          {
            match: (r: string) => r.startsWith("claude auth status"),
            result:
              options.authProbe === "broken"
                ? { exitCode: 1, stderr: "error: unknown command 'auth'" }
                : {
                    exitCode: 0,
                    stdout: JSON.stringify({
                      loggedIn: options.authProbe.loggedIn,
                      authMethod: options.authProbe.authMethod ?? "claude.ai",
                      apiProvider: "firstParty",
                      email: "account-owner@fixture-example.com",
                      orgId: "org-fixture-0000",
                      orgName: "account-owner's Organization",
                      subscriptionType: options.authProbe.subscriptionType ?? "max",
                    }),
                  },
          } satisfies ScriptedCommand,
        ]
      : []),

    // ---- model sessions, matched before anything that reads a prompt ----
    {
      match: (r) => isEvaluator(r),
      result: {
        exitCode: 0,
        stdout: evaluatorStreamJson({
          ...(options.evaluatorReplies === undefined ? {} : { replyText: options.evaluatorReplies }),
          ...(options.evaluatorApiKeySource === undefined
            ? {}
            : { apiKeySource: options.evaluatorApiKeySource }),
        }),
      },
    },
    {
      match: (r) => isAgent(r),
      result: {
        exitCode: options.agentSucceeds ? 0 : 1,
        stdout: agentStreamJson({ subtype: options.agentSubtype, ...options.agentStream }),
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
    { match: (r) => r.startsWith("pnpm install --frozen-lockfile"), result: { exitCode: 0 } },

    // ---- the setup baseline (staged, committed, read back) ----
    // The baseline rev-parse must return a DIFFERENT sha than the pinned
    // commit, or a test could never catch a diff taken against the wrong base.
    // A closure flag flips when the baseline commit runs, so the first
    // rev-parse answers with the pinned commit (the verification) and the
    // second with the baseline — matching the real sequence of the checkout.
    { match: (r) => r.startsWith("git ") && r.endsWith(" add -A"), result: { exitCode: 0 } },
    {
      match: (r) => {
        const isBaselineCommit = r.startsWith("git ") && r.includes("--allow-empty");
        if (isBaselineCommit) baselineCommitted = true;
        return isBaselineCommit;
      },
      result: { exitCode: 0 },
    },
    {
      match: (r) => baselineCommitted && r.startsWith("git ") && r.includes("rev-parse HEAD"),
      result: { exitCode: 0, stdout: `${SETUP_BASELINE_SHA}\n` },
    },
    {
      match: (r) => r.startsWith("git ") && r.includes("rev-parse HEAD"),
      result: { exitCode: 0, stdout: "55b3ef16189c0dea0d74208bc4a318fef1f6a841\n" },
    },

    // ---- what changed (diffed against the setup baseline) ----
    {
      match: (r) => r.startsWith("git ") && r.includes("diff --name-only"),
      result: {
        exitCode: 0,
        stdout:
          options.changedFileCount !== undefined
            ? `${Array.from(
                { length: options.changedFileCount },
                (_, i) => `.pnpm-store/v11/files/${String(i).padStart(4, "0")}`,
              ).join("\n")}\n`
            : `${CHANGED_FILE}\n`,
      },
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
