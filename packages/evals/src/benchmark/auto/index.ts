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
 *   direct-usage.ts every controlled response, counted and shown to be all
 *   provider-mapping.ts each provider's categories, mapped without conflating them
 *   openai-usage.ts the second provider: requests, parsing, pinned pricing
 *   admin-usage.ts  the OPTIONAL provider-side count and its contamination check
 *   reconcile.ts    up to three token sources, all recorded, one chosen with a reason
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
export * from "./direct-usage";
export * from "./provider-mapping";
export * from "./openai-usage";
export * from "./admin-usage";
export * from "./reconcile";
export * from "./agent-hours";
export * from "./acceptance";
export * from "./evaluator";
export * from "./comparison";
export * from "./pipeline";
