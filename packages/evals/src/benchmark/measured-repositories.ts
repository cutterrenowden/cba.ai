/**
 * REPOSITORIES THAT WERE ACTUALLY SCANNED.
 *
 * ===========================================================================
 * EVERY NUMBER IN THIS FILE CAME OUT OF THE EXTRACTOR, NOT OUT OF A HEAD
 * ===========================================================================
 *
 * `repositories.ts` holds SLOTS: named public repositories nobody on this
 * machine has checked out, carrying `commitSha: null` and no counts, because
 * inventing counts is the failure the whole workstream exists to stop.
 *
 * This file is the other half. Each entry below is a real checkout that exists
 * on a real machine, scanned by `@cba/integrations`'s
 * `extractRepositorySignals`, pinned to the commit that was scanned. The
 * counts are transcribed verbatim from the scanner's JSON output and nothing
 * was rounded, adjusted or filled in.
 *
 * Reproduce any row with:
 *
 *   pnpm --filter @cba/evals run benchmark:scan -- \
 *     --path=<the checkout> --captured-at=2026-08-04
 *
 * ===========================================================================
 * WHY THE SCAN IS OF `git archive`, NOT OF THE WORKING TREE
 * ===========================================================================
 *
 * The scanner extracts the pinned commit into a temporary directory and walks
 * that. This is not fastidiousness — the first scan of this monorepo would
 * otherwise have been wrong. The checkout carries seven gitignored Next.js
 * build directories (`apps/client/.next-build`, `.next-e2e-error`,
 * `.next-measure`, and four more), and the extractor's exclusion list contains
 * `.next` but not `.next-build`. A working-tree scan therefore counts
 * generated bundle output as source, and the resulting "measurement" varies
 * with which build harnesses somebody happened to run that week.
 *
 * Scanning the archive makes the measured tree exactly the tracked content at
 * the sha, which is the only definition another machine can reproduce.
 *
 * ===========================================================================
 * THE BAR: THESE ARE REPOSITORY SIGNALS AND NOTHING ELSE
 * ===========================================================================
 *
 * A scanned repository is a measured INPUT. It is not a measured OUTCOME, and
 * a case built on one carries no token count, no cost and no agent-hours —
 * because no agent has been run against any of these checkouts.
 *
 * That bar is structural, and it reuses the discipline already in the record
 * contract rather than inventing a second one. `isBenchmarkEvidence` is
 * `evidenceClass === "measured" && outcome.status === "measured"`, and a
 * repository-backed case can only ever satisfy the first half: the runner it
 * goes through (`repositorySignalsOnlyRunner` in `repository-cases.ts`)
 * returns `status: "unavailable"` and has no parameter through which an
 * outcome could be supplied. So these cases are refused by
 * `isBenchmarkEvidence`, contribute zero to `measuredEvidenceCount`, and fill
 * no coverage slot — the same treatment a synthetic fixture gets, arrived at
 * for a different and more precise reason:
 *
 *   a fixture is refused because its numbers were authored;
 *   a repository case is refused because the numbers it has are real and are
 *   not the numbers an accuracy claim needs.
 *
 * ===========================================================================
 * WHAT THE CORPUS IS STILL MISSING, STATED
 * ===========================================================================
 *
 * There is no measured LARGE repository here, because there is no large
 * checkout on this machine and cloning one over the network was out of scope.
 * The measured spread is 1,740 lines to 112,738 lines — 65x, enough to see
 * whether the repository term moves at all, and NOT enough to say anything
 * about a multi-million-line monorepo. The nine unscanned slots in
 * `repositories.ts` are still the right place for that, and they are still
 * unscanned.
 */
import type {
  BenchmarkRepositoryRef,
  BenchmarkRepositorySignals,
  BenchmarkTaskType,
} from "@cba/contracts";

/**
 * How a row here was produced. Recorded per repository rather than stated once
 * in prose, because the day somebody scans a tenth repository a different way,
 * the difference has to travel with the numbers.
 */
export interface RepositoryMeasurement {
  /**
   * `git_archive_extract` — the pinned commit was extracted with
   * `git archive` and the extraction was walked. See the module header.
   */
  method: "git_archive_extract";
  /** The extractor that produced the counts. */
  extractorId: "local-filesystem";
  /** The date passed to the scan. Supplied, never read from a clock. */
  scannedOn: string;
  /**
   * Files the source checkout had modified or untracked when the scan ran.
   * Recorded, and irrelevant to the counts by construction: an archive of the
   * pinned commit does not contain them. It is here so a reader can see the
   * question was asked rather than assume it.
   */
  workingTreeDirtyFilesAtScan: number;
}

/**
 * What a repository-backed case may be used for. One value, and it is the
 * point of the type: there is no second value that means "evidence".
 */
export type RepositoryEvidenceUse = "repository_signals_only";

/**
 * The sentence a repository-backed record carries in its own payload, so the
 * limit survives the record being copied out of this repository.
 */
export const REPOSITORY_SIGNALS_ONLY_REASON =
  "This case measures a repository, not an execution. Its repository counts are real and were produced by scanning a pinned checkout; it carries no token count, no cost and no agent-hours, because no agent has been run against it. It is evidence about how the forecast RESPONDS to a real codebase, and it is not evidence about forecast accuracy at any sample size.";

export interface MeasuredRepositorySlot {
  /** Pinned to the scanned commit, and `sizeClassProvenance: "scanned"`. */
  ref: BenchmarkRepositoryRef;
  /** What this repository is, and what it is in the corpus for. */
  intent: string;
  supportsTaskTypes: BenchmarkTaskType[];
  /**
   * Transcribed verbatim from the scanner. Repository-level only: the
   * per-task `changeSurfaceFileCount` lives in
   * `BENCHMARK_MEASURED_CHANGE_SURFACES`, because it is a property of a task's
   * globs and not of the repository.
   */
  signals: BenchmarkRepositorySignals;
  measurement: RepositoryMeasurement;
  /** The bar. See the module header. */
  evidenceUse: RepositoryEvidenceUse;
}

const SCANNED_ON = "2026-08-04";

const measurement = (workingTreeDirtyFilesAtScan: number): RepositoryMeasurement => ({
  method: "git_archive_extract",
  extractorId: "local-filesystem",
  scannedOn: SCANNED_ON,
  workingTreeDirtyFilesAtScan,
});

export const BENCHMARK_MEASURED_REPOSITORIES: MeasuredRepositorySlot[] = [
  {
    ref: {
      id: "cba-ai-layer1",
      name: "cutterrenowden/cba.ai",
      url: "https://github.com/cutterrenowden/cba.ai",
      commitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
      sizeClass: "medium",
      sizeClassProvenance: "scanned",
      primaryLanguage: "typescript",
    },
    intent:
      "ARCHITECT's own monorepo, scanned at the commit this harness was built on. The largest real tree available on this machine, and the honest anchor for the first benchmark: 12 workspace packages, an internal dependency chain five packages deep, 157 test files. It is the repository the first executable benchmark task runs against.",
    supportsTaskTypes: ["test_expansion", "bug_fix", "refactor", "backend_feature"],
    signals: {
      provenance: "scanned",
      capturedAt: SCANNED_ON,
      sourceFileCount: 575,
      totalLinesOfCode: 112_738,
      linesOfCodeByLanguage: {
        typescript: 111_454,
        javascript: 443,
        sql: 810,
        shell: 31,
      },
      packageCount: 12,
      deployableServiceCount: 1,
      monorepo: true,
      dependencyCount: 32,
      dependencyDepth: 5,
      testFileCount: 157,
      buildSystems: ["npm", "pnpm"],
      notes: [
        "Counts exclude dependency trees, build output, caches, lockfiles, minified bundles and generated code.",
        "The change surface of the planned work was not requested and was not counted.",
        "Change history was not read; this is a snapshot of size, not of activity.",
      ],
    },
    measurement: measurement(2),
    evidenceUse: "repository_signals_only",
  },

  {
    // Experiment 4's second benchmark repository. Every number below is
    // transcribed verbatim from the extractor's JSON at the pin (scan
    // 2026-08-11, git_archive_extract, clean working tree).
    ref: {
      id: "express",
      name: "expressjs/express",
      url: "https://github.com/expressjs/express",
      commitSha: "a3714473feb3d2908add734d340e7755fd85e0a3",
      sizeClass: "small",
      sizeClassProvenance: "scanned",
      primaryLanguage: "javascript",
    },
    intent:
      "The second EXECUTED benchmark repository (experiment 4): a small single-package JavaScript library with a large mocha suite (1,260 passing at the pin). Chosen because the repository-context mapping predicts materially LESS context per loop here (~41k) than on the medium monorepo (~67k) - a falsifiable difference, pre-registered as H-map in docs/review/2026-08-10-experiment-4/design.md.",
    supportsTaskTypes: ["test_expansion", "bug_fix", "backend_feature", "refactor"],
    signals: {
      provenance: "scanned",
      capturedAt: "2026-08-11",
      sourceFileCount: 141,
      totalLinesOfCode: 21_478,
      linesOfCodeByLanguage: {
        javascript: 21_478,
      },
      packageCount: 1,
      monorepo: false,
      dependencyCount: 44,
      dependencyDepth: 1,
      testFileCount: 91,
      buildSystems: ["npm"],
      notes: [
        "Counts exclude dependency trees, build output, caches, lockfiles, minified bundles and generated code.",
        "No deployment marker (Dockerfile, Procfile, serverless, Chart.yaml, fly.toml) was found; the deployable-service count is not known rather than zero.",
        "Change history was not read; this is a snapshot of size, not of activity.",
      ],
    },
    measurement: {
      method: "git_archive_extract",
      extractorId: "local-filesystem",
      scannedOn: "2026-08-11",
      workingTreeDirtyFilesAtScan: 0,
    },
    evidenceUse: "repository_signals_only",
  },

  {
    // The third EXECUTED benchmark repository (owner-authorized semver run 1,
    // sequential design — docs/review/2026-08-15-calibration-phase/decision/
    // semver-prespend.md). Every number below is transcribed verbatim from
    // the extractor's JSON at the pin (scan 2026-08-16, git_archive_extract,
    // clean working tree).
    ref: {
      id: "semver",
      name: "npm/node-semver",
      url: "https://github.com/npm/node-semver",
      commitSha: "6e05b7637396ac66522cff8731f07cfe0ef49a29",
      sizeClass: "small",
      sizeClassProvenance: "scanned",
      primaryLanguage: "javascript",
    },
    intent:
      "The third EXECUTED benchmark repository: the floor-crossing cell. At 5,991 scanned lines the repository-context mapping extrapolates ~30k tokens per request - BELOW the harness floor (~39.5k first-request context, invariant across all 14 corpus runs) - so the mapping-level and floor+budget mechanisms make disjoint predictions here. Preregistered in decision/semver-prespend.md; scope: tests the mapping's below-validated-range extrapolation, never a global candidate ranking.",
    supportsTaskTypes: ["test_expansion", "bug_fix", "refactor"],
    signals: {
      provenance: "scanned",
      capturedAt: "2026-08-16",
      sourceFileCount: 123,
      totalLinesOfCode: 5_991,
      linesOfCodeByLanguage: {
        javascript: 5_991,
      },
      packageCount: 1,
      monorepo: false,
      dependencyCount: 4,
      dependencyDepth: 1,
      testFileCount: 65,
      buildSystems: ["npm"],
      notes: [
        "Counts exclude dependency trees, build output, caches, lockfiles, minified bundles and generated code.",
        "The change surface of the planned work was not requested and was not counted.",
        "No deployment marker (Dockerfile, Procfile, serverless, Chart.yaml, fly.toml) was found; the deployable-service count is not known rather than zero.",
        "Change history was not read; this is a snapshot of size, not of activity.",
      ],
    },
    measurement: {
      method: "git_archive_extract",
      extractorId: "local-filesystem",
      scannedOn: "2026-08-16",
      workingTreeDirtyFilesAtScan: 0,
    },
    evidenceUse: "repository_signals_only",
  },

  {
    ref: {
      id: "careflow-mvp",
      name: "chenfenlei/careflow",
      url: "https://github.com/chenfenlei/careflow",
      commitSha: "5c664c4e9ecb85d64c91e6055f593670143ed8c8",
      sizeClass: "small",
      sizeClassProvenance: "scanned",
      primaryLanguage: "typescript",
    },
    intent:
      "A real single-package Next.js application, 1,740 lines across 24 source files, with ZERO test files. The small end of the measured spread, and the same language as the monorepo — so a difference between the two forecasts is a difference in size and structure rather than in file layout conventions.",
    supportsTaskTypes: ["test_expansion", "bug_fix", "ui_feature", "backend_feature"],
    signals: {
      provenance: "scanned",
      capturedAt: SCANNED_ON,
      sourceFileCount: 24,
      totalLinesOfCode: 1_740,
      linesOfCodeByLanguage: { typescript: 1_734, javascript: 6 },
      packageCount: 1,
      monorepo: false,
      dependencyCount: 11,
      dependencyDepth: 1,
      testFileCount: 0,
      buildSystems: ["npm"],
      notes: [
        "Counts exclude dependency trees, build output, caches, lockfiles, minified bundles and generated code.",
        "The change surface of the planned work was not requested and was not counted.",
        "No deployment marker (Dockerfile, Procfile, serverless, Chart.yaml, fly.toml) was found; the deployable-service count is not known rather than zero.",
        "Change history was not read; this is a snapshot of size, not of activity.",
      ],
    },
    measurement: measurement(0),
    evidenceUse: "repository_signals_only",
  },

  {
    ref: {
      id: "extracrew",
      name: "chenfenlei/ExtraCrew",
      url: "https://github.com/chenfenlei/ExtraCrew",
      commitSha: "5aaec80d49d6862cd88be9a2a4e1eccaee072a2c",
      sizeClass: "small",
      sizeClassProvenance: "scanned",
      primaryLanguage: "javascript",
    },
    intent:
      "A second real small application, JavaScript rather than TypeScript, 4,422 lines across 20 files and no tests. Two small repositories that differ 2.5x in lines and 0 in package count are what separate 'the forecast reads lines of code' from 'the forecast reads a size bucket'.",
    supportsTaskTypes: ["test_expansion", "bug_fix", "ui_feature", "backend_feature"],
    signals: {
      provenance: "scanned",
      capturedAt: SCANNED_ON,
      sourceFileCount: 20,
      totalLinesOfCode: 4_422,
      linesOfCodeByLanguage: { javascript: 4_422 },
      packageCount: 1,
      monorepo: false,
      dependencyCount: 6,
      dependencyDepth: 1,
      testFileCount: 0,
      buildSystems: ["npm"],
      notes: [
        "Counts exclude dependency trees, build output, caches, lockfiles, minified bundles and generated code.",
        "The change surface of the planned work was not requested and was not counted.",
        "No deployment marker (Dockerfile, Procfile, serverless, Chart.yaml, fly.toml) was found; the deployable-service count is not known rather than zero.",
        "Change history was not read; this is a snapshot of size, not of activity.",
      ],
    },
    measurement: measurement(0),
    evidenceUse: "repository_signals_only",
  },
];

/**
 * A task's change surface, counted against a real tree.
 *
 * Separate from the repository signals because it is a property of the TASK's
 * globs: the same repository has a different change-surface count for every
 * task proposed against it.
 *
 * Measuring the count does NOT promote the globs from a guess to a
 * measurement. `expectedChangeSurface.basis` stays `task_author` until a
 * merged PR says what was actually touched — counting how many files match an
 * author's expectation tells you the size of the expectation, not its
 * accuracy.
 */
export interface MeasuredChangeSurface {
  taskId: string;
  repositoryId: string;
  commitSha: string;
  includeGlobs: string[];
  excludeGlobs?: string[];
  /** What the extractor counted for those globs at that commit. */
  fileCount: number;
  scannedOn: string;
}

export const BENCHMARK_MEASURED_CHANGE_SURFACES: MeasuredChangeSurface[] = [
  {
    taskId: "cba-globtoregexp-test-expansion",
    repositoryId: "cba-ai-layer1",
    commitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
    includeGlobs: ["packages/integrations/src/repository/**"],
    fileCount: 2,
    scannedOn: SCANNED_ON,
  },
  {
    // Same query as the row above — but re-run through the extractor at the
    // same pin rather than copied, per this file's bar. Reproduced 2026-08-09
    // with `benchmark:scan --rev=55b3ef1 --include=packages/integrations/src/
    // repository/**`: changeSurfaceFileCount 2.
    taskId: "cba-changesurface-match-feature",
    repositoryId: "cba-ai-layer1",
    commitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
    includeGlobs: ["packages/integrations/src/repository/**"],
    fileCount: 2,
    scannedOn: "2026-08-09",
  },
  {
    // Experiment 3's task: same query, re-run through the extractor at the
    // same pin per this file's bar (changeSurfaceFileCount 2, 2026-08-09).
    taskId: "cba-ignorerules-match-feature",
    repositoryId: "cba-ai-layer1",
    commitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
    includeGlobs: ["packages/integrations/src/repository/**"],
    fileCount: 2,
    scannedOn: "2026-08-09",
  },
  {
    // Experiment 4's task surface, counted by the extractor at the express
    // pin: exactly the one named test file.
    taskId: "express-utils-test-expansion",
    repositoryId: "express",
    commitSha: "a3714473feb3d2908add734d340e7755fd85e0a3",
    includeGlobs: ["test/utils.js"],
    fileCount: 1,
    scannedOn: "2026-08-11",
  },
  {
    // The semver run-1 task surface, counted by the extractor at the semver
    // pin: exactly the one named test file (scan 2026-08-16).
    taskId: "semver-subset-test-expansion",
    repositoryId: "semver",
    commitSha: "6e05b7637396ac66522cff8731f07cfe0ef49a29",
    includeGlobs: ["test/ranges/subset.js"],
    fileCount: 1,
    scannedOn: "2026-08-16",
  },
];

export function measuredRepositorySlot(id: string): MeasuredRepositorySlot {
  const found = BENCHMARK_MEASURED_REPOSITORIES.find((entry) => entry.ref.id === id);
  if (!found) {
    throw new Error(`unknown measured benchmark repository "${id}"`);
  }
  return found;
}

/**
 * The signals a manifest should carry for a repository, with the task's
 * measured change surface folded in when one exists.
 *
 * Returns undefined for a repository nobody has scanned — the caller then
 * keeps `{ provenance: "unavailable" }`, which is what every slot in
 * `repositories.ts` gets and what the estimator needs in order to keep its
 * labeled benchmark instead of substituting a number.
 */
export function measuredSignalsFor(
  repositoryId: string,
  taskId?: string,
): BenchmarkRepositorySignals | undefined {
  const slot = BENCHMARK_MEASURED_REPOSITORIES.find((entry) => entry.ref.id === repositoryId);
  if (!slot) return undefined;
  const surface = taskId
    ? BENCHMARK_MEASURED_CHANGE_SURFACES.find(
        (entry) => entry.taskId === taskId && entry.repositoryId === repositoryId,
      )
    : undefined;
  if (!surface) return slot.signals;
  if (surface.commitSha !== slot.ref.commitSha) {
    throw new Error(
      `change surface for "${taskId}" was measured at ${surface.commitSha} but repository "${repositoryId}" is pinned at ${slot.ref.commitSha}; re-scan or drop the surface`,
    );
  }
  return {
    ...slot.signals,
    changeSurfaceFileCount: surface.fileCount,
    // The repository-level scan asked for no change surface and its notes say
    // so. Folding a count in without replacing that sentence would ship a
    // record that carries a number and, two lines below it, a note claiming
    // the number was not counted.
    notes: slot.signals.notes?.map((note) =>
      note === CHANGE_SURFACE_NOT_REQUESTED_NOTE ? CHANGE_SURFACE_COUNTED_NOTE : note,
    ),
  };
}

/** The extractor's own sentences, matched exactly so a drift is visible. */
const CHANGE_SURFACE_NOT_REQUESTED_NOTE =
  "The change surface of the planned work was not requested and was not counted.";
const CHANGE_SURFACE_COUNTED_NOTE =
  "The change-surface count applies the same exclusions but a wider extension policy than the source counts, so a migration's .sql and a pipeline's .yaml are inside it.";
