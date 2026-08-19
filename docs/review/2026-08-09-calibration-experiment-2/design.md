# Experiment 2: task-type variation at fixed size — pre-registered design

Written BEFORE the task was added to the catalog, before any freeze, and
before any paid execution. The decision rules below are fixed now so the
results cannot be read into them later.

## 1. Question

Experiment 1 (five valid rounds of `cba-globtoregexp-test-expansion`,
`docs/review/2026-08-09-calibration-experiment/`) established that for one
small test-expansion task, ARCHITECT's Layer-1 forecast is ~4.2x over on
tokens at the median, ~9.6x over on cost, ~90x over on active agent-hours,
and that virtually all of the error is one TIME-ANCHOR error seen twice
(hours over, burn under) while the WORK chain (loops, per-loop tokens) is
nearly right. The measurement-definition audit (report §16) closed with
COMPARISON VALID, twice independently.

The binding uncertainty is task diversity. The obvious next axis — task SIZE
— is blocked within existing authorization: ARCHITECT's own pessimistic cost
forecast scales with authored effort, and at ~2.14h it crosses the $10
implementation ceiling (the 2h task's pessimistic bound is already $9.34).
The catalog's larger tasks (`express-header-bugfix` 3.5h, pessimistic ≈ $16;
`flask-error-handler-feature` 10.5h, ≈ $49) are all ceiling-blocked, and are
additionally unwired (no scan, no acceptance plan, unverified premises).
Raising a ceiling to make a run possible is prohibited without new
authorization, so the size axis is deferred to the owner.

What IS executable within existing authorization: vary TASK TYPE at fixed
~2h size in the one scanned repository. That tests the central open
hypothesis from experiment 1's calibration analysis:

> Is the time-anchor error task-type-independent (as the structural
> "loops-first" restructure assumes), or is it specific to test-only work?

## 2. Design

- **New task** `cba-changesurface-match-feature`, type `backend_feature`,
  authored to hold every Layer-1 forecast input identical to experiment 1's
  task: same repository and pinned commit (`55b3ef16`), same include globs
  (measured surface: 2 files), one backlog item at 2.0h estimated effort,
  aiSuitability 0.9, complexity `simple`, humanEquivalentEffortHours 2.
  Intent: the frozen forecast should come out numerically IDENTICAL to
  experiment 1's (3,262,622.72 tokens / $5.591208 / 4 agent-hours). If it
  does not, that is itself a finding about hidden type-sensitivity in the
  forecast chain — record it, then proceed.
- The task is a genuine small feature with a public surface: expose the
  module's existing (private) change-surface matching as two new exported
  functions in `packages/integrations/src/repository/extract.ts`, plus
  tests. Acceptance is command-checkable (suite passes; test count ≥ 56 from
  the pinned 46; exactly two changed files; clean build; exports present in
  the diff; listed behaviours asserted).
- **Repetitions: 3** (r9–r11), sequential, max-live-runs 1, same model
  (`claude-sonnet-5`), same runner, same 21-check validity gate, executor
  blinded to the forecast as before.
- **Budget**: per-run ceilings unchanged ($10 implementation / $6 evaluator /
  $20 combined). Worst-case reservation $20/run, sequential, settled after
  each; expected actuals ~$0.5–1.3/run based on experiment 1. Experiment
  ledger cap $50 total; $6.07 already spent; 3 × $20 worst case never
  co-reserved (sequential), so committed spend peaks ≤ $26.07.

## 3. Pre-registered decision rules

Primary quantities per run, same definitions as experiment 1 (audited
identical semantics): task tokens (four provider categories, implementer
only), implementation cost, active agent-hours (session wall-clock).

Reference regime from experiment 1 (n=5): agent-hours ratio
(predicted/actual) 72–104x; token ratio 3.3–6.5x; sustained burn
11.3–20.1M tokens/agent-hour.

- **R1 (type-independence of the time anchor).** If the median agent-hours
  ratio over r9–r11 lands in [45x, 180x], the time-anchor error is judged
  consistent across task types at this size; this STRENGTHENS the queued
  loops-first structural restructure and the falsification of
  `BURN_CEIL_TOKENS_PER_AGENT_HOUR = 5M`. If it lands below 20x or above
  300x, the anchor error is task-type-dependent and the restructure
  hypothesis needs a type term before it can be trusted.
- **R2 (token regime).** If the median token ratio lands in [2x, 8x], same
  regime as experiment 1. Below 1.5x — the token overprediction does NOT
  generalize even at fixed size, and no token-side recalibration may be
  fitted from experiment 1's data alone. Above 12x — type-dependence in the
  opposite direction; same consequence.
- **R3 (burn ceiling).** If all valid runs again sustain > 5M
  tokens/agent-hour, the queued `BURN_CEIL_TOKENS_PER_AGENT_HOUR`
  falsification gains a second task type; the queued change stays queued
  (applying it remains out of scope for this experiment).
- **R4 (work chain).** Record requests/run and tokens/request. If requests
  stay within 2x of experiment 1's 9–18 range despite the different work
  type, the "loops track work items, not hours" reading gains support.
- **No numeric model change will be made from this experiment's data**,
  regardless of outcome. n=3 of a second 2h task in the same repository can
  confirm or refute REGIME membership; it cannot fit constants. Anything
  fitted would still be two tasks, one repo, one size — below the ≥3
  distinct groups the holdout machinery requires.
- **Validity**: a run failing any of the 21 gate checks is invalid, excluded,
  and repaired-then-rerun only per the standing paid-run policy (diagnose →
  reproduce free → fix → verify free → independent review → paid). Invalid
  runs never calibrate and never count toward r9–r11.

## 4. What this experiment cannot answer (declared now)

- Anything about task SIZE (ceiling-blocked; owner decision needed).
- Anything about other repositories, models, or no-cache harness regimes.
- Whether experiment 1's floor effects are floors (needs size variation).
- Completion modeling (still no forecast quantity for it).

## 5. Deviations

Any deviation from this design (task edits after freeze, added repetitions,
changed thresholds) must be recorded in the experiment 2 report with its
reason, before analysis.
