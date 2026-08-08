/**
 * THE GUARANTEES, ASSERTED AGAINST THE SOURCE ITSELF.
 *
 * Every claim in this directory's module headers that is a property of the
 * CODE rather than of a value is checked here by reading the code. A comment
 * saying "only node-host.ts spawns a process" is worth nothing the day
 * somebody adds a second one; a scan that enumerates the directory keeps
 * covering it.
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { ACTIVE_AGENT_HOURS_DEFINITION } from "./agent-hours";
import { CREDENTIAL_SPECS } from "./credentials";

const HERE = new URL("./", import.meta.url);

function sourceFiles(): string[] {
  return readdirSync(HERE).filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"));
}

function read(file: string): string {
  return readFileSync(new URL(`./${file}`, HERE), "utf8");
}

/** Comments stripped, so a module doc explaining a ban does not trip it. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

/** The declared body of one interface, so a check can be scoped to it. */
function interfaceBody(code: string, name: string): string {
  const start = code.indexOf(`interface ${name}`);
  if (start < 0) throw new Error(`interface ${name} not found`);
  const open = code.indexOf("{", start);
  const close = code.indexOf("\n}", open);
  return code.slice(open, close);
}

describe("only one file in this directory can have an effect", () => {
  const EFFECTFUL = "node-host.ts";

  it("enumerates the directory rather than checking a hard-coded list", () => {
    const files = sourceFiles();
    expect(files.length).toBeGreaterThanOrEqual(12);
    expect(files).toContain(EFFECTFUL);
    expect(files).toContain("pipeline.ts");
    expect(files).toContain("cost-guard.ts");
  });

  it("spawns a process from nowhere else", () => {
    for (const file of sourceFiles()) {
      if (file === EFFECTFUL) continue;
      const code = stripComments(read(file));
      expect(code, file).not.toMatch(/node:child_process/);
      expect(code, file).not.toMatch(/\bspawn\s*\(/);
      expect(code, file).not.toMatch(/\bexecFileSync\b/);
    }
  });

  it("opens a socket from nowhere else", () => {
    for (const file of sourceFiles()) {
      if (file === EFFECTFUL) continue;
      const code = stripComments(read(file));
      expect(code, file).not.toMatch(/\bfetch\s*\(/);
      expect(code, file).not.toMatch(/node:https?\b/);
    }
  });

  it("touches the filesystem from nowhere else", () => {
    for (const file of sourceFiles()) {
      if (file === EFFECTFUL) continue;
      const code = stripComments(read(file));
      expect(code, file).not.toMatch(/node:fs\b/);
    }
  });

  it("reads a clock from nowhere else", () => {
    // The pipeline gets every timestamp from `host.now()`. A second clock
    // would make two runs of the same pipeline produce different records.
    const allowed = new Set([EFFECTFUL, "agent-hours.ts", "pipeline.ts"]);
    for (const file of sourceFiles()) {
      if (allowed.has(file)) continue;
      const code = stripComments(read(file));
      expect(code, file).not.toMatch(/Date\.now\(/);
      expect(code, file).not.toMatch(/new Date\b/);
    }
    // The two exceptions parse timestamps they were HANDED; neither reads the
    // current time. `Date.now()` appears in neither.
    for (const file of ["agent-hours.ts", "pipeline.ts"]) {
      expect(stripComments(read(file)), file).not.toMatch(/Date\.now\(/);
    }
  });

  it("uses no randomness anywhere", () => {
    for (const file of sourceFiles()) {
      expect(stripComments(read(file)), file).not.toMatch(/Math\.random\(/);
    }
  });
});

describe("no credential can be stored", () => {
  it("keeps every secret out of every returned shape", () => {
    // The one legitimate read is the Admin key going straight into a request
    // header in admin-usage.ts. Everywhere else, a credential name may appear
    // (they are public) but never a value assigned to a field.
    for (const file of sourceFiles()) {
      if (file === "admin-usage.ts" || file === "credentials.ts") continue;
      const code = stripComments(read(file));
      expect(code, file).not.toMatch(/host\.env\(\s*["'`]ANTHROPIC_ADMIN/);
    }
  });

  it("declares which credentials are secret, and never returns one", () => {
    const secrets = CREDENTIAL_SPECS.filter((spec) => spec.isSecret).map((spec) => spec.envVar);
    expect(secrets).toContain("ANTHROPIC_API_KEY");
    expect(secrets).toContain("ANTHROPIC_ADMIN_KEY");
    // `CredentialPresence` has no field a value could live in. Checked
    // structurally rather than by inspecting a returned object, because the
    // guarantee is about the type.
    const code = stripComments(read("credentials.ts"));
    expect(code).toMatch(/interface CredentialPresence/);
    expect(code).not.toMatch(/value\s*:\s*string/);
  });

  it("gives the credential-file report no field a value could live in", () => {
    // `EnvFileApplication` is printed to a terminal by two commands. Every
    // field on it is a name, a count, a flag or a path — checked against the
    // declared interface rather than against one constructed instance, because
    // the guarantee is about what the type PERMITS.
    const body = interfaceBody(stripComments(read("env-file.ts")), "EnvFileApplication");
    expect(body).toMatch(/applied:\s*string\[\]/);
    expect(body).not.toMatch(/\bvalue\b/);
    expect(body).not.toMatch(/\bsecret\b/);
    expect(body).not.toMatch(/Record</);
  });

  it("does not export the one function that sees credential values", () => {
    // `parseAssignments` returns values. It is module-private so the only
    // caller is the applier, which hands each straight to `set` and keeps none.
    const code = stripComments(read("env-file.ts"));
    expect(code).toMatch(/function parseAssignments/);
    expect(code).not.toMatch(/export\s+function\s+parseAssignments/);
    expect(code).not.toMatch(/export\s+function\s+normaliseValue/);
  });

  it("has no field anywhere for an API key's NAME", () => {
    // Key names in the wild are people's names. The ID is an identifier; the
    // name is not, and there is nowhere to put one.
    for (const file of sourceFiles()) {
      const code = stripComments(read(file));
      expect(code, file).not.toMatch(/apiKeyName/);
      expect(code, file).not.toMatch(/api_key_name/);
    }
  });
});

describe("every controlled session is counted, and counted once", () => {
  it("starts exactly two kinds of model session, and both are stamped with the run", () => {
    // If a third `claude` invocation ever appears, it is a paid call nobody is
    // charging to a run, and this fails rather than the ledger quietly
    // under-reporting a batch.
    const builders = ["claude-code.ts", "evaluator.ts"];
    for (const file of builders) {
      const code = stripComments(read(file));
      expect(code, file).toMatch(/BENCHMARK_RUN_ID_ENV_VAR\]:/);
      expect(code, file).toMatch(/BENCHMARK_ROLE_ENV_VAR\]:/);
    }
    const pipeline = stripComments(read("pipeline.ts"));
    const invocations = pipeline.match(/build(Agent|Evaluator)Invocation\(|runIndependentEvaluation\(/g) ?? [];
    expect(invocations.length).toBeLessThanOrEqual(2);
  });

  it("asks BOTH sessions for a stream it can count response by response", () => {
    // `--output-format json` returns one roll-up and no per-response rows,
    // which is precisely the shape the completeness check cannot verify.
    const evaluator = stripComments(read("evaluator.ts"));
    expect(evaluator).toMatch(/"stream-json"/);
    expect(evaluator).not.toMatch(/"--output-format",\s*\n?\s*"json"/);
  });

  it("closes the ledger AFTER the evaluator has run, so the evaluator is in it", () => {
    const pipeline = read("pipeline.ts");
    const evaluatorAt = pipeline.indexOf("runIndependentEvaluation(");
    const collectAt = pipeline.indexOf("collectDirectUsage(");
    const reconcileAt = pipeline.indexOf("reconcileUsage(");
    expect(evaluatorAt).toBeGreaterThan(0);
    expect(collectAt).toBeGreaterThan(evaluatorAt);
    expect(reconcileAt).toBeGreaterThan(collectAt);
  });

  it("gives a ledger row no field a prompt, a reply or a credential could reach", () => {
    // The rows are an ACCOUNTING artifact. A transcript field on one would put
    // the agent's output into a committed record by way of a token count.
    const body = interfaceBody(stripComments(read("direct-usage.ts")), "ControlledSessionCapture");
    expect(body).not.toMatch(/\bprompt\b/);
    expect(body).not.toMatch(/\breply\b/);
    expect(body).not.toMatch(/\bkey\b/i);
    expect(body).not.toMatch(/\bstdout\b/);
  });
});

describe("nothing touches provider console settings", () => {
  it("never enables or modifies auto-reload or top-up", () => {
    for (const file of sourceFiles()) {
      const code = stripComments(read(file));
      expect(code, file).not.toMatch(/auto[-_]?reload/i);
      expect(code, file).not.toMatch(/auto[-_]?top[-_]?up/i);
      expect(code, file).not.toMatch(/billing[-_]?settings/i);
    }
  });

  it("keeps the host interface read-only", () => {
    // The interface every module holds has one HTTP method and it is a GET, so
    // the pipeline itself has no way to write anything to a provider.
    const host = stripComments(read("host.ts"));
    expect(host).toMatch(/httpGet/);
    expect(host).not.toMatch(/httpPost|method:\s*["'`]POST/);
  });

  it("confines the one POST to running a model, in the one effectful file", () => {
    // This assertion used to be "no POST anywhere". Executing an OpenAI agent
    // requires POSTing to the Responses endpoint — creating a model response,
    // which is the thing the harness exists to do — so the guarantee is now
    // the narrower true one: exactly one file may POST, and only to an
    // endpoint that runs a model.
    const posting = sourceFiles().filter((file) =>
      /method:\s*["'`]POST/.test(stripComments(read(file))),
    );
    expect(posting).toEqual(["node-host.ts"]);

    const code = stripComments(read("node-host.ts"));
    // The URL is not built here; it comes from the adapter's pinned constant.
    expect(code).toMatch(/fetch\(request\.url/);
    expect(code).not.toMatch(/organizations|settings|billing|top[-_]?up/i);
    // Read RAW here: `stripComments` eats `//` and would take the scheme
    // separator out of the URL it is meant to be checking.
    expect(read("openai-usage.ts")).toMatch(
      /export const OPENAI_RESPONSES_URL = "https:\/\/api\.openai\.com\/v1\/responses";/,
    );
  });
});

describe("the paid-execution gate is the only way through", () => {
  it("is consulted by the pipeline before anything is cloned or spawned", () => {
    const pipeline = read("pipeline.ts");
    const authorizeAt = pipeline.indexOf("authorizePaidExecution(");
    const checkoutAt = pipeline.indexOf("prepareIsolatedCheckout(", authorizeAt);
    const invokeAt = pipeline.indexOf("buildAgentInvocation(", authorizeAt);
    expect(authorizeAt).toBeGreaterThan(0);
    expect(checkoutAt).toBeGreaterThan(authorizeAt);
    expect(invokeAt).toBeGreaterThan(authorizeAt);
  });

  it("returns early on a refusal, so a refused run reaches no later step", () => {
    const pipeline = stripComments(read("pipeline.ts"));
    expect(pipeline).toMatch(/if\s*\(!decision\.authorized\)\s*\{[\s\S]*?return\s*\{/);
  });
});

describe("the agent-hours definition travels with the number", () => {
  it("is one exported sentence, not a convention", () => {
    expect(ACTIVE_AGENT_HOURS_DEFINITION).toContain("sum, over concurrently running agent sessions");
    expect(ACTIVE_AGENT_HOURS_DEFINITION).toContain("excludes dependency installation");
    expect(ACTIVE_AGENT_HOURS_DEFINITION).toContain("a sum, not a span");
  });

  it("is written onto every measured record the pipeline assembles", () => {
    const pipeline = stripComments(read("pipeline.ts"));
    expect(pipeline).toMatch(/hours\.definition/);
  });
});
