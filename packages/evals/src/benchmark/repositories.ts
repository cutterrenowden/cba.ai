/**
 * THE BENCHMARK REPOSITORY CATALOG.
 *
 * ===========================================================================
 * THESE ARE SLOTS, NOT MEASUREMENTS.
 * ===========================================================================
 *
 * Each entry names a public open-source repository and the size class the
 * slot is FOR. Two fields say so in the data rather than in a comment:
 *
 *   `sizeClassProvenance: "intended"` — nobody has scanned it. The class is
 *     the slot's purpose, not a reading. It becomes "scanned" only when
 *     `@cba/integrations`'s extractor has actually walked the checkout.
 *   `commitSha: null` — nobody has pinned it. The manifest builder REFUSES
 *     to produce a runnable manifest from an unpinned slot, so an unpinned
 *     catalog cannot quietly become a run.
 *
 * No line count, file count or dependency count appears anywhere below,
 * because none has been measured. Inventing a plausible 40,000 LOC for a
 * repository nobody scanned would put a fabricated number into the largest
 * single term of the forecast — the exact failure this whole workstream
 * exists to stop.
 *
 * ===========================================================================
 * WHY THESE REPOSITORIES
 * ===========================================================================
 *
 * The forecast's biggest unvalidated term is how much codebase context an
 * agent re-reads per loop, and it is supposed to scale with repository size.
 * A corpus that only covers one size cannot test that. Three classes, three
 * repositories each, spread across ecosystems so a result is not a property
 * of one language's file layout.
 *
 * Anyone may add or replace a slot: the harness asserts COVERAGE (every size
 * class populated, every task type hosted), never a specific repository.
 */
import type {
  BenchmarkRepositoryClass,
  BenchmarkRepositoryRef,
  BenchmarkTaskType,
} from "@cba/contracts";

export interface BenchmarkRepositorySlot {
  ref: BenchmarkRepositoryRef;
  /** What this slot is for, and why its class is claimed but not measured. */
  intent: string;
  /** Task types this repository can plausibly host. */
  supportsTaskTypes: BenchmarkTaskType[];
}

/**
 * A slot, with the two honesty fields pre-set. A caller pins a commit by
 * calling `pinRepository(slot, sha)` — there is no way to author a slot that
 * arrives pre-pinned to a sha nobody verified.
 */
function slot(
  ref: Omit<BenchmarkRepositoryRef, "commitSha" | "sizeClassProvenance">,
  intent: string,
  supportsTaskTypes: BenchmarkTaskType[],
): BenchmarkRepositorySlot {
  return {
    ref: { ...ref, commitSha: null, sizeClassProvenance: "intended" },
    intent,
    supportsTaskTypes,
  };
}

export const BENCHMARK_REPOSITORIES: BenchmarkRepositorySlot[] = [
  // ---- small ------------------------------------------------------------
  slot(
    {
      id: "express",
      name: "expressjs/express",
      url: "https://github.com/expressjs/express",
      sizeClass: "small",
      license: "MIT",
      primaryLanguage: "javascript",
    },
    "Small single-package JavaScript library with a large test suite. The floor case: if per-loop context does not shrink here relative to a monorepo, the repository signal is not doing anything.",
    ["bug_fix", "backend_feature", "test_expansion", "refactor"],
  ),
  slot(
    {
      id: "flask",
      name: "pallets/flask",
      url: "https://github.com/pallets/flask",
      sizeClass: "small",
      license: "BSD-3-Clause",
      primaryLanguage: "python",
    },
    "Small Python framework. Second ecosystem at the same size class, so a small-repository result is not a property of npm's file layout.",
    ["bug_fix", "backend_feature", "api_integration", "test_expansion"],
  ),
  slot(
    {
      id: "gorilla-mux",
      name: "gorilla/mux",
      url: "https://github.com/gorilla/mux",
      sizeClass: "small",
      license: "BSD-3-Clause",
      primaryLanguage: "go",
    },
    "Very small Go router. Deliberately the smallest slot in the corpus: a forecast that does not come down here has a floor it should not have.",
    ["bug_fix", "refactor", "test_expansion"],
  ),

  // ---- medium -----------------------------------------------------------
  slot(
    {
      id: "prettier",
      name: "prettier/prettier",
      url: "https://github.com/prettier/prettier",
      sizeClass: "medium",
      license: "MIT",
      primaryLanguage: "javascript",
    },
    "Medium JavaScript monorepo with heavy test fixtures. Exercises the exclusion policy as much as the size class: counted naively its fixtures dwarf its source.",
    ["bug_fix", "backend_feature", "refactor", "test_expansion"],
  ),
  slot(
    {
      id: "fastapi",
      name: "fastapi/fastapi",
      url: "https://github.com/fastapi/fastapi",
      sizeClass: "medium",
      license: "MIT",
      primaryLanguage: "python",
    },
    "Medium Python framework with an extensive docs tree. A task here touches source and documentation, which is the common real shape and the one a source-only change surface under-counts.",
    ["backend_feature", "api_integration", "test_expansion", "refactor"],
  ),
  slot(
    {
      id: "supabase",
      name: "supabase/supabase",
      url: "https://github.com/supabase/supabase",
      sizeClass: "medium",
      license: "Apache-2.0",
      primaryLanguage: "typescript",
    },
    "Medium multi-package repository with UI, backend and database migrations in one tree. The only medium slot that can host every task type, including the multi-service one.",
    [
      "ui_feature",
      "backend_feature",
      "api_integration",
      "database_migration",
      "multi_service_feature",
      "refactor",
    ],
  ),

  // ---- large ------------------------------------------------------------
  slot(
    {
      id: "kubernetes",
      name: "kubernetes/kubernetes",
      url: "https://github.com/kubernetes/kubernetes",
      sizeClass: "large",
      license: "Apache-2.0",
      primaryLanguage: "go",
    },
    "Large Go monorepo with many independently deployable components. The ceiling case for per-loop context, and the clearest test of whether an agent's read volume is bounded by the task or by the repository.",
    ["bug_fix", "backend_feature", "multi_service_feature", "refactor"],
  ),
  slot(
    {
      id: "elasticsearch",
      name: "elastic/elasticsearch",
      url: "https://github.com/elastic/elasticsearch",
      sizeClass: "large",
      license: "Elastic-2.0",
      primaryLanguage: "java",
    },
    "Large JVM codebase with a deep internal module graph. Exercises dependencyDepth, which no other slot makes interesting.",
    ["bug_fix", "backend_feature", "refactor", "test_expansion"],
  ),
  slot(
    {
      id: "gitlab",
      name: "gitlabhq/gitlabhq",
      url: "https://github.com/gitlabhq/gitlabhq",
      sizeClass: "large",
      license: "MIT",
      primaryLanguage: "ruby",
    },
    "Large Rails application with real database migrations and a large UI surface. The only large slot that can host the migration and UI task types.",
    [
      "ui_feature",
      "backend_feature",
      "database_migration",
      "api_integration",
      "multi_service_feature",
    ],
  ),
];

export const BENCHMARK_REPOSITORY_CLASSES: BenchmarkRepositoryClass[] = [
  "small",
  "medium",
  "large",
];

export function repositorySlot(id: string): BenchmarkRepositorySlot {
  const found = BENCHMARK_REPOSITORIES.find((entry) => entry.ref.id === id);
  if (!found) {
    throw new Error(`unknown benchmark repository "${id}"`);
  }
  return found;
}

/**
 * Pin a slot to a commit. The ONLY way a repository reference in this harness
 * acquires a sha, and the point at which a human's verification enters the
 * system: whoever calls this has checked the repository out.
 */
export function pinRepository(
  slotOrId: BenchmarkRepositorySlot | string,
  commitSha: string,
): BenchmarkRepositoryRef {
  const entry = typeof slotOrId === "string" ? repositorySlot(slotOrId) : slotOrId;
  if (!/^[0-9a-f]{7,40}$/.test(commitSha)) {
    throw new Error(`"${commitSha}" is not a hex commit sha`);
  }
  return { ...entry.ref, commitSha };
}
