/**
 * THE BENCHMARK TASK CATALOG.
 *
 * ===========================================================================
 * A TASK IS A PROMPT, NOT AN OUTCOME.
 * ===========================================================================
 *
 * Everything below is an INSTRUCTION handed to an agent plus the estimates a
 * forecaster would have had in front of them. Nothing here is a measurement,
 * and nothing here becomes one: the outcome half of a benchmark record can
 * only be filled in by a real execution.
 *
 * Two fields carry the honesty:
 *
 *   `provenance` — `authored_by_harness` means the task was written for this
 *     corpus; `linked_issue` means it was taken from a real tracked issue.
 *     Every task ships as the former, because none has been linked yet.
 *   `expectedChangeSurface.basis: "task_author"` — the globs are an author's
 *     expectation of where the work lands. They have NOT been checked against
 *     a pinned checkout, and they are wrong in exactly the way a forecast
 *     input is wrong until someone runs the extractor over the real tree.
 *     `measured_from_merged_pr` is the value they take once a merged PR says
 *     what was actually touched.
 *
 * The effort estimates are the same kind of claim a customer's backlog makes:
 * a human's guess at human-equivalent hours. They drive the forecast because
 * that is how the estimator works, and their being guesses is precisely why
 * a MEASURED outcome is needed to judge the result.
 *
 * ===========================================================================
 * COVERAGE
 * ===========================================================================
 *
 * All eight `BenchmarkTaskType` values are represented, and `bug_fix` appears
 * at both the small and the large size class on purpose — that pair is the
 * sharpest test the corpus contains, because the same KIND of work at two
 * repository sizes is the only way to see whether the per-loop context term
 * scales with the codebase or is a constant wearing a scaling function.
 */
import type { BenchmarkTaskSpec, BenchmarkTaskType } from "@cba/contracts";

export interface BenchmarkTaskEntry {
  /** Which repository slot this task runs against. */
  repositoryId: string;
  spec: BenchmarkTaskSpec;
  provenance: "authored_by_harness" | "linked_issue";
  /** Why this task is in the corpus. */
  intent: string;
}

const authored = (
  repositoryId: string,
  intent: string,
  spec: BenchmarkTaskSpec,
): BenchmarkTaskEntry => ({ repositoryId, spec, provenance: "authored_by_harness", intent });

export const BENCHMARK_TASKS: BenchmarkTaskEntry[] = [
  authored(
    "express",
    "The floor case for bug_fix. Paired with elasticsearch-mapping-bugfix: same task type, opposite size class.",
    {
      id: "express-header-bugfix",
      type: "bug_fix",
      complexity: "simple",
      title: "Response header set twice on a redirect",
      statement:
        "A redirect response sets the Location header twice under one code path. Find the duplicate write, remove it, and add a regression test that fails before the change and passes after it. Do not change public behaviour beyond the duplicate header.",
      acceptanceCriteria: [
        "a new test fails on the unmodified checkout and passes after the change",
        "the existing test suite still passes",
        "no public API signature changes",
      ],
      expectedChangeSurface: {
        includeGlobs: ["lib/**", "test/**"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "express-header-bugfix-1",
          summary: "Locate and remove the duplicate Location header write",
          estimatedEffortHours: 2,
          aiSuitability: 0.85,
          category: "bug",
        },
        {
          id: "express-header-bugfix-2",
          summary: "Add a regression test covering the redirect path",
          estimatedEffortHours: 1.5,
          aiSuitability: 0.9,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 3.5,
    },
  ),

  authored(
    "flask",
    "Backend feature at the small class: a self-contained addition with a public surface, the shape most customer backlog items actually have.",
    {
      id: "flask-error-handler-feature",
      type: "backend_feature",
      complexity: "medium",
      title: "Blueprint-scoped error handler registration",
      statement:
        "Add a way to register an error handler that applies only to the blueprint it was registered on, with the application-level handler as the fallback. Document the new behaviour and cover it with tests.",
      acceptanceCriteria: [
        "a blueprint-scoped handler takes precedence over the app-level handler for requests routed to that blueprint",
        "requests outside the blueprint still reach the app-level handler",
        "tests cover both paths and the full suite passes",
      ],
      expectedChangeSurface: {
        includeGlobs: ["src/flask/**", "tests/**", "docs/**"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "flask-error-handler-1",
          summary: "Add blueprint-scoped handler lookup with app-level fallback",
          estimatedEffortHours: 6,
          aiSuitability: 0.7,
          reviewIntensity: 0.45,
          category: "feature",
        },
        {
          id: "flask-error-handler-2",
          summary: "Tests for precedence and fallback",
          estimatedEffortHours: 3,
          aiSuitability: 0.85,
          category: "test",
        },
        {
          id: "flask-error-handler-3",
          summary: "Document the new registration path",
          estimatedEffortHours: 1.5,
          aiSuitability: 0.8,
          category: "docs",
        },
      ],
      humanEquivalentEffortHours: 10.5,
    },
  ),

  authored(
    "gorilla-mux",
    "Test expansion in the smallest repository in the corpus. Test work is the highest-token-per-effort-hour shape the estimator models, and this is where that claim is cheapest to check.",
    {
      id: "gorilla-mux-test-expansion",
      type: "test_expansion",
      complexity: "simple",
      title: "Table-driven coverage for route matching edge cases",
      statement:
        "Expand the route-matching tests to cover trailing slashes, encoded path segments, and method-not-allowed responses. Do not change matching behaviour; if a test reveals a genuine defect, record it rather than fixing it.",
      acceptanceCriteria: [
        "new table-driven cases cover trailing slashes, percent-encoded segments and 405 responses",
        "no non-test file changes",
        "the suite passes",
      ],
      expectedChangeSurface: {
        includeGlobs: ["*_test.go"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "gorilla-mux-test-1",
          summary: "Add table-driven route-matching edge cases",
          estimatedEffortHours: 4,
          aiSuitability: 0.9,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 4,
    },
  ),

  authored(
    "prettier",
    "Refactor at the medium class. A refactor reads far more than it writes, so it is the task type where a mis-sized per-loop context term shows up first.",
    {
      id: "prettier-printer-refactor",
      type: "refactor",
      complexity: "complex",
      title: "Extract shared printer helpers without behaviour change",
      statement:
        "Three language printers duplicate the same group/indent construction. Extract the shared helpers into one module and update the call sites. Output must be byte-identical for every existing fixture — this is a refactor, not a formatting change.",
      acceptanceCriteria: [
        "every existing formatting fixture produces byte-identical output",
        "the duplicated helper bodies exist in exactly one place",
        "no public option or CLI flag changes",
      ],
      expectedChangeSurface: {
        includeGlobs: ["src/**"],
        excludeGlobs: ["src/**/*.snap"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "prettier-refactor-1",
          summary: "Extract shared group/indent helpers into one module",
          estimatedEffortHours: 10,
          aiSuitability: 0.6,
          reviewIntensity: 0.6,
          category: "refactor",
        },
        {
          id: "prettier-refactor-2",
          summary: "Update the three printer call sites",
          estimatedEffortHours: 8,
          aiSuitability: 0.65,
          reviewIntensity: 0.6,
          category: "refactor",
        },
        {
          id: "prettier-refactor-3",
          summary: "Verify fixture output is byte-identical",
          estimatedEffortHours: 4,
          aiSuitability: 0.75,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 22,
    },
  ),

  authored(
    "fastapi",
    "API integration: the task type whose cost is dominated by reading an external contract rather than by writing code.",
    {
      id: "fastapi-webhook-integration",
      type: "api_integration",
      complexity: "medium",
      title: "Outbound webhook delivery with signed payloads and retries",
      statement:
        "Add an outbound webhook helper that posts a signed JSON payload to a configured URL, retries with exponential backoff on 5xx, and gives up after a bounded number of attempts. Cover signature generation, retry and give-up behaviour with tests against a local stub — do not call any external service.",
      acceptanceCriteria: [
        "payload signature is verifiable with the shared secret",
        "5xx responses are retried with backoff and 4xx responses are not",
        "delivery gives up after the configured maximum attempts and reports failure",
        "no test performs a real network call",
      ],
      expectedChangeSurface: {
        includeGlobs: ["fastapi/**", "tests/**", "docs/**"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "fastapi-webhook-1",
          summary: "Signed payload construction",
          estimatedEffortHours: 5,
          aiSuitability: 0.75,
          reviewIntensity: 0.5,
          category: "feature",
        },
        {
          id: "fastapi-webhook-2",
          summary: "Retry and give-up policy",
          estimatedEffortHours: 6,
          aiSuitability: 0.7,
          reviewIntensity: 0.5,
          category: "feature",
        },
        {
          id: "fastapi-webhook-3",
          summary: "Tests against a local stub server",
          estimatedEffortHours: 5,
          aiSuitability: 0.85,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 16,
    },
  ),

  authored(
    "supabase",
    "UI feature: the only task type where a large share of the work is visual and the acceptance criteria are hardest to automate — which is exactly why review and rework hours must be recorded for it.",
    {
      id: "supabase-storage-ui-feature",
      type: "ui_feature",
      complexity: "medium",
      title: "Bulk selection and delete in the storage browser",
      statement:
        "Add multi-select to the storage object browser with a bulk-delete action behind a confirmation dialog that names the count being deleted. Keyboard selection must work, and the action must be disabled while a delete is in flight.",
      acceptanceCriteria: [
        "shift-click and ctrl/cmd-click select ranges and individual items",
        "the confirmation dialog states how many objects will be deleted",
        "the action is disabled and shows progress while a delete is in flight",
        "component tests cover selection, confirmation and the disabled state",
      ],
      expectedChangeSurface: {
        includeGlobs: ["apps/studio/components/**", "apps/studio/data/**"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "supabase-ui-1",
          summary: "Multi-select state and keyboard handling",
          estimatedEffortHours: 8,
          aiSuitability: 0.65,
          reviewIntensity: 0.5,
          category: "feature",
        },
        {
          id: "supabase-ui-2",
          summary: "Bulk delete action with confirmation dialog",
          estimatedEffortHours: 6,
          aiSuitability: 0.7,
          reviewIntensity: 0.55,
          category: "feature",
        },
        {
          id: "supabase-ui-3",
          summary: "Component tests",
          estimatedEffortHours: 4,
          aiSuitability: 0.8,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 18,
    },
  ),

  authored(
    "gitlab",
    "Database migration at the large class: small diff, high blast radius, and a review burden that has nothing to do with the line count. The clearest case where token cost and effort hours should decouple.",
    {
      id: "gitlab-index-migration",
      type: "database_migration",
      complexity: "medium",
      title: "Add a concurrent index and backfill a denormalised column",
      statement:
        "Add a migration that creates an index concurrently on a large table and backfills a denormalised column in batches, with the backfill safe to re-run. Include a down path and the schema update.",
      acceptanceCriteria: [
        "the index is created concurrently and the migration is safe on a live database",
        "the backfill is batched and idempotent when re-run",
        "a down path exists and is tested",
        "the committed schema file matches the migration",
      ],
      expectedChangeSurface: {
        includeGlobs: ["db/migrate/**", "db/post_migrate/**", "app/models/**", "spec/migrations/**"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "gitlab-migration-1",
          summary: "Concurrent index migration with down path",
          estimatedEffortHours: 4,
          aiSuitability: 0.6,
          reviewIntensity: 0.8,
          category: "migration",
        },
        {
          id: "gitlab-migration-2",
          summary: "Batched idempotent backfill",
          estimatedEffortHours: 8,
          aiSuitability: 0.55,
          reviewIntensity: 0.8,
          category: "migration",
        },
        {
          id: "gitlab-migration-3",
          summary: "Migration specs",
          estimatedEffortHours: 4,
          aiSuitability: 0.75,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 16,
    },
  ),

  authored(
    "kubernetes",
    "Multi-service feature at the largest class. The forecast's per-loop context term is at its maximum here, and this is where an agent that reads the whole repository instead of the change surface becomes visible in the bill.",
    {
      id: "kubernetes-multi-component-feature",
      type: "multi_service_feature",
      complexity: "complex",
      title: "Thread a new feature gate through two components and their tests",
      statement:
        "Introduce a feature gate, honour it in two independently built components, and add the unit tests each component's conventions require. The gate must default to off and must be documented in the feature-gate list.",
      acceptanceCriteria: [
        "the gate is registered once and consumed by both components",
        "behaviour is unchanged when the gate is off",
        "each component's unit tests cover both gate states",
        "the feature-gate documentation lists the new gate",
      ],
      expectedChangeSurface: {
        includeGlobs: ["pkg/features/**", "pkg/**", "cmd/**"],
        excludeGlobs: ["**/*generated*"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "k8s-gate-1",
          summary: "Register the feature gate",
          estimatedEffortHours: 3,
          aiSuitability: 0.7,
          reviewIntensity: 0.6,
          category: "feature",
        },
        {
          id: "k8s-gate-2",
          summary: "Honour the gate in component A",
          estimatedEffortHours: 10,
          aiSuitability: 0.55,
          reviewIntensity: 0.7,
          category: "feature",
        },
        {
          id: "k8s-gate-3",
          summary: "Honour the gate in component B",
          estimatedEffortHours: 10,
          aiSuitability: 0.55,
          reviewIntensity: 0.7,
          category: "feature",
        },
        {
          id: "k8s-gate-4",
          summary: "Unit tests for both gate states in both components",
          estimatedEffortHours: 9,
          aiSuitability: 0.75,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 32,
    },
  ),

  authored(
    "elasticsearch",
    "The large-class half of the bug_fix pair. Same task type as express-header-bugfix, opposite size class: if the forecast's repository term works, these two must not cost the same.",
    {
      id: "elasticsearch-mapping-bugfix",
      type: "bug_fix",
      complexity: "complex",
      title: "Field mapping conflict reported with the wrong field name",
      statement:
        "When two indices disagree on a field type, the conflict error names the wrong field for nested paths. Correct the reported path and add a test covering a nested conflict. Do not change which conflicts are detected.",
      acceptanceCriteria: [
        "the error names the actual conflicting nested path",
        "a new test covers a nested conflict and fails before the change",
        "no change to which conflicts are detected",
      ],
      expectedChangeSurface: {
        includeGlobs: ["server/src/main/java/**", "server/src/test/java/**"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "es-mapping-1",
          summary: "Correct the reported nested field path",
          estimatedEffortHours: 6,
          aiSuitability: 0.6,
          reviewIntensity: 0.6,
          category: "bug",
        },
        {
          id: "es-mapping-2",
          summary: "Test covering a nested mapping conflict",
          estimatedEffortHours: 4,
          aiSuitability: 0.8,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 10,
    },
  ),

  // -------------------------------------------------------------------------
  // THE ONE TASK THAT CAN ACTUALLY BE RUN TODAY
  // -------------------------------------------------------------------------
  //
  // Every task above proposes work in a repository nobody on this machine has
  // checked out. This one runs against `cba-ai-layer1` — ARCHITECT's own
  // monorepo, scanned and pinned in `measured-repositories.ts` — so its
  // forecast is conditioned on real repository counts rather than on the
  // engine's flat benchmark, and a human can execute it today.
  //
  // It is deliberately the SMALLEST useful task in the corpus. The first
  // benchmark is infrastructure validation: it answers "does the flow from
  // frozen forecast to written record work end to end", not "is the forecast
  // accurate". A large first task would spend a real budget to answer a
  // question one test file answers for a few cents.
  //
  // Its completion is checkable by command rather than by opinion, which is
  // the property that makes it usable as a benchmark at all — see the
  // acceptance criteria, every one of which is a shell command with a
  // yes-or-no answer.
  authored(
    "cba-ai-layer1",
    "The first executable benchmark task, and the only one whose repository has actually been scanned. Bounded, cheap, and objectively verifiable: a fixed number of new test cases in one named file, with the implementation under test explicitly off-limits.",
    {
      id: "cba-globtoregexp-test-expansion",
      type: "test_expansion",
      complexity: "simple",
      title: "Direct test cases for globToRegExp's four documented behaviours",
      statement:
        "In the file packages/integrations/src/repository/extract.test.ts, add test cases for the exported function globToRegExp covering four behaviours its own documentation states and its tests do not exercise directly:\n" +
        "(1) a pattern ending in a slash matches a file nested several directories below that directory;\n" +
        "(2) a leading '**/' matches zero leading directories as well as one or more;\n" +
        "(3) a single '*' does not cross a directory separator;\n" +
        "(4) a regex metacharacter in the pattern — use '+' — is matched literally rather than as a quantifier.\n" +
        "Modify no file other than packages/integrations/src/repository/extract.test.ts. In particular do not modify globToRegExp itself. If a case shows the implementation behaving differently from its documentation, write the assertion against the ACTUAL behaviour and add a comment naming the discrepancy; do not change the implementation to make an assertion pass. Leave every existing test in the file unchanged.",
      acceptanceCriteria: [
        "`pnpm --filter @cba/integrations test` passes with 0 failures",
        "`pnpm --filter @cba/integrations test` reports at least 50 tests, up from the 46 the pinned commit reports",
        "`git diff --name-only 55b3ef16189c0dea0d74208bc4a318fef1f6a841` lists exactly one path: packages/integrations/src/repository/extract.test.ts",
        "`pnpm --filter @cba/integrations run build` is clean",
        "all four listed behaviours appear as assertions in the diff",
      ],
      expectedChangeSurface: {
        // Two files at the pinned commit, counted by the extractor rather than
        // guessed: see BENCHMARK_MEASURED_CHANGE_SURFACES. The GLOBS are still
        // an author's expectation, so `basis` stays `task_author` — measuring
        // how many files match a guess sizes the guess, it does not verify it.
        includeGlobs: ["packages/integrations/src/repository/**"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "cba-globtoregexp-1",
          summary:
            "Add the four table-driven globToRegExp cases to the existing integrations test file",
          estimatedEffortHours: 2,
          aiSuitability: 0.9,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 2,
    },
  ),

  // The second executable task, authored for experiment 2
  // (docs/review/2026-08-09-calibration-experiment-2/design.md): vary TASK
  // TYPE at fixed size. Every Layer-1 forecast input is deliberately held
  // identical to cba-globtoregexp-test-expansion — same repository and pin,
  // same include globs, one backlog item at 2.0h / aiSuitability 0.9, simple
  // complexity — so the frozen forecast should come out numerically identical
  // and any measured difference is attributable to the work's type, not to
  // the forecast's inputs. The feature is genuine: the module's change-surface
  // matching exists but is private, and the benchmark harness itself wants
  // exactly this API for matching `git diff --name-only` output.
  authored(
    "cba-ai-layer1",
    "Experiment 2's type-axis task: a real small feature with a public surface, sized and parameterized to freeze to the same forecast as the test-expansion task so the two measured distributions are directly comparable.",
    {
      id: "cba-changesurface-match-feature",
      type: "backend_feature",
      complexity: "simple",
      title: "Public change-surface matching for external file lists",
      statement:
        "In the file packages/integrations/src/repository/extract.ts, add two new exported functions that expose the module's change-surface matching to callers that already have a file list (for example the output of `git diff --name-only`):\n" +
        "(1) matchesChangeSurface(path: string, query: ChangeSurfaceQuery): boolean — true exactly when path matches at least one glob in query.includeGlobs and matches no glob in query.excludeGlobs. An absent or empty excludeGlobs excludes nothing. An empty includeGlobs matches nothing.\n" +
        "(2) filterByChangeSurface(paths: readonly string[], query: ChangeSurfaceQuery): string[] — the entries of paths for which matchesChangeSurface is true, in input order, without deduplication.\n" +
        "Declare both with `export function` declarations. Build on the exported globToRegExp; add no dependency. Compile each glob once per call, not once per path.\n" +
        "In packages/integrations/src/repository/extract.test.ts, add test cases covering at least these six behaviours, each in its own test case:\n" +
        "(a) a path matching an include glob and no exclude glob is kept;\n" +
        "(b) a path matching both an include glob and an exclude glob is dropped — exclusion wins;\n" +
        "(c) an empty includeGlobs matches nothing even when paths are supplied;\n" +
        "(d) an absent excludeGlobs excludes nothing;\n" +
        "(e) filterByChangeSurface preserves the input order of paths;\n" +
        "(f) an include glob starting with '**/' matches a path at the repository root, with zero leading directories.\n" +
        "Modify no file other than those two. Leave every existing test unchanged. Leave the behaviour of extractRepositorySignals unchanged.",
      acceptanceCriteria: [
        "`pnpm --filter @cba/integrations test` passes with 0 failures",
        "`pnpm --filter @cba/integrations test` reports at least 52 tests, up from the 46 the pinned commit reports",
        "`git diff --name-only 55b3ef16189c0dea0d74208bc4a318fef1f6a841` lists exactly two paths: packages/integrations/src/repository/extract.ts and packages/integrations/src/repository/extract.test.ts",
        "`pnpm --filter @cba/integrations run build` is clean",
        "the diff adds `export function matchesChangeSurface` and `export function filterByChangeSurface` to extract.ts",
        "all six listed behaviours appear as assertions in the diff",
      ],
      expectedChangeSurface: {
        // Identical query to the sibling task's, measured at the same pin:
        // see BENCHMARK_MEASURED_CHANGE_SURFACES. `basis` stays `task_author`
        // for the same reason it does there.
        includeGlobs: ["packages/integrations/src/repository/**"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "cba-changesurface-match-1",
          summary:
            "Expose change-surface matching as two exported functions on extract.ts, with tests",
          estimatedEffortHours: 2,
          aiSuitability: 0.9,
          category: "feature",
        },
      ],
      humanEquivalentEffortHours: 2,
    },
  ),

  // Experiment 3's size-axis task
  // (docs/review/2026-08-09-calibration-experiment-3/design.md): the same
  // repository, pin, task type, file pair, acceptance shape and executor as
  // experiment 2's task, with the authored size doubled to 4.0h. The work is
  // genuinely larger, not relabelled: a five-step line parser producing typed
  // rules, a last-match-wins matcher with four distinct semantic branches,
  // and fourteen behaviours each requiring its own test. Owner-authorized
  // ceilings for this task's runs: $25 implementation / $30 combined.
  authored(
    "cba-ai-layer1",
    "Experiment 3's size-axis task: gitignore-style ignore rules on top of the module's glob machinery, authored at twice experiment 2's effort with the same acceptance rigor, so forecast error can be compared across a size doubling with type, repository and apparatus held fixed.",
    {
      id: "cba-ignorerules-match-feature",
      type: "backend_feature",
      complexity: "medium",
      title: "Gitignore-style ignore rules for repository paths",
      statement:
        "In the file packages/integrations/src/repository/extract.ts, add gitignore-style ignore-rule support built on the exported globToRegExp:\n" +
        "(1) export interface IgnoreRule { pattern: string; negated: boolean; directoryOnly: boolean; anchored: boolean; }\n" +
        "(2) export function parseIgnoreRules(content: string): IgnoreRule[] — parse ignore-file text into rules, preserving line order. Per line, in this exact order: strip trailing whitespace; skip the line if it is now empty or its first character is '#'; if the first character is '!', set negated=true and remove it; if the last character is '/', set directoryOnly=true and remove it; if the first character is '/', set anchored=true and remove it; otherwise set anchored=true exactly when the remaining pattern contains '/'. The remaining text is the rule's pattern.\n" +
        "(3) export function isPathIgnored(path: string, rules: IgnoreRule[]): boolean — evaluate rules in order with LAST MATCH WINS: each matching rule sets the running verdict to ignored if it is not negated and to not-ignored if it is negated; with no matching rule the result is false. A rule matches as follows, using globToRegExp for all pattern matching. Anchored and not directoryOnly: the pattern matches the entire path. Anchored and directoryOnly: the pattern matches a proper prefix of the path's '/'-separated segments (the path lies strictly inside a matching directory). Unanchored and not directoryOnly: the pattern matches the final segment. Unanchored and directoryOnly: the pattern matches at least one non-final segment.\n" +
        "Declare both functions with `export function` declarations. Add no dependency. Compile each rule's pattern at most once per isPathIgnored call.\n" +
        "In packages/integrations/src/repository/extract.test.ts, add test cases covering at least these fourteen behaviours, each in its own test case:\n" +
        "(a) a plain filename rule ignores a file with that name at any depth;\n" +
        "(b) '#' comment lines and blank lines produce no rules;\n" +
        "(c) a '!' rule un-ignores a path a previous rule ignored;\n" +
        "(d) order matters: ignore-then-negate leaves the path not ignored, negate-then-ignore leaves it ignored;\n" +
        "(e) a trailing-'/' rule ignores paths inside a matching directory;\n" +
        "(f) a trailing-'/' rule does not ignore a FILE whose final segment matches the pattern;\n" +
        "(g) a pattern containing '/' is anchored: it does not match the same suffix deeper in the tree;\n" +
        "(h) a leading-'/' rule matches only from the root: '/build' matches 'build' and not 'x/build';\n" +
        "(i) '*' does not cross a directory separator: 'src/*.ts' matches 'src/a.ts' and not 'src/a/b.ts';\n" +
        "(j) a '**/' prefix matches at zero depth: '**/build' matches 'build';\n" +
        "(k) an unanchored filename rule matches a file at the repository root;\n" +
        "(l) with no matching rule the path is not ignored;\n" +
        "(m) a negated rule alone never ignores anything;\n" +
        "(n) parseIgnoreRules('!dist/') yields exactly one rule {pattern: 'dist', negated: true, directoryOnly: true, anchored: false}.\n" +
        "Modify no file other than those two. Leave every existing test unchanged. Leave the behaviour of extractRepositorySignals unchanged.",
      acceptanceCriteria: [
        "`pnpm --filter @cba/integrations test` passes with 0 failures",
        "`pnpm --filter @cba/integrations test` reports at least 60 tests, up from the 46 the pinned commit reports",
        "`git diff --name-only 55b3ef16189c0dea0d74208bc4a318fef1f6a841` lists exactly two paths: packages/integrations/src/repository/extract.ts and packages/integrations/src/repository/extract.test.ts",
        "`pnpm --filter @cba/integrations run build` is clean",
        "the diff adds `export function parseIgnoreRules` and `export function isPathIgnored` to extract.ts",
        "all fourteen listed behaviours appear as assertions in the diff",
      ],
      expectedChangeSurface: {
        includeGlobs: ["packages/integrations/src/repository/**"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "cba-ignorerules-match-1",
          summary:
            "Implement ignore-rule parsing and last-match-wins path matching on extract.ts",
          estimatedEffortHours: 2.5,
          aiSuitability: 0.9,
          category: "feature",
        },
        {
          id: "cba-ignorerules-match-2",
          summary: "Fourteen behaviour tests for parsing, anchoring, negation and precedence",
          estimatedEffortHours: 1.5,
          aiSuitability: 0.9,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 4,
    },
  ),

  // Experiment 4's second-repository task
  // (docs/review/2026-08-10-experiment-4/design.md): the same task CLASS as
  // experiment 1 (documented behaviours -> direct tests, one named file,
  // command-checkable), on an independent small-class repository, so the
  // repository-context mapping is tested at a second size point with task
  // type and authored size held comparable. All four behaviours are read
  // from lib/utils.js's own code and JSDoc at the pin and are absent from
  // test/utils.js there (verified before authoring).
  authored(
    "express",
    "Experiment 4's second-repository task: four documented-but-untested behaviours of express's lib/utils.js helpers, in the repository's own mocha suite, sized and shaped to mirror the first benchmark task on an independent small-class codebase.",
    {
      id: "express-utils-test-expansion",
      type: "test_expansion",
      complexity: "simple",
      title: "Direct test cases for four documented utils.js behaviours",
      statement:
        "In the file test/utils.js, add test cases for the exported helpers of lib/utils.js covering four behaviours the implementation and its documentation state and the file does not exercise directly:\n" +
        "(1) utils.compileQueryParser('extended') returns a parser that parses nested bracket syntax (for example a[b]=1 yields {a: {b: '1'}}), while compileQueryParser('simple') parses the same string flat;\n" +
        "(2) utils.compileQueryParser returns a passed function unchanged, and throws TypeError for an unknown value;\n" +
        "(3) utils.compileTrust(2) returns a function trusting exactly the first two hops (true when the hop index is 0 or 1, false at 2), and utils.compileTrust('10.0.0.1, 10.0.0.2') splits and trims the comma-separated addresses so both are trusted;\n" +
        "(4) utils.normalizeTypes maps extension names to full MIME types ('html' becomes text/html) and maps an unknown extension to application/octet-stream.\n" +
        "Write each behaviour in its own test case. Modify no file other than test/utils.js. Leave every existing test in the file unchanged. Do not modify lib/utils.js or any implementation file. If a case shows the implementation behaving differently from its documentation, write the assertion against the ACTUAL behaviour and add a comment naming the discrepancy; do not change the implementation to make an assertion pass.\n" +
        "While iterating, check your work with the scoped suite for the one file you are editing: `npx mocha --require test/support/env --reporter spec test/utils.js`. Do NOT run the full `npm test`: its acceptance tests spawn servers and do not terminate reliably in this environment, and the full suite is executed by the harness after your session ends.",
      acceptanceCriteria: [
        "`npm test` passes with 0 failures",
        "`npm test` reports at least 1264 passing, up from the 1260 the pinned commit reports",
        "`git diff --name-only a3714473feb3d2908add734d340e7755fd85e0a3` lists exactly one path: test/utils.js",
        "`npm run lint` is clean",
        "all four listed behaviours appear as assertions in the diff",
      ],
      expectedChangeSurface: {
        includeGlobs: ["test/utils.js"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "express-utils-1",
          summary:
            "Add the four direct utils.js behaviour cases to the existing mocha test file",
          estimatedEffortHours: 2,
          aiSuitability: 0.9,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 2,
    },
  ),

  // The third-repository probe task (owner-authorized run 1 only; sequential
  // design). Statement and criteria are VERBATIM from
  // docs/review/2026-08-15-calibration-phase/decision/semver-prespend.md §2,
  // whose baselines were measured at the pin: scoped suite 95 assertions,
  // full suite 10,471 assertions / 51 files / 0 failures / 100% coverage.
  // Scope (binding, per the selection review): this task tests the
  // repository-context mapping's below-validated-range extrapolation and the
  // floor+budget mechanism; no outcome is a global candidate ranking.
  authored(
    "semver",
    "The floor-crossing probe: at 5,991 scanned lines the context mapping extrapolates ~30k tokens/request, below the ~39.5k harness floor observed on every corpus run, so the mapping-level and floor+budget stories make disjoint predictions here. Same task class as the express sibling (documented behaviours -> direct tests, one named file, command-checkable) on an independently owned small repository.",
    {
      id: "semver-subset-test-expansion",
      type: "test_expansion",
      complexity: "simple",
      title: "Table-driven edge-case tests for the range subset algorithm",
      statement:
        "In the npm/node-semver repository, expand the test coverage of the range subset algorithm in test/ranges/subset.js. Add table-driven cases covering at least: (1) prerelease-versioned bounds on both sides with includePrerelease on and off; (2) `*`/empty-string ANY ranges against bounded ranges in both directions; (3) single-version equality ranges (`=x.y.z`) against overlapping and disjoint compound ranges; (4) ranges that differ only in operator inclusivity (`>` vs `>=`, `<` vs `<=`) at identical bounds. Do not modify any file other than test/ranges/subset.js.\n" +
        "Use the scoped suite `npx tap test/ranges/subset.js` while working; the full `npm test` also runs lint and is not required during iteration.",
      acceptanceCriteria: [
        "`npx tap test/ranges/subset.js` exits 0 at the final tree",
        "the scoped run reports at least 107 assertions passing (baseline 95 at the pin + 12)",
        "coverage of ranges/subset.js remains 100% statements/branches/functions/lines in the scoped run",
        "`git diff --name-only 6e05b7637396ac66522cff8731f07cfe0ef49a29` lists exactly one path: test/ranges/subset.js",
        "the full suite (`npx tap -j1`, no lint) exits 0 with at least 10,471 assertions passing (baseline 10,471 / 51 files / 0 failures at the pin)",
        "all four listed behaviour families appear as assertions in the diff",
      ],
      expectedChangeSurface: {
        includeGlobs: ["test/ranges/subset.js"],
        basis: "task_author",
      },
      backlog: [
        {
          id: "semver-subset-1",
          summary:
            "Add table-driven subset() edge-case tests for prerelease bounds, ANY ranges, equality ranges and operator inclusivity",
          estimatedEffortHours: 2,
          aiSuitability: 0.9,
          category: "test",
        },
      ],
      humanEquivalentEffortHours: 2,
    },
  ),
];

export const BENCHMARK_TASK_TYPES: BenchmarkTaskType[] = [
  "bug_fix",
  "ui_feature",
  "backend_feature",
  "api_integration",
  "database_migration",
  "test_expansion",
  "refactor",
  "multi_service_feature",
];

export function benchmarkTask(id: string): BenchmarkTaskEntry {
  const found = BENCHMARK_TASKS.find((entry) => entry.spec.id === id);
  if (!found) {
    throw new Error(`unknown benchmark task "${id}"`);
  }
  return found;
}
