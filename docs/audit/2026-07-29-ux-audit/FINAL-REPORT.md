# ARCHITECT — final report (cycle 3 close-out, 2026-07-29)

Closes the 2026-07-29 audit branch work: evidence curation, the client
cycle-3 punch list, a focused marketing pass, and a versioned evaluation
system for the deterministic planning engine with three measured
improvement cycles. All work is in logical local commits on
`reposition/hybrid-capacity-planning`; nothing was pushed or merged.

## Commits (this close-out)

| Commit | What |
|---|---|
| `20123ac` | Cycle-2 verification reports (ux, qa, a11y) committed |
| `5e74c83` | Evidence curated to a 28-file final media set + manifest |
| `2acf8c7` | Engine copy: em dash in reviewer-bound warning; intern pluralization |
| `2d7f492` | Client cycle-3 punch list (ordinals, dashboard chips, glossary, what-if clause, wait markers, named badges, titles) |
| `e4bbb69` | Marketing polish pass (scenario table, personas strip, sample progress) |
| `29d401b` | `@cba/evals` evaluation system, deliberately red baseline |
| `4706af2` | Cycle 1: contractor_boost identity-based split |
| `ef21136` | Cycle 2: zero-review-budget capacity fallback (fix: 10.21 wk, not the message's "154.4") |
| `6d2b794` | Cycle 3: median-of-ratios calibration + green baseline |
| (this)   | Cycle-3 notes, final report, refreshed final media |

## Evaluation design (summary; full detail in `packages/evals/README.md`)

- **Dev cases** (12, hand-written, synthetic): one per regime —
  deadline/budget-bound, no-AI org, intern pod, security-heavy,
  contention, no-viable, degenerate inputs.
- **Property corpus** (60 seeded generated scenarios): determinism,
  packet-order invariance, triplet ordering, bucket-sum equality,
  schedule/DAG consistency, policy gates re-derived from raw facts,
  Pareto dominance recomputed from scratch, named-pick argmins, duration
  sanity ceiling.
- **Monotonicity**: effort/rates up ⇒ never cheaper or faster; reviewer
  capacity up ⇒ never slower; AI price scales exactly the AI bucket;
  reduced scope never costs more; widening uncertainty moves no expected
  value.
- **Sensitivity**: reported flip multipliers reproduce; "no flip" is
  probe-complete; absorption-ceiling ratio + linearity (the arithmetic
  behind the client's what-if clause).
- **Calibration**: synthetic worlds with train/holdout split — direction,
  clamping, abstention below 3 samples, outlier robustness. **Synthetic
  only, explicitly labeled**: validates the estimator, not real-world
  forecasting accuracy.
- **Regression**: golden JSON per dev case (any moved number is a
  reviewable diff); benchmark snapshot gated against a committed
  baseline.

## Baseline → final results

| Metric | Baseline (pre-fix) | Final |
|---|---|---|
| Corpus invariant failures (60 seeds) | 61 | **0** |
| Order-dependent pricing (contractor_boost) | 37 seeds affected, recommendation could flip | none (identity-based split) |
| Zero-review-budget schedules | ~1e11-week durations (no_reviewer_org golden: 95,000,000,009 wk) | 10.21 wk; century sanity ceiling enforced |
| Calibration, outlier world (one 8× sample in 8) | factor clamps to 2.0; holdout MAPE 0.845 | factor ≈1.1; holdout MAPE ≈0.10 |
| Calibration, clean biased worlds (MAPE) | 0.132 / 0.132 / 0.173 | 0.132 / 0.131 / 0.173 (no regression) |
| Eval suite | 47 of 185 failing | **185/185 pass** |

Stopped after three cycles per mandate: the remaining measurable
weaknesses (greedy-scheduling optimality gap, cost-model constants vs
reality) require real outcome data, not more synthetic iteration.

## What was deliberately not exposed to customers

- **Token-price table / failed-calls drill-down** (MB-14, twice observed):
  ops diagnostics, not decision inputs — internal tooling if anywhere.
- **Named family-echo badges** (`engineer_heavy` etc.) and the `balanced`
  tag: redundant with the card title and the Recommended chip.
- **Per-card capacity-wait paragraphs + links**: consolidated to one intro
  sentence + compact markers; auditability preserved via the constraints
  panel and capacity board.
- **The eval system itself**: engineering infrastructure; no marketing
  claim references it.
- **What-if ceiling arithmetic beyond the sole-override case**: any
  override mix that can move review demand gets no view-layer arithmetic —
  only the version's own engine run may answer it.

## Claims that require real-world evidence (do not make them yet)

1. Any forecasting-accuracy claim (cost, duration, rework): calibration is
   validated on simulations only; the Log-actuals flow has no real
   outcomes yet.
2. Cost-model constants (k=0.05 coordination, 30k/15k tokens, 1.5× intern
   ramp, 0.15 rework, 30% rework fraction): internally consistent and
   documented, not empirically fitted.
3. Greedy scheduling closeness-to-optimal: only week-granularity
   plausibility is verified.
4. Marketing sample figures remain labeled illustrative — correctly.

## Limitations & remaining risks

- All audit personas were simulated; no real users or assistive tech.
- Eval corpus is synthetic; distribution match to real orgs unknown.
- Packet-order invariance is exact for plans/verdicts/recommendation but
  numeric only to one rounding tick per bucket (float summation order).
- Profile-ORDER sensitivity remains by design (templates take the first
  matching profile as executor); profiles are a curated list, but a
  reordered context import could shift numbers. Candidate for a future
  canonicalization decision.
- The policy gate uses org-level reviewer supply while the timeline uses
  plan-local reviewer resources; the two can disagree on reviewer-bound
  edge cases (message text acknowledges it). Unresolved, documented.
- Median calibration is a behavior change for workspaces with ≥3 logged
  outcomes; version history of stored calibration assumptions is
  append-only and unaffected.
- Client dev-server SSR artifact (`__webpack_modules__` hot-recompile
  error) remains a dev-only annoyance; production build verified clean.

## Exact commands

```bash
# apps (dev)
pnpm dev:marketing        # :3001
pnpm dev:client           # :3000  (needs docker compose up -d postgres,
                          #  DATABASE_URL in apps/client/.env.local)

# full verification as run for this report
docker compose up -d postgres
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
pnpm -r test              # all packages incl. @cba/evals (db-backed api/db suites need the env var)
pnpm --filter @cba/evals test        # evaluation system alone
pnpm --filter @cba/marketing build   # production builds
pnpm --filter @cba/client build

# eval maintenance
# goldens: delete packages/evals/src/datasets/golden/<case>.json, re-run,
#          review the diff, commit deliberately (never hand-edit)
# baseline: delete packages/evals/results/baseline.json and re-run
```
