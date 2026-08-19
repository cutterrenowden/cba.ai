/**
 * EVIDENCE VOCABULARY — what a number is, where it came from, and whose run
 * produced it.
 *
 * Three small enums with one job between them: make it impossible to store a
 * number without saying what kind of number it is. They live in their own
 * module because both `benchmark.ts` (the record) and `agent-run.ts` (how a
 * record is obtained) need them, and a shared vocabulary that lived inside
 * either one would force a cycle.
 *
 * The three axes are INDEPENDENT and none of them can be derived from another:
 *
 *   measurement source  where the number was read from  (a bill, a runtime, a human)
 *   evidence class      whether it was measured at all  (measured / authored)
 *   evidence tier       whose execution produced it     (ours / a customer's / published)
 *
 * A number can be `manual_entry` and `measured` and `local_same_agent` — typed
 * off our own console. It can be `provider_usage_export` and `measured` and
 * `public_different_agent` — somebody else's published bill. Collapsing any
 * pair of these into one field would make one of those two records
 * unspellable.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Where a number was read from
// ---------------------------------------------------------------------------

/**
 * Where a measurement came from. Ordered loosely by how directly the number
 * was observed; nothing here ranks them, because a `manual_entry` copied off
 * an invoice can be more trustworthy than telemetry pointed at the wrong
 * workspace, and pretending otherwise would encourage mislabelling.
 */
export const BenchmarkMeasurementSourceSchema = z.enum([
  /** Parsed from a provider's billing/usage export or Admin Usage API. */
  "provider_usage_export",
  /**
   * Counted by the harness from the `usage` block of EVERY individual model
   * response it controlled, each one associated with the run that issued it.
   *
   * Distinct from `agent_telemetry`, and the distinction is the point. Agent
   * telemetry is the runtime's own end-of-session ROLL-UP: one number, computed
   * by the thing being measured, with no way to check whether it covers every
   * call. This is the per-response ledger the harness built itself — n rows, one
   * per API response, which can be summed, attributed to a session, and checked
   * against the roll-up. A gap between the two is a model call the harness did
   * not see, and that is detectable here and invisible in `agent_telemetry`.
   *
   * Also distinct from `provider_usage_export`, which is what the ORGANISATION
   * was billed over a time window and needs an Admin API key, a dedicated key id
   * and a clean window to mean anything about one run.
   */
  "direct_api_response",
  /** Emitted by the agent runtime itself (per-request usage, tool traces). */
  "agent_telemetry",
  /** A number the customer looked at and confirmed. */
  "customer_confirmed",
  /** Derived from repository history: PRs, commits, review threads. */
  "github_derived",
  /** Derived from an issue tracker: scope, completion, rework. */
  "jira_derived",
  /** Typed by a human from a console, an invoice or a stopwatch. */
  "manual_entry",
]);
export type BenchmarkMeasurementSource = z.infer<typeof BenchmarkMeasurementSourceSchema>;

// ---------------------------------------------------------------------------
// Whether it was measured
// ---------------------------------------------------------------------------

/**
 * What a record's numbers ARE.
 *
 * `measured` — the numbers were observed from a real execution.
 * `synthetic_fixture` — the numbers were authored to exercise arithmetic,
 *   invariants or validation. Never evidence about forecast accuracy, at any
 *   sample size, for any reader.
 */
export const BenchmarkEvidenceClassSchema = z.enum(["measured", "synthetic_fixture"]);
export type BenchmarkEvidenceClass = z.infer<typeof BenchmarkEvidenceClassSchema>;

// ---------------------------------------------------------------------------
// Whose run produced it
// ---------------------------------------------------------------------------

/**
 * WHOSE run produced a number, which is a different question from whether the
 * number was measured.
 *
 * `evidenceClass` cannot answer "measured by whom, running which agent", and
 * that second question decides how much a record is allowed to move a
 * forecast: a run of Claude Code against our own repository and a published
 * SWE-agent trajectory using a different scaffold, a different model and a
 * different stopping rule are both measured, and pooling them would be pooling
 * two different quantities.
 *
 * Kept as a SEPARATE axis rather than by widening `evidenceClass`, because the
 * two questions are independent and a five-valued enum that mixed them would
 * make `isBenchmarkEvidence` — one field comparison today — a judgement call.
 */
export const BENCHMARK_EVIDENCE_TIERS = [
  /** Our agent, our machine, our repository. The only tier that may drive a fit. */
  "local_same_agent",
  /** A customer's real execution, reported by them. */
  "customer_measured",
  /** Published run of the SAME agent framework and model family. */
  "public_same_agent",
  /** Published run of a DIFFERENT agent framework or model. A weak prior at best. */
  "public_different_agent",
  /** Authored to exercise arithmetic and invariants. Never predictive evidence. */
  "synthetic_invariant",
] as const;

export const BenchmarkEvidenceTierSchema = z.enum(BENCHMARK_EVIDENCE_TIERS);
export type BenchmarkEvidenceTier = z.infer<typeof BenchmarkEvidenceTierSchema>;

export const BENCHMARK_EVIDENCE_TIER_LABELS: Record<BenchmarkEvidenceTier, string> = {
  local_same_agent: "Locally measured, same agent",
  customer_measured: "Customer-measured execution",
  public_same_agent: "Public execution, same agent framework",
  public_different_agent: "Public execution, different agent framework",
  synthetic_invariant: "Synthetic invariant fixture",
};

/**
 * May a record in this tier be counted in a predictive-accuracy metric?
 *
 * A single predicate, exported, so "never mix synthetic fixtures into
 * predictive-accuracy metrics" is enforced by a call rather than remembered by
 * a reader. Four tiers are real executions; one is not, and the one that is
 * not is excluded here rather than filtered by name at each call site.
 */
export function isPredictiveAccuracyTier(tier: BenchmarkEvidenceTier): boolean {
  return tier !== "synthetic_invariant";
}

/** Does a tier describe an execution somebody actually ran? */
export function tierIsMeasuredExecution(tier: BenchmarkEvidenceTier): boolean {
  return isPredictiveAccuracyTier(tier);
}

/**
 * The two axes must agree. A `synthetic_fixture` record claiming a measured
 * tier, or a `measured` record claiming the synthetic tier, is a mislabelling
 * — and mislabelling is exactly the failure the evidence-class machinery
 * exists to make impossible.
 */
export function evidenceTierAgreesWithClass(
  tier: BenchmarkEvidenceTier,
  evidenceClass: BenchmarkEvidenceClass,
): boolean {
  return evidenceClass === "synthetic_fixture"
    ? tier === "synthetic_invariant"
    : tier !== "synthetic_invariant";
}
