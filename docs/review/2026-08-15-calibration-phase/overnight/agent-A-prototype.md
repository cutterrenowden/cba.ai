# Agent A — Overnight prototype: short-horizon forecaster + uncertainty (backlog items 3, 4)

Status: implemented, backtested, stress-tested, 16 deterministic tests green.
Everything reproduces offline and free:

```
cd packages/evals
pnpm exec tsx src/calibration/prototype/run-backtest.ts     # full report
pnpm exec vitest run src/calibration/prototype/short-horizon.test.ts
```

## 1. What was built

`packages/evals/src/calibration/prototype/` — an ISOLATED experimental module.
Nothing under `packages/core` imports it; it imports nothing from production
plan paths (only `node:fs/path` and the evals-local seeded RNG). It is the
consolidated report's §9 short-horizon architecture as running code:

- `short-horizon.ts` — the model. `forecast(workChars, regime, corpusRef)`
  → `{tokens, costUsd, activeHours}` each as
  `{optimistic(P5), p50, expected, pessimistic(P95), sigmaLn}`, plus
  `pSuccess` (rule-of-three bound, success-conditional flag, scope
  expectation), a per-link `ledger[]`, `divergence` (dual-path gate state),
  `domainWarnings[]`, and both hour variants (latency law AND labeled
  constant — the E-contested link ships both, labeled).
  - N ~ LogNormal(regime-keyed group median; ordinal-effort global prior as
    fallback). Effort-hours never multiplies anything.
  - context/request = C0 floor (regime constant 39.6k) + budget increment G
    (group median of input/N − C0); tokens linear in N (Model A′).
  - output = ω·N; cost = composition × explicit VERSIONED pricing snapshot
    (`LIST_PRICING_2026_08`, the E-verified list table — an input, never fitted).
  - Predictive sigmas from the corpus: within-group pooled log-sd with
    1+1/k widening (group mode) or within²+between²·(1+1/g) (prior mode).
  - Dual-path divergence: Path B = effort × median(active/effort) ×
    median(tokens/active); gate at 1.5× widens the interval to the hull of
    both bands, point stays on Path A (D/C7 convention).
- `corpus.ts` — read-only corpus-v2 loader.
- `backtest.ts` + `run-backtest.ts` — LORO/LOGO/LOREPO harness
  (fit-candidates-v3 fold conventions), with comparators: production
  (frozen forecasts in the corpus rows), C2d, and the rejected C4 (both
  ported from Agent C's script, credited).
- `short-horizon.test.ts` — 16 vitest tests, deterministic (seeded
  mulberry32 only; no Date.now / unseeded Math.random).

## 2. Backtest (eligible n=12; med|lnErr| / coverage of [P5,P95])

| candidate | LORO tokens | LOGO tokens | LOREPO tokens | LORO cost | LORO hours |
|---|---|---|---|---|---|
| **PROTO** | **0.111** (12/12) | **0.195** (10/12) | 0.511 (10/12) | 0.140 (10/12) | 0.084 (10/12) |
| production | 1.641 (0/12) | 1.641 (0/12) | 1.641 (0/12) | 2.488 (0/12) | 4.982 (0/12) |
| C2d | 0.189 (10/12) | 0.193 (10/12) | 0.196 (9/12) | 0.237 (12/12) | 0.470 (10/12) |
| C4 (rejected) | 0.181 (10/12) | 0.168 (11/12) | 0.154 (11/12) | 0.278 (12/12) | 0.433 (12/12) |

- Reproduces the loop's round-3 numbers: PROTO ≡ C6 (LORO 0.111, LOGO 0.195,
  LOREPO 0.511). The C2d tie on new task groups (0.195 vs 0.193) is real and
  unchanged; C4's LOGO/LOREPO edge is the documented mirror-cancellation and
  stays rejected.
- New-task deployment ratios (LOGO per-run): 0.65–1.80× — same band the
  consolidated report promises. Production frozen forecasts on the same rows:
  3.3–8.9× high, bands disjoint from every actual.
- Known repo-blindness: LOREPO tokens 0.511 (the model has no repo term by
  design; the budget G is task-scoped — this is the honest new-repo cost until
  a third repo exists).
- **New finding from building it:** a task-TYPE fallback (my addition, not in
  the mandate) DEGRADES LOGO transfer 0.195 → 0.418: with 2 repos, type
  medians import the other repo's exploration budget. Shipped OFF by default
  (`useTypeResolution` option kept so the finding reproduces; regression test
  pins it).

## 3. Item 4 — uncertainty verification (eligible n=12, LORO)

Quantile convention: pessimistic = **P95** (not P90). Decided by data: the
Exp-4 identical-task heavy rep sits at z≈+1.2–1.5 depending on centering; a
P90 band can exclude a measured ordinary replicate, violating "a messy
successful run stays inside".

| metric | ≤p50 | ≤expected | ≤pessimistic | ≥optimistic |
|---|---|---|---|---|
| tokens | 5/12 | 5/12 | 12/12 | 12/12 |
| cost | 3/12 | 4/12 | 10/12 | 12/12 |
| hours | 5/12 | 5/12 | 10/12 | 12/12 |

- Expected counts: p50 ~6/12 (binomial sd ~1.7 → all three p50 rows are
  within noise); pessimistic ~11.4/12. n=12 makes this INDICATIVE, not
  conclusive — stated in the harness output itself.
- The two cost misses trace to the n=1 eligible ignorerules group (its LORO
  fold has no group left) and composition variance (cache-write share φ
  spans 0.036–0.16; the model uses the train median — C's documented
  derived-cost weakness, inherited knowingly).
- **Exp-4 identical-task spread test (explicit)**: under the identical-task
  predictive distribution (group mode, express), 352,985 → z=−0.56 and
  533,380 → z=+1.17: BOTH inside [P5, P95] = [272,634, 596,588]. Pinned by
  test.

## 4. Stress results

1. **Messy r3-valid under strict LORO** (fit without it, k=2 reps left):
   p50 372,810, band [254,123, 546,929] — actual 533,380 INSIDE. The 1+1/k
   predictive widening is what keeps it in (plain within-sigma bands would
   clip it at ~509k — the widening is load-bearing, not cosmetic).
2. **Hypothetical 3×-median-N wasteful run**: z=+4.9 — OUTSIDE, and correctly
   so. Corpus max within-group spread is 2.0×; a 3×-N run is a regime break,
   not sampling noise. Detection duty: the per-link ledger (live N vs the
   N_req band) and the divergence gate — not statically wider intervals,
   which would destroy the interval's information content for every normal run.
3. **Failed run (40% of median N, acceptance not passed)**: consumption
   251,674 falls BELOW P5 — outside, correctly: intervals are labeled
   success-conditional (`pSuccess.successConditionalIntervals: true`).
   Failure probability is priced separately (rule-of-three ≤0.25 on n=12
   eligible; ≤0.21 on all 14), its consumption is bounded above by the
   interval, and rework cost is an explicitly absent (unmeasured) line item.
4. **Divergence gate**: 100h-effort prior-mode forecast → Path A 621,514 vs
   Path B 24,154,776 (lnRatio −3.66) → gate fires, interval widens to the
   hull [343,923, 41,890,044], point stays on Path A, and TWO domain
   warnings emit (effort outside [2,4]h band; prior mode in use). This is the
   intended behavior when the two philosophies disagree by 39×: scream,
   don't average.

## 5. Honest limits

- All parameters from 12 eligible runs, 4 task groups, 2 repos, 1 regime
  (claude-sonnet-5 / claude-code 2.1.x), N∈[7,18], all-success corpus.
  Domain gates fire outside the effort band and on prior-mode resolution;
  N-extrapolation warning above the measured max.
- LOREPO 0.511 tokens: the prototype is repo-blind for new repos —
  measured, disclosed, and the third-repo corpus increment is the fix.
- Hours: latency-law LORO 0.084 is in-group skill; out-of-group the E
  objection stands (one-fold-driven), so both variants ship and the
  labeled-constant is the documented fallback.
- p50/pessimistic calibration at n=12 cannot distinguish an honest 50% from
  35–65%; only more groups fix this.
- The 11 pre-existing type errors in `scripts/calibration-corpus.ts` /
  `scripts/exp4-analysis.ts` predate this work (uncommitted contracts
  changes from a parallel workstream in the shared tree; they fail with and
  without the prototype present). Prototype files typecheck clean; the
  prototype test suite passes green. Not touched — not my workstream.

## 6. Files

- `packages/evals/src/calibration/prototype/short-horizon.ts`
- `packages/evals/src/calibration/prototype/corpus.ts`
- `packages/evals/src/calibration/prototype/backtest.ts`
- `packages/evals/src/calibration/prototype/run-backtest.ts`
- `packages/evals/src/calibration/prototype/short-horizon.test.ts`
