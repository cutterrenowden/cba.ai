# Planning-experience rescue — fixes and verification (2026-07-31)

Companion to `01-baseline-and-root-causes.md`. All "after" numbers measured
against the live rendered app with real `claude-sonnet-4-5` calls.

## Headline before → after (identical inputs)

| Metric | Before | After |
|---|---|---|
| CAD regression (18-line paste, $90k/10wk) wall clock | 341.6 s blocking POST | 6.6 s to live progress page; 173 s total cold, 4.4 s warm cache |
| CAD questions | 210 flat, unanswerable | 47 triaged, answerable (top 5 shown; estimates collapsed 16→1) |
| CAD outcome | `failed` · "no profitable route" | near-feasible recommendation with "14.34w past the 10-week deadline target (143%)" + levers |
| Vague 4-line backlog | 73.5 s, 62 questions, scope-cut rec | 31.9 s, 23 questions, full-scope rec |
| Small viable (structured) | recommends 70%-scope cut with $220k unused budget | recommends full scope within targets |
| Over-budget (structured) | `failed` (a plan was 2.9% over) | near-feasible + quantified overages |
| Empty paste | 3.1 s LLM round-trip → "no packets" | instant 400 with actionable message |
| Waiting UX | "Runs in seconds", frozen page, lost on nav | staged progress (6 stages, per-item counts), nav-safe, duplicate-guarded, retryable errors |

## Fixes by root cause

RC1 → `packages/core/src/plan/policy.ts` + `scenario.ts`: budget/deadline are
TARGET overages (`kind:"target"`, structured `TargetOverage`); hard
constraints (safety, policy, capacity) still reject. `ScenarioSet` gains
`feasibility` + `recommendationBasis`. `PLAN_ENGINE_VERSION` → v2; goldens
regenerated (delete+rerun+review; zero numeric drift; the OLD goldens had
the RC4 scope-cut recommendation pinned).

RC2 → `packages/api/src/questions.ts` (new): family grouping across items,
low-value-gap drop (library/wording/format prefs), external-dependency
timing questions, materiality ranking, per-question why/assumption/default;
answers persist (`answersJson`) and recompute deterministically
(`overridesFromAnswers` → itemEffortHours / reviewCapacityHoursPerWeek /
addDependencies). Profiler prompt (planning-v5) caps gaps at 3 with a
materiality bar; schema truncates tolerantly (never burns the repair retry).

RC3 → async pipeline: `startPlanningAnalysis` creates the row instantly
(fingerprint duplicate-guard, rawInput stored) and the route continues via
`after()`; staged `progressJson` heartbeats; terminal failures persist as
plain-language retryable `errorJson`; stale runs surface as INTERRUPTED,
never a forever-spinner. `profileItems` runs a bounded pool (5); org LLM
rate limit 30→120/min; provider retries 429/529/5xx with backoff; pricing
snapshot memoized on mtime.

RC4 → recommendation tiers (full-scope-within > reduced-scope-within >
minimal-overage) and same-scope Pareto.

RC5/RC7 → `[id]/page.tsx` rebuilt with status branches (running / error /
no-plan / result); recommendation-first `OutcomeSummary`; answerable
`PlanningQuestionsPanel`; plain-language `EditInputsPanel` (multipliers
demoted to "Advanced what-ifs"); `NoPlanPanel` groups hard blockers with
unblocking actions; contradictory sections gone ("no capacity wait" line,
sensitivity/review/export on no-plan pages); "no profitable route",
"Runs in seconds", "about two minutes", list-page confidence decimal and
"profitably" copy replaced; sensitivity-raised warnings aggregate into one
named line; normalizer-rephrased protected-language warning no longer
blames the user; external dependency references ("Churn model team API")
resolve to timing questions instead of structurally invalidating every
template; total-template-wipeout now names the actual cause.

Input restoration: `rawInput` on the response + `?from=<id>` prefills the
FULL composer (backlog text/items/constraints); Back to backlog uses it.

## Defects found during verification (fixed)

- Duplicate-execution race: duplicate submission of an in-flight request
  scheduled a second pipeline run (`startPlanningAnalysis` now returns
  `{created}`; route executes only fresh rows).
- Stored raw input replayed without schema defaults crashed retry
  (canonicalized via `CreateAnalysisRequestSchema.parse` before storing).
- `Prisma.DbNull` loses identity through Next transpilation and wrote `{}`
  instead of SQL NULL, 500-ing completed pages ("Unexpected response
  shape") — fixed with `JSON_DB_NULL` exported from `@cba/db` (same module
  instance) + tolerant `lifecycleJson` reads.
- Concurrent `next dev` servers corrupted the shared `.next` (bare 404/500
  on working endpoints) — `NEXT_DIST_DIR` override added.
- One external dependency string produced "No composition template is
  applicable" (see RC5/RC7 above) — found because the CAD regression was
  re-run against the REAL model after the fixes, not just unit-tested.

## Test state

core 111 · api 216 · ai 24 · contracts 23 · pricing 17 · client unit 327 ·
evals 205 (invariants transposed to v2 semantics with equal strictness;
golden diffs reviewed dataset-by-dataset). Browser E2E (Playwright,
keyless fixture servers): see 03-evaluation.md.
