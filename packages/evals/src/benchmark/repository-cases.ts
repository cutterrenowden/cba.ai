/**
 * EVALUATION CASES BUILT ON REPOSITORIES THAT WERE ACTUALLY SCANNED.
 *
 * ===========================================================================
 * WHAT THESE CASES CAN AND CANNOT ANSWER
 * ===========================================================================
 *
 * The forecast's largest single term is how much codebase context an agent
 * re-reads per loop, and it is supposed to scale with the repository. Until
 * now nothing in this repository could check even the weakest version of that
 * claim, because every repository the harness knew about was a slot with no
 * counts in it.
 *
 * Three real checkouts have now been scanned (`measured-repositories.ts`), so
 * three questions become askable:
 *
 *   CLASSIFICATION  What scale class does the engine put a real codebase in?
 *                   Not "what would a 5M-line monorepo be" — what IS this
 *                   112,738-line tree, according to the thresholds that ship?
 *   SENSITIVITY     Does one backlog, forecast twice against two real
 *                   repositories, produce two different numbers?
 *   INVARIANTS      Which parts of the forecast MUST NOT move with the
 *                   repository, and do they hold still?
 *
 * And one question stays firmly unanswerable: whether any of those numbers is
 * right. Nothing here observes a token, a dollar or an hour. A repository case
 * measures the forecast's RESPONSE to a real input; only a real execution
 * measures its accuracy.
 *
 * ===========================================================================
 * WHY A CASE HERE CANNOT BECOME ACCURACY EVIDENCE
 * ===========================================================================
 *
 * `isBenchmarkEvidence` is two conditions: the record's numbers were measured
 * rather than authored, AND the record carries an outcome. A repository case
 * satisfies the first and cannot satisfy the second — the only runner it goes
 * through is `repositorySignalsOnlyRunner`, which returns `unavailable` and
 * has no parameter through which any outcome could be supplied. There is no
 * flag, no option and no override; producing a measured outcome from a
 * repository case would mean writing a different runner and executing an
 * agent, which is exactly the bar it should have to clear.
 *
 * That is the same mechanism the fixture path uses, applied for a sharper
 * reason: a fixture is refused because its numbers were invented, and a
 * repository case is refused because the numbers it has are real and are not
 * the ones an accuracy claim needs.
 */
import type {
  BenchmarkRepositoryClass,
  BenchmarkRunManifest,
} from "@cba/contracts";

import type { ForecastOptions } from "./forecast";
import { forecastForManifest, type BenchmarkForecastResult } from "./forecast";
import { buildRunManifest } from "./manifest";
import {
  BENCHMARK_MEASURED_REPOSITORIES,
  REPOSITORY_SIGNALS_ONLY_REASON,
  measuredRepositorySlot,
} from "./measured-repositories";
import type { BenchmarkTaskEntry } from "./tasks";
import type { BenchmarkRunner } from "./runner";

// ---------------------------------------------------------------------------
// The runner: real repository in, no outcome out
// ---------------------------------------------------------------------------

/**
 * The only runner a repository-backed case goes through.
 *
 * It records `unavailable` and says, in the record's own payload, what the
 * case measured and what it did not. The blocked-on list is what a human would
 * have to do to turn THIS case into evidence, which is a different and much
 * larger job than scanning a tree.
 */
export const repositorySignalsOnlyRunner: BenchmarkRunner = {
  id: "repository-signals-only",
  evidenceClass: "measured",
  capabilities: { executesRealAgents: true, automaticSources: [] },
  execute: async (context) => ({
    status: "unavailable" as const,
    reason: REPOSITORY_SIGNALS_ONLY_REASON,
    blockedOn: [
      `the repository signals for ${context.manifest.repository.name} at ${context.manifest.repository.commitSha ?? "an unpinned commit"} are measured; the OUTCOME is not, because no agent was run`,
      "run the task statement against the pinned checkout under the manifest's agent configuration",
      "collect actual total tokens and cost from a provider usage export scoped to the run window",
      "record active agent-hours, elapsed duration and completed scope by hand — no usage export contains them",
    ],
    attemptedSources: [],
  }),
};

// ---------------------------------------------------------------------------
// The probe: one backlog, forecast against several real repositories
// ---------------------------------------------------------------------------

/**
 * The backlog used to compare repositories, and NOTHING ELSE.
 *
 * It is never executed and is not in `BENCHMARK_TASKS`. It exists so the same
 * work can be forecast against two real codebases with every other input held
 * identical, and only the DIFFERENCE between the two forecasts is read. Its
 * effort estimate is an author's number, like every effort estimate in the
 * corpus, and it does not need to be right: it is on both sides of the
 * comparison and cancels.
 *
 * Deliberately repository-neutral prose, because the same statement is
 * attached to a monorepo and to a 24-file application, and a statement naming
 * either one's files would be nonsense against the other.
 */
export const REPOSITORY_PROBE_TASK: Omit<BenchmarkTaskEntry, "repositoryId"> = {
  provenance: "authored_by_harness",
  intent:
    "A fixed backlog held constant across repositories so that the only varying input is the repository itself. Never executed; only the difference between its forecasts is read.",
  spec: {
    id: "repository-sensitivity-probe",
    type: "backend_feature",
    complexity: "medium",
    title: "Repository sensitivity probe (never executed)",
    statement:
      "PROBE, NOT A TASK. This statement is never handed to an agent. It exists so an identical backlog can be forecast against two real repositories with every other input held constant, and only the difference between the two forecasts is read. Treat any record built from it as a comparison of forecasts, never as a description of work.",
    acceptanceCriteria: [
      "never executed; this task exists only to hold a backlog constant across repositories",
    ],
    backlog: [
      {
        id: "repository-probe-1",
        summary: "A fixed unit of backend work, identical across every repository probed",
        estimatedEffortHours: 8,
        aiSuitability: 0.75,
        reviewIntensity: 0.5,
        category: "feature",
      },
    ],
    humanEquivalentEffortHours: 8,
  },
};

/** Fixed timestamp for probe manifests. Nothing here reads a clock. */
export const REPOSITORY_PROBE_CREATED_AT = "2026-08-04T00:00:00Z";

export interface RepositoryProbeOptions {
  /** Agent configuration, held identical across every repository probed. */
  agentConfig: Parameters<typeof buildRunManifest>[0]["agentConfig"];
  strategy: Parameters<typeof buildRunManifest>[0]["strategy"];
  createdAt?: string;
}

/**
 * Build the probe manifest for one scanned repository. Throws for a repository
 * that has not been scanned — a sensitivity probe against an unscanned slot
 * would compare two identical `unavailable` readings and report, truthfully
 * and uselessly, that the repository makes no difference.
 */
export function repositoryProbeManifest(
  repositoryId: string,
  options: RepositoryProbeOptions,
): BenchmarkRunManifest {
  const slot = measuredRepositorySlot(repositoryId);
  if (slot.ref.commitSha === null) {
    throw new Error(`measured repository "${repositoryId}" carries no commit sha`);
  }
  return buildRunManifest({
    task: { ...REPOSITORY_PROBE_TASK, repositoryId },
    commitSha: slot.ref.commitSha,
    agentConfig: options.agentConfig,
    strategy: options.strategy,
    repetitionIndex: 1,
    createdAt: options.createdAt ?? REPOSITORY_PROBE_CREATED_AT,
    runId: `probe--${repositoryId}`,
  });
}

/** The probe forecast for one scanned repository. */
export function repositoryProbeForecast(
  repositoryId: string,
  probe: RepositoryProbeOptions,
  forecast: ForecastOptions,
): BenchmarkForecastResult {
  return forecastForManifest(repositoryProbeManifest(repositoryId, probe), forecast);
}

// ---------------------------------------------------------------------------
// The cases
// ---------------------------------------------------------------------------

/**
 * `RepositoryScaleClass` from @cba/core, restated as a literal union so this
 * module does not have to import the engine to describe an expectation. The
 * suite imports the real `repositoryScaleClass` and compares against it, so a
 * drift between this list and the engine's fails a test rather than passing
 * silently.
 */
export type ExpectedScaleClass = "unknown" | "small" | "medium" | "large" | "very_large";

export interface RepositoryClassificationCase {
  repositoryId: string;
  /** Lines the scan actually found. Restated so the case is readable alone. */
  measuredLinesOfCode: number;
  /** The class the engine's shipped thresholds put that number in. */
  expectedScaleClass: ExpectedScaleClass;
  /** The benchmark corpus's own three-bucket class for the same repository. */
  expectedCorpusClass: BenchmarkRepositoryClass;
  /** What a failure of this case would mean. */
  significance: string;
}

/**
 * What the engine says about three real codebases.
 *
 * These are not aspirations. Each `expectedScaleClass` is what the shipped
 * boundaries in `repo-signals.ts` (25k / 250k / 1.5M lines) produce for the
 * lines the scan actually found, and the suite recomputes it rather than
 * trusting the value written here. The test fails if the thresholds move OR
 * if a re-scan produces a different size — both of which are things a human
 * should be told about.
 */
export const REPOSITORY_CLASSIFICATION_CASES: RepositoryClassificationCase[] = [
  {
    repositoryId: "cba-ai-layer1",
    measuredLinesOfCode: 112_738,
    expectedScaleClass: "medium",
    expectedCorpusClass: "medium",
    significance:
      "The largest real tree available here — 12 packages, 575 source files — lands in the MIDDLE band, not the top one. The engine's `large` band starts at 250,000 lines and `very_large` at 1,500,000, so the two classes that drive the biggest per-loop context values are exercised by nothing that has been measured.",
  },
  {
    repositoryId: "careflow-mvp",
    measuredLinesOfCode: 1_740,
    expectedScaleClass: "small",
    expectedCorpusClass: "small",
    significance:
      "A real 1,740-line application classifies `small`, two orders of magnitude below the monorepo. If the repository term did nothing, this case and the monorepo case would forecast the same.",
  },
  {
    repositoryId: "extracrew",
    measuredLinesOfCode: 4_422,
    expectedScaleClass: "small",
    expectedCorpusClass: "small",
    significance:
      "A second real small application, 2.5x the lines of the first and still `small`. Two repositories inside one band are what show the class is a bucket and the per-loop context inside it is not flat.",
  },
];

export interface RepositorySensitivityCase {
  /** The smaller repository. */
  smallerRepositoryId: string;
  /** The larger repository. */
  largerRepositoryId: string;
  /** What must be TRUE of the pair, and why it is worth asserting. */
  claim: string;
}

/**
 * Pairs whose forecasts must differ, and the direction they must differ in.
 *
 * The first pair spans the whole measured range — 1,740 lines against 112,738,
 * a factor of 65. The second spans a factor of 2.5 INSIDE one size class, and
 * is the more demanding of the two: a forecast that only reads the bucket
 * would pass the first and fail the second.
 */
export const REPOSITORY_SENSITIVITY_CASES: RepositorySensitivityCase[] = [
  {
    smallerRepositoryId: "careflow-mvp",
    largerRepositoryId: "cba-ai-layer1",
    claim:
      "The same backlog against a 1,740-line application and a 112,738-line monorepo must not produce the same token forecast. This is the weakest possible version of the repository-scaling claim, and until three repositories were scanned nothing in this codebase could check even this.",
  },
  {
    smallerRepositoryId: "careflow-mvp",
    largerRepositoryId: "extracrew",
    claim:
      "Both repositories are class `small`. Their forecasts must still differ, because the per-loop context term reads lines of code and not a bucket — a forecast that flattened inside a class would be a three-valued function wearing a continuous one.",
  },
];

/**
 * Repositories, smallest measured first. The order the monotonicity invariant
 * walks, derived from the measurements rather than hand-listed so it cannot
 * disagree with them.
 */
export function measuredRepositoriesBySize(): string[] {
  return [...BENCHMARK_MEASURED_REPOSITORIES]
    .filter((slot) => typeof slot.signals.totalLinesOfCode === "number")
    .sort((a, b) => (a.signals.totalLinesOfCode ?? 0) - (b.signals.totalLinesOfCode ?? 0))
    .map((slot) => slot.ref.id);
}

/**
 * The invariants a repository signal must NOT break.
 *
 * Stated as data because they are the claims most likely to be broken by a
 * well-meaning change to the repository term, and least likely to be noticed:
 * an estimator that quietly scaled agent-hours with repository size would
 * still produce ordered, plausible, entirely wrong numbers.
 */
export const REPOSITORY_INVARIANTS = [
  {
    id: "agent-hours-independent-of-repository",
    claim:
      "Active agent-hours are a property of the work, not of the codebase it lands in. The same backlog must forecast the same agent-hours against every repository — otherwise tokens-per-agent-hour, the estimator's most load-bearing burn rate, changes meaning between two projects and cannot be calibrated from one to the other.",
  },
  {
    id: "tokens-monotone-in-repository-size",
    claim:
      "Total tokens must be non-decreasing in measured lines of code, all else equal. A bigger codebase cannot be cheaper to work in; a violation would mean the repository term is doing something other than what it says.",
  },
  {
    id: "loops-independent-of-repository",
    claim:
      "The number of agent loops is set by the backlog, not by the repository. The repository changes what each loop costs, and a repository term that also changed the loop count would be double-counting.",
  },
] as const;
