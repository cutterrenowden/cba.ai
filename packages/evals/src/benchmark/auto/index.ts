/**
 * THE AUTOMATED BENCHMARK RUNNER.
 *
 *   cost-guard.ts   the paid-execution gate; four conditions, dry run default
 *   credentials.ts  presence detection and redaction; never a value
 *   env-file.ts     the local credential file, parsed; the environment wins
 *   host.ts         every effect the runner can have, behind one interface
 *   node-host.ts    the only file here that touches a process or a socket
 *   workspace.ts    frozen-record verification and the isolated checkout
 *   claude-code.ts  argv construction and structured-output parsing
 *   admin-usage.ts  the provider-side count and the contamination check
 *   reconcile.ts    two token sources, both recorded, one chosen with a reason
 *   agent-hours.ts  the definition of active agent-hours, written down once
 *   acceptance.ts   deterministic acceptance; no model involved
 *   evaluator.ts    a second session that never met the first
 *   comparison.ts   predicted against actual, decomposed in log space
 *   pipeline.ts     the one command, in eleven steps
 *
 * NOTHING IN THIS DIRECTORY EXECUTES A PAID CALL BY DEFAULT. `mode` defaults
 * to `dry_run` at every entry point, and a live run requires the four
 * conditions in `cost-guard.ts`. A record produced in dry-run mode cannot
 * carry a measured outcome — the contract refuses it.
 */
export * from "./cost-guard";
export * from "./credentials";
export * from "./env-file";
export * from "./host";
export * from "./node-host";
export * from "./workspace";
export * from "./claude-code";
export * from "./admin-usage";
export * from "./reconcile";
export * from "./agent-hours";
export * from "./acceptance";
export * from "./evaluator";
export * from "./comparison";
export * from "./pipeline";
