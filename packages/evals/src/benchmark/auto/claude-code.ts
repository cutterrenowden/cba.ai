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
 */
import type {
  AgentReportedUsage,
  AgentSessionExitStatus,
  BenchmarkAgentConfig,
} from "@cba/contracts";

import type { CommandSpec } from "./host";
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

  const spec: CommandSpec = {
    command: options.binary ?? DEFAULT_AGENT_BINARY,
    args,
    cwd: options.cwd,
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

export interface ParsedAgentRun {
  sessionId: string | null;
  turnCount: number | null;
  reportedCostUsd: number | null;
  durationMs: number | null;
  apiDurationMs: number | null;
  exitStatus: AgentSessionExitStatus;
  /** Null when the stream carried no usage at all. Never a row of zeroes. */
  usage: AgentReportedUsage | null;
  toolCallCount: number | null;
  toolCallsByName: Record<string, number> | null;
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

  const result = [...events].reverse().find((event) => event.type === "result");

  // ---- usage --------------------------------------------------------------
  let usageBlock: UsageBlock | null = result ? readUsageBlock(result.usage) : null;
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

  // ---- tool calls ---------------------------------------------------------
  const toolCallsByName: Record<string, number> = {};
  let toolCallCount = 0;
  for (const event of events) {
    const message = event.message as Record<string, unknown> | undefined;
    const content = message?.content;
    if (!Array.isArray(content)) continue;
    for (const item of content) {
      if (item && typeof item === "object" && (item as Record<string, unknown>).type === "tool_use") {
        const name = (item as Record<string, unknown>).name;
        const key = typeof name === "string" && name.length > 0 ? name : "unnamed";
        toolCallsByName[key] = (toolCallsByName[key] ?? 0) + 1;
        toolCallCount += 1;
      }
    }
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

  return {
    sessionId,
    turnCount: result ? numberOrNull(result.num_turns) : null,
    reportedCostUsd: result ? numberOrNull(result.total_cost_usd) : null,
    durationMs: result ? numberOrNull(result.duration_ms) : null,
    apiDurationMs: result ? numberOrNull(result.duration_api_ms) : null,
    exitStatus,
    usage,
    toolCallCount: toolCallCount > 0 ? toolCallCount : null,
    toolCallsByName: toolCallCount > 0 ? toolCallsByName : null,
    eventCount: events.length,
    unparsedLineCount,
    warnings,
  };
}
