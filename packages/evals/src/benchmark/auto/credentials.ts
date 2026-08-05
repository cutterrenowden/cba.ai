/**
 * CREDENTIAL DETECTION — presence, never value.
 *
 * ===========================================================================
 * THE ONE RULE
 * ===========================================================================
 *
 * Nothing in this module returns, stores, logs or interpolates the VALUE of a
 * credential. `detectCredentials` reads the environment and returns booleans.
 * There is no field on any type here that could hold a secret, so a caller
 * cannot accidentally print one — the same enforcement mechanism the record
 * schema uses for repository paths, applied to credentials.
 *
 * The one place a value is legitimately needed is the Authorization header of
 * an Admin API request. That value is read at the call site in
 * `admin-usage.ts`, passed straight into the request, and never returned,
 * stored on an object, or included in an error message.
 *
 * ===========================================================================
 * A MISSING CREDENTIAL IS A NAMED CAPABILITY GAP, NOT A CRASH
 * ===========================================================================
 *
 * "If API credentials are unavailable, preserve the runnable flow and report
 * the exact missing credential or capability. Do not invent usage."
 *
 * So every credential is declared alongside the CAPABILITY it unlocks and the
 * consequence of its absence. A runner without an Admin key still runs, still
 * parses the agent's own usage, and records — in the record — that the
 * provider-side cross-check was unavailable and why. What it never does is
 * substitute one source for the other silently.
 */

/** Capabilities the automated runner can have, each gated on a credential. */
export const RUNNER_CAPABILITIES = [
  "agent_execution",
  "admin_usage_api",
  "usage_attribution_by_key",
  "usage_attribution_by_workspace",
] as const;
export type RunnerCapability = (typeof RUNNER_CAPABILITIES)[number];

export interface CredentialSpec {
  /** Environment variable name. The NAME is public; the value is not. */
  envVar: string;
  /** Alternative names accepted for the same credential. */
  aliases?: string[];
  capability: RunnerCapability;
  /** What the runner can do with it. */
  unlocks: string;
  /** What the runner does without it. Never "guess". */
  withoutIt: string;
  /**
   * True when this holds a secret. Secrets are read exactly once, at the point
   * of use, and never returned from this module.
   */
  isSecret: boolean;
}

export const CREDENTIAL_SPECS: readonly CredentialSpec[] = [
  {
    envVar: "ANTHROPIC_API_KEY",
    capability: "agent_execution",
    unlocks:
      "Executing the agent against API credits, and isolating a benchmark batch onto a dedicated key.",
    withoutIt:
      "The agent runs against subscription usage instead, which the cost guard requires the operator to declare rather than fall into.",
    isSecret: true,
  },
  {
    envVar: "ANTHROPIC_ADMIN_KEY",
    aliases: ["ANTHROPIC_ADMIN_API_KEY"],
    capability: "admin_usage_api",
    unlocks:
      "Querying the Anthropic Admin Usage API for the run's time window, which is the only provider-side token count available.",
    withoutIt:
      "Token usage comes from the agent runtime's own report alone. The record states that it had one source rather than two, and the reconciliation is recorded as `single_source` rather than as agreement.",
    isSecret: true,
  },
  {
    envVar: "ANTHROPIC_BENCHMARK_API_KEY_ID",
    capability: "usage_attribution_by_key",
    unlocks:
      "Filtering the Admin Usage API to the dedicated benchmark key, so the attribution window covers this run and nothing else.",
    withoutIt:
      "The window can only be bounded by time, so any other activity on the account during the window contaminates it and the record is refused.",
    isSecret: false,
  },
  {
    envVar: "ANTHROPIC_BENCHMARK_WORKSPACE_ID",
    capability: "usage_attribution_by_workspace",
    unlocks: "Filtering the Admin Usage API to the dedicated benchmark workspace.",
    withoutIt:
      "Attribution falls back to key-level or time-only filtering, with the same contamination consequence.",
    isSecret: false,
  },
] as const;

/** A credential's presence. Deliberately has no field that could hold a value. */
export interface CredentialPresence {
  envVar: string;
  /** Which variable actually carried it — the primary name or an alias. */
  resolvedFrom: string | null;
  present: boolean;
  capability: RunnerCapability;
  isSecret: boolean;
}

export interface CredentialReport {
  credentials: CredentialPresence[];
  /** Capabilities the runner has, given what is present. */
  available: RunnerCapability[];
  /** Capabilities it does not have, with the exact variable that would unlock each. */
  missing: Array<{ capability: RunnerCapability; envVar: string; consequence: string }>;
  /** `{ ANTHROPIC_API_KEY: true, ... }` — booleans only, safe to commit. */
  presenceMap: Record<string, boolean>;
}

export type EnvReader = (name: string) => string | undefined;

/**
 * Read the environment and report presence.
 *
 * A variable set to the empty string counts as ABSENT: an exported-but-empty
 * key is the commonest way a shell produces "present" for something that will
 * fail at the first request, and treating it as present would turn a clear
 * refusal here into a confusing 401 later.
 */
export function detectCredentials(readEnv: EnvReader): CredentialReport {
  const credentials: CredentialPresence[] = CREDENTIAL_SPECS.map((spec) => {
    const names = [spec.envVar, ...(spec.aliases ?? [])];
    const resolvedFrom = names.find((name) => {
      const value = readEnv(name);
      return typeof value === "string" && value.trim().length > 0;
    });
    return {
      envVar: spec.envVar,
      resolvedFrom: resolvedFrom ?? null,
      present: resolvedFrom !== undefined,
      capability: spec.capability,
      isSecret: spec.isSecret,
    };
  });

  const available: RunnerCapability[] = [];
  const missing: CredentialReport["missing"] = [];
  for (const spec of CREDENTIAL_SPECS) {
    const found = credentials.find((c) => c.envVar === spec.envVar);
    if (found?.present) {
      available.push(spec.capability);
    } else {
      missing.push({
        capability: spec.capability,
        envVar: spec.envVar,
        consequence: spec.withoutIt,
      });
    }
  }

  return {
    credentials,
    available,
    missing,
    presenceMap: Object.fromEntries(credentials.map((c) => [c.envVar, c.present])),
  };
}

export function hasCapability(report: CredentialReport, capability: RunnerCapability): boolean {
  return report.available.includes(capability);
}

/**
 * The sentences a record carries about what it could NOT do.
 *
 * Phrased as consequences rather than as a list of variable names, because the
 * reader of a record six months from now needs to know what the number is
 * missing, not which shell variable was unset on somebody's laptop.
 */
export function missingCapabilityStatements(report: CredentialReport): string[] {
  return report.missing.map(
    (entry) => `${entry.envVar} is not set, so ${entry.capability} is unavailable. ${entry.consequence}`,
  );
}

/**
 * Redact anything that looks like an Anthropic credential from a string.
 *
 * Belt and braces. Nothing in this package puts a secret into a string in the
 * first place, but agent output, process stderr and provider error bodies pass
 * through the runner on their way to a record, and any of the three can quote
 * a key back at you. Applied at every boundary where external text enters a
 * record or a log line.
 */
const SECRET_PATTERNS: Array<[RegExp, string]> = [
  [/sk-ant-[A-Za-z0-9_-]{8,}/g, "sk-ant-[REDACTED]"],
  [/\bBearer\s+[A-Za-z0-9._~+/-]{12,}=*/gi, "Bearer [REDACTED]"],
  [/\b(x-api-key|authorization|anthropic-admin-key)\b\s*[:=]\s*\S+/gi, "$1: [REDACTED]"],
];

export function redactSecrets(text: string): string {
  let out = text;
  for (const [pattern, replacement] of SECRET_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}
