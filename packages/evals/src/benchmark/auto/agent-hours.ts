/**
 * ACTIVE AGENT-HOURS — the definition, written down once.
 *
 * ===========================================================================
 * WHY THIS DESERVES ITS OWN FILE
 * ===========================================================================
 *
 * Active agent-hours is the denominator of tokens-per-agent-hour, which the
 * previous pass's log-space attribution identified as the link carrying most
 * of the forecast's token error. A quantity that load-bearing cannot be
 * defined by whatever `Date.now()` subtraction happened to be nearest.
 *
 * Three plausible definitions differ by a factor of several, and picking one
 * silently would make two records incomparable while looking identical:
 *
 *   WALL_CLOCK      the session existed for this long
 *   API_TIME        the session was waiting on the model for this long
 *   OPERATOR_CLOCK  a human watched it for this long
 *
 * ===========================================================================
 * THE DEFINITION THIS HARNESS USES
 * ===========================================================================
 *
 * ACTIVE AGENT-HOURS = the sum, over concurrently running agent sessions, of
 * the wall-clock hours each session spent between starting the task and
 * exiting.
 *
 * It includes model inference AND tool execution, because both are the agent
 * working and both are on the critical path. It excludes everything before the
 * process started and after it exited — install time, an operator reading the
 * diff, the gap between two repetitions.
 *
 * For a single-agent run, which is what the current corpus contains, this is
 * exactly the session's own elapsed time. For an N-agent run it is the SUM,
 * not the span: two agents running for an hour is two agent-hours, and the
 * forecast's agent-hours term means the same thing.
 *
 * API time is recorded ALONGSIDE it, never instead of it, because the ratio
 * between them is itself a measurement — it is how much of an agent's life is
 * spent running tools rather than waiting on a model, and no fixture in this
 * repository has ever been able to say.
 */

export const ACTIVE_AGENT_HOURS_DEFINITION =
  "Active agent-hours is the sum, over concurrently running agent sessions, of the wall-clock hours each session spent between starting the task and exiting. It includes model inference and tool execution; it excludes dependency installation, operator review, and the interval between repetitions. For an N-agent run it is a sum, not a span: two agents running for one hour is two agent-hours.";

export const AGENT_HOURS_BASES = ["session_wall_clock", "api_time_only", "declared"] as const;
export type AgentHoursBasis = (typeof AGENT_HOURS_BASES)[number];

export const AGENT_HOURS_BASIS_LABELS: Record<AgentHoursBasis, string> = {
  session_wall_clock: "summed session wall-clock (the harness definition)",
  api_time_only: "time spent waiting on the model only (a strict lower bound)",
  declared: "supplied by hand, because the runtime reported no timing",
};

export interface AgentSessionTiming {
  /** Wall-clock hours the session existed for. */
  elapsedHours: number;
  /** Hours the runtime says it spent in the API. Absent when unreported. */
  apiHours?: number;
}

export interface AgentHoursMeasurement {
  activeAgentHours: number;
  basis: AgentHoursBasis;
  /** API-only hours, when known. Recorded beside the answer, never as it. */
  apiOnlyHours: number | null;
  /**
   * apiOnlyHours / activeAgentHours. The share of an agent's life spent
   * waiting on a model rather than running tools — a measurement in its own
   * right, and one no synthetic fixture in this repository can produce.
   */
  apiTimeShare: number | null;
  sessionCount: number;
  definition: string;
  notes: string[];
}

/**
 * Compute active agent-hours from session timings.
 *
 * Refuses to invent a number: with no sessions there is nothing to sum, and
 * the caller gets zero hours with `declared` basis and a note saying the
 * figure has to come from somewhere else. A zero that pretended to be a
 * measurement would put a zero in the denominator of the burn rate.
 */
export function measureActiveAgentHours(sessions: AgentSessionTiming[]): AgentHoursMeasurement {
  const notes: string[] = [];

  if (sessions.length === 0) {
    return {
      activeAgentHours: 0,
      basis: "declared",
      apiOnlyHours: null,
      apiTimeShare: null,
      sessionCount: 0,
      definition: ACTIVE_AGENT_HOURS_DEFINITION,
      notes: [
        "No agent session timing was captured, so active agent-hours could not be measured. It must be supplied by hand or the record left unmeasured; a zero here would be a zero in the denominator of tokens per agent-hour.",
      ],
    };
  }

  const activeAgentHours = round6(sessions.reduce((sum, s) => sum + s.elapsedHours, 0));
  const apiTimings = sessions
    .map((s) => s.apiHours)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  const apiOnlyHours = apiTimings.length === sessions.length ? round6(sum(apiTimings)) : null;

  if (apiOnlyHours === null && apiTimings.length > 0) {
    notes.push(
      `${apiTimings.length} of ${sessions.length} session(s) reported API time. A partial sum would understate it, so API-only hours are recorded as unavailable rather than as a partial total.`,
    );
  }

  const apiTimeShare =
    apiOnlyHours !== null && activeAgentHours > 0 ? round6(apiOnlyHours / activeAgentHours) : null;

  if (apiTimeShare !== null) {
    notes.push(
      `${(apiTimeShare * 100).toFixed(1)}% of active agent time was spent waiting on the model; the remainder was tool execution. This ratio is a measurement, and no synthetic fixture in this corpus carries one.`,
    );
  }

  if (sessions.length > 1) {
    notes.push(
      `${sessions.length} concurrent sessions were summed rather than spanned, per the definition.`,
    );
  }

  return {
    activeAgentHours,
    basis: "session_wall_clock",
    apiOnlyHours,
    apiTimeShare,
    sessionCount: sessions.length,
    definition: ACTIVE_AGENT_HOURS_DEFINITION,
    notes,
  };
}

/** Hours between two ISO timestamps. Negative spans are an error, not a zero. */
export function hoursBetween(startedAt: string, finishedAt: string): number {
  const start = Date.parse(startedAt);
  const finish = Date.parse(finishedAt);
  if (!Number.isFinite(start) || !Number.isFinite(finish)) {
    throw new Error(`cannot measure a span between "${startedAt}" and "${finishedAt}"`);
  }
  if (finish < start) {
    throw new Error(
      `a session cannot finish (${finishedAt}) before it started (${startedAt}); clamping this to zero would silently put a zero in the denominator of tokens per agent-hour`,
    );
  }
  return round6((finish - start) / 3_600_000);
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
