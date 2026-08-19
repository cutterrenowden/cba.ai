/**
 * A HOST THAT RECORDS INSTEAD OF DOING.
 *
 * Every command and every request is matched against a script the test
 * supplies, and everything unmatched FAILS rather than returning a plausible
 * default. That is what makes a green test meaningful: a pipeline that shelled
 * out to something the test did not anticipate produces an unmatched-command
 * error, not a silently reasonable result.
 *
 * The clock is a counter, not a wall clock, so a test asserting a duration
 * asserts a number the test itself chose.
 *
 * Lives in `src/` rather than in a test file because the suite is split across
 * several files that all need it, and a fake copied into three of them drifts.
 */
import type {
  CommandResult,
  CommandSpec,
  HttpGetRequest,
  HttpResponse,
  RunnerHost,
} from "./host";

export interface ScriptedCommand {
  /** Matched against `${command} ${args.join(" ")}`. */
  match: (rendered: string, spec: CommandSpec) => boolean;
  result: Partial<CommandResult>;
}

export interface ScriptedRequest {
  match: (url: string) => boolean;
  response: HttpResponse;
}

export interface FakeHostOptions {
  commands?: ScriptedCommand[];
  requests?: ScriptedRequest[];
  env?: Record<string, string>;
  files?: Record<string, string>;
  /** Paths that exist without content (directories). */
  directories?: string[];
  /** ISO timestamps handed out in order; the last one repeats. */
  clock?: string[];
  /** What `nodeVersion()` reports. Omitted means the host does not report one. */
  nodeVersion?: string;
}

export interface FakeHost extends RunnerHost {
  readonly ranCommands: string[];
  readonly requestedUrls: string[];
  readonly writtenFiles: Map<string, string>;
  readonly sentHeaderNames: string[];
  /** Header VALUES seen, so a test can prove a secret was passed but not stored. */
  readonly sentHeaderValues: string[];
}

const DEFAULT_CLOCK = ["2026-08-04T09:00:00.000Z", "2026-08-04T09:24:00.000Z"];

export function createFakeHost(options: FakeHostOptions = {}): FakeHost {
  const ranCommands: string[] = [];
  const requestedUrls: string[] = [];
  const writtenFiles = new Map<string, string>();
  const sentHeaderNames: string[] = [];
  const sentHeaderValues: string[] = [];
  const files = new Map(Object.entries(options.files ?? {}));
  const directories = new Set(options.directories ?? []);
  const clock = options.clock ?? DEFAULT_CLOCK;
  let tick = 0;

  const host: FakeHost = {
    ranCommands,
    requestedUrls,
    writtenFiles,
    sentHeaderNames,
    sentHeaderValues,

    async run(spec: CommandSpec): Promise<CommandResult> {
      const rendered = `${spec.command} ${spec.args.join(" ")}`;
      ranCommands.push(rendered);
      const scripted = (options.commands ?? []).find((entry) => entry.match(rendered, spec));
      if (!scripted) {
        throw new Error(
          `fake host: no scripted result for command \`${rendered.slice(0, 200)}\`. An unscripted command is a test that would have shelled out for real.`,
        );
      }
      return {
        exitCode: 0,
        stdout: "",
        stderr: "",
        timedOut: false,
        durationSeconds: 0,
        ...scripted.result,
      };
    },

    async httpGet(request: HttpGetRequest): Promise<HttpResponse> {
      requestedUrls.push(request.url);
      for (const [name, value] of Object.entries(request.headers)) {
        sentHeaderNames.push(name);
        sentHeaderValues.push(value);
      }
      const scripted = (options.requests ?? []).find((entry) => entry.match(request.url));
      if (!scripted) {
        throw new Error(`fake host: no scripted response for GET ${request.url}`);
      }
      return scripted.response;
    },

    env: (name) => options.env?.[name],
    ...(options.nodeVersion !== undefined
      ? { nodeVersion: () => options.nodeVersion as string }
      : {}),
    now: () => {
      const value = clock[Math.min(tick, clock.length - 1)];
      tick += 1;
      return value;
    },
    exists: (path) => files.has(path) || directories.has(path),
    readTextFile: (path) => {
      const value = files.get(path);
      if (value === undefined) throw new Error(`fake host: no file at ${path}`);
      return value;
    },
    writeTextFile: (path, content) => {
      writtenFiles.set(path, content);
      files.set(path, content);
    },
    makeDirectory: (path) => {
      directories.add(path);
    },
    removeDirectory: (path) => {
      directories.delete(path);
      files.delete(path);
    },
  };

  return host;
}
