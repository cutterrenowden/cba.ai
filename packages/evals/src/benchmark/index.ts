/**
 * THE CONTROLLED BENCHMARK HARNESS.
 *
 * Infrastructure for collecting the one thing ARCHITECT's AI-cost forecast
 * has never had: independent ground truth from real agent executions. See
 * docs/review/2026-08-04-benchmark-harness/harness.md.
 *
 * WHAT IS HERE
 *   repositories.ts  open-source repository SLOTS, small / medium / large
 *   measured-repositories.ts  repositories that were REALLY scanned, pinned
 *   repository-cases.ts       classification / sensitivity / invariant cases
 *   tasks.ts         eight task types, each a prompt and a set of estimates
 *   manifest.ts      the reproducibility unit; refuses an unpinned checkout
 *   forecast.ts      the deterministic forecast-before-execution step
 *   runner.ts        the runner INTERFACE, the honest default, the fixture
 *   telemetry.ts     provider usage-export ingestion, window-scoped
 *   store.ts         where completed runs live and what the pile may claim
 *   digest.ts        canonical serialisation and content digests
 *   comparison-view.ts  forecast against measured executions, per provider
 *   comparison-chart.ts the same view rendered; measured records only
 *   fixtures.ts      synthetic inputs, structurally barred from being evidence
 *
 * WHAT IS NOT HERE, AND WILL NOT BE UNTIL SOMEONE RUNS IT
 *   No runner in this repository executes an agent, calls a provider, or
 *   observes a bill. The shipped runner records `unavailable` and lists what
 *   a human must do. There is NO MEASURED EXECUTION RECORD in this
 *   repository: the store holds one frozen pre-execution run whose outcome is
 *   `unavailable`, and `measuredEvidenceCount` is zero.
 *
 *   Three repositories HAVE been scanned (`measured-repositories.ts`). A scan
 *   is a measured INPUT, not a measured outcome, and `repository-cases.ts`
 *   makes that distinction structural rather than editorial.
 */
export * from "./digest";
export * from "./measured-repositories";
export * from "./repositories";
export * from "./tasks";
export * from "./repository-cases";
export * from "./manifest";
export * from "./forecast";
export * from "./runner";
export * from "./telemetry";
export * from "./validity";
export * from "./experiment-budget";
export * from "./run-authorization";
export * from "./evidence-eligibility";
export * from "./comparison-view";
export * from "./comparison-chart";
export * from "./store";
export * from "./fixtures";
export * from "./auto/index";
