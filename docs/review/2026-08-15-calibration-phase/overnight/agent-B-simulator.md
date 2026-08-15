# Agent B — overnight items 5+6: long-horizon simulator prototype + G8 gate

Date: 2026-08-15 (overnight execution mode). Commit: `d504d36`.
FREE-only; isolated prototype; nothing in production imports it; no paid
runs; no production constant changed.

## Modules

- `packages/evals/src/calibration/prototype/provenance.ts` — provenance-
  carrying `SimParam` (measured / derived / prior / policy), binding
  reports, feasibility screen, and `gateOutput` — the G8 prior-provenance
  gate as code.
- `packages/evals/src/calibration/prototype/long-horizon-sim.ts` — the
  attempt-based seeded Monte Carlo aggregator.
- `packages/evals/src/calibration/prototype/long-horizon-sim.test.ts` —
  13 deterministic stress tests (all green; `pnpm exec vitest run
  src/calibration/prototype/long-horizon-sim.test.ts` from
  packages/evals, ~6.5s).

Note: the `prototype/` directory is shared with other overnight agents'
items (E1 review-instrumentation schema `review-observation.ts` etc.,
committed separately as `36c3322`; short-horizon/backtest/regime-sentinel
files were in flight in the working tree while this was built). My three
files typecheck clean; the package-level `tsc --noEmit` failures that
exist tonight are in `scripts/exp4-analysis.ts` (pre-existing) and other
agents' in-flight files, not in this deliverable.

## Architecture (implements round 1–2 as code, amended round 4b)

- **Seeded**: explicit `seed` parameter, mulberry32 streams, replicate
  seeds derived by hash; no `Date.now` anywhere; same seed → byte-identical
  summary (pinned by test).
- **Work items** carry class flags `{aiSuitable, humanOwned,
  reviewRequired, integration}`, dependencies, size class
  (`in_support`/`out_of_support`), task group, repo.
- **Shared-factor correlation** (the round-2 hierarchy): regime `M`
  sampled ONCE per replicate (width = G3c POLICY dial), repo `R` once per
  repo (measured thin, sigma 0.18), task-group `T` once per group
  (measured, sigma 0.391, df=3), idiosyncratic per attempt (measured,
  sigma 0.206). Anchors pinned from corpus-v2 eligible-12 (0.632M tokens /
  0.0346h per attempt, 0.741 $/M). Known simplification, stated: the
  idiosyncratic term rides on attempt TOTALS (the corpus-granularity
  carrier); wiring it through D's envelope carriers (N, budget, output) is
  the round-2 interface and remains future work — the residual-check
  discipline (push-forward must reproduce 0.206) is how that wiring will
  be validated.
- **Attempt loop per AI item**: first attempt; first-class FAILURE branch
  (probability `pFail`, consumption kept, scope lost); review rounds pass
  with `q`, else a rework attempt (`f` x base) plus re-review, bounded at
  4 rounds. All three knobs provenance-labeled PRIOR with sources naming
  the experiment that measures them (E1/E2).
- **Scheduler** (minimal reimplementation, same shape production pins —
  deliberately NOT imported from `@cba/core` to keep the prototype off
  production contracts): topological order by dependency depth,
  concurrency-capped agent lanes, human pool, reviewer pool with weekly
  capacity + pickup latency; review runs serially after execution; rework
  re-occupies the agent lane.
- **Outputs**: distributions (p10/p50/p90/mean/sdLn) for tokens, cost,
  active agent-hours, delivered scope; rework/failure rates; measured-
  coverage share; variance decomposition (full vs shared-factors-disabled
  on identical RNG streams → `sharedShareOfVariance`); sensitivity-ranked
  binding parameters; and **gated** calendar + total-delivery-cost.

## G8 gate semantics (item 6)

Every parameter carries provenance. `calendarWeeks` and
`totalDeliveryCostUsd` REFUSE — returning a refusal object with the
feasibility screen (review demand vs declared capacity at the prior's
low/central/high, plus named understatements) and the E1/E2 measurement
demand — while any binding-constraint parameter is provenance
prior/policy. Binding is determined two ways, and both are needed:

- **sensitivity**: one-at-a-time sweep over the parameter's declared
  range moves the output's P50 by ≥1.25x (paired seeds, deterministic);
- **structural**: the parameter is on the output's structural candidate
  list (calendar: review service time, q; total cost: + spec authoring,
  rate) and binds REGARDLESS of its declared range — the defense against
  E's round-4b attack: an author can pin a prior flat until the sweep
  goes quiet, and a narrowed prior is still a prior. The refusal carries
  the note "narrowing is not measuring".

The E1-fixture test shows the unlock path: with review service time, q
and f relabeled measured, calendar EMITS while total-delivery-cost stays
refused (spec authoring still a prior) — per-output gating, not a master
switch.

## Stress-case results (all 13 tests green, deterministic seeds)

- **Determinism**: same seed byte-identical; different seed differs.
- **Many independent tasks** (60, E1 fixture): calendar emits, >2.5 wk
  (reviewer lane floor).
- **Dominant critical path**: a 12-chain is NOT parallelized away — 4
  agents = 1 agent on the chain (equal to 9 decimals); chain ≥
  independent. Echoes large-plan property 3.
- **Heavy parallel AI**: 5 agents shorten the calendar; tokens p50
  EXACTLY equal across 1/5/10-capped staffing (consumption never reads
  staffing); 10 staffed at cap 4 schedules identically to 4 staffed.
- **Review-constrained**: capacity 2 vs 40 h/wk stretches calendar >3x;
  pickup latency alone lengthens it.
- **Correlated underperformance**: regime M at a x3 pessimistic tail
  moves p50 AND p10 by exactly 3.000 — every replicate together, nothing
  averaged away.
- **Rework/failures**: q=0.5, f=0.5, pFail=0.15 → rework attempts mean
  ~44/replicate (Q4) and >5 (30-item case), failure rate ≈0.15 band,
  delivered scope p50 <0.95, tokens >1.1x the clean run — failures keep
  their consumption (owner measurement directive honored).
- **Q4-scale (200 items, seed 2026, 150 replicates)**: tokens p10/p50/p90
  = 250/474/908M (sdLn 0.50), compute cost p50 $352, active agent-hours
  p50 26h, delivered scope p50 0.95, measured coverage 10.1% (minority,
  as required), rework mean 43.8. **Calendar and total cost REFUSED**;
  top binding parameter = reviewServiceHoursPerItem (prior,
  impact x4.43, structural+sensitivity); screen capacity multiple central
  x1.6 (low x0.11 — the trap — high x6.5).

### CRITICAL non-collapse property (seed 99, 400 replicates)

| | 10 items | 200 items |
|---|---|---|
| sdLn(tokens), full model | 0.590 | **0.588** |
| sqrt-n prediction for 200 | — | 0.132 |
| sdLn idio-only (shared disabled) | 0.078 | 0.017 |
| sharedShareOfVariance | — | 0.9992 |

The program band does NOT collapse: 200 items carry the same width as 10
(0.588 vs 0.590; sqrt-n would predict 0.132 — the assert requires >2.5x
that). The idio-only run shows sqrt-n applying exactly where it should
(0.078 → 0.017 ≈ /4.5 ≈ sqrt(20)), so the mechanism — shared factors
carry the width, per-item noise diversifies — is demonstrated, not
asserted. This is G3 as executable property.

### Adversarial examples (the gate refuses confident wrong plans)

1. **Narrowed optimistic review prior** (0.2h flat, q=0.98 flat, 140
   items): the feasibility screen itself is green (capacity multiple
   <1) — the exact authority-laundering scenario E constructed — and the
   gate still REFUSES: reviewService binds `structural`, note "narrowing
   is not measuring". Asserted.
2. **Partial measurement** (review time measured, q still prior):
   refused — every structural candidate must be measured. Asserted.
3. **All-friendly Q4** (pFail 0, q 0.95, regime dial ~1): calendar and
   total cost both refused. Asserted.
4. **Unlock path**: E1 fixture emits calendar, still refuses total cost
   (spec authoring prior named as blocker). Asserted.

## Caveats

- Prototype-grade scheduler: single pooled reviewer lane, fixed pickup
  latency, human items on one pooled lane, spec hours costed not
  scheduled — all named in the screen's `understatements`.
- Binding sweep runs at 40 replicates/point: rankings are stable under
  the paired-seed design but are screen-grade, not publication-grade.
- The idio-on-totals simplification above; regime sigma remains a POLICY
  dial (E5 regime sentinel is a sibling overnight item).
- Tests were run standalone (13/13 green) and the three files typecheck
  clean; the full evals suite was not certified tonight because the tree
  carries other agents' in-flight work.

## Commits

- `d504d36` — simulator + gate + stress suite (3 files, 1,409 insertions).
- This report: committed separately.

## Addendum: item-distribution injection contract (reassignment, commit 9a822ef)

The "idio-on-totals pending D-envelope wiring" caveat now has its seam.
`packages/evals/src/calibration/prototype/item-distribution.ts` defines,
from the consumer side, what the simulator accepts per work item:
`{tokensLn, activeHoursLn}` as `{mu, sigmaIdio}` (idiosyncratic width
ONLY — shared widths stay in the simulator, so the decomposition cannot
be double-counted), `sharedFactorKeys` naming which shared factors
multiply the item, a failure branch, and per-link provenance with an
`affects` list naming the gated outputs each link constrains. The typed
`fromShortHorizonForecast(...)` adapter is a stub awaiting Agent A's
`short-horizon.ts` (not imported; being built concurrently), with the
wiring rule stated in code: an adapter must never upgrade provenance —
relabeling a prior as derived is the laundering G8 exists to stop.

The simulator treats an injected distribution as authoritative for its
item (internal size/integration priors and scenario `pFail` bypassed),
keeps RNG draw counts identical so seeds stay comparable, and gates
injected prior/policy links structurally (no aggregator-level range to
sweep — provenance gates directly). Three contract tests (suite now
16/16 green): an injected sigma of 0.5 vs 0.05 moves the idio channel
only, with the shared channel unmoved (<0.15 difference); an injected
prior hours-link refuses the calendar that the E1 fixture otherwise
emits, with blocker `item:activeHoursPerAttempt` (structural, "provenance
gates directly"); same-seed byte-identical summaries survive injection,
and the stub throws until A lands.

## Addendum 2: policy-ACCEPTED path (E code-review fix, commit above)

E's overnight code review found totalDeliveryCostUsd permanently
unemittable: the rate card is structurally binding and policy provenance
blocked the gate with no input that could ever unlock it. Chosen fix: the
acceptance path, because a rate card is an explicit decision, not
unmeasured uncertainty, and the two deserve different unlocks — priors
are retired by measurement (E1/E2), policy by a recorded owner
acknowledgment. `PolicyAcceptance {key, acceptedBy, note}` unlocks POLICY
blockers only; the emitted output records the applied acceptances so a
reader sees who owned each decision; acceptances naming PRIOR parameters
are ignored outright (accepting a review prior still refuses the
calendar — the laundering guard holds). Suite 19/19 green.
