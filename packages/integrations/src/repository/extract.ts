/**
 * Local repository metadata extraction.
 *
 * WHAT THIS IS FOR
 *
 * The AI-cost forecast's largest single term is how much codebase context an
 * agent re-reads each loop — around 60% of the tokens on a reference project.
 * Until now that was the constant 50,000 for every project, so a 5,000-line
 * service and a 5,000,000-line monorepo produced identical forecasts. This
 * walks a checkout and produces the aggregate counts `@cba/core`'s
 * `repositoryContextPerLoop` needs to size it.
 *
 * THE POLICY GUARANTEE, AND HOW IT IS ENFORCED
 *
 * Everything returned is a COUNT. There is no field on `RepositorySignals` for
 * a file path, an identifier, a dependency name, or a line of source, so a
 * conforming extractor cannot leak one even by accident — the type is the
 * enforcement, not a code review. Nothing here opens a network connection, and
 * no source content is transmitted anywhere: a company whose policy forbids
 * code leaving its network can run this inside that network and hand over the
 * numbers.
 *
 * Counts EXCLUDE generated and vendored content. That is not a detail: a
 * JavaScript project's `node_modules` is routinely a hundred times its own
 * source, so counting it would classify every small service as a very large
 * codebase and inflate its forecast accordingly. The exclusion list is data,
 * stated below, and asserted by tests.
 *
 * WHAT REMAINS UNIMPLEMENTED, STATED PLAINLY
 *
 * There is NO live GitHub, GitLab or Bitbucket integration, and this pass does
 * not add one. What exists is: the contract (`RepositorySignals`), the
 * extractor interface (`RepositoryMetadataExtractor`), this local filesystem
 * implementation, a deterministic fixture provider, and the path by which
 * Layer 1 consumes the result. A hosted-provider extractor would implement the
 * same interface against a tree API; nothing else would change.
 *
 * Also not implemented here: `changedLinesLast90Days` and
 * `changeSurfaceFileCount`, which need commit history and a backlog-to-code
 * link respectively. They are declared on the contract and left undefined, so
 * they read as "not known" rather than as zero.
 */
import { readFile, readdir, stat } from "node:fs/promises";
import { extname, join } from "node:path";

import type {
  RepositoryMetadataExtractor,
  RepositorySignals,
} from "@cba/core";

/**
 * Directories never counted: dependency trees, build output, caches, and VCS
 * internals. Matched on exact directory name at any depth.
 */
const EXCLUDED_DIRECTORIES = new Set([
  ".git",
  ".hg",
  ".svn",
  "node_modules",
  "vendor",
  "bower_components",
  "dist",
  "build",
  "out",
  "target",
  "bin",
  "obj",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".turbo",
  ".cache",
  ".venv",
  "venv",
  "__pycache__",
  ".pytest_cache",
  ".gradle",
  ".idea",
  ".vscode",
  "coverage",
  "generated",
  "__generated__",
]);

/** File name patterns never counted as source, whatever their extension. */
const EXCLUDED_FILE_PATTERNS: RegExp[] = [
  /\.min\.(js|css)$/i,
  /\.bundle\.js$/i,
  /-lock\.(json|yaml)$/i,
  /^package-lock\.json$/i,
  /^pnpm-lock\.yaml$/i,
  /^yarn\.lock$/i,
  /^Cargo\.lock$/i,
  /^poetry\.lock$/i,
  /^composer\.lock$/i,
  /\.generated\.[a-z]+$/i,
  /\.pb\.(go|ts|js|py)$/i,
  /_pb2\.py$/i,
  /\.d\.ts$/i,
];

/** Extension to language. Anything absent is not counted as source. */
const LANGUAGE_BY_EXTENSION: Record<string, string> = {
  ".ts": "typescript",
  ".tsx": "typescript",
  ".js": "javascript",
  ".jsx": "javascript",
  ".mjs": "javascript",
  ".cjs": "javascript",
  ".py": "python",
  ".rb": "ruby",
  ".go": "go",
  ".rs": "rust",
  ".java": "java",
  ".kt": "kotlin",
  ".swift": "swift",
  ".m": "objective-c",
  ".cs": "c#",
  ".c": "c",
  ".h": "c",
  ".cc": "c++",
  ".cpp": "c++",
  ".hpp": "c++",
  ".php": "php",
  ".scala": "scala",
  ".ex": "elixir",
  ".exs": "elixir",
  ".erl": "erlang",
  ".clj": "clojure",
  ".hs": "haskell",
  ".sql": "sql",
  ".sh": "shell",
  ".vue": "vue",
  ".svelte": "svelte",
};

/** File names that identify a build system. */
const BUILD_SYSTEM_MARKERS: Array<{ file: string; system: string }> = [
  { file: "pnpm-workspace.yaml", system: "pnpm" },
  { file: "package.json", system: "npm" },
  { file: "Cargo.toml", system: "cargo" },
  { file: "go.mod", system: "go" },
  { file: "pom.xml", system: "maven" },
  { file: "build.gradle", system: "gradle" },
  { file: "build.gradle.kts", system: "gradle" },
  { file: "BUILD.bazel", system: "bazel" },
  { file: "WORKSPACE", system: "bazel" },
  { file: "Makefile", system: "make" },
  { file: "pyproject.toml", system: "python" },
  { file: "requirements.txt", system: "python" },
  { file: "Gemfile", system: "bundler" },
  { file: "composer.json", system: "composer" },
];

/** Test files, by the naming conventions this extractor recognises. */
const TEST_FILE_PATTERNS: RegExp[] = [
  /\.(test|spec)\.[a-z]+$/i,
  /^test_.*\.py$/i,
  /.*_test\.(go|py|rb)$/i,
  /Test[A-Z][A-Za-z]*\.java$/,
];

/** Directories whose names mean "a test lives here". */
const TEST_DIRECTORIES = new Set(["test", "tests", "__tests__", "spec", "e2e"]);

/**
 * Files larger than this are counted as files but their lines are estimated
 * from byte length rather than read. A single 40 MB checked-in fixture should
 * not make extraction slow, and its exact line count changes nothing about the
 * size class it lands in.
 */
const MAX_BYTES_TO_READ = 2_000_000;
/** Average bytes per source line, for the estimate above. */
const BYTES_PER_LINE = 40;

/** Depth limit, so a symlink cycle cannot walk forever. */
const MAX_DEPTH = 24;

export interface LocalExtractOptions {
  /** Absolute path to the checkout root. */
  rootPath: string;
  /** ISO date recorded with the signals. Passed in so the result is pure. */
  capturedAt: string;
}

/**
 * Walk a checkout and return aggregate metadata. Deterministic: the same tree
 * produces the same numbers, and directory entries are sorted before
 * traversal so nothing depends on filesystem ordering.
 */
export async function extractRepositorySignals(
  options: LocalExtractOptions,
): Promise<RepositorySignals> {
  const linesByLanguage: Record<string, number> = {};
  const notes: string[] = [];
  let sourceFileCount = 0;
  let testFileCount = 0;
  let totalLinesOfCode = 0;
  let estimatedFiles = 0;
  const buildSystems = new Set<string>();
  const manifestPaths: string[] = [];
  let truncated = false;

  async function walk(dir: string, depth: number, inTestDir: boolean): Promise<void> {
    if (depth > MAX_DEPTH) {
      truncated = true;
      return;
    }
    let entries: string[];
    try {
      entries = (await readdir(dir)).sort();
    } catch {
      // An unreadable directory is reported, never guessed at.
      notes.push(`A directory could not be read and was skipped.`);
      return;
    }

    for (const entry of entries) {
      const full = join(dir, entry);
      let info;
      try {
        info = await stat(full);
      } catch {
        continue;
      }

      if (info.isDirectory()) {
        if (EXCLUDED_DIRECTORIES.has(entry)) continue;
        await walk(full, depth + 1, inTestDir || TEST_DIRECTORIES.has(entry.toLowerCase()));
        continue;
      }
      if (!info.isFile()) continue;

      const marker = BUILD_SYSTEM_MARKERS.find((m) => m.file === entry);
      if (marker) {
        buildSystems.add(marker.system);
        if (entry === "package.json" || entry === "Cargo.toml" || entry === "pyproject.toml") {
          manifestPaths.push(full);
        }
      }

      if (EXCLUDED_FILE_PATTERNS.some((pattern) => pattern.test(entry))) continue;
      const language = LANGUAGE_BY_EXTENSION[extname(entry).toLowerCase()];
      if (!language) continue;

      sourceFileCount += 1;
      if (inTestDir || TEST_FILE_PATTERNS.some((pattern) => pattern.test(entry))) {
        testFileCount += 1;
      }

      let lines: number;
      if (info.size > MAX_BYTES_TO_READ) {
        lines = Math.round(info.size / BYTES_PER_LINE);
        estimatedFiles += 1;
      } else {
        try {
          const content = await readFile(full, "utf8");
          lines = countLines(content);
        } catch {
          lines = Math.round(info.size / BYTES_PER_LINE);
          estimatedFiles += 1;
        }
      }
      totalLinesOfCode += lines;
      linesByLanguage[language] = (linesByLanguage[language] ?? 0) + lines;
    }
  }

  await walk(options.rootPath, 0, false);

  const { packageCount, dependencyCount } = await readManifests(manifestPaths);
  if (estimatedFiles > 0) {
    notes.push(
      `${estimatedFiles} very large file(s) had their line counts estimated from size rather than read.`,
    );
  }
  if (truncated) {
    notes.push(`The tree was deeper than ${MAX_DEPTH} levels; deeper directories were not counted.`);
  }
  notes.push(
    "Counts exclude dependency trees, build output, caches, lockfiles, minified bundles and generated code.",
  );
  // Stated rather than left to be inferred from an absent field.
  notes.push(
    "Change history and the change surface of the planned work were not read; this is a snapshot of size, not of activity.",
  );

  return {
    provenance: "connected_repository",
    capturedAt: options.capturedAt,
    sourceFileCount,
    totalLinesOfCode,
    linesOfCodeByLanguage: linesByLanguage,
    packageCount,
    monorepo: packageCount > 1,
    dependencyCount,
    testFileCount,
    buildSystems: [...buildSystems].sort(),
    notes,
  };
}

/** Newline count, treating a file with no trailing newline as one more line. */
function countLines(content: string): number {
  if (content.length === 0) return 0;
  let lines = 0;
  for (let i = 0; i < content.length; i += 1) {
    if (content.charCodeAt(i) === 10) lines += 1;
  }
  return content.charCodeAt(content.length - 1) === 10 ? lines : lines + 1;
}

/**
 * Package and dependency counts from the manifests found during the walk.
 * Dependency NAMES are counted and immediately discarded — only the count
 * survives, because a dependency list can identify a company's stack and no
 * field exists to carry it.
 */
async function readManifests(
  paths: string[],
): Promise<{ packageCount: number; dependencyCount: number }> {
  const dependencies = new Set<string>();
  let packageCount = 0;

  for (const path of paths) {
    try {
      const raw = await readFile(path, "utf8");
      if (path.endsWith(".json")) {
        const parsed = JSON.parse(raw) as {
          dependencies?: Record<string, string>;
          devDependencies?: Record<string, string>;
        };
        packageCount += 1;
        for (const name of Object.keys(parsed.dependencies ?? {})) dependencies.add(name);
        for (const name of Object.keys(parsed.devDependencies ?? {})) dependencies.add(name);
      } else {
        packageCount += 1;
      }
    } catch {
      // A malformed manifest is skipped; a partial count is better than none
      // and far better than a fabricated one.
    }
  }
  return { packageCount: Math.max(1, packageCount), dependencyCount: dependencies.size };
}

/** The extractor interface, implemented against the local filesystem. */
export const localRepositoryExtractor: RepositoryMetadataExtractor = {
  id: "local-filesystem",
  extract: (request) => extractRepositorySignals(request),
};

/**
 * A deterministic extractor for tests and demos. Returns exactly what it was
 * built with, stamped `fixture`, so nothing downstream can mistake it for a
 * real repository — `provenance` is checked, not the numbers.
 */
export function fixtureRepositoryExtractor(
  signals: Omit<RepositorySignals, "provenance">,
): RepositoryMetadataExtractor {
  return {
    id: "fixture",
    extract: async (request) => ({
      ...signals,
      provenance: "fixture",
      capturedAt: signals.capturedAt ?? request.capturedAt,
    }),
  };
}
