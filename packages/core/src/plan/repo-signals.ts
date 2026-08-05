/**
 * Repository and codebase signals — the input the AI-usage forecast has been
 * missing since it was built.
 *
 * WHY THIS EXISTS
 *
 * `perLoopTokens.cachedRead` is documented as "repository context re-read per
 * loop" and carries roughly 60% of every token forecast this system makes
 * (measured: 320.0M of 530.8M on the reference case). Until now it was the
 * constant 50,000 for every project, so a 5,000-line service and a
 * 5,000,000-line monorepo produced byte-identical forecasts and Layer 3's
 * `repository_scale` check reported `unavailable` on every workspace.
 *
 * This module makes that term a FUNCTION OF A MEASURED INPUT. It does not
 * make it measured — the mapping below is still a labeled benchmark, and it
 * says so in every value it returns. What changes is that the largest term in
 * the forecast now varies with something about the actual project, and Layer 3
 * gains a route to check it that the effort estimate cannot move.
 *
 * WHAT IS AND IS NOT SENT ANYWHERE
 *
 * Everything here is an aggregate count. No file path, no identifier, no
 * source line, and no dependency name is represented in `RepositorySignals`,
 * so a company whose policy forbids source code leaving its boundary can
 * still supply these numbers. `packages/integrations/src/repository` extracts
 * them locally by walking a checkout; nothing in this module reads a
 * filesystem or a network.
 *
 * THE SHAPE OF THE MAPPING, AND WHY IT IS SUB-LINEAR
 *
 * An agent does not read a repository; it assembles a working set — the files
 * it is editing, their imports, the tests that cover them, and the
 * conversation prefix — and re-reads that each loop. That working set grows
 * with codebase size but nowhere near proportionally: navigation is targeted
 * (search, symbol lookup), not exhaustive, and practical context budgets
 * force compaction regardless of how much code exists. A repository 100x
 * larger does not produce a 100x prompt; it produces more searching before
 * the working set is assembled, and a wider dependency neighbourhood around
 * each change.
 *
 * So the mapping is logarithmic in lines of code, anchored at a reference
 * service, and hard-bounded at both ends:
 *
 *   contextPerLoop = clamp(BASE + SLOPE x log10(loc / REFERENCE_LOC), FLOOR, CEIL)
 *                    x structural multiplier (monorepo / package count)
 *
 * A LINEAR mapping was rejected deliberately. It would have made a 5M-line
 * monorepo forecast 100x a 50k-line service for identical work, which is
 * plainly false and would have replaced one indefensible constant with an
 * indefensible slope. The logarithm is the claim that the working set grows
 * with the *neighbourhood* of a change, not with the repository.
 *
 * CALIBRATION STATUS: none. The anchor, the slope and the bounds are
 * benchmarks. They are recorded in the honesty ledger as such, and
 * `repositoryContextPerLoop` labels every value it returns with the origin
 * that produced it. When a workspace records enough outcomes carrying both
 * repository signals and measured per-loop context, `calibrateRepositoryContext`
 * replaces the anchor with a measurement and says so.
 */
import type { Triplet } from "@cba/contracts";

import { T } from "./triplet";

/**
 * Where a set of repository signals came from. Ordered from strongest to
 * weakest evidence; `unavailable` is a first-class value and must be
 * displayed rather than silently treated as zero.
 */
export type RepositorySignalProvenance =
  /** Extracted locally from a checkout by walking the tree. */
  | "connected_repository"
  /** Typed or imported by the customer from their own tooling. */
  | "customer_declared"
  /** A deterministic test fixture. Never presented as a real repository. */
  | "fixture"
  /** No repository is connected and none was declared. */
  | "unavailable";

/**
 * Aggregate repository metadata. Every field is optional: a partial signal is
 * more useful than none, and the derivations below degrade honestly rather
 * than substituting a default for a missing measurement.
 *
 * Counts EXCLUDE generated and vendored content (`node_modules`, `dist`,
 * lockfiles, build output, minified bundles). That exclusion is the
 * extractor's job and is asserted by its tests: counting `node_modules` would
 * make every JavaScript project look like a monorepo.
 */
export interface RepositorySignals {
  provenance: RepositorySignalProvenance;
  /** ISO date the signals were captured. Rendered next to any number they produce. */
  capturedAt?: string;
  /** Source files, excluding generated and vendored content. */
  sourceFileCount?: number | null;
  /** Total source lines, excluding generated and vendored content. */
  totalLinesOfCode?: number | null;
  /** Lines by language, same exclusions. Keys are lowercase language names. */
  linesOfCodeByLanguage?: Record<string, number> | null;
  /** Workspace packages, or 1 for a single-package repository. */
  packageCount?: number | null;
  /** Independently deployable services in the repository. */
  deployableServiceCount?: number | null;
  /** True when the repository holds multiple packages under one root. */
  monorepo?: boolean | null;
  /** Declared third-party dependencies across all manifests. */
  dependencyCount?: number | null;
  /** Test files, by the extractor's stated naming rules. */
  testFileCount?: number | null;
  /** Statement coverage as a 0-1 fraction, when a report was available. */
  testCoverage?: number | null;
  /** Longest internal package-to-package dependency chain. */
  dependencyDepth?: number | null;
  /** Build systems detected (e.g. "pnpm", "gradle", "bazel"). */
  buildSystems?: string[] | null;
  /** Source lines changed in the trailing 90 days, if history was available. */
  changedLinesLast90Days?: number | null;
  /**
   * Files the planned work is expected to touch, when the backlog is linked
   * to code. The one signal here that is about THIS project rather than about
   * the repository, and the only one that could bound total consumption
   * rather than per-loop context.
   */
  changeSurfaceFileCount?: number | null;
  /** Anything the extractor could not determine, in plain words. */
  notes?: string[];
}

/**
 * Coarse size class. Deliberately five wide buckets: the underlying mapping is
 * logarithmic, so precision here would be false. Used for grouping accuracy
 * results and for choosing comparable projects, never for pricing.
 */
export type RepositoryScaleClass =
  | "unknown"
  | "small"
  | "medium"
  | "large"
  | "very_large";

/** Lines-of-code boundaries between classes. Benchmarks, not measurements. */
const SCALE_BOUNDARIES: Array<{ maxLoc: number; scale: Exclude<RepositoryScaleClass, "unknown"> }> = [
  { maxLoc: 25_000, scale: "small" },
  { maxLoc: 250_000, scale: "medium" },
  { maxLoc: 1_500_000, scale: "large" },
  { maxLoc: Number.POSITIVE_INFINITY, scale: "very_large" },
];

/** Lines per source file when only a file count is available. */
const LINES_PER_SOURCE_FILE = 120;

export function repositoryScaleClass(signals: RepositorySignals | undefined): RepositoryScaleClass {
  const loc = effectiveLinesOfCode(signals);
  if (loc === null) return "unknown";
  return SCALE_BOUNDARIES.find((boundary) => loc <= boundary.maxLoc)!.scale;
}

/**
 * Lines of code to reason from: the measured total when present, otherwise
 * inferred from the file count at a stated ratio, otherwise null. Returning
 * null rather than a default is the point — a missing repository must reach
 * the surfaces as "not known", never as "average".
 */
export function effectiveLinesOfCode(signals: RepositorySignals | undefined): number | null {
  if (!signals || signals.provenance === "unavailable") return null;
  const declared = signals.totalLinesOfCode;
  if (typeof declared === "number" && Number.isFinite(declared) && declared > 0) return declared;
  const byLanguage = signals.linesOfCodeByLanguage;
  if (byLanguage) {
    const summed = Object.values(byLanguage).reduce(
      (sum, n) => sum + (Number.isFinite(n) && n > 0 ? n : 0),
      0,
    );
    if (summed > 0) return summed;
  }
  const files = signals.sourceFileCount;
  if (typeof files === "number" && Number.isFinite(files) && files > 0) {
    return files * LINES_PER_SOURCE_FILE;
  }
  return null;
}

// ---------------------------------------------------------------------------
// The mapping from repository scale to per-loop context
// ---------------------------------------------------------------------------

/**
 * The anchor. `REFERENCE_LOC` is the codebase size at which the mapping
 * reproduces `BASE_CONTEXT_TOKENS` exactly — chosen so that the pre-existing
 * 50,000-token benchmark is the value for a mid-sized single service, which is
 * what that constant was implicitly describing. This is a restatement of an
 * unvalidated benchmark at a stated scale, not a new measurement, and it is
 * labeled that way everywhere it surfaces.
 */
const REFERENCE_LOC = 60_000;
const BASE_CONTEXT_TOKENS = 50_000;
/** Added (or removed) per decade of codebase size. */
const CONTEXT_SLOPE_PER_DECADE = 20_000;
/**
 * A loop always carries the conversation prefix, the files under edit and
 * their immediate neighbours. Below this the model has stopped describing
 * agentic work on a codebase at all.
 */
const CONTEXT_FLOOR_TOKENS = 15_000;
/**
 * Practical working-set ceiling. Beyond this agents compact rather than carry
 * more, so a larger repository stops producing a larger prompt. Deliberately
 * well under the smallest real context window so this bound is about
 * behaviour, not about the model's limit.
 */
const CONTEXT_CEIL_TOKENS = 200_000;
/** Cross-package navigation premium, applied once at the top of the range. */
const MONOREPO_MULTIPLIER_MAX = 1.25;
/** Packages at which the monorepo premium is fully applied. */
const MONOREPO_SATURATION_PACKAGES = 20;

/**
 * Spread around the mapped expected value, when the codebase SIZE is measured.
 *
 * Tighter than the unmeasured benchmark's 0.6-1.6 for a stated reason: with
 * the size known, what is left uncertain is the MAPPING from size to context
 * per loop, not the size itself. Narrowing this is only legitimate because a
 * measurement replaced a guess — the same spread would be dishonest on a
 * project with no repository connected, and that project keeps the benchmark
 * and its wider band.
 */
const CONTEXT_SPREAD = { optimistic: 0.78, pessimistic: 1.32 };

export interface RepositoryContextEstimate {
  /** Per-loop cached-read context implied by the repository. */
  perLoopCachedRead: Triplet;
  scale: RepositoryScaleClass;
  linesOfCode: number;
  /** One sentence a customer can read, naming the inputs that produced it. */
  basis: string;
  /** True when a measured company calibration replaced the benchmark anchor. */
  calibrated: boolean;
}

/**
 * Per-loop repository context implied by the signals, or null when no
 * repository is known. Null is the honest answer and callers must keep the
 * labeled benchmark rather than substituting anything.
 */
export function repositoryContextPerLoop(
  signals: RepositorySignals | undefined,
  calibration?: { baseContextTokens: number; sampleSize: number },
): RepositoryContextEstimate | null {
  const loc = effectiveLinesOfCode(signals);
  if (loc === null || !signals) return null;

  const base =
    calibration && calibration.baseContextTokens > 0
      ? calibration.baseContextTokens
      : BASE_CONTEXT_TOKENS;

  const decades = Math.log10(loc / REFERENCE_LOC);
  const structural = structuralMultiplier(signals);
  const mapped = (base + CONTEXT_SLOPE_PER_DECADE * decades) * structural;
  const expected = clamp(mapped, CONTEXT_FLOOR_TOKENS, CONTEXT_CEIL_TOKENS);

  const perLoopCachedRead: Triplet = {
    optimistic: clamp(expected * CONTEXT_SPREAD.optimistic, CONTEXT_FLOOR_TOKENS * 0.6, CONTEXT_CEIL_TOKENS),
    expected,
    pessimistic: clamp(expected * CONTEXT_SPREAD.pessimistic, CONTEXT_FLOOR_TOKENS, CONTEXT_CEIL_TOKENS * 1.6),
  };

  const scale = repositoryScaleClass(signals);
  const structuralPhrase =
    structural > 1.001
      ? ` across ${signals.packageCount ?? "multiple"} packages`
      : "";
  return {
    perLoopCachedRead: T.round(perLoopCachedRead, 0),
    scale,
    linesOfCode: loc,
    basis: `${Math.round(expected / 1000)}k tokens of codebase context re-read per loop, from ${formatLoc(loc)} lines of source${structuralPhrase} (${scale.replace("_", " ")} codebase). Context grows with the neighbourhood of a change, not with the whole repository, so a codebase ten times larger implies about ${CONTEXT_SLOPE_PER_DECADE / 1000}k more per loop rather than ten times more.`,
    calibrated: calibration !== undefined && calibration.baseContextTokens > 0,
  };
}

/**
 * Cross-package navigation premium. Saturating rather than linear: the tenth
 * package costs an agent much less extra navigation than the second, and an
 * unbounded multiplier would smuggle a linear repository term back in through
 * the package count.
 */
function structuralMultiplier(signals: RepositorySignals): number {
  const packages = signals.packageCount;
  if (typeof packages !== "number" || !Number.isFinite(packages) || packages <= 1) {
    return signals.monorepo === true ? 1 + (MONOREPO_MULTIPLIER_MAX - 1) * 0.5 : 1;
  }
  const saturation = Math.min(1, Math.log10(packages) / Math.log10(MONOREPO_SATURATION_PACKAGES));
  return 1 + (MONOREPO_MULTIPLIER_MAX - 1) * saturation;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function formatLoc(loc: number): string {
  if (loc >= 1_000_000) return `${(loc / 1_000_000).toFixed(1)}M`;
  if (loc >= 1_000) return `${Math.round(loc / 1_000)}k`;
  return String(Math.round(loc));
}

// ---------------------------------------------------------------------------
// The independent plausibility bound Layer 3 uses
// ---------------------------------------------------------------------------

/**
 * How far a forecast's per-loop context may sit from what the repository
 * implies before Layer 3 objects. Wide, because the mapping is a benchmark:
 * this is a "that cannot be this codebase" test, not a precision test.
 */
export const REPOSITORY_CONTEXT_BAND = 3;

export interface RepositoryContextVerdict {
  status: "passed" | "failed" | "unavailable";
  detail: string;
  /** Present only when the check could run. */
  ratio?: number;
  implied?: number;
}

/**
 * Does the forecast's per-loop context match the size of the codebase agents
 * are working in? Runs only when a repository is known; reports `unavailable`
 * with a reason otherwise, and never approximates.
 *
 * Independent of the effort estimate by construction: both sides are per-LOOP
 * quantities, so multiplying every effort-hour by ten moves neither.
 */
export function checkRepositoryContext(
  signals: RepositorySignals | undefined,
  forecastPerLoopCachedRead: number,
): RepositoryContextVerdict {
  const implied = repositoryContextPerLoop(signals);
  if (implied === null) {
    return {
      status: "unavailable",
      detail:
        "No repository is connected and no codebase size was declared, so the largest term in this forecast — how much code an agent re-reads each loop — could not be checked against anything. Connecting a repository, or declaring its size, is the single highest-value input this forecast is missing.",
    };
  }
  const ratio = forecastPerLoopCachedRead / Math.max(1, implied.perLoopCachedRead.expected);
  if (ratio > REPOSITORY_CONTEXT_BAND || ratio < 1 / REPOSITORY_CONTEXT_BAND) {
    return {
      status: "failed",
      ratio,
      implied: implied.perLoopCachedRead.expected,
      detail: `The forecast assumes ${Math.round(forecastPerLoopCachedRead / 1000)}k tokens of codebase context per loop, but a ${implied.scale.replace("_", " ")} codebase of ${formatLoc(implied.linesOfCode)} lines implies about ${Math.round(implied.perLoopCachedRead.expected / 1000)}k — ${ratio.toFixed(1)}x apart, beyond the ${REPOSITORY_CONTEXT_BAND}x band.`,
    };
  }
  return {
    status: "passed",
    ratio,
    implied: implied.perLoopCachedRead.expected,
    detail: `${Math.round(forecastPerLoopCachedRead / 1000)}k tokens of codebase context per loop against the ${Math.round(implied.perLoopCachedRead.expected / 1000)}k a ${formatLoc(implied.linesOfCode)}-line ${implied.scale.replace("_", " ")} codebase implies (within ${REPOSITORY_CONTEXT_BAND}x). The mapping from codebase size to context is a benchmark, not a measurement.`,
  };
}

/**
 * The extractor contract. Implemented outside `@cba/core` because core is
 * pure and touches no filesystem or network; `@cba/integrations` provides the
 * local walker and the fixture provider.
 *
 * Deliberately returns aggregates only. An implementation that returned file
 * paths or content would break the policy guarantee this module's header
 * makes, and there is no field here to put them in.
 */
export interface RepositoryMetadataExtractor {
  /** Stable id for the provider, recorded with the signals it produces. */
  readonly id: string;
  extract(request: { rootPath: string; capturedAt: string }): Promise<RepositorySignals>;
}

/** No repository, stated as such. The value every caller starts from. */
export const UNAVAILABLE_REPOSITORY_SIGNALS: RepositorySignals = {
  provenance: "unavailable",
  notes: ["No repository has been connected to this workspace and no codebase size was declared."],
};

// ---------------------------------------------------------------------------
// The calibration path this module's header promised
// ---------------------------------------------------------------------------

/**
 * One completed project's MEASURED codebase context per loop.
 *
 * The contract is recovered rather than invented: `repositoryContextPerLoop`
 * already accepts `{ baseContextTokens, sampleSize }`, and the anchor it
 * replaces is the per-loop context AT `REFERENCE_LOC`. So an observation has
 * to carry both halves — how much context a loop actually read, and how large
 * the codebase was when it read it — or the anchor cannot be recovered from
 * it. Recording tokens without the repository size measures nothing about the
 * mapping.
 *
 * `cachedReadTokens / loops` is the measured per-loop figure; both are already
 * on `AiActualsSample`. The repository size is the half that no recorded
 * outcome carries today.
 */
export interface RepositoryContextObservation {
  /** Measured cached-read tokens for the completed project. */
  cachedReadTokens: number;
  /** Execution loops those tokens were read across. */
  loops: number;
  /** Lines of source in the codebase at the time, same exclusions as the extractor. */
  linesOfCode: number;
}

/** Observations required before a measurement replaces the benchmark anchor. */
export const MIN_REPOSITORY_CONTEXT_OBSERVATIONS = 3;

export interface RepositoryContextCalibration {
  /** Ready to pass to `repositoryContextPerLoop`. Null when unavailable. */
  calibration: { baseContextTokens: number; sampleSize: number } | null;
  /** Observations that carried both halves. */
  usable: number;
  /** Why no calibration was produced, in words. Empty when one was. */
  unavailableReason: string;
}

/**
 * Recover the anchor from measured executions, by inverting the mapping.
 *
 * The forward mapping is
 *   context = (base + SLOPE x log10(loc / REFERENCE_LOC)) x structural
 * so with `structural` unknown per observation (it needs package counts the
 * actuals do not carry) the inversion drops it, which is stated rather than
 * hidden: the recovered anchor is therefore a slight UNDER-estimate for
 * monorepo observations, and the note says so.
 *
 * Median, not mean, on the same reasoning as everywhere else here — one
 * mis-logged export off by a factor of a thousand must not move the answer.
 *
 * Returns null below the sample floor. It returns null on every workspace
 * today, because no recorded outcome carries the codebase size it ran
 * against: `AiActualsSample` has tokens and loops, and nothing that says how
 * big the repository was. That is the missing evidence, and it is the reason
 * the header's promise had no implementation to point at.
 */
export function calibrateRepositoryContext(
  observations: RepositoryContextObservation[],
): RepositoryContextCalibration {
  const anchors: number[] = [];
  for (const o of observations) {
    if (!(o.loops > 0) || !(o.cachedReadTokens > 0) || !(o.linesOfCode > 0)) continue;
    if (![o.loops, o.cachedReadTokens, o.linesOfCode].every(Number.isFinite)) continue;
    const measuredPerLoop = o.cachedReadTokens / o.loops;
    // Invert: base = measured - SLOPE x log10(loc / REFERENCE_LOC)
    const anchor =
      measuredPerLoop - CONTEXT_SLOPE_PER_DECADE * Math.log10(o.linesOfCode / REFERENCE_LOC);
    if (Number.isFinite(anchor) && anchor > 0) anchors.push(anchor);
  }

  if (anchors.length < MIN_REPOSITORY_CONTEXT_OBSERVATIONS) {
    return {
      calibration: null,
      usable: anchors.length,
      unavailableReason: `${anchors.length} of ${MIN_REPOSITORY_CONTEXT_OBSERVATIONS} required observations carry BOTH measured cached-read tokens per loop AND the codebase size they ran against. Recorded AI-usage actuals carry the tokens and the loops; nothing records how large the repository was, so the mapping from size to context cannot be measured. The benchmark anchor stands and is labeled as one.`,
    };
  }

  const sorted = [...anchors].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  return {
    calibration: { baseContextTokens: median, sampleSize: anchors.length },
    usable: anchors.length,
    unavailableReason: "",
  };
}
