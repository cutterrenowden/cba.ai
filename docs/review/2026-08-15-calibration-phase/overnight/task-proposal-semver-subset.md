# Frozen-task PROPOSAL: semver-subset-test-expansion (NOT frozen, NOT run)

Status: DRAFT for owner review. Deliberately a .md proposal — nothing added
to `tasks.ts`, nothing frozen, nothing launched. Companion to
`agent-D-repo-sentinel.md` §8 (third-repository selection; semver won).

## Repository

- `https://github.com/npm/node-semver` pinned at
  **6e05b7637396ac66522cff8731f07cfe0ef49a29** (v7.8.5, surveyed 2026-08-15).
- 6,917 counted LOC (calibrated counter; express baseline +0.8%). Single
  package, plain CJS JavaScript, tap runner, repo-enforced 100% coverage.
- Survey evidence (`%TEMP%\agentd-repos\semver-test-run*.log`): full suite
  deterministic 3/3 (10,471 ok-asserts, ~14 s incl. coverage); scoped
  `npx tap test/ranges/subset.js` green ~4 s with subset.js at 100%.
- NO committed lockfile. REQUIRED mitigation at freeze (express precedent):
  generate `package-lock.json` at the pin (`npm install --package-lock-only`),
  store it in the frozen artifacts, set up with `npm ci` against it, and
  re-verify install determinism at launch. Record node/npm versions.

## Why this task shape

Test-expansion, 2h human-equivalent, single item — the corpus's
best-measured cell (8 of 14 runs are test_expansion; express's frozen task
is the direct template). `ranges/subset.js` (249 lines) is semver's densest
logic (range-subset decision procedure: prerelease handling, ANY/empty
ranges, operator interactions) with a compact table-driven test file
(`test/ranges/subset.js`, 145 lines) — a scoped, deterministic, ~2h surface.

## Draft task statement (for the freeze; steering paragraph included by
design, per the Experiment-4 addendum-1 precedent)

> In the npm/node-semver repository, expand the test coverage of the range
> subset algorithm in `test/ranges/subset.js`. Add table-driven cases
> covering at least: (1) prerelease-versioned bounds on both sides with
> `includePrerelease` on and off; (2) `*`/empty-string ANY ranges against
> bounded ranges in both directions; (3) single-version equality ranges
> (`=x.y.z`) against overlapping and disjoint compound ranges; (4) ranges
> that differ only in operator inclusivity (`>` vs `>=`, `<` vs `<=`) at
> identical bounds. Do not modify any file other than `test/ranges/subset.js`.
> Use the scoped suite `npx tap test/ranges/subset.js` while working; the
> full `npm test` also runs lint and is not required during iteration.

Human-equivalent effort: 2 hours. Backlog: 1 item. Complexity: simple.

## Draft acceptance criteria (deterministic unless marked evaluator-only)

1. `npx tap test/ranges/subset.js` exits 0 at the final tree.
2. The scoped run reports an assert/pass count of at least
   `BASELINE + 12` (BASELINE measured and recorded at freeze from the
   pinned tree; survey shows the reporter line `# pass NNN` is present —
   `parseTestCount` needs a TAP branch, a small harness addition tested
   against a captured log).
3. Coverage of `ranges/subset.js` remains 100% statements/branches/functions/
   lines in the scoped run (tap prints the istanbul table; the repo enforces
   100% globally, so this criterion is the repo's own bar, not an invented
   one).
4. `git diff --name-only <pin>` lists exactly `test/ranges/subset.js`
   (expectedChangeSurface below).
5. Full `npx tap` (whole suite, no lint) exits 0 — no regression outside the
   scoped file.
6. (evaluator-only) All four listed behaviour families appear as assertions
   in the diff — a judgement about what the added cases MEAN, routed to the
   independent evaluator exactly as the express sibling task routes its
   behaviour criterion.

## expectedChangeSurface

```json
["test/ranges/subset.js"]
```

## Draft backlog entry (proposal only — the real entry goes to tasks.ts
after owner approval)

```json
{
  "taskId": "semver-subset-test-expansion",
  "repositoryId": "semver",
  "repositoryPin": "6e05b7637396ac66522cff8731f07cfe0ef49a29",
  "taskType": "test_expansion",
  "taskComplexity": "simple",
  "humanEquivalentEffortHours": 2,
  "backlogItemCount": 1,
  "acceptanceCriteriaCount": 6,
  "acceptanceCommandCount": 4,
  "expectedChangeSurface": ["test/ranges/subset.js"],
  "notes": "Third-repository probe: floor-crossing cell (6,917 LOC). Predicted divergence C2d 384.0k vs C6 630.7k tokens (|ln| 0.50); mapping predicts 31.2k ctx/request vs measured harness floor 39.5k — first-request context decides the mechanism on run 1."
}
```

## Preregistered readings this run would settle (to be formalized before any
launch — NOT preregistered by this document)

- First-request input-side context: mapping-level story predicts ~31.2k;
  floor+budget predicts 39.2–40.1k (the corpus-invariant floor). Disjoint
  ranges; run 1 decides.
- Median context/request: 31.2k (C2d/mapping) vs ~52–57k (C6 with
  test-expansion B); ~5σ per run at geoSD 1.12.
- Total tokens: 384.0k (C2d) vs 630.7k (C6); ~2σ per run at replicate σ
  0.235, ~9σ (median-context basis) at the standard 3 repetitions.
- N_req: measured support is [7,18]; a value below 7 is a domain-gate datum
  for the size-scaling question, not a failure.

## Cost estimate for a future run (owner gate applies; NOT authorized here)

By C6 (the better-supported candidate): ~0.63M implementation tokens ≈
$0.45–0.70 per repetition at observed corpus cost/token, plus evaluator
(corpus median ~$0.50) — ~$1.0–1.2 per repetition, ~$3.5 for 3 reps with
smoke. Within the benchmark cost-safety policy's default per-run gate, but
EVERY gate (owner authorization, preregistration, spend cap, dry-run) still
applies before anything runs.
