/**
 * The real host: the one place in `auto/` that touches a process, a socket, a
 * filesystem or a clock.
 *
 * Kept separate from every other module so the suite can assert that nothing
 * else in this directory imports `node:child_process`. A second file reaching
 * for a process directly would be a second, untested path to a paid call.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import type { CommandResult, CommandSpec, HttpGetRequest, HttpResponse, RunnerHost } from "./host";

const DEFAULT_COMMAND_TIMEOUT_MS = 30 * 60 * 1000;
const DEFAULT_HTTP_TIMEOUT_MS = 60 * 1000;

/** Cap on captured output, so one runaway command cannot exhaust memory. */
const MAX_CAPTURED_BYTES = 8 * 1024 * 1024;

function capture(chunks: string[], chunk: string, size: { total: number }): void {
  if (size.total >= MAX_CAPTURED_BYTES) return;
  size.total += chunk.length;
  chunks.push(chunk);
}

export function nodeRunnerHost(): RunnerHost {
  return {
    async run(spec: CommandSpec): Promise<CommandResult> {
      const startedAt = Date.now();
      return await new Promise<CommandResult>((resolve, reject) => {
        const child = spawn(spec.command, spec.args, {
          cwd: spec.cwd,
          // The child INHERITS the parent's environment. Credentials reach it
          // that way and never through a value this package constructed.
          env: spec.env ? { ...process.env, ...spec.env } : process.env,
          shell: false,
          windowsHide: true,
        });

        const stdout: string[] = [];
        const stderr: string[] = [];
        const outSize = { total: 0 };
        const errSize = { total: 0 };
        let timedOut = false;

        const timer = setTimeout(
          () => {
            timedOut = true;
            child.kill("SIGKILL");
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

        child.on("error", (error) => {
          clearTimeout(timer);
          reject(error);
        });
        child.on("close", (code) => {
          clearTimeout(timer);
          resolve({
            exitCode: code ?? -1,
            stdout: stdout.join(""),
            stderr: stderr.join(""),
            timedOut,
            durationSeconds: (Date.now() - startedAt) / 1000,
          });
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
