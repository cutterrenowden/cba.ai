/**
 * THE LOCAL CREDENTIAL FILE — a place to put a key that is not a command line.
 *
 * ===========================================================================
 * WHY A FILE AT ALL
 * ===========================================================================
 *
 * The four benchmark credentials had exactly one supported delivery route:
 * exported into the shell before the command. That route puts a secret into
 * shell history, into the process table for the lifetime of the command, and
 * into whatever the terminal scrolls back to. `.env.benchmark.local` is a
 * private, gitignored file read by the benchmark commands and nothing else.
 *
 * This module is the PURE half: it parses and decides. It cannot read a file,
 * because `guarantees.test.ts` holds every module in this directory except
 * `node-host.ts` to having no effect at all. The read happens there, in
 * `loadBenchmarkEnvFile`, and hands the text to `applyBenchmarkEnvFile` here.
 *
 * ===========================================================================
 * THE ONE RULE, INHERITED FROM credentials.ts
 * ===========================================================================
 *
 * Nothing here returns, stores, logs or interpolates the VALUE of a
 * credential. A value moves from the parsed line into the `set` callback and
 * is dropped. `EnvFileApplication` reports NAMES and counts; there is no field
 * on it a secret could live in, so a caller cannot print one by accident —
 * and a malformed line is reported by its line NUMBER, never by quoting the
 * line, because the commonest malformed line is a key with a stray character
 * in it.
 *
 * ===========================================================================
 * THE ENVIRONMENT WINS
 * ===========================================================================
 *
 * A variable already exported into the environment is never overwritten. The
 * file FILLS GAPS. Anything else would let a stale file silently redirect a
 * run that an operator had deliberately pointed somewhere else — and the
 * operator who exported a variable for one command is the one being explicit.
 *
 * ===========================================================================
 * A FILE MAY NOT AUTHORISE SPENDING
 * ===========================================================================
 *
 * The allowlist is exactly the credentials `credentials.ts` declares. Every
 * other name is ignored, and the spend-authorisation variables are refused
 * LOUDLY rather than quietly: the cost guard's whole design is that four
 * conditions are typed per run by a human who meant them, and a file that
 * carried `RUN_PAID_BENCHMARKS=true` from one afternoon into every afternoon
 * afterwards would dismantle that while looking like a convenience.
 */
import { dirname, join } from "node:path";

import type { AgentProvider } from "@cba/contracts";

import {
  CREDENTIAL_SPECS,
  detectCredentials,
  type CredentialRequirement,
  type EnvReader,
} from "./credentials";

/** The private file. Gitignored; never committed; never printed. */
export const BENCHMARK_ENV_FILE_NAME = ".env.benchmark.local";

/** The committed template. Placeholder names only, no values. */
export const BENCHMARK_ENV_EXAMPLE_NAME = ".env.benchmark.example";

/** Marks the repository root, so the file resolves the same from any package. */
const WORKSPACE_MARKER = "pnpm-workspace.yaml";

/** Guard against a symlink loop turning the upward walk into a hang. */
const MAX_UPWARD_STEPS = 16;

/**
 * The only names this file may set: the declared credentials and their
 * aliases. Derived from `CREDENTIAL_SPECS` rather than restated, so a
 * credential added there cannot be silently unsupported here.
 */
export const BENCHMARK_ENV_ALLOWLIST: readonly string[] = CREDENTIAL_SPECS.flatMap((spec) => [
  spec.envVar,
  ...(spec.aliases ?? []),
]);

/** The four the runner needs in full. Aliases resolve onto these. */
export const REQUIRED_BENCHMARK_ENV_VARS: readonly string[] = CREDENTIAL_SPECS.map(
  (spec) => spec.envVar,
);

/**
 * Names that authorise SPENDING, which this file may never carry.
 *
 * `RUN_PAID_BENCHMARKS` is the real gate. The cost ceilings are command-line
 * flags rather than variables today, and they are listed anyway: the failure
 * being prevented is an operator putting the authorisation somewhere durable,
 * and guessing the variable name is a normal thing to try.
 */
export const REFUSED_ENV_KEYS: readonly string[] = [
  "RUN_PAID_BENCHMARKS",
  "MAX_COST_USD",
  "BATCH_MAX_COST_USD",
  "BENCHMARK_CONFIRM",
  "BENCHMARK_BILLING",
];

/** What a load did. Names and counts only — no field can hold a value. */
export interface EnvFileApplication {
  /** Where the loader looked. A path, not a secret. */
  path: string;
  /** False when no file is there, which is the normal, non-error case. */
  found: boolean;
  /** Names taken from the file and set into the environment. */
  applied: string[];
  /** Names the file also carried, where the existing environment won. */
  alreadySetInEnvironment: string[];
  /** Names present in the file with a blank value — treated as absent. */
  blankInFile: string[];
  /** Names outside the allowlist. Reported so a typo is visible. */
  ignored: string[];
  /** Authorisation names, refused. Their presence is worth saying out loud. */
  refused: string[];
  /** Malformed lines, by line number. Never quotes the line. */
  problems: string[];
}

export interface EnvFileApplyOptions {
  /** Reported back on the result; not read from. */
  path: string;
  /** The file's text. */
  content: string;
  read: EnvReader;
  set: (name: string, value: string) => void;
}

export function emptyApplication(path: string, found: boolean): EnvFileApplication {
  return {
    path,
    found,
    applied: [],
    alreadySetInEnvironment: [],
    blankInFile: [],
    ignored: [],
    refused: [],
    problems: [],
  };
}

/**
 * Find the repository root by walking up from `startDir`.
 *
 * `pnpm --filter @cba/evals run benchmark:run` executes with the cwd set to
 * the PACKAGE, while an operator running the same script by hand is usually at
 * the root. Both must find the same file, or "it works for me" becomes a
 * property of which directory somebody happened to be in.
 */
export function findRepoRoot(startDir: string, exists: (path: string) => boolean): string | null {
  let dir = startDir;
  for (let step = 0; step < MAX_UPWARD_STEPS; step += 1) {
    if (exists(join(dir, WORKSPACE_MARKER))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
  return null;
}

/** Where the credential file lives, given where the command started. */
export function benchmarkEnvFilePath(
  startDir: string,
  exists: (path: string) => boolean,
): string {
  return join(findRepoRoot(startDir, exists) ?? startDir, BENCHMARK_ENV_FILE_NAME);
}

interface ParsedAssignment {
  key: string;
  value: string;
  lineNumber: number;
}

const ASSIGNMENT = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/;

/**
 * Strip surrounding quotes, and an unquoted trailing comment.
 *
 * A comment is only stripped when it follows whitespace, so a value that
 * legitimately contains `#` survives; a value that contains ` #` should be
 * quoted, which is the same rule every other dotenv reader uses.
 */
function normaliseValue(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length >= 2) {
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];
    if ((first === '"' || first === "'") && last === first) {
      const inner = trimmed.slice(1, -1);
      return first === '"' ? inner.replace(/\\n/g, "\n").replace(/\\(["\\])/g, "$1") : inner;
    }
  }
  return trimmed.replace(/\s+#.*$/, "").trim();
}

/**
 * Parse assignments. Deliberately not exported: the return value carries
 * values, and the only caller that may see one is the applier below, which
 * hands them straight to `set` and keeps none.
 */
function parseAssignments(content: string): {
  assignments: ParsedAssignment[];
  problems: string[];
} {
  const assignments: ParsedAssignment[] = [];
  const problems: string[] = [];
  const seen = new Set<string>();

  const lines = content.replace(/^\uFEFF/, "").split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const lineNumber = index + 1;
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith("#")) continue;

    const match = ASSIGNMENT.exec(line);
    if (!match) {
      // The line is NOT quoted back. A malformed assignment is very often a
      // pasted key with a line break in it, and echoing it here would put the
      // tail of a credential into a log to explain that it was malformed.
      problems.push(`line ${lineNumber}: expected NAME=VALUE; ignored (the line is not shown)`);
      continue;
    }

    const key = match[1];
    if (seen.has(key)) {
      problems.push(`line ${lineNumber}: ${key} is assigned more than once; the first one is used`);
      continue;
    }
    seen.add(key);
    assignments.push({ key, value: normaliseValue(match[2]), lineNumber });
  }

  return { assignments, problems };
}

/**
 * Apply a credential file's text to an environment.
 *
 * Order of decisions per assignment, first match wins: refused, then outside
 * the allowlist, then blank, then already present, then set. A blank value
 * counts as absent for the same reason `detectCredentials` treats an empty
 * export as absent — it is the commonest way to have something that looks
 * present and 401s at the first request.
 */
export function applyBenchmarkEnvFile(options: EnvFileApplyOptions): EnvFileApplication {
  const result = emptyApplication(options.path, true);
  const { assignments, problems } = parseAssignments(options.content);
  result.problems.push(...problems);

  const allowed = new Set(BENCHMARK_ENV_ALLOWLIST);
  const refused = new Set(REFUSED_ENV_KEYS);

  for (const assignment of assignments) {
    if (refused.has(assignment.key)) {
      result.refused.push(assignment.key);
      continue;
    }
    if (!allowed.has(assignment.key)) {
      result.ignored.push(assignment.key);
      continue;
    }
    if (assignment.value.length === 0) {
      result.blankInFile.push(assignment.key);
      continue;
    }
    const existing = options.read(assignment.key);
    if (typeof existing === "string" && existing.trim().length > 0) {
      result.alreadySetInEnvironment.push(assignment.key);
      continue;
    }
    options.set(assignment.key, assignment.value);
    result.applied.push(assignment.key);
  }

  return result;
}

/** One declared credential's presence. `status` is the whole vocabulary. */
export interface RequiredCredentialStatus {
  envVar: string;
  status: "set" | "missing";
  /** Which provider's execution this credential is for. */
  provider: AgentProvider;
  /** Whether its absence blocks anything, or only removes a cross-check. */
  requirement: CredentialRequirement;
  /** The variable that actually carried it — primary name or alias. */
  resolvedFrom: string | null;
  /** True when this one holds a secret, so a reader knows what not to echo. */
  isSecret: boolean;
  /** What the runner cannot do without it. Empty when it is present. */
  consequence: string;
}

export interface BenchmarkEnvValidation {
  /**
   * True when all four are present.
   *
   * NO LONGER THE GATE, and kept because "did the file fill everything in" is
   * still a fair question. Since the runner measures from its own per-response
   * ledger, three of the four buy a provider-side cross-check and nothing else;
   * `missingForApiBilling` is the list that actually stops a run.
   */
  complete: boolean;
  statuses: RequiredCredentialStatus[];
  /** Every missing name. */
  missing: string[];
  /** Missing names that would stop an `api_credits` run. Names only. */
  missingForApiBilling: string[];
  /** Missing names that only cost a cross-check. Names only. */
  missingOptional: string[];
}

/**
 * Validate the declared credentials without displaying any of them.
 *
 * Built on `detectCredentials`, so "present" means exactly what it means
 * everywhere else in the runner: a non-empty value under the primary name or
 * a declared alias.
 */
export function validateBenchmarkEnv(read: EnvReader): BenchmarkEnvValidation {
  // DELEGATED, not reimplemented. An earlier draft of this function repeated
  // the alias walk and the empty-string rule, which meant two definitions of
  // "present" — and the day they drifted, the preflight would have reported a
  // credential the runner then refused to see.
  const report = detectCredentials(read);

  const statuses: RequiredCredentialStatus[] = CREDENTIAL_SPECS.map((spec) => {
    const presence = report.credentials.find((entry) => entry.envVar === spec.envVar);
    const present = presence?.present === true;
    return {
      envVar: spec.envVar,
      status: present ? ("set" as const) : ("missing" as const),
      provider: spec.provider,
      requirement: spec.requirement,
      resolvedFrom: presence?.resolvedFrom ?? null,
      isSecret: spec.isSecret,
      consequence: present ? "" : spec.withoutIt,
    };
  });

  const absent = statuses.filter((entry) => entry.status === "missing");
  return {
    complete: absent.length === 0,
    statuses,
    missing: absent.map((entry) => entry.envVar),
    missingForApiBilling: absent
      .filter((entry) => entry.requirement === "required_for_api_billing")
      .map((entry) => entry.envVar),
    missingOptional: absent
      .filter((entry) => entry.requirement === "optional_reconciliation")
      .map((entry) => entry.envVar),
  };
}

/**
 * The one-line trace a benchmark command prints about its credential file.
 *
 * Names and counts. Written here rather than at each call site so there is one
 * sentence to audit for what it can contain.
 */
export function describeEnvFileApplication(application: EnvFileApplication): string {
  if (!application.found) {
    return `credential file: none at ${application.path} (environment only)`;
  }
  const parts: string[] = [];
  parts.push(
    application.applied.length > 0
      ? `applied ${application.applied.join(", ")}`
      : "applied nothing",
  );
  if (application.alreadySetInEnvironment.length > 0) {
    parts.push(
      `${application.alreadySetInEnvironment.join(", ")} already set in the environment (the environment wins)`,
    );
  }
  if (application.blankInFile.length > 0) parts.push(`blank: ${application.blankInFile.join(", ")}`);
  if (application.ignored.length > 0) parts.push(`ignored: ${application.ignored.join(", ")}`);
  return `credential file: ${application.path} — ${parts.join("; ")}`;
}

/**
 * Lines that must be printed when a file oversteps.
 *
 * Separate from the trace above because these are not status; they are an
 * operator having tried to put authorisation somewhere durable, which is the
 * one thing the cost guard's design does not survive.
 */
export function envFileWarnings(application: EnvFileApplication): string[] {
  const warnings: string[] = [];
  for (const key of application.refused) {
    warnings.push(
      `REFUSED: ${key} was set in ${BENCHMARK_ENV_FILE_NAME} and was NOT applied. Spend authorisation is typed per run, by a human who meant it; a file that carries it makes every later run authorised by an afternoon nobody remembers.`,
    );
  }
  warnings.push(...application.problems.map((problem) => `${BENCHMARK_ENV_FILE_NAME} ${problem}`));
  return warnings;
}
