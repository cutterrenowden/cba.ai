/**
 * The real host: the one place in `auto/` that touches a process, a socket, a
 * filesystem or a clock.
 *
 * Kept separate from every other module so the suite can assert that nothing
 * else in this directory imports `node:child_process`. A second file reaching
 * for a process directly would be a second, untested path to a paid call.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";

import {
  applyBenchmarkEnvFile,
  benchmarkEnvFilePath,
  emptyApplication,
  type EnvFileApplication,
} from "./env-file";
import type { CommandResult, CommandSpec, HttpGetRequest, HttpResponse, RunnerHost } from "./host";

const DEFAULT_COMMAND_TIMEOUT_MS = 30 * 60 * 1000;
/** After the child EXITS, how long its streams get to flush before the
 * result is taken as-is. See the completion note in `run`. */
const STREAM_GRACE_MS = 2_000;
const DEFAULT_HTTP_TIMEOUT_MS = 60 * 1000;

/** Cap on captured output, so one runaway command cannot exhaust memory. */
const MAX_CAPTURED_BYTES = 8 * 1024 * 1024;

function capture(chunks: string[], chunk: string, size: { total: number }): void {
  if (size.total >= MAX_CAPTURED_BYTES) return;
  size.total += chunk.length;
  chunks.push(chunk);
}

/**
 * WINDOWS: FIND THE REAL EXECUTABLE BEHIND A `.cmd` SHIM.
 *
 * `spawn` without a shell calls `CreateProcess`, which appends `.exe` and
 * nothing else. Every tool this runner drives — `pnpm`, `claude` — is installed
 * by npm as a `.cmd` shim, so on Windows all of them fail with ENOENT before a
 * single model call is made. That is exactly how the first live run of this
 * harness died: the checkout cloned, the agent never started.
 *
 * The obvious repair is `shell: true`, and it is the wrong one. It hands the
 * whole command line to `cmd.exe` to re-parse, and this runner passes a task
 * statement containing newlines and quotes plus tool grants of the literal form
 * `Bash(pnpm --filter @cba/integrations test)`. Shell re-parsing would mangle
 * the prompt — silently running a DIFFERENT task than the frozen record
 * specifies — and would put an injection surface in front of a paid agent.
 *
 * So the shim is resolved instead, and `shell: false` is kept:
 *
 *   `<name>.exe` on PATH   spawn it directly.
 *   `<name>.cmd` on PATH   read it and take the first quoted path that exists.
 *                          An `.exe` is spawned directly; a `.cjs`/`.js` is run
 *                          as `node <script>`, which is what the shim does.
 *
 * Every argument still reaches the child exactly as constructed. On any other
 * platform this returns the command untouched.
 */
export interface ResolvedCommand {
  file: string;
  /** Arguments to place BEFORE the caller's, e.g. the script for `node`. */
  prefixArgs: string[];
}

const SHIM_PATH = /"([^"]+\.(?:exe|cjs|js))"/gi;

export function resolveExecutable(command: string): ResolvedCommand {
  if (process.platform !== "win32") return { file: command, prefixArgs: [] };
  if (command.includes("/") || command.includes("\\") || isAbsolute(command)) {
    return { file: command, prefixArgs: [] };
  }

  const dirs = (process.env.PATH ?? "").split(";").filter((dir) => dir.length > 0);
  for (const dir of dirs) {
    const exe = join(dir, `${command}.exe`);
    if (isFile(exe)) return { file: exe, prefixArgs: [] };

    const cmd = join(dir, `${command}.cmd`);
    if (!isFile(cmd)) continue;

    let text: string;
    try {
      text = readFileSync(cmd, "utf8");
    } catch {
      continue;
    }
    // `%dp0%` and `%~dp0` are the shim's own directory. Two shim dialects
    // exist: npm-installed cmd-shims write `"%dp0%\node_modules\..."`, while
    // the Node INSTALLER's own npm.cmd writes `SET "NPM_CLI_JS=%~dp0\..."` —
    // a variable-assignment prefix inside the quotes and no trailing percent
    // on `%~dp0`. Both must resolve, and a SCRIPT target must win over the
    // shim's bare `node.exe` reference (returning node.exe alone would run
    // `node install ...`).
    const here = `${dirname(cmd)}\\`;
    let exeTarget: string | null = null;
    const scriptTargets: string[] = [];
    for (const match of text.matchAll(SHIM_PATH)) {
      const captured = match[1].replace(/^[A-Z_][A-Z0-9_]*=/i, "");
      const target = captured.replace(/%~?dp0%?\\?/gi, here);
      if (!isFile(target)) continue;
      if (target.toLowerCase().endsWith(".exe")) {
        exeTarget = exeTarget ?? target;
      } else {
        scriptTargets.push(target);
      }
    }
    // Among script targets, the ENTRY script must win. npm.cmd references
    // npm-prefix.js (a helper that exits 0 ignoring its arguments — resolving
    // to it makes every command "succeed" vacuously) before npm-cli.js, so
    // "first match" is wrong; prefer `<command>-cli.*`, then `<command>.*`,
    // then the LAST script (shims execute their entry script on the last
    // line).
    const lowerCommand = command.toLowerCase();
    const byName = (suffixes: string[]) =>
      scriptTargets.find((target) => {
        const base = target.toLowerCase().split("\\").pop() ?? "";
        return suffixes.some((suffix) => base === `${lowerCommand}${suffix}`);
      });
    const entryScript =
      byName(["-cli.js", "-cli.cjs"]) ??
      byName([".js", ".cjs"]) ??
      (scriptTargets.length > 0 ? scriptTargets[scriptTargets.length - 1] : null);
    if (entryScript) return { file: process.execPath, prefixArgs: [entryScript] };
    if (exeTarget) return { file: exeTarget, prefixArgs: [] };
  }

  // Not found. Returned unchanged so the failure is the operating system's
  // ENOENT naming the command, rather than a guess that fails less legibly.
  return { file: command, prefixArgs: [] };
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/**
 * Read `.env.benchmark.local`, if it is there, into this process.
 *
 * Lives in this file because it touches the filesystem, and this is the file
 * that is allowed to. The DECISIONS — what may be set, what the environment
 * already owns, what is refused — are all in `env-file.ts`, which is pure and
 * tested; everything this function adds is the read and the two callbacks.
 *
 * Called ONLY by the benchmark commands (`benchmark:preflight`,
 * `benchmark:run`). It is not called from `nodeRunnerHost`, because a host is
 * constructed by tests and fixtures too, and loading credentials as a side
 * effect of building a host would put a real key into runs that asked for
 * neither.
 *
 * A missing file is not an error. It is the normal case for anyone who exports
 * their credentials by hand, and the returned value says `found: false`.
 */
export function loadBenchmarkEnvFile(startDir: string = process.cwd()): EnvFileApplication {
  const path = benchmarkEnvFilePath(startDir, existsSync);
  if (!existsSync(path)) return emptyApplication(path, false);

  return applyBenchmarkEnvFile({
    path,
    content: readFileSync(path, "utf8"),
    read: (name) => process.env[name],
    set: (name, value) => {
      process.env[name] = value;
    },
  });
}

/**
 * The real OpenAI transport.
 *
 * Lives here for the same reason `loadBenchmarkEnvFile` does: it opens a
 * socket, and this is the file that may. `openai-usage.ts` builds the request
 * and parses the reply and cannot do either, so the whole adapter is testable
 * against fixtures with no key and no network.
 *
 * The credential is read HERE, at the call site, straight into a header. It is
 * never returned, stored on an object, put in the body, or included in an
 * error — the same rule `admin-usage.ts` follows for the Admin key.
 *
 * Not called anywhere yet. The OpenAI execution path is contract, adapter and
 * transport in this pass; nothing invokes it, and nothing may until a run is
 * authorised the same way an Anthropic one is.
 */
export function openAiTransport(options: { apiKeyEnvVar?: string; timeoutMs?: number } = {}) {
  const envVar = options.apiKeyEnvVar ?? "OPENAI_API_KEY";
  return async (request: { url: string; body: Record<string, unknown> }) => {
    const secret = process.env[envVar];
    if (typeof secret !== "string" || secret.trim().length === 0) {
      throw new Error(
        `${envVar} is not set, so no OpenAI request was made. Nothing was substituted for it.`,
      );
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_HTTP_TIMEOUT_MS);
    try {
      const response = await fetch(request.url, {
        method: "POST",
        headers: {
          // The one place the secret is read.
          authorization: `Bearer ${secret}`,
          "content-type": "application/json",
        },
        body: JSON.stringify(request.body),
        signal: controller.signal,
      });
      const text = await response.text();
      let body: unknown = null;
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
      return {
        status: response.status,
        body,
        requestId: response.headers.get("x-request-id"),
      };
    } finally {
      clearTimeout(timer);
    }
  };
}

/** The child's environment: inherit, overlay `env`, then delete `omitEnv` names. */
function childEnvironment(spec: CommandSpec): NodeJS.ProcessEnv {
  if (spec.omitEnv === undefined || spec.omitEnv.length === 0) {
    return spec.env ? { ...process.env, ...spec.env } : process.env;
  }
  const merged: NodeJS.ProcessEnv = { ...process.env, ...(spec.env ?? {}) };
  for (const name of spec.omitEnv) delete merged[name];
  return merged;
}

export function nodeRunnerHost(): RunnerHost {
  return {
    async run(spec: CommandSpec): Promise<CommandResult> {
      const startedAt = Date.now();
      const resolved = resolveExecutable(spec.command);
      return await new Promise<CommandResult>((resolve, reject) => {
        const child = spawn(resolved.file, [...resolved.prefixArgs, ...spec.args], {
          cwd: spec.cwd,
          // The child INHERITS the parent's environment. Credentials reach it
          // that way and never through a value this package constructed.
          // `omitEnv` names are REMOVED from the inherited copy (the parent's
          // own environment is untouched): the billing-route strip, done at
          // the one place the child environment is assembled.
          env: childEnvironment(spec),
          shell: false,
          windowsHide: true,
        });

        const stdout: string[] = [];
        const stderr: string[] = [];
        const outSize = { total: 0 };
        const errSize = { total: 0 };
        let timedOut = false;

        // Kill the whole PROCESS TREE. `child.kill` reaches only the direct
        // child on Windows; a grandchild (bash -> npm -> mocha) survives the
        // kill, keeps the inherited stdio pipes open, and wedges everything
        // downstream. Experiment 4 lost both of its round-1 attempts to
        // exactly that shape.
        const killTree = () => {
          if (process.platform === "win32" && child.pid !== undefined) {
            try {
              spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
                shell: false,
                windowsHide: true,
                stdio: "ignore",
              });
            } catch {
              // fall through to the direct kill below
            }
          }
          child.kill("SIGKILL");
        };

        const timer = setTimeout(
          () => {
            timedOut = true;
            killTree();
          },
          spec.timeoutMs ?? DEFAULT_COMMAND_TIMEOUT_MS,
        );

        child.stdout?.setEncoding("utf8");
        child.stderr?.setEncoding("utf8");
        child.stdout?.on("data", (chunk: string) => capture(stdout, chunk, outSize));
        child.stderr?.on("data", (chunk: string) => capture(stderr, chunk, errSize));

        if (spec.stdin !== undefined) {
          child.stdin?.write(spec.stdin);
          child.stdin?.end();
        }

        // Completion is keyed on process EXIT, not on stream close. `close`
        // fires only when the stdio streams also end — and a stream stays
        // open as long as ANY process holds the pipe, including an orphaned
        // grandchild that outlived the child. Waiting for `close` alone
        // blocked a benchmark pipeline for 19 hours behind an orphaned
        // mocha. On exit, streams get a short grace window to flush; then
        // the result is what was buffered.
        let settled = false;
        let grace: ReturnType<typeof setTimeout> | null = null;
        const finish = (code: number | null) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (grace) clearTimeout(grace);
          resolve({
            exitCode: code ?? -1,
            stdout: stdout.join(""),
            stderr: stderr.join(""),
            timedOut,
            durationSeconds: (Date.now() - startedAt) / 1000,
          });
        };

        child.on("error", (error) => {
          clearTimeout(timer);
          if (grace) clearTimeout(grace);
          if (!settled) {
            settled = true;
            reject(error);
          }
        });
        child.on("close", (code) => finish(code));
        child.on("exit", (code) => {
          grace = setTimeout(() => finish(code), STREAM_GRACE_MS);
        });
      });
    },

    async httpGet(request: HttpGetRequest): Promise<HttpResponse> {
      const controller = new AbortController();
      const timer = setTimeout(
        () => controller.abort(),
        request.timeoutMs ?? DEFAULT_HTTP_TIMEOUT_MS,
      );
      try {
        const response = await fetch(request.url, {
          method: "GET",
          headers: request.headers,
          signal: controller.signal,
        });
        return { status: response.status, body: await response.text() };
      } finally {
        clearTimeout(timer);
      }
    },

    env: (name) => process.env[name],
    now: () => new Date().toISOString(),
    nodeVersion: () => process.version,
    exists: (path) => existsSync(path),
    readTextFile: (path) => readFileSync(path, "utf8"),
    writeTextFile: (path, content) => writeFileSync(path, content, "utf8"),
    makeDirectory: (path) => {
      mkdirSync(path, { recursive: true });
    },
    removeDirectory: (path) => {
      rmSync(path, { recursive: true, force: true });
    },
  };
}
