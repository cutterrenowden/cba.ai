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
 * counts every response it issued, and records — in the record — that the
 * provider-side cross-check was unavailable and why. What it never does is
 * substitute one source for the other silently.
 *
 * ===========================================================================
 * ONLY ONE OF THESE IS REQUIRED, AND IT IS NOT AN ADMIN KEY
 * ===========================================================================
 *
 * `requirement` says which. Three of the four are `optional_reconciliation`:
 * they buy a provider-side cross-check of a number the harness already has from
 * `direct-usage.ts`, which counts every model response at the response. An
 * Individual Console account cannot provision an Admin key at all — the Admin
 * Keys page does not exist for it — and a harness that could only measure runs
 * on an Enterprise org would measure nothing here.
 *
 * The remaining one, `ANTHROPIC_API_KEY`, is required only to bill API credits
 * rather than subscription usage. That is a BILLING choice, declared per run to
 * the cost guard, not a measurement one.
 */

import type { AgentProvider } from "@cba/contracts";

/** Capabilities the automated runner can have, each gated on a credential. */
export const RUNNER_CAPABILITIES = [
  "agent_execution",
  "openai_agent_execution",
  "admin_usage_api",
  "usage_attribution_by_key",
  "usage_attribution_by_workspace",
] as const;
export type RunnerCapability = (typeof RUNNER_CAPABILITIES)[number];

/**
 * Whether a run needs this credential, or is merely better off with it.
 *
 * `required_for_api_billing` — needed to spend API credits. A run declared
 *   `subscription` does not need it either; what it may never do is switch
 *   budgets by accident, which is the cost guard's business.
 * `optional_reconciliation` — buys a second opinion on a number the harness
 *   already measured itself. Absent, the record says `single_source` and stays
 *   a measurement.
 */
export type CredentialRequirement = "required_for_api_billing" | "optional_reconciliation";

export interface CredentialSpec {
  /** Environment variable name. The NAME is public; the value is not. */
  envVar: string;
  /** Alternative names accepted for the same credential. */
  aliases?: string[];
  /**
   * Which provider's execution this credential is for.
   *
   * A run targets ONE provider, so an OpenAI key missing during an Anthropic
   * run blocks nothing and vice versa. Without this axis the preflight would
   * have to demand every provider's credentials for every run.
   */
  provider: AgentProvider;
  capability: RunnerCapability;
  requirement: CredentialRequirement;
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
    provider: "anthropic",
    capability: "agent_execution",
    requirement: "required_for_api_billing",
    unlocks:
      "Executing the agent against API credits, and isolating a benchmark batch onto a dedicated key.",
    withoutIt:
      "The agent runs against subscription usage instead, which the cost guard requires the operator to declare rather than fall into. Measurement is unaffected: the per-response ledger counts what the session consumed regardless of which budget paid for it.",
    isSecret: true,
  },
  {
    envVar: "ANTHROPIC_ADMIN_KEY",
    aliases: ["ANTHROPIC_ADMIN_API_KEY"],
    provider: "anthropic",
    capability: "admin_usage_api",
    requirement: "optional_reconciliation",
    unlocks:
      "Querying the Anthropic Admin Usage API for the run's time window, so the provider's count can be compared against the harness's own.",
    withoutIt:
      "The run is measured from the per-response ledger alone. The record states that it had one source rather than two, and the reconciliation is recorded as `single_source` rather than as agreement. Requires an organisation Admin key, which an Individual Console account cannot create.",
    isSecret: true,
  },
  {
    envVar: "ANTHROPIC_BENCHMARK_API_KEY_ID",
    provider: "anthropic",
    capability: "usage_attribution_by_key",
    requirement: "optional_reconciliation",
    unlocks:
      "Filtering the Admin Usage API to the dedicated benchmark key, so the attribution window covers this run and nothing else.",
    withoutIt:
      "The provider-side window can only be bounded by time, so any other activity on the account during it contaminates it and the window is refused. The refusal no longer refuses the run: the per-response ledger does not depend on a time window at all.",
    isSecret: false,
  },
  {
    envVar: "ANTHROPIC_BENCHMARK_WORKSPACE_ID",
    provider: "anthropic",
    capability: "usage_attribution_by_workspace",
    requirement: "optional_reconciliation",
    unlocks: "Filtering the Admin Usage API to the dedicated benchmark workspace.",
    withoutIt:
      "Provider-side attribution falls back to key-level or time-only filtering, with the same contamination consequence and the same absence of impact on the direct measurement.",
    isSecret: false,
  },
  {
    envVar: "OPENAI_API_KEY",
    provider: "openai",
    capability: "openai_agent_execution",
    requirement: "required_for_api_billing",
    unlocks:
      "Executing the same frozen task through an OpenAI coding agent, so a forecast can be checked against more than one provider's scaffold.",
    withoutIt:
      "No OpenAI execution can run. Anthropic runs are unaffected: a run targets one provider, and the other provider's credential is not its business. The comparison chart then shows one bar per task instead of two, and says so.",
    isSecret: true,
  },
] as const;

/**
 * The sentence the preflight and the record both use for the thing that needs
 * no credential at all.
 *
 * Written once, here, because it is the whole answer to "what can this harness
 * still do on an account with no Admin access" and it should not exist in two
 * slightly different wordings.
 */
export const DIRECT_MEASUREMENT_NEEDS_NO_CREDENTIAL =
  "Per-response token measurement requires no credential. Every model response the harness controls carries its own usage, and the harness counts them as it receives them; the credentials below buy billing choices and a provider-side second opinion, not the measurement itself.";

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
  missing: Array<{
    capability: RunnerCapability;
    envVar: string;
    provider: AgentProvider;
    requirement: CredentialRequirement;
    consequence: string;
  }>;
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
        provider: spec.provider,
        requirement: spec.requirement,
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
  return report.missing.map((entry) => {
    const scope =
      entry.requirement === "optional_reconciliation"
        ? "optional; the measurement does not depend on it"
        : entry.provider === "anthropic"
          ? "required only to bill API credits rather than subscription usage"
          : `required for a ${entry.provider} run; irrelevant to any other provider's`;
    return `${entry.envVar} is not set, so ${entry.capability} is unavailable (${scope}). ${entry.consequence}`;
  });
}

/**
 * Credentials whose absence actually stops something, given what the run
 * intends to spend.
 *
 * Separate from `missing` because the two questions have different answers and
 * conflating them is what made an Admin key look mandatory: everything on this
 * list blocks, and everything else is a capability the record will name and
 * carry on without.
 */
export function blockingMissingCredentials(
  report: CredentialReport,
  intent: { billingMode: "subscription" | "api_credits"; provider: AgentProvider },
): CredentialReport["missing"] {
  // Another provider's missing key blocks nothing: a run targets one provider,
  // and demanding every provider's credentials for every run would make the
  // preflight fail for reasons that have nothing to do with what is about to
  // execute.
  const mine = report.missing.filter((entry) => entry.provider === intent.provider);
  // Only Anthropic can bill a subscription; an OpenAI execution has no
  // subscription path, so its key is required whatever was declared.
  if (intent.billingMode === "subscription" && intent.provider === "anthropic") return [];
  return mine.filter((entry) => entry.requirement === "required_for_api_billing");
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
