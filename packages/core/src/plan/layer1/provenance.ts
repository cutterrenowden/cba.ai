/**
 * Layer 1's provenance vocabulary, and the guard that keeps it honest.
 *
 * WHAT THIS IS FOR
 *
 * `inferAiWorkload` was one 900-line function. Everything it did was correct
 * and pinned by tests, and none of it was individually inspectable: the seven
 * distinct predictions inside it — what kind of project this is, what kind of
 * codebase it lands in, how much engineering it takes, how much of that an
 * agent can do, how agents are operated, how hard they run, and what a running
 * hour costs in tokens — were interleaved lines in one scope, sharing local
 * variables, with no way to test one without running all seven.
 *
 * The stages in this directory are that same computation, named and separated.
 * They are a RESTRUCTURE: every number they produce is the number the single
 * function produced, and `layer1.invariance.test.ts` pins each stage's output
 * against the finished workload so a "clarification" cannot become a retune.
 *
 * THE VOCABULARY
 *
 * Every predicted quantity carries one of seven origins, ordered here from the
 * strongest evidence to the frank absence of any:
 *
 *   repository_metadata   extracted from the connected repository
 *   customer_data         the customer's own backlog, plan or configuration
 *   company_history       this company's recorded, measured outcomes
 *   benchmark             a published or engine-default benchmark
 *   project_class_default a default chosen by the kind of project this is
 *   layer1_inference      derived here from the inputs above
 *   unavailable           nothing available; the value is a placeholder
 *
 * THE RULE THE GUARD ENFORCES
 *
 * A benchmark must never be labelled company history. `ai-drivers.ts` makes
 * that structurally impossible for drivers by deriving `companySpecific` from
 * `origin` rather than letting a caller set it. This extends the same pattern
 * one step further, because deriving the flag only catches a fact that
 * CONTRADICTS itself — it does not catch a benchmark that simply writes
 * `company_history` on the tin:
 *
 *   a fact claiming `company_history` must carry the SAMPLE SIZE behind it,
 *   and a fact claiming `benchmark`, `project_class_default` or
 *   `layer1_inference` must NOT carry one.
 *
 * A benchmark has no sample. There is no value of `sampleSize` a benchmark can
 * honestly supply, so the mislabel stops being a matter of discipline and
 * becomes a structural failure the guard reports — and the second half of the
 * rule closes the other direction, where a benchmark quotes an observation
 * count it did not observe.
 */
import type { Triplet } from "@cba/contracts";

import type { DriverOrigin } from "../ai-drivers";

/**
 * Where a Layer-1 prediction came from. Closed set, strongest evidence first.
 * The ordering is load-bearing: `weakerProvenance` picks the honest label when
 * one prediction is assembled from several sources.
 */
export const LAYER1_PROVENANCE = [
  /** Aggregate metadata extracted from the connected repository. */
  "repository_metadata",
  /** The customer's own backlog, plan inputs or workspace configuration. */
  "customer_data",
  /** This company's recorded outcomes — measured, with a sample behind it. */
  "company_history",
  /** A published or engine-default benchmark. Applies to everyone equally. */
  "benchmark",
  /** A default chosen by the kind of project this is, not by this project. */
  "project_class_default",
  /** Derived inside Layer 1 from the inputs above. */
  "layer1_inference",
  /** Nothing available. The value is a placeholder and must be shown as one. */
  "unavailable",
] as const;

export type Layer1Provenance = (typeof LAYER1_PROVENANCE)[number];

/** Origins that say something about THIS company rather than about everyone. */
const COMPANY_SPECIFIC_PROVENANCE: ReadonlySet<Layer1Provenance> =
  new Set<Layer1Provenance>(["repository_metadata", "customer_data", "company_history"]);

/**
 * Origins that are a MEASUREMENT of the world rather than an assertion about
 * it. `customer_data` is deliberately excluded: a backlog estimate is what the
 * customer believes, which is company-specific and is not a measurement.
 */
const MEASURED_PROVENANCE: ReadonlySet<Layer1Provenance> =
  new Set<Layer1Provenance>(["repository_metadata", "company_history"]);

export function isCompanySpecificProvenance(provenance: Layer1Provenance): boolean {
  return COMPANY_SPECIFIC_PROVENANCE.has(provenance);
}

export function isMeasuredProvenance(provenance: Layer1Provenance): boolean {
  return MEASURED_PROVENANCE.has(provenance);
}

/** The weaker (later-listed) of two provenances — the honest label for a mix. */
export function weakerProvenance(
  a: Layer1Provenance,
  b: Layer1Provenance,
): Layer1Provenance {
  return LAYER1_PROVENANCE.indexOf(a) >= LAYER1_PROVENANCE.indexOf(b) ? a : b;
}

/**
 * The one-way bridge from a driver's origin to a Layer-1 provenance.
 *
 * One way on purpose. `DriverOrigin` is the finer vocabulary (it distinguishes
 * metered provider data from recorded outcomes, and a calibrated benchmark
 * from a generic one); collapsing it here is lossy, and reconstructing a
 * driver origin from a provenance would invent a distinction that the coarser
 * label does not carry. Surfaces that need both read the driver.
 */
export function layer1ProvenanceForOrigin(origin: DriverOrigin): Layer1Provenance {
  switch (origin) {
    case "measured_provider_data":
    case "company_history":
      return "company_history";
    case "connected_repository":
      return "repository_metadata";
    case "customer_input":
    case "workspace_configuration":
      return "customer_data";
    case "calibrated_benchmark":
    case "generic_benchmark":
      return "benchmark";
    case "unresolved":
      return "unavailable";
  }
}

/**
 * One thing Layer 1 predicted or classified, with everything a reader needs to
 * decide how much to trust it.
 *
 * Exactly one of `range` (a predicted QUANTITY) and `category` (a
 * CLASSIFICATION) is present. Both carry provenance, because a classification
 * that silently defaulted is exactly as misleading as a number that did.
 */
export interface Layer1Fact {
  /** Dot-namespaced and globally unique, e.g. "repository.scale". */
  key: string;
  /** Plain-language name for a technical reader. No internal vocabulary. */
  label: string;
  /** Unit of `range`, e.g. "hours", "tokens per loop". Empty for a class. */
  unit: string;
  /** Low / expected / high. Present for predicted quantities only. */
  range?: Triplet;
  /** The class assigned. Present for classifications only. */
  category?: string;
  provenance: Layer1Provenance;
  /** What produced it: the benchmark's name, the repository, the backlog. */
  source: string;
  /** Why THIS value for THIS project. Never a restatement of the label. */
  basis: string;
  /** Derived from `provenance`; never set independently. */
  companySpecific: boolean;
  /** Derived from `provenance`; never set independently. */
  measured: boolean;
  /** Date or version of the source, where one exists. */
  asOf?: string;
  /**
   * Observations behind a measurement. Required for `company_history`, and
   * forbidden for every provenance that is not a measurement.
   */
  sampleSize?: number;
  /** Required when `provenance` is `unavailable`. Surfaces render this. */
  unavailableReason?: string;
  /**
   * Set when a model for this quantity EXISTS in the engine and was
   * deliberately not applied. Carries the reason, so an unapplied model is
   * visible rather than looking like an omission.
   */
  notApplied?: string;
}

/** Build a fact with the derived flags filled in. The only way to make one. */
export function fact(
  input: Omit<Layer1Fact, "companySpecific" | "measured">,
): Layer1Fact {
  return {
    ...input,
    companySpecific: isCompanySpecificProvenance(input.provenance),
    measured: isMeasuredProvenance(input.provenance),
  };
}

/** The seven stages, in the order the pipeline runs them. */
export const LAYER1_STAGES = [
  "project_classification",
  "repository_classification",
  "engineering_effort",
  "ai_suitability",
  "ai_execution_plan",
  "agent_intensity",
  "token_burn",
] as const;

export type Layer1StageId = (typeof LAYER1_STAGES)[number];

/** What every stage carries, whatever else it computes. */
export interface Layer1StageBase {
  stage: Layer1StageId;
  /** 1-7. Position in the pipeline, so a reader can follow the chain. */
  order: number;
  /** One line naming what this stage decides. */
  title: string;
  /**
   * Everything this stage predicted or classified, each with provenance.
   *
   * Built on FIRST READ and cached, not on construction — see `lazyFacts`.
   * Reads exactly like a plain array; the only observable difference is that a
   * workload nobody inspects does not pay for the prose.
   */
  facts: Layer1Fact[];
}

/**
 * Attach a stage's facts as a memoised getter.
 *
 * WHY, MEASURED. `inferAiWorkload` runs several times per published estimate:
 * once for the estimate, four more for Layer 3's monotonicity probes, and once
 * per revision. The NUMBERS each stage computes are cheap; the sentences —
 * "why this value for this project", one per predicted quantity, thirty per
 * run — are not, and on a probe workload whose only use is a comparison of two
 * token totals they are built and thrown away. Building them eagerly roughly
 * doubled engine time on the evaluation benchmark, which is a real cost paid
 * for output nobody read.
 *
 * The array is identical either way, and a caller cannot tell the difference
 * except by timing it: `stage.facts` reads as a property, spreads as a value,
 * and serialises through `JSON.stringify` exactly as an eager array would.
 */
export function lazyFacts<T extends object>(
  stage: T,
  build: () => Layer1Fact[],
): T & { facts: Layer1Fact[] } {
  let cache: Layer1Fact[] | undefined;
  Object.defineProperty(stage, "facts", {
    get: () => (cache ??= build()),
    enumerable: true,
    configurable: true,
  });
  return stage as T & { facts: Layer1Fact[] };
}

/**
 * Run `build` at most once, on first call.
 *
 * The same rule as `lazyFacts`, for READINGS rather than prose: a stage's
 * report-only classifications are computed when something asks for them, which
 * on a discarded probe workload is never. Only the outputs a published number
 * depends on are computed eagerly, and each stage says which those are.
 */
export function memo<T>(build: () => T): () => T {
  let cache: T;
  let built = false;
  return () => {
    if (!built) {
      cache = build();
      built = true;
    }
    return cache;
  };
}

/**
 * Structural defects in a set of facts. Returned rather than thrown, for the
 * same reason `assertDriverIntegrity` returns: Layer 3 routes them as
 * validation failures, and a caller should see all of them at once.
 */
export function assertLayer1Integrity(facts: Layer1Fact[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();

  for (const f of facts) {
    if (seen.has(f.key)) {
      problems.push(`Layer-1 fact "${f.key}" is emitted twice.`);
      continue;
    }
    seen.add(f.key);

    if (!LAYER1_PROVENANCE.includes(f.provenance)) {
      problems.push(`Layer-1 fact "${f.key}" has no valid provenance.`);
      continue;
    }

    // The derived flags. A fact that sets these by hand is exactly the defect
    // `ai-drivers.ts` closed for drivers: a benchmark wearing a company label.
    if (f.companySpecific !== isCompanySpecificProvenance(f.provenance)) {
      problems.push(
        `Layer-1 fact "${f.key}" claims companySpecific=${f.companySpecific} but its provenance "${f.provenance}" says otherwise — a benchmark must never be presented as company-specific.`,
      );
    }
    if (f.measured !== isMeasuredProvenance(f.provenance)) {
      problems.push(
        `Layer-1 fact "${f.key}" claims measured=${f.measured} but its provenance "${f.provenance}" says otherwise.`,
      );
    }

    // THE EXTENSION. Deriving the flags catches a fact that contradicts
    // itself; it does not catch a benchmark that simply writes
    // "company_history" on the tin. A measurement has a sample behind it and a
    // benchmark cannot honestly supply one, so requiring the witness makes the
    // mislabel structural rather than a matter of discipline.
    if (
      f.provenance === "company_history" &&
      !(typeof f.sampleSize === "number" && f.sampleSize > 0)
    ) {
      problems.push(
        `Layer-1 fact "${f.key}" claims company history but names no sample size — a benchmark relabelled as measured history looks exactly like this.`,
      );
    }
    // ...and the same rule from the other side: a benchmark that quotes an
    // observation count is quoting observations it did not make.
    if (
      (f.provenance === "benchmark" ||
        f.provenance === "project_class_default" ||
        f.provenance === "layer1_inference") &&
      f.sampleSize !== undefined
    ) {
      problems.push(
        `Layer-1 fact "${f.key}" has provenance "${f.provenance}" but quotes a sample size of ${f.sampleSize} — a benchmark has no observations behind it.`,
      );
    }

    if (f.provenance === "unavailable") {
      if ((f.unavailableReason ?? "").trim().length === 0) {
        problems.push(`Layer-1 fact "${f.key}" is unavailable but gives no reason.`);
      }
    } else {
      if (f.source.trim().length < 3) {
        problems.push(`Layer-1 fact "${f.key}" names no source.`);
      }
      if (f.basis.trim().length < 10) {
        problems.push(
          `Layer-1 fact "${f.key}" gives no explanation of why this value for this project.`,
        );
      }
    }

    const hasRange = f.range !== undefined;
    const hasCategory = f.category !== undefined;
    if (hasRange === hasCategory) {
      problems.push(
        `Layer-1 fact "${f.key}" must be either a predicted quantity (range) or a classification (category), not ${hasRange ? "both" : "neither"}.`,
      );
    }
    if (f.range) {
      const { optimistic, expected, pessimistic } = f.range;
      if (![optimistic, expected, pessimistic].every((n) => Number.isFinite(n))) {
        problems.push(`Layer-1 fact "${f.key}" has a non-finite value.`);
      } else if (optimistic > expected || expected > pessimistic) {
        problems.push(`Layer-1 fact "${f.key}" has a range that is out of order.`);
      }
    }
    if (f.category !== undefined && f.category.trim().length === 0) {
      problems.push(`Layer-1 fact "${f.key}" is a classification with no class.`);
    }
  }

  return problems;
}

/**
 * Every stage present exactly once, in order, and every fact structurally
 * sound. The pipeline-level counterpart of `AI_DRIVER_KEYS`: the list is the
 * contract, so a stage that stops emitting is a reported defect rather than a
 * silently shorter pipeline.
 */
export function assertPipelineIntegrity(stages: Layer1StageBase[]): string[] {
  const problems = assertLayer1Integrity(stages.flatMap((s) => s.facts));
  const seen = new Map<Layer1StageId, number>();

  stages.forEach((stage, position) => {
    if (seen.has(stage.stage)) {
      problems.push(`Layer-1 stage "${stage.stage}" runs twice.`);
      return;
    }
    seen.set(stage.stage, position);
    const declared = LAYER1_STAGES.indexOf(stage.stage) + 1;
    if (stage.order !== declared) {
      problems.push(
        `Layer-1 stage "${stage.stage}" reports order ${stage.order} but the pipeline declares it at ${declared}.`,
      );
    }
    if (position !== declared - 1) {
      problems.push(
        `Layer-1 stage "${stage.stage}" ran at position ${position + 1} but the pipeline declares it at ${declared}.`,
      );
    }
    if (stage.facts.length === 0) {
      problems.push(`Layer-1 stage "${stage.stage}" predicted nothing.`);
    }
  });

  for (const id of LAYER1_STAGES) {
    if (!seen.has(id)) problems.push(`Layer-1 stage "${id}" did not run.`);
  }
  return problems;
}

/** A single value repeated across the range, for genuinely point quantities. */
export function pointRange(value: number): Triplet {
  return { optimistic: value, expected: value, pessimistic: value };
}
