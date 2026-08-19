/**
 * STAGE 2 — What kind of codebase does this land in?
 *
 * Consumes `RepositorySignals` (repo-signals.ts). It does NOT re-derive them:
 * the extraction, the scale classes and the size-to-context mapping all stay
 * where they are, and this stage reads them and says what they mean.
 *
 * The one output any published number depends on is `contextPerLoop`, which is
 * exactly `repositoryContextPerLoop(signals)` — the call `ai-usage.ts` already
 * made, at the same place in the chain, with the same argument. Everything
 * else here is classification: file count, language mix, package and service
 * count, test density, dependency count, monorepo complexity, and the expected
 * change surface.
 *
 * WHY THE REST IS REPORTED AND NOT MULTIPLIED
 *
 * `repo-signals.ts` maps ONE signal — lines of code, with a saturating
 * package-count premium — onto per-loop context, and says plainly that the
 * anchor, the slope and the bounds are benchmarks with no calibration behind
 * them. Adding test density or dependency count as further multipliers would
 * mean inventing more uncalibrated slopes and multiplying them together, which
 * widens the space of wrong answers without narrowing the right one. So the
 * other signals are classified, named, and left out of the arithmetic until
 * something can calibrate them.
 *
 * `changeSurfaceFileCount` is called out separately because it is the only
 * signal here that is about THIS PROJECT rather than about the repository, and
 * the only one that could bound total consumption rather than per-loop
 * context. Nothing in this engine produces it today.
 */
import {
  effectiveLinesOfCode,
  repositoryContextPerLoop,
  repositoryScaleClass,
  type RepositoryContextEstimate,
  type RepositoryScaleClass,
  type RepositorySignals,
} from "../repo-signals";
import {
  fact,
  lazyFacts,
  pointRange,
  type Layer1Fact,
  type Layer1StageBase,
} from "./provenance";

/** How much cross-package navigation the repository's shape implies. */
export type MonorepoComplexity =
  | "unknown"
  | "single_package"
  | "few_packages"
  | "monorepo";

/** How much of the codebase the planned work is expected to touch. */
export type ChangeSurfaceClass = "unknown" | "narrow" | "moderate" | "broad";

export interface RepositoryClassification extends Layer1StageBase {
  stage: "repository_classification";
  /** True when any repository signal at all was supplied. */
  known: boolean;
  scale: RepositoryScaleClass;
  linesOfCode: number | null;
  sourceFileCount: number | null;
  /** Languages by share of lines, largest first. Empty when unknown. */
  languageMix: Array<{ language: string; share: number }>;
  packageCount: number | null;
  deployableServiceCount: number | null;
  monorepoComplexity: MonorepoComplexity;
  dependencyCount: number | null;
  dependencyDepth: number | null;
  /** Test files per source file. Null when either count is missing. */
  testDensity: number | null;
  testCoverage: number | null;
  changeSurfaceFileCount: number | null;
  changeSurface: ChangeSurfaceClass;
  /**
   * THE LOAD-BEARING OUTPUT. Per-loop codebase context implied by the
   * repository, or null when no repository is known — in which case the
   * caller keeps the labeled benchmark rather than substituting anything.
   */
  contextPerLoop: RepositoryContextEstimate | null;
}

/** Test files per source file above which a codebase is test-dense. Stated. */
const TEST_DENSE_AT = 0.3;
/** Change-surface boundaries, in files. Stated, uncalibrated, unused. */
const CHANGE_SURFACE_NARROW_AT = 25;
const CHANGE_SURFACE_MODERATE_AT = 150;

export function classifyRepository(
  signals: RepositorySignals | undefined,
): RepositoryClassification {
  const known = signals !== undefined && signals.provenance !== "unavailable";
  const contextPerLoop = repositoryContextPerLoop(signals);
  const scale = repositoryScaleClass(signals);
  const linesOfCode = effectiveLinesOfCode(signals);
  const asOf = signals?.capturedAt;

  const sourceFileCount = finite(signals?.sourceFileCount);
  const packageCount = finite(signals?.packageCount);
  const deployableServiceCount = finite(signals?.deployableServiceCount);
  const dependencyCount = finite(signals?.dependencyCount);
  const dependencyDepth = finite(signals?.dependencyDepth);
  const testFileCount = finite(signals?.testFileCount);
  const testCoverage = finite(signals?.testCoverage);
  const changeSurfaceFileCount = finite(signals?.changeSurfaceFileCount);

  const languageMix = readLanguageMix(signals);
  const monorepoComplexity = readMonorepoComplexity(signals, packageCount, known);
  const testDensity =
    testFileCount !== null && sourceFileCount !== null && sourceFileCount > 0
      ? testFileCount / sourceFileCount
      : null;
  const changeSurface: ChangeSurfaceClass =
    changeSurfaceFileCount === null
      ? "unknown"
      : changeSurfaceFileCount <= CHANGE_SURFACE_NARROW_AT
        ? "narrow"
        : changeSurfaceFileCount <= CHANGE_SURFACE_MODERATE_AT
          ? "moderate"
          : "broad";

  // Built on first read (see `lazyFacts`): the classifications above are
  // cheap, and these seven sentences are not.
  const facts = (): Layer1Fact[] => {
    const out: Layer1Fact[] = [];
    out.push(
      known && linesOfCode !== null
        ? fact({
            key: "repository.scale",
            label: "Size of the codebase agents work in",
            unit: "",
            category: scale,
            provenance: "repository_metadata",
            source: `repository signals (${signals!.provenance})`,
            basis: `${linesOfCode.toLocaleString("en-US")} lines of source${sourceFileCount !== null ? ` across ${sourceFileCount.toLocaleString("en-US")} files` : ""}, excluding generated and vendored content, which reads as a ${scale.replace("_", " ")} codebase.`,
            ...(asOf ? { asOf } : {}),
          })
        : fact({
            key: "repository.scale",
            label: "Size of the codebase agents work in",
            unit: "",
            category: "unknown",
            provenance: "unavailable",
            source: "",
            basis: "",
            unavailableReason:
              "No repository is connected and no codebase size was declared. The largest single term in this forecast — how much code an agent re-reads each loop — therefore comes from a flat benchmark that no project attribute varies, and a five-thousand-line service and a five-million-line monorepo get the same value.",
          }),
    );

    out.push(
      contextPerLoop
        ? fact({
            key: "repository.contextPerLoop",
            label: "Codebase context re-read per loop",
            unit: "tokens",
            range: contextPerLoop.perLoopCachedRead,
            provenance: "repository_metadata",
            source: `repository signals (${signals!.provenance}), mapped by an engine benchmark`,
            basis: contextPerLoop.basis,
            ...(asOf ? { asOf } : {}),
          })
        : fact({
            key: "repository.contextPerLoop",
            label: "Codebase context re-read per loop",
            unit: "tokens",
            range: pointRange(0),
            provenance: "unavailable",
            source: "",
            basis: "",
            unavailableReason:
              "No repository is known, so this stage sizes nothing and the token-burn stage keeps the engine's flat benchmark, labeled as one. Connecting a repository, or declaring its size, is the single highest-value input this forecast is missing.",
          }),
    );

    out.push(
      languageMix.length > 0
        ? fact({
            key: "repository.languageMix",
            label: "Languages and frameworks in the codebase",
            unit: "share of lines in the largest language",
            range: pointRange(Math.round(languageMix[0].share * 1000) / 1000),
            provenance: "repository_metadata",
            source: `repository signals (${signals!.provenance})`,
            basis: `${languageMix
              .slice(0, 3)
              .map((entry) => `${entry.language} ${Math.round(entry.share * 100)}%`)
              .join(", ")}${languageMix.length > 3 ? `, and ${languageMix.length - 3} more` : ""}. Reported: nothing in the forecast varies with language today, so a polyglot repository and a single-language one of the same size produce the same estimate.`,
            ...(asOf ? { asOf } : {}),
          })
        : fact({
            key: "repository.languageMix",
            label: "Languages and frameworks in the codebase",
            unit: "",
            category: "unknown",
            provenance: "unavailable",
            source: "",
            basis: "",
            unavailableReason:
              "No per-language line counts were supplied, so the language and framework mix is not known. Nothing in the forecast reads it today.",
          }),
    );

    out.push(
      known
        ? fact({
            key: "repository.structure",
            label: "How the repository is split up",
            unit: "",
            category: monorepoComplexity,
            provenance: "repository_metadata",
            source: `repository signals (${signals!.provenance})`,
            basis: `${packageCount !== null ? `${packageCount} workspace package${packageCount === 1 ? "" : "s"}` : "an undeclared package count"}${deployableServiceCount !== null ? ` and ${deployableServiceCount} independently deployable service${deployableServiceCount === 1 ? "" : "s"}` : ""}${dependencyDepth !== null ? `, with a longest internal package chain of ${dependencyDepth}` : ""}. Cross-package navigation is already inside the per-loop context above, applied as a saturating premium on the package count; the service count and the chain depth are reported and not applied.`,
            ...(asOf ? { asOf } : {}),
          })
        : fact({
            key: "repository.structure",
            label: "How the repository is split up",
            unit: "",
            category: "unknown",
            provenance: "unavailable",
            source: "",
            basis: "",
            unavailableReason:
              "No repository is connected, so the package count, the service count and the monorepo structure are unknown.",
          }),
    );

    out.push(
      testDensity !== null || testCoverage !== null
        ? fact({
            key: "repository.testIntensity",
            label: "How heavily tested the codebase is",
            unit: "test files per source file",
            range: pointRange(Math.round((testDensity ?? 0) * 1000) / 1000),
            provenance: "repository_metadata",
            source: `repository signals (${signals!.provenance})`,
            basis: `${testDensity !== null ? `${testFileCount?.toLocaleString("en-US")} test files against ${sourceFileCount?.toLocaleString("en-US")} source files (${Math.round(testDensity * 100)}%)` : "no test-file ratio available"}${testCoverage !== null ? `, statement coverage ${Math.round(testCoverage * 100)}%` : ""}. ${testDensity !== null && testDensity >= TEST_DENSE_AT ? "A test-dense codebase gives an agent more to run and more output to read back" : "A sparsely tested codebase gives an agent less to verify against"}, but nothing in this forecast varies with it: test output is inside the tool-traffic benchmark, which is a flat per-loop figure.`,
            ...(asOf ? { asOf } : {}),
          })
        : fact({
            key: "repository.testIntensity",
            label: "How heavily tested the codebase is",
            unit: "",
            category: "unknown",
            provenance: "unavailable",
            source: "",
            basis: "",
            unavailableReason:
              "No test-file count or coverage report was supplied. Test output is billed inside the flat tool-traffic benchmark either way, so this reading would not move the estimate today even if it existed.",
          }),
    );

    out.push(
      dependencyCount !== null
        ? fact({
            key: "repository.dependencyCount",
            label: "Third-party dependencies",
            unit: "declared dependencies",
            range: pointRange(dependencyCount),
            provenance: "repository_metadata",
            source: `repository signals (${signals!.provenance})`,
            basis: `${dependencyCount.toLocaleString("en-US")} declared third-party dependencies across all manifests. Reported: a heavy dependency tree costs an agent more reading before an edit, and no term in this forecast varies with it.`,
            ...(asOf ? { asOf } : {}),
          })
        : fact({
            key: "repository.dependencyCount",
            label: "Third-party dependencies",
            unit: "",
            category: "unknown",
            provenance: "unavailable",
            source: "",
            basis: "",
            unavailableReason:
              "No dependency count was supplied by the repository signals.",
          }),
    );

    out.push(
      changeSurfaceFileCount !== null
        ? fact({
            key: "repository.changeSurface",
            label: "How much of the codebase this work touches",
            unit: "files",
            range: pointRange(changeSurfaceFileCount),
            provenance: "repository_metadata",
            source: `repository signals (${signals!.provenance})`,
            basis: `The planned work is expected to touch ${changeSurfaceFileCount.toLocaleString("en-US")} files, a ${changeSurface} surface. This is the only repository signal that is about THIS project rather than about the codebase, and the only one that could bound total consumption rather than per-loop context — it is reported and not yet applied.`,
            ...(asOf ? { asOf } : {}),
          })
        : fact({
            key: "repository.changeSurface",
            label: "How much of the codebase this work touches",
            unit: "",
            category: "unknown",
            provenance: "unavailable",
            source: "",
            basis: "",
            unavailableReason:
              "Nothing in this engine links backlog items to the files they will touch, so the expected change surface is unknown on every project today. It is the one repository signal that could bound TOTAL consumption rather than per-loop context, which is what makes its absence worth stating.",
          }),
    );
    return out;
  };

  return lazyFacts<Omit<RepositoryClassification, "facts">>({
    stage: "repository_classification",
    order: 2,
    title:
      "What kind of codebase this lands in: size, structure, languages, tests, dependencies, change surface.",
    known,
    scale,
    linesOfCode,
    sourceFileCount,
    languageMix,
    packageCount,
    deployableServiceCount,
    monorepoComplexity,
    dependencyCount,
    dependencyDepth,
    testDensity,
    testCoverage,
    changeSurfaceFileCount,
    changeSurface,
    contextPerLoop,
  }, facts);
}

function finite(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readLanguageMix(
  signals: RepositorySignals | undefined,
): Array<{ language: string; share: number }> {
  const byLanguage = signals?.linesOfCodeByLanguage;
  if (!byLanguage) return [];
  const entries = Object.entries(byLanguage).filter(
    ([, lines]) => Number.isFinite(lines) && lines > 0,
  );
  const total = entries.reduce((sum, [, lines]) => sum + lines, 0);
  if (total <= 0) return [];
  return entries
    .map(([language, lines]) => ({ language, share: lines / total }))
    .sort((a, b) => b.share - a.share || a.language.localeCompare(b.language));
}

function readMonorepoComplexity(
  signals: RepositorySignals | undefined,
  packageCount: number | null,
  known: boolean,
): MonorepoComplexity {
  if (!known) return "unknown";
  if (packageCount === null) {
    return signals?.monorepo === true ? "monorepo" : "unknown";
  }
  if (packageCount <= 1) return "single_package";
  // The same saturation point `repo-signals.ts` uses for the navigation
  // premium, so the two readings cannot describe different repositories.
  return packageCount >= 20 ? "monorepo" : "few_packages";
}
