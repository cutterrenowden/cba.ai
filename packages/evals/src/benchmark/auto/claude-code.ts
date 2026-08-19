/**
 * INVOKING CLAUDE CODE NONINTERACTIVELY, AND READING WHAT IT SAYS BACK.
 *
 * ===========================================================================
 * THE FLAG TABLE IS THE HONEST PART
 * ===========================================================================
 *
 * The record's `agentConfig` says which model, how many concurrent agents,
 * which tools, and whether prompt caching is on. Some of those map to a CLI
 * flag that ENFORCES them; some do not. Pretending otherwise would let a
 * record claim it ran with one concurrent agent when nothing constrained it.
 *
 * So every field is declared with how it is honoured:
 *
 *   enforced      a flag exists and is passed; the runtime obeys it
 *   declared_only recorded in the manifest, not enforceable by the CLI
 *   refused       the configuration cannot be produced, and the run stops
 *
 * `promptCachingEnabled: false` is `refused` rather than `declared_only`, and
 * that is the whole point of the distinction: caching changes token
 * composition by an order of magnitude, so a run that could not turn it off
 * must not quietly proceed as though it had.
 *
 * ===========================================================================
 * THE ARGV IS PRINTED BEFORE IT IS PAID FOR
 * ===========================================================================
 *
 * Flag spellings drift between CLI versions, and this repository cannot verify
 * against an installed binary without running one. So `buildAgentInvocation`
 * is pure, a dry run prints the exact argv, and the operator checks it against
 * their `claude --help` before authorising a live run. A wrong flag then costs
 * an immediate non-zero exit rather than a half-configured billable session.
 *
 * ===========================================================================
 * PARSING IS TOLERANT ABOUT SHAPE AND STRICT ABOUT ABSENCE
 * ===========================================================================
 *
 * `parseStreamJson` skips lines it cannot read and COUNTS them. What it will
 * not do is substitute zero for a field the stream did not carry: a run whose
 * usage the runtime never reported has `usage: null`, not a row of zeroes,
 * because a zero here reads as "this session consumed nothing".
 *
 * ===========================================================================
 * EVERY RESPONSE IS KEPT, NOT JUST THE TOTAL
 * ===========================================================================
 *
 * The stream carries `assistant` events with per-message `usage`. Two facts
 * about that stream, both learned from the first two paid executions rather
 * than from documentation, decide how it must be read:
 *
 *   ONE API MESSAGE, MANY EVENTS. The CLI emits one assistant event per
 *   CONTENT BLOCK of the same message, each repeating the message's usage.
 *   Counting events counts the same response once per block — the first
 *   measured run inflated its token total 66% exactly this way. Responses are
 *   therefore deduplicated by `message.id`.
 *
 *   STREAMED OUTPUT COUNTS ARE SNAPSHOTS. Each event's `output_tokens` is the
 *   count AS OF THAT MOMENT; even the last event for a message can lag its
 *   final figure by thousands of tokens. Input and cache figures are stable
 *   across a message's events. The FINAL per-message output exists only in
 *   aggregate, in the result event's roll-up (which equals the sum of final
 *   per-message usage). So a row's `outputTokens` is an observed LOWER BOUND,
 *   and `rollupUsage` carries the runtime's final components so the ledger can
 *   take output from the one place the final figure exists.
 *
 * `rollupTotalTokens` stays alongside rather than instead: the row-level
 * input+cache identity against the roll-up is the only local proof that the
 * harness saw every call, and `direct-usage.ts` refuses the run without it.
 */
import type {
  AgentReportedUsage,
  AgentSessionExitStatus,
  BenchmarkAgentConfig,
} from "@cba/contracts";

import { BENCHMARK_ROLE_ENV_VAR, BENCHMARK_RUN_ID_ENV_VAR, type CommandSpec } from "./host";
import type { BillingMode } from "./cost-guard";
import { redactSecrets } from "./credentials";

// ---------------------------------------------------------------------------
// Configuration -> command line
// ---------------------------------------------------------------------------

export type FlagHonouring = "enforced" | "declared_only" | "refused";

export interface FlagMapping {
  configField: keyof BenchmarkAgentConfig | "prompt" | "outputFormat";
  honouring: FlagHonouring;
  /** The argv fragment, when there is one. */
  argv: string[];
  /** Why it is honoured that way. Rendered into the record. */
  because: string;
}

export interface AgentInvocation {
  spec: CommandSpec;
  mappings: FlagMapping[];
  /** Reasons the invocation cannot be built. Non-empty means do not run. */
  refusals: string[];
  /** The argv as a single readable line, for a human to check before paying. */
  rendered: string;
}

export interface BuildInvocationOptions {
  agentConfig: BenchmarkAgentConfig;
  /** The task statement, verbatim from the frozen record. */
  prompt: string;
  /**
   * The run this session's calls are charged to. Required, not optional: an
   * unassociated session is one the ledger has to refuse, so there is no useful
   * invocation without it.
   */
  runId: string;
  cwd: string;
  /** Binary name. Overridable so a test never depends on one being installed. */
  binary?: string;
  /**
   * Stopping policy. A benchmark with no turn ceiling has no worst case, and
   * the cost guard cannot check a worst case that does not exist.
   */
  maxTurns: number;
  outputFormat?: "stream-json" | "json";
  timeoutMs?: number;
  /**
   * The billing route the run was authorised under. `claude_subscription`
   * strips ANTHROPIC_API_KEY from THIS child's environment so the CLI
   * authenticates with the machine's claude.ai login; every other value
   * leaves the environment exactly as before.
   */
  billingMode?: BillingMode;
}

export const DEFAULT_AGENT_BINARY = "claude";
export const DEFAULT_MAX_TURNS = 60;

export function buildAgentInvocation(options: BuildInvocationOptions): AgentInvocation {
  const config = options.agentConfig;
  const format = options.outputFormat ?? "stream-json";
  const mappings: FlagMapping[] = [];
  const refusals: string[] = [];
  const args: string[] = [];

  // ---- prompt: noninteractive, from the record, verbatim ------------------
  args.push("-p", options.prompt);
  mappings.push({
    configField: "prompt",
    honouring: "enforced",
    argv: ["-p", "<task statement>"],
    because:
      "The task statement is passed verbatim from the frozen record. Nothing rewrites, summarises or appends to it — a run against a paraphrased prompt is a run of a different task.",
  });

  // ---- output format ------------------------------------------------------
  args.push("--output-format", format);
  if (format === "stream-json") args.push("--verbose");
  mappings.push({
    configField: "outputFormat",
    honouring: "enforced",
    argv: ["--output-format", format, ...(format === "stream-json" ? ["--verbose"] : [])],
    because:
      "Structured output is the only way to obtain the session id, turn count and the runtime's own usage report without scraping human-readable text.",
  });

  // ---- model --------------------------------------------------------------
  args.push("--model", config.modelId);
  mappings.push({
    configField: "modelId",
    honouring: "enforced",
    argv: ["--model", config.modelId],
    because: "The model is a first-class flag and the runtime obeys it.",
  });

  // ---- tools --------------------------------------------------------------
  if (config.toolsEnabled.length > 0) {
    args.push("--allowedTools", config.toolsEnabled.join(","));
    mappings.push({
      configField: "toolsEnabled",
      honouring: "enforced",
      argv: ["--allowedTools", config.toolsEnabled.join(",")],
      because:
        "Tool permissions bound what the agent can touch, and therefore bound the change surface an evaluator is later asked to score.",
    });
  } else {
    refusals.push(
      "agentConfig.toolsEnabled is empty. An agent with no tools cannot edit a repository, so either the configuration is wrong or the task is not an implementation task.",
    );
  }

  // ---- stopping policy ----------------------------------------------------
  args.push("--max-turns", String(options.maxTurns));
  mappings.push({
    configField: "outputFormat",
    honouring: "enforced",
    argv: ["--max-turns", String(options.maxTurns)],
    because:
      "A turn ceiling is what gives the run a worst case. A session that hit it is recorded as `limit_reached` and is a truncation, not the cost of the task.",
  });

  // ---- prompt caching -----------------------------------------------------
  if (config.promptCachingEnabled) {
    mappings.push({
      configField: "promptCachingEnabled",
      honouring: "declared_only",
      argv: [],
      because:
        "Prompt caching is on by default in this runtime and there is no flag that turns it on more. The record states it was on; nothing here enforced it, and the record says so.",
    });
  } else {
    refusals.push(
      "agentConfig.promptCachingEnabled is false, and this runner has no way to disable prompt caching in the CLI. Caching moves token composition by an order of magnitude, so the run is refused rather than executed under a configuration the record misdescribes.",
    );
    mappings.push({
      configField: "promptCachingEnabled",
      honouring: "refused",
      argv: [],
      because: "Cannot be disabled from the command line; see the refusal.",
    });
  }

  // ---- concurrency --------------------------------------------------------
  if (config.maxConcurrentAgents === 1) {
    mappings.push({
      configField: "maxConcurrentAgents",
      honouring: "enforced",
      argv: [],
      because:
        "One CLI invocation is one agent session. Single-agent concurrency is enforced by construction — this runner spawns exactly one process — rather than by a flag.",
    });
  } else {
    mappings.push({
      configField: "maxConcurrentAgents",
      honouring: "declared_only",
      argv: [],
      because:
        "The runtime may spawn subagents of its own accord; no CLI flag caps concurrency. The record carries the PLANNED figure, and `observedConcurrentAgents` on the session telemetry is the only figure that describes what happened.",
    });
  }

  if (config.extendedThinking !== undefined) {
    mappings.push({
      configField: "extendedThinking",
      honouring: "declared_only",
      argv: [],
      because:
        "Recorded in the manifest. Not passed, because a thinking-budget flag that differs between CLI versions would silently change token composition between two runs that claim to be repetitions.",
    });
  }

  if (options.runId.trim().length === 0) {
    refusals.push(
      "no run id was supplied for this session. Every model call this harness makes is charged to a run; a session nobody can associate with one cannot be measured, and starting it anyway would spend money on a number that has to be thrown away.",
    );
  }

  const spec: CommandSpec = {
    command: options.binary ?? DEFAULT_AGENT_BINARY,
    args,
    cwd: options.cwd,
    // Identifiers, not credentials — and in the environment rather than argv,
    // because argv is world-readable in the process table.
    env: {
      [BENCHMARK_RUN_ID_ENV_VAR]: options.runId,
      [BENCHMARK_ROLE_ENV_VAR]: "implementer",
    },
    // The billing-route strip: the FULL token family (key, bearer, header
    // injection, third-party routers), only under claude_subscription, only
    // this child. The record's `billingRoute` carries the proof.
    ...(options.billingMode === "claude_subscription"
      ? { omitEnv: [...SUBSCRIPTION_STRIPPED_ENV_VARS] }
      : {}),
    timeoutMs: options.timeoutMs,
  };

  return {
    spec,
    mappings,
    refusals,
    rendered: renderInvocation(spec),
  };
}

/** The argv as one line, with the prompt elided and any credential redacted. */
export function renderInvocation(spec: CommandSpec): string {
  const parts: string[] = [spec.command];
  for (let index = 0; index < spec.args.length; index += 1) {
    const arg = spec.args[index];
    if (arg === "-p" && index + 1 < spec.args.length) {
      parts.push("-p", "<task statement from the frozen record>");
      index += 1;
      continue;
    }
    parts.push(/\s/.test(arg) ? JSON.stringify(arg) : arg);
  }
  return redactSecrets(parts.join(" "));
}

// ---------------------------------------------------------------------------
// Output -> telemetry
// ---------------------------------------------------------------------------

/**
 * ONE MODEL RESPONSE, as the runtime reported it.
 *
 * Deliberately not `AgentReportedUsage`: every field here is REQUIRED and
 * defaults to zero, because a per-response row is only useful if it can be
 * summed, and an optional field would make every sum a judgement call. The
 * absence of the whole row is how "the runtime told us nothing" is expressed.
 */
export interface CapturedResponse {
  /** Position in the stream, 0-based. */
  index: number;
  /** The session the event claimed. Null when the event carried none. */
  sessionId: string | null;
  /** The provider's response id, when the event carried one. */
  messageId: string | null;
  modelId: string | null;
  uncachedInputTokens: number;
  cacheCreationInputTokens: number;
  cacheReadInputTokens: number;
  outputTokens: number;
  totalTokens: number;
  /**
   * The subagent task this response belongs to (`parent_tool_use_id` on its
   * events), null for the main conversation chain. Load-bearing for the
   * completeness proof: the runtime's `result.usage` roll-up covers the MAIN
   * CHAIN ONLY, so sidechain rows must be verified against the per-model
   * roll-up instead (sub-c1, 2026-08-17).
   */
  parentToolUseId: string | null;
  /**
   * The FIRST and LAST stream-event timestamps observed for this response.
   * The runtime stamps each event (one per content block) with its own
   * timestamp, so these bracket the interval over which the response was seen
   * arriving. Null — never a made-up time — when the stream carried no
   * timestamp, which is how every record before 2026-08-15 reads.
   */
  firstEventAt: string | null;
  lastEventAt: string | null;
  /**
   * `tool_use` blocks on THIS response's content, deduplicated by block id so
   * a runtime that re-emits an event cannot double count a call. Null when
   * the stream never surfaced this response's content (unknown is not zero);
   * 0 when content was seen and carried no tool call.
   */
  toolUseCount: number | null;
  toolUseByName: Record<string, number> | null;
}

export interface ParsedAgentRun {
  sessionId: string | null;
  turnCount: number | null;
  reportedCostUsd: number | null;
  durationMs: number | null;
  apiDurationMs: number | null;
  exitStatus: AgentSessionExitStatus;
  /** Null when the stream carried no usage at all. Never a row of zeroes. */
  usage: AgentReportedUsage | null;
  /** The final reply text, from the `result` event. Null when it carried none. */
  resultText: string | null;
  /**
   * One row per API MESSAGE — deduplicated by `message.id`, because the
   * stream emits one event per content block. `outputTokens` on a row is the
   * best streamed snapshot (a lower bound on the final figure).
   */
  responses: CapturedResponse[];
  /**
   * Distinct assistant MESSAGES that carried no usage on any of their events.
   * A gap in the ledger, counted rather than skipped.
   */
  responsesWithoutUsage: number;
  /**
   * The runtime's own end-of-session total, from the `result` event ALONE.
   * Null when the result event carried no usage. Never the accumulated figure —
   * the value of this field is that it was computed independently of the rows.
   */
  rollupTotalTokens: number | null;
  /**
   * The roll-up's components. The only place final OUTPUT tokens exist — the
   * per-row figures are streamed snapshots — so the ledger takes its output
   * aggregate from here, stated as such on the record.
   *
   * COVERS THE MAIN CHAIN ONLY: a session that spawned subagent tasks
   * consumed more than this says, and the sidechain's share exists only in
   * `modelUsageRollup` (proven against the persisted sub-c1 evaluator stream,
   * where the main-chain rows equal this figure token for token).
   */
  rollupUsage: {
    uncachedInputTokens: number;
    cacheCreationInputTokens: number;
    cacheReadInputTokens: number;
    outputTokens: number;
  } | null;
  /**
   * The runtime's per-model end-of-session totals (`result.modelUsage`),
   * which — unlike `rollupUsage` — cover EVERYTHING: main chain, subagent
   * sidechains, and background calls (e.g. haiku title generation) that
   * produce no stream rows at all. The authoritative whole-session figure,
   * and the only place a sidechain-bearing capture can be checked against.
   */
  modelUsageRollup: Array<{
    modelId: string;
    uncachedInputTokens: number;
    cacheCreationInputTokens: number;
    cacheReadInputTokens: number;
    outputTokens: number;
    reportedCostUsd: number | null;
  }> | null;
  /**
   * The last `rate_limit_event` the stream carried, rendered compactly
   * (status, limit type, overage posture). Subscription-regime quota
   * telemetry; null when the stream carried none.
   */
  lastRateLimitStatus: string | null;
  /**
   * The auth source the runtime's init event reported for this session, e.g.
   * "ANTHROPIC_API_KEY" or "none" (claude.ai login). Null when the stream
   * carried none. One half of the billing-route proof.
   */
  apiKeySource: string | null;
  /**
   * Rate-limit / usage-limit signals detected in the stream's system and
   * (error) result events. Assistant prose is deliberately NOT scanned — a
   * model discussing rate limiting in code must not read as a throttled
   * session. Capped at 10; each entry names where it was seen.
   */
  throttleEvents: string[];
  toolCallCount: number | null;
  toolCallsByName: Record<string, number> | null;
  /**
   * Tool calls the permission system REFUSED, total and by tool name.
   *
   * Counted from `tool_result` errors whose text is a permission refusal. The
   * distinction the validity gate draws — a denial of a tool the frozen config
   * meant to grant is a broken harness; a denial of one it never granted is
   * ordinary agent behaviour — needs the names, not just a count.
   */
  toolDenialCount: number;
  toolDenialsByName: Record<string, number>;
  /** Events successfully read. */
  eventCount: number;
  /** Lines that were not JSON. Counted, never silently dropped. */
  unparsedLineCount: number;
  warnings: string[];
}

interface UsageBlock {
  input_tokens?: number;
  output_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readUsageBlock(value: unknown): UsageBlock | null {
  if (!value || typeof value !== "object") return null;
  const block = value as Record<string, unknown>;
  const keys = [
    "input_tokens",
    "output_tokens",
    "cache_creation_input_tokens",
    "cache_read_input_tokens",
  ] as const;
  const out: UsageBlock = {};
  let any = false;
  for (const key of keys) {
    const n = numberOrNull(block[key]);
    if (n !== null) {
      out[key] = n;
      any = true;
    }
  }
  return any ? out : null;
}

/**
 * Map a `result` event to an exit status.
 *
 * `error_max_turns` is deliberately NOT folded into `error`: a session that
 * stopped at its turn ceiling produced a truncated execution whose token total
 * is a floor, and treating it as a failed run would let it into the corpus as
 * though the number described the task.
 */
/**
 * The spellings the installed CLI uses when its permission system refuses a
 * tool call. All three were observed verbatim in the first paid execution's
 * transcript: "This command requires approval" (Bash), "Claude requested
 * permissions to write to ..." (Write/Edit), and the generic grant phrasing.
 */
const PERMISSION_REFUSAL =
  /requires approval|requested permissions|hasn'?t? been granted|haven'?t granted|permission to use/i;

/**
 * Spellings of a provider throttle or plan usage limit. Deliberately broad on
 * vocabulary and narrow on WHERE it is applied (system events, error results,
 * stderr) — never on assistant prose.
 */
export const THROTTLE_SIGNAL_PATTERN =
  /rate.?limit|usage.?limit|limit reached|too many requests|overloaded|\b429\b|quota exceeded|5-hour limit|weekly limit|out of extra usage/i;

/**
 * Spellings of "this CLI has no working auth". Under `claude_subscription`
 * the pipeline uses this to FAIL LOUDLY: a session that died for want of a
 * login must say so on the record, not read as a generic error exit.
 */
export const AUTH_FAILURE_PATTERN =
  /not logged in|please run \/login|invalid api key|authentication.{0,3}error|no api key|oauth token (?:expired|revoked|invalid)|credit balance is too low/i;

/**
 * THE SUBSCRIPTION ROUTE IS AN ALLOWLIST, NOT A BLACKLIST (agent E, GAP-1),
 * AND IT IS PER ROLE (sub-c1 abort, 2026-08-17).
 *
 * The first cut refused only `apiKeySource === "ANTHROPIC_API_KEY"` — and an
 * `apiKeyHelper` in settings.json or an ANTHROPIC_AUTH_TOKEN bearer would
 * have billed API credits while the ledger settled invoice-free at $0. So
 * the check is FAIL-CLOSED, and each role has exactly ONE acceptable source:
 *
 *   implementer  "none"                (the claude.ai login carried it)
 *   evaluator    "ANTHROPIC_API_KEY"   (the verifier constant bills credits)
 *
 * Everything else — including a stream that never named its source — is a
 * violation that blocks measurement and settles at rate card.
 */
export const SUBSCRIPTION_ALLOWED_API_KEY_SOURCES: Readonly<
  Record<"implementer" | "evaluator", string>
> = {
  implementer: "none",
  evaluator: "ANTHROPIC_API_KEY",
};

/**
 * The ENV token family stripped from a subscription session's child env: the
 * key, the bearer token, header injection, and the third-party billing
 * routers. `apiKeyHelper` lives in settings.json rather than the environment
 * and CANNOT be stripped here — which is exactly why the allowlist above
 * exists and why a helper-authed session is refused by observation.
 */
export const SUBSCRIPTION_STRIPPED_ENV_VARS: readonly string[] = [
  "ANTHROPIC_API_KEY",
  "ANTHROPIC_AUTH_TOKEN",
  "ANTHROPIC_CUSTOM_HEADERS",
  "CLAUDE_CODE_USE_BEDROCK",
  "CLAUDE_CODE_USE_VERTEX",
];

/**
 * The fail-closed route check for one session. Null means clean; a string is
 * the violation, worded for the record.
 */
export function subscriptionRouteViolation(
  role: "implementer" | "evaluator",
  apiKeySource: string | null,
): string | null {
  const required = SUBSCRIPTION_ALLOWED_API_KEY_SOURCES[role];
  if (apiKeySource === null) {
    return `the ${role} session's stream never named its auth source; claude_subscription requires this role's allowlisted source ("${required}") to be OBSERVED, and absence of proof is a violation, not a pass`;
  }
  if (apiKeySource === required) return null;
  return role === "implementer"
    ? `the implementer session's init event reported apiKeySource "${apiKeySource}", which is not the allowlisted claude.ai login ("none"); its calls billed a different budget (API key, bearer token, or apiKeyHelper) despite the claude_subscription declaration and the env strip`
    : `the evaluator session's init event reported apiKeySource "${apiKeySource}", not the required "ANTHROPIC_API_KEY": the verifier constant must bill api_credits, and an evaluator that slid onto another route makes the cross-regime comparison a comparison of judges`;
}

/** Scan free text (e.g. stderr) for throttle signals, one entry per matching line. */
export function detectThrottleSignals(text: string, source: string): string[] {
  const out: string[] = [];
  for (const line of text.split("\n")) {
    if (out.length >= 10) break;
    if (line.trim().length > 0 && THROTTLE_SIGNAL_PATTERN.test(line)) {
      out.push(`${source}: ${line.trim().slice(0, 300)}`);
    }
  }
  return out;
}

function exitStatusFromResult(subtype: unknown, isError: unknown): AgentSessionExitStatus {
  if (subtype === "error_max_turns" || subtype === "error_max_tokens") return "limit_reached";
  if (subtype === "success" && isError !== true) return "completed";
  return "error";
}

/**
 * Parse newline-delimited JSON, or a single JSON object under
 * `--output-format json`.
 *
 * The final `result` event is authoritative for cost, duration, turns and
 * usage when it carries them, because the runtime computes those over the
 * whole session including retries a per-message accumulation would double
 * count. Per-message usage is accumulated only as a FALLBACK, and the fallback
 * says so in `warnings`.
 */
export function parseStreamJson(
  raw: string,
  options: { exitCode: number; timedOut: boolean },
): ParsedAgentRun {
  const warnings: string[] = [];
  const lines = raw.split("\n").map((line) => line.trim()).filter((line) => line.length > 0);

  const events: Array<Record<string, unknown>> = [];
  let unparsedLineCount = 0;
  for (const line of lines) {
    try {
      const value: unknown = JSON.parse(line);
      if (value && typeof value === "object") {
        if (Array.isArray(value)) {
          for (const item of value) {
            if (item && typeof item === "object") events.push(item as Record<string, unknown>);
          }
        } else {
          events.push(value as Record<string, unknown>);
        }
      } else {
        unparsedLineCount += 1;
      }
    } catch {
      unparsedLineCount += 1;
    }
  }
  if (unparsedLineCount > 0) {
    warnings.push(
      `${unparsedLineCount} output line(s) were not JSON and were skipped. They are counted rather than ignored, because a parser that silently drops half a stream reports a plausible half-session.`,
    );
  }

  let sessionId: string | null = null;
  for (const event of events) {
    const candidate = event.session_id ?? event.sessionId;
    if (typeof candidate === "string" && candidate.length > 0) {
      sessionId = candidate;
      break;
    }
  }

  // ---- the session's own account of its auth route -------------------------
  let apiKeySource: string | null = null;
  for (const event of events) {
    if (typeof event.apiKeySource === "string" && event.apiKeySource.length > 0) {
      apiKeySource = event.apiKeySource;
      break;
    }
  }

  // ---- throttle signals, from the places the runtime speaks in its own voice
  let lastRateLimitStatus: string | null = null;
  const throttleEvents: string[] = [];
  const noteThrottle = (source: string, text: string) => {
    if (throttleEvents.length < 10) throttleEvents.push(`${source}: ${text.trim().slice(0, 300)}`);
  };
  for (const event of events) {
    if (event.type === "system") {
      const subtype = typeof event.subtype === "string" ? event.subtype : "";
      // The init event is a manifest of names (commands, tools) and is judged
      // by its subtype alone; other system events are scanned whole.
      const body = subtype === "init" ? subtype : JSON.stringify(event);
      if (THROTTLE_SIGNAL_PATTERN.test(body)) noteThrottle("stream system event", body);
    } else if (event.type === "result") {
      const fields = [event.subtype, event.terminal_reason, event.error].filter(
        (value): value is string => typeof value === "string",
      );
      // The final text is scanned only when the runtime itself flagged the
      // result as an error; successful prose is the model's, not the runtime's.
      const errorText =
        event.is_error === true && typeof event.result === "string" ? event.result : "";
      const haystack = [...fields, errorText].join(" | ");
      if (THROTTLE_SIGNAL_PATTERN.test(haystack)) noteThrottle("stream result event", haystack);
    } else if (event.type === "rate_limit_event") {
      // A first-class quota event (observed in the sub-c1 stream under the
      // subscription route). `status: "allowed"` is telemetry, kept in
      // lastRateLimitStatus; anything else is a throttle.
      const info = (event.rate_limit_info ?? {}) as Record<string, unknown>;
      const status = typeof info.status === "string" ? info.status : "unknown";
      lastRateLimitStatus =
        `status ${status}` +
        (typeof info.rateLimitType === "string" ? `, type ${info.rateLimitType}` : "") +
        (typeof info.resetsAt === "number" ? `, resetsAt ${info.resetsAt}` : "") +
        (typeof info.overageStatus === "string" ? `, overage ${info.overageStatus}` : "") +
        (info.isUsingOverage === true ? ", USING OVERAGE" : "");
      if (status !== "allowed" || info.isUsingOverage === true) {
        noteThrottle("stream rate_limit_event", JSON.stringify(info));
      }
    }
  }
  if (throttleEvents.length > 0) {
    warnings.push(
      `${throttleEvents.length} rate/usage-limit signal(s) were detected in the stream. A throttled session's duration and pacing describe the throttle as much as the task, so they are recorded first-class on the telemetry.`,
    );
  }

  const result = [...events].reverse().find((event) => event.type === "result");

  // ---- per-event timestamps and per-message tool_use attribution -----------
  //
  // The runtime stamps each stream event with its own timestamp and carries
  // ONE content block per event, so a message's events bracket the interval
  // over which the response arrived and enumerate its tool calls one block at
  // a time. Collected per MESSAGE before the usage rows are built, so a row
  // carries its observation window and tool attribution regardless of which
  // of its events carried the usage block. Tool_use blocks are deduplicated
  // by block id — a runtime that re-emits an event must not double count a
  // call — and a block with no id is counted each time, the same
  // cannot-dedupe honesty the anonymous usage rows get.
  // Kept VERBATIM when it parses as a date, and only then: a string this
  // module cannot order is not a timestamp, and nothing here converts or
  // fabricates one — `Date.parse` reads what the stream HANDED us, which is
  // the same rule agent-hours.ts holds. No clock is read.
  const readEventTimestamp = (event: Record<string, unknown>): string | null => {
    const value = event.timestamp;
    return typeof value === "string" && value.length >= 4 && Number.isFinite(Date.parse(value))
      ? value
      : null;
  };
  const readToolUses = (
    content: unknown,
    dedupe?: Set<string>,
  ): { count: number; byName: Record<string, number> } | null => {
    if (!Array.isArray(content)) return null;
    const byName: Record<string, number> = {};
    let count = 0;
    for (const item of content) {
      if (!item || typeof item !== "object") continue;
      const block = item as Record<string, unknown>;
      if (block.type !== "tool_use") continue;
      if (dedupe !== undefined && typeof block.id === "string" && block.id.length > 0) {
        if (dedupe.has(block.id)) continue;
        dedupe.add(block.id);
      }
      const name = typeof block.name === "string" && block.name.length > 0 ? block.name : "unnamed";
      byName[name] = (byName[name] ?? 0) + 1;
      count += 1;
    }
    return { count, byName };
  };

  interface MessageMeta {
    firstEventAt: string | null;
    lastEventAt: string | null;
    sawContent: boolean;
    toolUseCount: number;
    toolUseByName: Record<string, number>;
    seenToolUseIds: Set<string>;
  }
  const metaByMessageId = new Map<string, MessageMeta>();
  for (const event of events) {
    if (event.type === "result") continue;
    const message = event.message as Record<string, unknown> | undefined;
    const messageId =
      typeof message?.id === "string" && message.id.length > 0 ? message.id : null;
    if (messageId === null) continue;
    let meta = metaByMessageId.get(messageId);
    if (meta === undefined) {
      meta = {
        firstEventAt: null,
        lastEventAt: null,
        sawContent: false,
        toolUseCount: 0,
        toolUseByName: {},
        seenToolUseIds: new Set(),
      };
      metaByMessageId.set(messageId, meta);
    }
    const at = readEventTimestamp(event);
    if (at !== null) {
      if (meta.firstEventAt === null || Date.parse(at) < Date.parse(meta.firstEventAt)) {
        meta.firstEventAt = at;
      }
      if (meta.lastEventAt === null || Date.parse(at) > Date.parse(meta.lastEventAt)) {
        meta.lastEventAt = at;
      }
    }
    const tools = readToolUses(message?.content, meta.seenToolUseIds);
    if (tools !== null) {
      meta.sawContent = true;
      meta.toolUseCount += tools.count;
      for (const [name, n] of Object.entries(tools.byName)) {
        meta.toolUseByName[name] = (meta.toolUseByName[name] ?? 0) + n;
      }
    }
  }

  // ---- one row per API MESSAGE, deduplicated by message id -----------------
  //
  // Events for the same message id repeat its input/cache figures verbatim and
  // carry PROGRESSIVE output snapshots. One row per id: input/cache from the
  // first event, output as the MAX across its events (the best lower bound the
  // stream offers). An event with no message id cannot be deduplicated and
  // becomes its own row — counted, with a warning, rather than guessed about.
  const responses: CapturedResponse[] = [];
  const rowByMessageId = new Map<string, CapturedResponse>();
  const usagelessMessageIds = new Set<string>();
  let anonymousUsageless = 0;
  let anonymousRows = 0;

  for (const event of events) {
    if (event.type === "result") continue; // the roll-up is handled separately
    const message = event.message as Record<string, unknown> | undefined;
    const messageId =
      typeof message?.id === "string" && message.id.length > 0 ? message.id : null;
    const block = readUsageBlock(message?.usage);
    if (block === null) {
      if (event.type === "assistant") {
        if (messageId !== null) usagelessMessageIds.add(messageId);
        else anonymousUsageless += 1;
      }
      continue;
    }
    const uncached = block.input_tokens ?? 0;
    const cacheWrite = block.cache_creation_input_tokens ?? 0;
    const cacheRead = block.cache_read_input_tokens ?? 0;
    const output = block.output_tokens ?? 0;
    const eventSession = event.session_id ?? event.sessionId;
    const sessionId =
      typeof eventSession === "string" && eventSession.length > 0 ? eventSession : null;
    const modelId =
      typeof message?.model === "string" && message.model.length > 0 ? message.model : null;

    const existing = messageId !== null ? rowByMessageId.get(messageId) : undefined;
    if (existing !== undefined) {
      // A later snapshot of the SAME message: output grows, nothing else moves.
      existing.outputTokens = Math.max(existing.outputTokens, output);
      existing.totalTokens =
        existing.uncachedInputTokens +
        existing.cacheCreationInputTokens +
        existing.cacheReadInputTokens +
        existing.outputTokens;
      continue;
    }
    // Timing and tool attribution come from the message's FULL set of events
    // (the meta pass above ran over all of them); an anonymous row falls back
    // to its own event, the only one provably about it.
    const meta = messageId !== null ? metaByMessageId.get(messageId) : undefined;
    const ownEventAt = readEventTimestamp(event);
    const ownTools = meta === undefined ? readToolUses(message?.content) : null;
    const parentToolUse = event.parent_tool_use_id;
    const row: CapturedResponse = {
      index: responses.length,
      sessionId,
      messageId,
      modelId,
      parentToolUseId:
        typeof parentToolUse === "string" && parentToolUse.length > 0 ? parentToolUse : null,
      uncachedInputTokens: uncached,
      cacheCreationInputTokens: cacheWrite,
      cacheReadInputTokens: cacheRead,
      outputTokens: output,
      totalTokens: uncached + cacheWrite + cacheRead + output,
      firstEventAt: meta?.firstEventAt ?? ownEventAt,
      lastEventAt: meta?.lastEventAt ?? ownEventAt,
      toolUseCount: meta !== undefined ? (meta.sawContent ? meta.toolUseCount : null) : (ownTools?.count ?? null),
      toolUseByName:
        meta !== undefined
          ? meta.sawContent
            ? { ...meta.toolUseByName }
            : null
          : ownTools !== null
            ? { ...ownTools.byName }
            : null,
    };
    responses.push(row);
    if (messageId !== null) rowByMessageId.set(messageId, row);
    else anonymousRows += 1;
  }

  // A message is only MISSING usage if none of its events carried any.
  const responsesWithoutUsage =
    [...usagelessMessageIds].filter((id) => !rowByMessageId.has(id)).length + anonymousUsageless;
  if (responsesWithoutUsage > 0) {
    warnings.push(
      `${responsesWithoutUsage} model response(s) in this stream carried no usage block on any event. They are counted here rather than passed over, because a response nobody can price is a hole in the measurement, not a rounding error.`,
    );
  }
  if (anonymousRows > 0) {
    warnings.push(
      `${anonymousRows} usage-bearing event(s) carried no message id and could not be deduplicated; each was counted as its own response, which OVERCOUNTS if the runtime repeated a message without naming it.`,
    );
  }

  // ---- usage --------------------------------------------------------------
  const rollupBlock = result ? readUsageBlock(result.usage) : null;
  const rollupTotalTokens =
    rollupBlock === null
      ? null
      : (rollupBlock.input_tokens ?? 0) +
        (rollupBlock.cache_creation_input_tokens ?? 0) +
        (rollupBlock.cache_read_input_tokens ?? 0) +
        (rollupBlock.output_tokens ?? 0);

  let usageBlock: UsageBlock | null = rollupBlock;
  if (usageBlock === null) {
    const accumulated: UsageBlock = {};
    let any = false;
    for (const event of events) {
      const message = event.message as Record<string, unknown> | undefined;
      const block = readUsageBlock(message?.usage) ?? readUsageBlock(event.usage);
      if (!block) continue;
      any = true;
      for (const [key, value] of Object.entries(block) as Array<[keyof UsageBlock, number]>) {
        accumulated[key] = (accumulated[key] ?? 0) + value;
      }
    }
    if (any) {
      usageBlock = accumulated;
      warnings.push(
        "No usage block on the final result event; per-message usage was accumulated instead. This can double count tokens the runtime retried internally, so the provider-side figure should be preferred when one exists.",
      );
    }
  }

  const usage: AgentReportedUsage | null =
    usageBlock === null
      ? null
      : (() => {
          const uncached = usageBlock.input_tokens ?? 0;
          const cacheRead = usageBlock.cache_read_input_tokens ?? 0;
          const cacheWrite = usageBlock.cache_creation_input_tokens ?? 0;
          const output = usageBlock.output_tokens ?? 0;
          return {
            ...(usageBlock.input_tokens !== undefined ? { uncachedInputTokens: uncached } : {}),
            ...(usageBlock.cache_read_input_tokens !== undefined
              ? { cacheReadInputTokens: cacheRead }
              : {}),
            ...(usageBlock.cache_creation_input_tokens !== undefined
              ? { cacheCreationInputTokens: cacheWrite }
              : {}),
            ...(usageBlock.output_tokens !== undefined ? { outputTokens: output } : {}),
            totalTokens: uncached + cacheRead + cacheWrite + output,
          };
        })();

  if (usage === null) {
    warnings.push(
      "The agent output carried no token usage at all. Recorded as absent rather than zero; a zero here would read as a session that consumed nothing.",
    );
  }

  // ---- tool calls, and the ones the permission system refused -------------
  const toolCallsByName: Record<string, number> = {};
  const toolNameByUseId = new Map<string, string>();
  const toolDenialsByName: Record<string, number> = {};
  let toolCallCount = 0;
  let toolDenialCount = 0;

  const readResultText = (value: unknown): string => {
    if (typeof value === "string") return value;
    if (!Array.isArray(value)) return "";
    return value
      .map((entry) =>
        entry && typeof entry === "object" && typeof (entry as Record<string, unknown>).text === "string"
          ? ((entry as Record<string, unknown>).text as string)
          : "",
      )
      .join(" ");
  };

  for (const event of events) {
    const message = event.message as Record<string, unknown> | undefined;
    const content = message?.content;
    if (!Array.isArray(content)) continue;
    for (const item of content) {
      if (!item || typeof item !== "object") continue;
      const block = item as Record<string, unknown>;
      if (block.type === "tool_use") {
        const name = block.name;
        const key = typeof name === "string" && name.length > 0 ? name : "unnamed";
        toolCallsByName[key] = (toolCallsByName[key] ?? 0) + 1;
        toolCallCount += 1;
        if (typeof block.id === "string") toolNameByUseId.set(block.id, key);
      }
      if (block.type === "tool_result" && block.is_error === true) {
        const text = readResultText(block.content);
        if (PERMISSION_REFUSAL.test(text)) {
          const name =
            (typeof block.tool_use_id === "string" ? toolNameByUseId.get(block.tool_use_id) : undefined) ??
            "unknown";
          toolDenialsByName[name] = (toolDenialsByName[name] ?? 0) + 1;
          toolDenialCount += 1;
        }
      }
    }
  }
  if (toolDenialCount > 0) {
    warnings.push(
      `${toolDenialCount} tool call(s) were refused by the permission system (${Object.entries(toolDenialsByName)
        .map(([name, count]) => `${name}: ${count}`)
        .join(", ")}). A denial of a tool the frozen configuration intended to grant means the executor was blocked by the harness, and the validity gate refuses such a run as calibration evidence.`,
    );
  }

  // ---- status -------------------------------------------------------------
  let exitStatus: AgentSessionExitStatus;
  if (options.timedOut) {
    exitStatus = "timeout";
  } else if (result) {
    exitStatus = exitStatusFromResult(result.subtype, result.is_error);
  } else if (options.exitCode === 0) {
    exitStatus = "completed";
    warnings.push(
      "The stream carried no result event, so the exit status was taken from the process exit code alone.",
    );
  } else {
    exitStatus = "error";
  }

  // ---- the per-model roll-up: the only WHOLE-SESSION figure ----------------
  const modelUsageRollup = (() => {
    const raw = result?.modelUsage;
    if (!raw || typeof raw !== "object") return null;
    const rows: NonNullable<ParsedAgentRun["modelUsageRollup"]> = [];
    for (const [modelId, value] of Object.entries(raw as Record<string, unknown>)) {
      if (!value || typeof value !== "object") continue;
      const v = value as Record<string, unknown>;
      rows.push({
        modelId,
        uncachedInputTokens: numberOrNull(v.inputTokens) ?? 0,
        cacheCreationInputTokens: numberOrNull(v.cacheCreationInputTokens) ?? 0,
        cacheReadInputTokens: numberOrNull(v.cacheReadInputTokens) ?? 0,
        outputTokens: numberOrNull(v.outputTokens) ?? 0,
        reportedCostUsd: numberOrNull(v.costUSD),
      });
    }
    return rows.length > 0 ? rows : null;
  })();

  return {
    sessionId,
    apiKeySource,
    throttleEvents,
    lastRateLimitStatus,
    modelUsageRollup,
    turnCount: result ? numberOrNull(result.num_turns) : null,
    reportedCostUsd: result ? numberOrNull(result.total_cost_usd) : null,
    durationMs: result ? numberOrNull(result.duration_ms) : null,
    apiDurationMs: result ? numberOrNull(result.duration_api_ms) : null,
    exitStatus,
    usage,
    resultText: typeof result?.result === "string" ? result.result : null,
    responses,
    responsesWithoutUsage,
    rollupTotalTokens,
    rollupUsage:
      rollupBlock === null
        ? null
        : {
            uncachedInputTokens: rollupBlock.input_tokens ?? 0,
            cacheCreationInputTokens: rollupBlock.cache_creation_input_tokens ?? 0,
            cacheReadInputTokens: rollupBlock.cache_read_input_tokens ?? 0,
            outputTokens: rollupBlock.output_tokens ?? 0,
          },
    toolCallCount: toolCallCount > 0 ? toolCallCount : null,
    toolCallsByName: toolCallCount > 0 ? toolCallsByName : null,
    toolDenialCount,
    toolDenialsByName,
    eventCount: events.length,
    unparsedLineCount,
    warnings,
  };
}
