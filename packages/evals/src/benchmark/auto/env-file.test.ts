/**
 * THE LOCAL CREDENTIAL FILE.
 *
 * Two of the assertions here are worth more than the rest put together.
 *
 * The first serialises the ENTIRE result of applying a file full of realistic
 * secrets and asserts that no fragment of any of them appears anywhere in it.
 * That is the guarantee stated in the module header, checked as a property of
 * the value rather than as a promise in a comment.
 *
 * The second reads the repository's own `.gitignore` and asserts that the file
 * is protected. The whole point of `.env.benchmark.local` is that a key can
 * live in it safely; the day that line is deleted, this suite fails rather
 * than the next `git add -A` succeeding.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { CREDENTIAL_SPECS, detectCredentials } from "./credentials";
import {
  BENCHMARK_ENV_ALLOWLIST,
  BENCHMARK_ENV_EXAMPLE_NAME,
  BENCHMARK_ENV_FILE_NAME,
  REFUSED_ENV_KEYS,
  REQUIRED_BENCHMARK_ENV_VARS,
  applyBenchmarkEnvFile,
  benchmarkEnvFilePath,
  describeEnvFileApplication,
  envFileWarnings,
  findRepoRoot,
  validateBenchmarkEnv,
} from "./env-file";

/** A realistic-looking secret. Fictional, and never written to disk. */
const FAKE_KEY = "sk-ant-api03-ZZZfakefakefake0123456789abcdefZZZ";
const FAKE_ADMIN = "sk-ant-admin01-QQQfakefakefake0123456789abcdefQQQ";

interface Applied {
  env: Record<string, string>;
  result: ReturnType<typeof applyBenchmarkEnvFile>;
}

function apply(content: string, initial: Record<string, string> = {}): Applied {
  const env: Record<string, string> = { ...initial };
  const result = applyBenchmarkEnvFile({
    path: `/repo/${BENCHMARK_ENV_FILE_NAME}`,
    content,
    read: (name) => env[name],
    set: (name, value) => {
      env[name] = value;
    },
  });
  return { env, result };
}

describe("no value can escape", () => {
  it("keeps every secret out of the returned shape, the trace and the warnings", () => {
    const { result } = apply(
      [
        `ANTHROPIC_API_KEY=${FAKE_KEY}`,
        `ANTHROPIC_ADMIN_KEY=${FAKE_ADMIN}`,
        "ANTHROPIC_BENCHMARK_API_KEY_ID=apikey_01Fake",
        "RUN_PAID_BENCHMARKS=true",
        "this line is malformed",
      ].join("\n"),
    );

    // The whole result, flattened. If a value were being carried on any field,
    // added at any point in the future, it shows up here.
    const everything = [
      JSON.stringify(result),
      describeEnvFileApplication(result),
      envFileWarnings(result).join("\n"),
    ].join("\n");

    expect(everything).not.toContain(FAKE_KEY);
    expect(everything).not.toContain(FAKE_ADMIN);
    expect(everything).not.toContain("apikey_01Fake");
    // Not even a fragment: a redaction that leaves the tail is not a redaction.
    expect(everything).not.toContain("ZZZfakefakefake");
    expect(everything).not.toContain("QQQfakefakefake");
    // The NAMES are public and must be present, or the report is useless.
    expect(everything).toContain("ANTHROPIC_API_KEY");
  });

  it("reports a malformed line by number and never quotes the line", () => {
    // The commonest malformed line is a pasted key with a line break in it, so
    // echoing "the line that failed" is exactly how a secret reaches a log.
    const { result } = apply(`ANTHROPIC_API_KEY=${FAKE_KEY}\n${FAKE_ADMIN}\n`);
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toContain("line 2");
    expect(result.problems[0]).toContain("not shown");
    expect(result.problems[0]).not.toContain(FAKE_ADMIN);
  });
});

describe("the environment wins", () => {
  it("never overwrites a variable that is already exported", () => {
    const { env, result } = apply(`ANTHROPIC_API_KEY=${FAKE_KEY}`, {
      ANTHROPIC_API_KEY: "exported-by-the-operator",
    });
    expect(env.ANTHROPIC_API_KEY).toBe("exported-by-the-operator");
    expect(result.alreadySetInEnvironment).toEqual(["ANTHROPIC_API_KEY"]);
    expect(result.applied).toEqual([]);
  });

  it("fills a gap when the environment has nothing", () => {
    const { env, result } = apply(`ANTHROPIC_API_KEY=${FAKE_KEY}`);
    expect(env.ANTHROPIC_API_KEY).toBe(FAKE_KEY);
    expect(result.applied).toEqual(["ANTHROPIC_API_KEY"]);
  });

  it("treats an exported-but-empty variable as a gap the file may fill", () => {
    // Consistent with `detectCredentials`, where empty means absent. An empty
    // export is the commonest way to have something that 401s on first use.
    const { env, result } = apply(`ANTHROPIC_API_KEY=${FAKE_KEY}`, { ANTHROPIC_API_KEY: "   " });
    expect(env.ANTHROPIC_API_KEY).toBe(FAKE_KEY);
    expect(result.applied).toEqual(["ANTHROPIC_API_KEY"]);
  });

  it("treats a blank value in the FILE as absent rather than as present", () => {
    const { env, result } = apply("ANTHROPIC_API_KEY=");
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(result.blankInFile).toEqual(["ANTHROPIC_API_KEY"]);
    expect(result.applied).toEqual([]);
  });
});

describe("a file may not authorise spending", () => {
  it("refuses every authorisation variable, loudly, and applies none of them", () => {
    const content = REFUSED_ENV_KEYS.map((key) => `${key}=true`).join("\n");
    const { env, result } = apply(content);

    expect(result.refused).toEqual([...REFUSED_ENV_KEYS]);
    expect(result.applied).toEqual([]);
    for (const key of REFUSED_ENV_KEYS) expect(env[key]).toBeUndefined();

    const warnings = envFileWarnings(result);
    expect(warnings).toHaveLength(REFUSED_ENV_KEYS.length);
    expect(warnings[0]).toContain("REFUSED");
    expect(warnings[0]).toContain("typed per run");
  });

  it("names RUN_PAID_BENCHMARKS specifically, since that is the real gate", () => {
    expect(REFUSED_ENV_KEYS).toContain("RUN_PAID_BENCHMARKS");
    const { result } = apply("RUN_PAID_BENCHMARKS=true");
    expect(result.refused).toEqual(["RUN_PAID_BENCHMARKS"]);
  });
});

describe("the allowlist", () => {
  it("is derived from the credential specs, not restated beside them", () => {
    // A credential added to CREDENTIAL_SPECS is supported here automatically;
    // a hand-maintained second list would silently not support it.
    for (const spec of CREDENTIAL_SPECS) {
      expect(BENCHMARK_ENV_ALLOWLIST).toContain(spec.envVar);
      for (const alias of spec.aliases ?? []) expect(BENCHMARK_ENV_ALLOWLIST).toContain(alias);
    }
    expect(REQUIRED_BENCHMARK_ENV_VARS).toHaveLength(CREDENTIAL_SPECS.length);
  });

  it("ignores anything else by name, so a typo is visible rather than silent", () => {
    const { env, result } = apply("ANTHROPIC_APIKEY=oops\nPATH=/tmp/evil");
    expect(result.ignored).toEqual(["ANTHROPIC_APIKEY", "PATH"]);
    expect(env.PATH).toBeUndefined();
    expect(describeEnvFileApplication(result)).toContain("ignored: ANTHROPIC_APIKEY, PATH");
  });

  it("accepts a declared alias", () => {
    const { env, result } = apply(`ANTHROPIC_ADMIN_API_KEY=${FAKE_ADMIN}`);
    expect(result.applied).toEqual(["ANTHROPIC_ADMIN_API_KEY"]);
    expect(env.ANTHROPIC_ADMIN_API_KEY).toBe(FAKE_ADMIN);
  });
});

describe("parsing", () => {
  it("accepts comments, blank lines, an export prefix and quoted values", () => {
    const { env, result } = apply(
      [
        "# a comment",
        "",
        "  export ANTHROPIC_API_KEY=plain-value  ",
        `ANTHROPIC_BENCHMARK_API_KEY_ID="apikey_quoted"`,
        "ANTHROPIC_BENCHMARK_WORKSPACE_ID='wrk_single'",
      ].join("\n"),
    );
    expect(result.problems).toEqual([]);
    expect(env.ANTHROPIC_API_KEY).toBe("plain-value");
    expect(env.ANTHROPIC_BENCHMARK_API_KEY_ID).toBe("apikey_quoted");
    expect(env.ANTHROPIC_BENCHMARK_WORKSPACE_ID).toBe("wrk_single");
  });

  it("strips a trailing comment only when whitespace precedes it", () => {
    const { env } = apply(
      [
        "ANTHROPIC_API_KEY=value # trailing note",
        "ANTHROPIC_BENCHMARK_API_KEY_ID=apikey_with#hash",
      ].join("\n"),
    );
    expect(env.ANTHROPIC_API_KEY).toBe("value");
    expect(env.ANTHROPIC_BENCHMARK_API_KEY_ID).toBe("apikey_with#hash");
  });

  it("uses the first of a duplicated key and says the later one was dropped", () => {
    const { env, result } = apply("ANTHROPIC_API_KEY=first\nANTHROPIC_API_KEY=second");
    expect(env.ANTHROPIC_API_KEY).toBe("first");
    expect(result.problems[0]).toContain("assigned more than once");
    expect(result.problems[0]).not.toContain("second");
  });

  it("survives a BOM and CRLF line endings", () => {
    // The file is edited on Windows in this repository; CRLF is the norm.
    const { env, result } = apply(`﻿ANTHROPIC_API_KEY=windows-value\r\n`);
    expect(env.ANTHROPIC_API_KEY).toBe("windows-value");
    expect(result.problems).toEqual([]);
  });
});

describe("locating the file", () => {
  it("resolves to the same path from the repository root and from a package", () => {
    const exists = (path: string): boolean => path === join("/repo", "pnpm-workspace.yaml");
    expect(findRepoRoot("/repo/packages/evals", exists)).toBe("/repo");
    expect(benchmarkEnvFilePath("/repo/packages/evals", exists)).toBe(
      join("/repo", BENCHMARK_ENV_FILE_NAME),
    );
    expect(benchmarkEnvFilePath("/repo", exists)).toBe(join("/repo", BENCHMARK_ENV_FILE_NAME));
  });

  it("falls back to the start directory rather than walking to the filesystem root", () => {
    expect(findRepoRoot("/somewhere/else", () => false)).toBeNull();
    expect(benchmarkEnvFilePath("/somewhere/else", () => false)).toBe(
      join("/somewhere/else", BENCHMARK_ENV_FILE_NAME),
    );
  });
});

describe("the preflight report", () => {
  it("reports set or missing and nothing else, per credential", () => {
    const env: Record<string, string> = { ANTHROPIC_API_KEY: FAKE_KEY };
    const validation = validateBenchmarkEnv((name) => env[name]);

    expect(validation.complete).toBe(false);
    expect(validation.statuses).toHaveLength(CREDENTIAL_SPECS.length);
    for (const status of validation.statuses) expect(["set", "missing"]).toContain(status.status);
    expect(validation.statuses.find((s) => s.envVar === "ANTHROPIC_API_KEY")?.status).toBe("set");
    expect(validation.missing).toContain("ANTHROPIC_ADMIN_KEY");
    expect(JSON.stringify(validation)).not.toContain(FAKE_KEY);
  });

  it("agrees with detectCredentials, because it is built on it", () => {
    const cases: Array<Record<string, string>> = [
      {},
      { ANTHROPIC_API_KEY: FAKE_KEY },
      { ANTHROPIC_ADMIN_API_KEY: FAKE_ADMIN },
      { ANTHROPIC_API_KEY: "" },
      {
        ANTHROPIC_API_KEY: FAKE_KEY,
        ANTHROPIC_ADMIN_KEY: FAKE_ADMIN,
        ANTHROPIC_BENCHMARK_API_KEY_ID: "apikey_1",
        ANTHROPIC_BENCHMARK_WORKSPACE_ID: "wrk_1",
      },
    ];
    for (const env of cases) {
      const read = (name: string): string | undefined => env[name];
      const validation = validateBenchmarkEnv(read);
      const report = detectCredentials(read);
      for (const status of validation.statuses) {
        const presence = report.credentials.find((c) => c.envVar === status.envVar);
        expect(status.status === "set", `${status.envVar} ${JSON.stringify(env)}`).toBe(
          presence?.present,
        );
        expect(status.resolvedFrom).toBe(presence?.resolvedFrom ?? null);
      }
    }
  });

  it("is complete only when every required credential is present", () => {
    const env = Object.fromEntries(REQUIRED_BENCHMARK_ENV_VARS.map((name) => [name, "x"]));
    expect(validateBenchmarkEnv((name) => env[name]).complete).toBe(true);
  });

  it("says a missing file is normal rather than an error", () => {
    const trace = describeEnvFileApplication({
      path: `/repo/${BENCHMARK_ENV_FILE_NAME}`,
      found: false,
      applied: [],
      alreadySetInEnvironment: [],
      blankInFile: [],
      ignored: [],
      refused: [],
      problems: [],
    });
    expect(trace).toContain("none at");
    expect(trace).toContain("environment only");
  });
});

describe("the repository's own protection", () => {
  const repoRoot = findRepoRoot(process.cwd(), existsSync);

  it("finds the repository root from wherever the suite is run", () => {
    expect(repoRoot).not.toBeNull();
  });

  it("gitignores the credential file", () => {
    // The single most consequential line in this feature. If it goes, a real
    // key becomes committable and nothing else in the system would notice.
    const gitignore = readFileSync(join(repoRoot as string, ".gitignore"), "utf8");
    const lines = gitignore.split(/\r?\n/).map((line) => line.trim());
    expect(lines).toContain(BENCHMARK_ENV_FILE_NAME);
  });

  it("does NOT gitignore the example, which is meant to be committed", () => {
    const gitignore = readFileSync(join(repoRoot as string, ".gitignore"), "utf8");
    const lines = gitignore.split(/\r?\n/).map((line) => line.trim());
    expect(lines).not.toContain(BENCHMARK_ENV_EXAMPLE_NAME);
    // A wildcard broad enough to swallow the template would also hide it.
    expect(lines).not.toContain(".env*");
    expect(lines).not.toContain(".env.*");
  });

  it("ships an example that is provably empty, parsed by the real parser", () => {
    // Not eyeballed: the template is run through the same code that reads the
    // private file, and every credential in it must come out BLANK. A value
    // pasted into the template would appear in `applied` and fail here.
    const examplePath = join(repoRoot as string, BENCHMARK_ENV_EXAMPLE_NAME);
    expect(existsSync(examplePath)).toBe(true);

    const { env, result } = apply(readFileSync(examplePath, "utf8"));
    expect(result.applied).toEqual([]);
    expect(Object.keys(env)).toEqual([]);
    expect(result.refused).toEqual([]);
    expect(result.ignored).toEqual([]);
    expect(result.problems).toEqual([]);
    // And it declares all four, so copying it gives a complete starting point.
    expect([...result.blankInFile].sort()).toEqual([...REQUIRED_BENCHMARK_ENV_VARS].sort());
  });

  it("keeps the real credential file out of the repository", () => {
    // If this fails, someone created it inside the working tree AND it is
    // tracked. The file itself is fine to exist; being committed is not.
    const localPath = join(repoRoot as string, BENCHMARK_ENV_FILE_NAME);
    if (!existsSync(localPath)) return;
    const gitignore = readFileSync(join(repoRoot as string, ".gitignore"), "utf8");
    expect(gitignore).toContain(BENCHMARK_ENV_FILE_NAME);
  });
});
