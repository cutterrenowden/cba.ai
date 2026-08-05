/**
 * THE HOST BOUNDARY — every effect the automated runner can have.
 *
 * ===========================================================================
 * WHY THIS INTERFACE EXISTS
 * ===========================================================================
 *
 * The runner spawns processes, opens sockets, reads the environment, writes
 * files and reads a clock. Every one of those is behind this interface, and
 * the pipeline holds nothing but the interface.
 *
 * That is not architectural taste. It is what makes it possible to exercise
 * the ENTIRE flow — frozen-record verification, isolated checkout, agent
 * invocation, Admin API query, reconciliation, acceptance, independent
 * evaluation, record assembly — in a unit test, deterministically, with zero
 * processes spawned and zero paid calls made. A pipeline that reached for
 * `child_process` directly could only be tested by running it, and running it
 * is the thing this pass is forbidden to do.
 *
 * The clock is in here for the same reason the rest of the harness refuses to
 * read one: records are committed artifacts, and a record whose content
 * changed between two identical runs could not be compared with itself.
 */

export interface CommandSpec {
  command: string;
  args: string[];
  cwd?: string;
  /**
   * Additional environment for the child. The runner never puts a credential
   * in here — a child that needs one inherits it from the parent process, so
   * no secret ever passes through a value this package constructed.
   */
  env?: Record<string, string>;
  timeoutMs?: number;
  stdin?: string;
}

export interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  durationSeconds: number;
}

export interface HttpGetRequest {
  url: string;
  /** Headers, including any credential. Constructed at the call site, never stored. */
  headers: Record<string, string>;
  timeoutMs?: number;
}

export interface HttpResponse {
  status: number;
  body: string;
}

export interface RunnerHost {
  run(spec: CommandSpec): Promise<CommandResult>;
  httpGet(request: HttpGetRequest): Promise<HttpResponse>;
  env(name: string): string | undefined;
  /** ISO-8601 timestamp. The only clock the runner may read. */
  now(): string;
  exists(path: string): boolean;
  readTextFile(path: string): string;
  writeTextFile(path: string, content: string): void;
  makeDirectory(path: string): void;
  removeDirectory(path: string): void;
}

/**
 * A host that refuses every effect.
 *
 * The default for a caller that has not decided yet. It fails loudly rather
 * than silently doing nothing, so an un-wired pipeline is a stack trace and
 * not a record full of zeroes.
 */
export function refusingHost(reason: string): RunnerHost {
  const refuse = (what: string): never => {
    throw new Error(`${what} refused: ${reason}`);
  };
  return {
    run: async (spec) => refuse(`running "${spec.command}"`),
    httpGet: async (request) => refuse(`GET ${request.url}`),
    env: () => undefined,
    now: () => refuse("reading the clock"),
    exists: () => false,
    readTextFile: (path) => refuse(`reading ${path}`),
    writeTextFile: (path) => refuse(`writing ${path}`),
    makeDirectory: (path) => refuse(`creating ${path}`),
    removeDirectory: (path) => refuse(`removing ${path}`),
  };
}
