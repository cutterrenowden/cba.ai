/**
 * Structured workload drivers with provenance — what Layer 1 emits instead of
 * a token number.
 *
 * THE RULE THIS ENFORCES
 *
 * Layer 1 must not produce a final token total as a free estimate. It infers
 * measurable drivers; Layer 2 multiplies them. Before this module the drivers
 * existed only as prose (`assumptions: Array<{text, source}>`) plus ten
 * scalar rows synthesised at the API boundary from the finished workload —
 * so nothing carried a range, nothing carried a reason, nothing was attached
 * to a phase, and a benchmark was distinguishable from a measurement only by
 * reading a sentence.
 *
 * Every driver here carries the six things the standard requires: a range, an
 * explanation, a source, the date or version of that source, whether it is
 * specific to this company, and the main factor that would move it.
 *
 * A DRIVER WITH NO ORIGIN IS A DEFECT, and `assertDriverIntegrity` fails on
 * one. A benchmark presented as company history is a worse defect, so
 * `origin` is a closed union ordered by evidential strength and
 * `companySpecific` is derived from it rather than set by hand — the two
 * cannot drift apart.
 *
 * WHERE THAT PATTERN IS TAKEN FURTHER
 *
 * `layer1/provenance.ts` applies the same discipline to the seven Layer-1
 * stages, over a coarser closed vocabulary, and closes the one hole this file
 * leaves: deriving `companySpecific` catches a driver that CONTRADICTS itself,
 * but not one that simply writes `company_history` on the tin. There, a fact
 * claiming measured history must name the sample size behind it, and a fact
 * claiming a benchmark must not — so the mislabel is structural rather than a
 * matter of discipline. `layer1ProvenanceForOrigin` maps this vocabulary onto
 * that one, in that direction only: a `calibrated_benchmark` is still a
 * benchmark there, never company history.
 */
import type { Triplet } from "@cba/contracts";

/**
 * Where a value came from, strongest evidence first. The ordering is load
 * bearing: `strongerOrigin` picks a winner when two sources could supply the
 * same driver, and the surfaces sort by it.
 */
export const DRIVER_ORIGINS = [
  /** Metered usage from a provider's own billing or usage export. */
  "measured_provider_data",
  /** This company's recorded outcomes on completed analyses. */
  "company_history",
  /** Aggregate metadata extracted from the connected repository. */
  "connected_repository",
  /** The customer typed or imported it for this project. */
  "customer_input",
  /** Configured once for the workspace (team profiles, AI environment). */
  "workspace_configuration",
  /** A benchmark this company's own outcomes have adjusted. */
  "calibrated_benchmark",
  /** A published or engine-default benchmark. Applies to everyone equally. */
  "generic_benchmark",
  /** Nothing available. The value is a placeholder and must be shown as one. */
  "unresolved",
] as const;

export type DriverOrigin = (typeof DRIVER_ORIGINS)[number];

/** Origins that describe THIS company rather than everyone. */
const COMPANY_SPECIFIC_ORIGINS: ReadonlySet<DriverOrigin> = new Set<DriverOrigin>([
  "measured_provider_data",
  "company_history",
  "connected_repository",
  "customer_input",
  "workspace_configuration",
  "calibrated_benchmark",
]);

export function isCompanySpecific(origin: DriverOrigin): boolean {
  return COMPANY_SPECIFIC_ORIGINS.has(origin);
}

/** True when `a` is at least as strong as `b`. */
export function strongerOrigin(a: DriverOrigin, b: DriverOrigin): DriverOrigin {
  return DRIVER_ORIGINS.indexOf(a) <= DRIVER_ORIGINS.indexOf(b) ? a : b;
}

/**
 * The drivers Layer 1 is required to produce. Adding a key here without
 * producing it fails `assertDriverIntegrity`, which is the point: the list is
 * the contract, not a suggestion.
 */
export const AI_DRIVER_KEYS = [
  "aiEligibleEffortHours",
  "humanOwnedEffortHours",
  "aiAssignedItems",
  "assignedAgents",
  "concurrentAgents",
  "activeAgentHoursPerDay",
  "workingDays",
  "loopsPerAgentHour",
  "freshContextPerLoop",
  "cachedContextPerLoop",
  "cacheWritePerLoop",
  "toolAndTestOutputPerLoop",
  "generatedOutputPerLoop",
  "reasoningTokensPerLoop",
  "retryRate",
  "reviewIterationRate",
  "expectedReworkShare",
  "cacheHitShare",
  "modelMix",
] as const;

export type AiDriverKey = (typeof AI_DRIVER_KEYS)[number];

export interface AiDriver {
  key: AiDriverKey;
  /** Plain-language name for a technical reader. No internal vocabulary. */
  label: string;
  /** Unit of `range`, e.g. "hours", "tokens per loop", "multiplier". */
  unit: string;
  /** Low / expected / high. A driver with no spread repeats the value. */
  range: Triplet;
  origin: DriverOrigin;
  /** What produced it: the benchmark's name, the export, the repository. */
  source: string;
  /** Why THIS value for THIS project. Never a restatement of the label. */
  reason: string;
  /** Date or version of the source, where one exists. */
  asOf?: string;
  /** Derived from `origin`; never set independently. */
  companySpecific: boolean;
  /** The single factor most likely to move this value, in plain words. */
  swingFactor: string;
  /**
   * Set when the driver could not be inferred and the value shown is a
   * placeholder. Surfaces must render this instead of the number.
   */
  unresolvedReason?: string;
}

export function driver(input: Omit<AiDriver, "companySpecific">): AiDriver {
  return { ...input, companySpecific: isCompanySpecific(input.origin) };
}

/** A single value, repeated across the range, for genuinely point quantities. */
export function point(value: number): Triplet {
  return { optimistic: value, expected: value, pessimistic: value };
}

/**
 * Structural defects in a driver set. Returned rather than thrown so Layer 3
 * can route them as validation failures and a caller can see all of them at
 * once instead of the first.
 */
export function assertDriverIntegrity(drivers: AiDriver[]): string[] {
  const problems: string[] = [];
  const seen = new Map<AiDriverKey, AiDriver>();

  for (const d of drivers) {
    if (seen.has(d.key)) {
      problems.push(`Driver "${d.key}" is emitted twice.`);
      continue;
    }
    seen.set(d.key, d);

    if (!DRIVER_ORIGINS.includes(d.origin)) {
      problems.push(`Driver "${d.key}" has no valid origin.`);
    }
    if (d.companySpecific !== isCompanySpecific(d.origin)) {
      problems.push(
        `Driver "${d.key}" claims companySpecific=${d.companySpecific} but its origin "${d.origin}" says otherwise — a benchmark must never be presented as company-specific.`,
      );
    }
    if (d.origin === "unresolved" && d.unresolvedReason === undefined) {
      problems.push(`Driver "${d.key}" is unresolved but gives no reason.`);
    }
    if (d.origin !== "unresolved" && d.reason.trim().length < 10) {
      problems.push(`Driver "${d.key}" gives no explanation of why this value for this project.`);
    }
    const { optimistic, expected, pessimistic } = d.range;
    if (![optimistic, expected, pessimistic].every((n) => Number.isFinite(n))) {
      problems.push(`Driver "${d.key}" has a non-finite value.`);
    } else if (optimistic > expected || expected > pessimistic) {
      problems.push(`Driver "${d.key}" has a range that is out of order.`);
    }
  }

  for (const key of AI_DRIVER_KEYS) {
    if (!seen.has(key)) problems.push(`Required driver "${key}" was not emitted.`);
  }
  return problems;
}

/**
 * Which drivers a reader actually needs. The full set belongs in structured
 * evidence; a primary customer surface that printed nineteen rows would be
 * the wall of numbers this product spent three passes removing.
 *
 * "Material" is computed, not curated: a driver is material when it is
 * unresolved (the reader must know something is missing), when it is
 * company-specific (it is the reason this forecast differs from a generic
 * one), or when it carries a wide range (it is where the uncertainty lives).
 */
export function materialDrivers(drivers: AiDriver[], limit = 3): AiDriver[] {
  const spread = (d: AiDriver) =>
    d.range.expected > 0 ? d.range.pessimistic / Math.max(1e-9, d.range.optimistic) : 1;
  return [...drivers]
    .filter((d) => d.key !== "modelMix")
    .sort((a, b) => {
      if (a.origin === "unresolved" !== (b.origin === "unresolved")) {
        return a.origin === "unresolved" ? -1 : 1;
      }
      return spread(b) - spread(a);
    })
    .slice(0, limit);
}
