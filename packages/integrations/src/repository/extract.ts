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
 * Still not implemented here: `changedLinesLast90Days`, which needs commit
 * history. It is declared on the contract and left undefined, so it reads as
 * "not known" rather than as zero.
 *
 * WHAT THE BENCHMARK HARNESS ADDED (2026-08-04)
 *
 * Three signals the contract already declared and this extractor did not
 * produce. Each is computed from the tree, each is a COUNT, and each stays
 * UNDEFINED when the tree cannot answer — never zero, because "no marker
 * found" and "measured zero" are different claims and only one of them is
 * true here.
 *
 *  - `changeSurfaceFileCount` — how many files a GIVEN TASK is expected to
 *    touch, from glob patterns the caller supplies. Only computed when a
 *    caller asks; absent otherwise, exactly as before. This is the only
 *    signal in the whole set that is about the planned work rather than
 *    about the repository, and the only one that could bound a project's
 *    TOTAL consumption rather than its per-loop context.
 *  - `deployableServiceCount` — distinct directories carrying a deployment
 *    marker. The `multi_service_feature` benchmark task type is defined by
 *    this number being greater than one, so a harness that could not read it
 *    could not tell a multi-service repository from a single-service one.
 *  - `dependencyDepth` — longest internal package-to-package chain, for
 *    package.json workspaces. Package NAMES are read to build the graph and
 *    discarded immediately; only the depth survives, on the same discipline
 *    as `dependencyCount`.
 *
 * The glob patterns are an INPUT. Nothing derived from them appears in the
 * output except a count, so the policy guarantee is unchanged: a caller who
 * asks "how many files match src/api/**" learns a number, and the result
 * still carries no path.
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

/**
 * Build output whose directory name is a PREFIX plus a suffix, not an exact
 * name. This project alone carries .next-build, .next-verify, .next-eval,
 * .next-e2e-fixture, .next-e2e-error, .next-measure and .next-fold, because
 * each harness needs its own distDir so it cannot race a running dev server.
 *
 * Found by scanning this repository two ways: a working-tree scan counted
 * those bundles as source, so the measured size varied with which build
 * harnesses happened to have run that week. Exact-name matching cannot cover
 * a family that grows, which is the same lesson the .gitignore learned.
 */
const EXCLUDED_DIRECTORY_PREFIXES = [".next-"];

function isExcludedDirectory(name: string): boolean {
  return (
    EXCLUDED_DIRECTORIES.has(name) ||
    EXCLUDED_DIRECTORY_PREFIXES.some((prefix) => name.startsWith(prefix))
  );
}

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

/**
 * File names that mark a directory as an independently deployable service.
 *
 * Deliberately a short list of unambiguous markers. A generic `app.yaml` or a
 * bare `Makefile` would classify half a monorepo as a service, and a count
 * that is wrong in the direction of "more services" makes every repository
 * look multi-service — which is precisely the distinction the benchmark's
 * `multi_service_feature` task type depends on.
 *
 * A `docker-compose.yml` is NOT here: it describes several services from one
 * file, so counting it as one directory would understate, and parsing it to
 * count them would mean reading its contents for names.
 */
const DEPLOYABLE_SERVICE_MARKERS = new Set([
  "Dockerfile",
  "Containerfile",
  "Procfile",
  "serverless.yml",
  "serverless.yaml",
  "fly.toml",
  "Chart.yaml",
]);

/**
 * The change surface of the planned work, as glob patterns.
 *
 * Matched against POSIX-style paths relative to the checkout root:
 *   `src/api/**`        everything under src/api
 *   `**\/*.sql`         any .sql file at any depth  (no backslash in real use)
 *   `packages/*\/src/**` one level of package, then everything under its src
 * A pattern ending in `/` is treated as that directory and everything under
 * it. `*` does not cross a directory boundary; `**` does.
 *
 * The counted set uses the SAME exclusion policy as the rest of the extractor
 * (no dependency trees, build output, lockfiles, minified bundles or
 * generated code) but a WIDER extension policy: a database migration touches
 * `.sql`, a CI change touches `.yaml`, and a change surface that silently
 * dropped everything the language table does not know would under-count the
 * one signal capable of bounding total consumption.
 */
export interface ChangeSurfaceQuery {
  includeGlobs: string[];
  excludeGlobs?: string[];
}

export interface LocalExtractOptions {
  /** Absolute path to the checkout root. */
  rootPath: string;
  /** ISO date recorded with the signals. Passed in so the result is pure. */
  capturedAt: string;
  /**
   * The planned work's expected change surface. Absent means no caller asked,
   * and `changeSurfaceFileCount` stays undefined — which is what every
   * existing caller gets, unchanged.
   */
  changeSurface?: ChangeSurfaceQuery;
}

/**
 * Compile one glob to an anchored RegExp. Pure, and no dependency: the three
 * constructs the change surface needs (`*`, `**`, `?`) are the whole grammar,
 * and pulling a glob library in for them would add a supply-chain surface to
 * a module whose selling point is that it can run inside a customer network.
 */
export function globToRegExp(glob: string): RegExp {
  const normalised = glob.endsWith("/") ? `${glob}**` : glob;
  let out = "";
  for (let i = 0; i < normalised.length; i += 1) {
    const char = normalised[i];
    if (char === "*") {
      if (normalised[i + 1] === "*") {
        if (normalised[i + 2] === "/") {
          // `**/` matches any number of leading directories, including none.
          out += "(?:.*/)?";
          i += 2;
        } else {
          out += ".*";
          i += 1;
        }
      } else {
        out += "[^/]*";
      }
    } else if (char === "?") {
      out += "[^/]";
    } else if (".+^${}()|[]\\".includes(char)) {
      out += `\\${char}`;
    } else {
      out += char;
    }
  }
  return new RegExp(`^${out}$`);
}

function compileChangeSurface(
  query: ChangeSurfaceQuery | undefined,
): { include: RegExp[]; exclude: RegExp[] } | null {
  if (!query || query.includeGlobs.length === 0) return null;
  return {
    include: query.includeGlobs.map(globToRegExp),
    exclude: (query.excludeGlobs ?? []).map(globToRegExp),
  };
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
  const serviceDirectories = new Set<string>();
  let changeSurfaceFiles = 0;
  let truncated = false;

  const surface = compileChangeSurface(options.changeSurface);

  async function walk(
    dir: string,
    relativeDir: string,
    depth: number,
    inTestDir: boolean,
  ): Promise<void> {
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
      const relative = relativeDir ? `${relativeDir}/${entry}` : entry;
      let info;
      try {
        info = await stat(full);
      } catch {
        continue;
      }

      if (info.isDirectory()) {
        if (isExcludedDirectory(entry)) continue;
        await walk(
          full,
          relative,
          depth + 1,
          inTestDir || TEST_DIRECTORIES.has(entry.toLowerCase()),
        );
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
      if (DEPLOYABLE_SERVICE_MARKERS.has(entry)) {
        // The DIRECTORY is the service, not the marker file: a service with
        // both a Dockerfile and a Chart.yaml is one service.
        serviceDirectories.add(relativeDir);
      }

      if (EXCLUDED_FILE_PATTERNS.some((pattern) => pattern.test(entry))) continue;

      // The change surface is counted BEFORE the language filter: see the
      // ChangeSurfaceQuery doc for why it takes a wider extension policy than
      // the source counts do.
      if (
        surface &&
        surface.include.some((re) => re.test(relative)) &&
        !surface.exclude.some((re) => re.test(relative))
      ) {
        changeSurfaceFiles += 1;
      }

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

  await walk(options.rootPath, "", 0, false);

  const { packageCount, dependencyCount, dependencyDepth } = await readManifests(manifestPaths);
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
  if (surface) {
    notes.push(
      "The change-surface count applies the same exclusions but a wider extension policy than the source counts, so a migration's .sql and a pipeline's .yaml are inside it.",
    );
  } else {
    notes.push("The change surface of the planned work was not requested and was not counted.");
  }
  if (serviceDirectories.size === 0) {
    notes.push(
      "No deployment marker (Dockerfile, Procfile, serverless, Chart.yaml, fly.toml) was found; the deployable-service count is not known rather than zero.",
    );
  }
  if (dependencyDepth === undefined) {
    notes.push(
      "No package manifest declared a name, so the internal package dependency depth could not be determined.",
    );
  }
  // Stated rather than left to be inferred from an absent field.
  notes.push(
    "Change history was not read; this is a snapshot of size, not of activity.",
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
    dependencyDepth,
    // Absent, not zero: a repository with no deployment marker has not been
    // shown to have no services.
    deployableServiceCount: serviceDirectories.size > 0 ? serviceDirectories.size : undefined,
    testFileCount,
    buildSystems: [...buildSystems].sort(),
    changeSurfaceFileCount: surface ? changeSurfaceFiles : undefined,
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
 * Package and dependency counts from the manifests found during the walk,
 * plus the longest internal package-to-package chain.
 *
 * Dependency NAMES are read and immediately discarded — only counts and a
 * depth survive, because a dependency list can identify a company's stack and
 * no field exists to carry it. The internal graph is built from names for
 * exactly as long as it takes to measure it, and then dropped with the rest.
 */
async function readManifests(paths: string[]): Promise<{
  packageCount: number;
  dependencyCount: number;
  dependencyDepth: number | undefined;
}> {
  const dependencies = new Set<string>();
  /** name -> declared dependency names, for manifests that declare a name. */
  const named = new Map<string, string[]>();
  let packageCount = 0;

  for (const path of paths) {
    try {
      const raw = await readFile(path, "utf8");
      if (path.endsWith(".json")) {
        const parsed = JSON.parse(raw) as {
          name?: string;
          dependencies?: Record<string, string>;
          devDependencies?: Record<string, string>;
        };
        packageCount += 1;
        const declared = [
          ...Object.keys(parsed.dependencies ?? {}),
          ...Object.keys(parsed.devDependencies ?? {}),
        ];
        for (const name of declared) dependencies.add(name);
        if (typeof parsed.name === "string" && parsed.name.length > 0) {
          named.set(parsed.name, declared);
        }
      } else {
        packageCount += 1;
      }
    } catch {
      // A malformed manifest is skipped; a partial count is better than none
      // and far better than a fabricated one.
    }
  }

  return {
    packageCount: Math.max(1, packageCount),
    dependencyCount: dependencies.size,
    dependencyDepth: longestInternalChain(named),
  };
}

/**
 * Longest chain of internal packages, counted in PACKAGES (a lone package is
 * depth 1, `a -> b` is depth 2).
 *
 * Returns undefined when no manifest declared a name: the depth is then not
 * unknown-because-zero, it is unknown-because-unreadable, and a repository
 * with no npm workspace has no answer here at all. Cycles are survivable — a
 * package on the current path is not re-entered, so a cyclic graph yields the
 * longest ACYCLIC chain rather than looping forever.
 */
function longestInternalChain(graph: Map<string, string[]>): number | undefined {
  if (graph.size === 0) return undefined;
  const internal = new Set(graph.keys());

  const walkFrom = (name: string, onPath: Set<string>): number => {
    let best = 1;
    for (const dependency of graph.get(name) ?? []) {
      if (!internal.has(dependency) || onPath.has(dependency)) continue;
      onPath.add(dependency);
      best = Math.max(best, 1 + walkFrom(dependency, onPath));
      onPath.delete(dependency);
    }
    return best;
  };

  let depth = 1;
  for (const name of graph.keys()) {
    depth = Math.max(depth, walkFrom(name, new Set([name])));
  }
  return depth;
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
