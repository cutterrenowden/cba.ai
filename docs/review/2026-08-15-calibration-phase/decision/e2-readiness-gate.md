# E2 readiness gate — derived from the simulator, not invented

Date: 2026-08-15. Owner directive: E2 mini-program HELD (design frozen at
`packages/evals/src/calibration/prototype/e2-program.ts`, commit 6b2329c);
derive how much real E1 review-loop evidence is needed before E2
meaningfully tests calendar/project aggregation rather than rediscovering
that the review prior is unsupported.

Derivation script (seeded, deterministic, FREE, read-only import of the
frozen program): `packages/evals/scripts/scratch-b/e2-readiness-gate.ts`
(`pnpm exec tsx scripts/scratch-b/e2-readiness-gate.ts` from
packages/evals). Sections [R0]–[R5] below are its output.

## Question, made precise

E2's calendar prediction interval has two kinds of width: (a) EPISTEMIC
width from the review-service-time posterior (the binding constraint the
G8 gate blocks on), and (b) the width contributed by what E2 actually
exists to test — aggregation structure, DAG/queue behavior, cross-item
correlation (shared factors), rework-loop draws, failures. E2 becomes
meaningful when (b) dominates: otherwise its calendar outcome, whatever
it is, is uninformative about aggregation because the review prior could
explain any result. The gate is the posterior width at which dominance
flips.

## Method

Run the long-horizon simulator ON THE FROZEN E2 SHAPE ([R0]: 8 items — 7
AI, 1 human; 3 reviewed; 2 integration; the i1/i2→i5→i8 DAG) in the
post-E1 hypothetical (review quantities labeled measured so the calendar
emits), then:

- **[R1]** sigma_test = sd ln(calendar) at FIXED service time = **0.321**
  (calendar p10/p50/p90 = 0.71/1.40/2.10 weeks). This is the E2-tested
  width: rework-round draws on the 3 reviewed items, failure draws,
  shared-factor correlation, idio variation, queue/DAG structure.
- **[R2]** beta = elasticity of calendar p50 to service time, paired
  seeds ±0.25 in ln = **0.851** (below 1 because ~15% of the calendar is
  execution/human/DAG structure that service time does not scale).
- **[R3]** Review-service epistemic contribution to calendar log-sd is
  beta x sigma_mu (sigma_mu = posterior sd of ln of the cell-median
  service time). Dominance thresholds:
  - 50% variance share: sigma_mu ≤ sigma_test/beta = **0.377** → the
    cell median known within **F80 ≤ 1.62** at 80% CI;
  - 33% share (E2-tested quantities carry ≥2/3): sigma_mu ≤ **0.267** →
    **F80 ≤ 1.41**.
- **[R4]** Posterior width → observation count: sigma_mu = sd_ln_pop/√n
  per reviewer-regime cell (iid within cell), n = (sd_ln_pop/sigma_mu)².

## Assumptions (stated in the script header)

A1 E2 items are in-support size on this repo (~3h declared); human item
16h. A2 Reviewer capacity 10 h/wk, pickup latency 0.05 wk — the gate is
conditional on this operating shape. A3 iid observations within a
reviewer-regime cell (reviewer x change-class); the E2 program spans
**~2 cells** (one reviewer pool; feature-ish vs telemetry/test-ish
changes); cells need independent means, so total n = c x n_per_cell.
A4 Per-item service scatter is not resampled in-sim, slightly
understating sigma_test — errs toward demanding MORE evidence (safe
side). A5 q and f are E1-measured in the hypothetical; their draw-level
stochasticity is inside sigma_test (E2 tests the loop, not the prior).

## THE GATE (recommended: the 33%-share form)

> **E2's calendar/aggregation claims are meaningful once the review-
> service cell-median is estimated within a factor of ~1.4 at 80% CI
> (posterior sd of ln ≤ 0.267) in each of the ~2 reviewer-regime cells
> the program spans — approximately 7 observations per cell (planning
> number, includes small-n t-inflation) if the true spread is sd(ln) ≈
> 0.6, i.e. ~14 reviewed PRs total.**

Sensitivity of n to the unknown true spread (per cell; planning numbers
x1.25 for unknown-variance t-inflation; totals for c = 1/2/4 cells):

| gate | sd(ln)=0.3 | sd(ln)=0.6 | sd(ln)=1.0 |
|---|---|---|---|
| 50%-share (F80 ≤ 1.62) | 1 (tot 1/2/4) | 4 (tot 4/8/16) | 9 (tot 9/18/36) |
| **33%-share (F80 ≤ 1.41)** | 2 (tot 2/4/8) | **7 (tot 7/14/28)** | 18 (tot 18/36/72) |

Convergence worth noting: the E1 design's ~30-PR instrumentation target
covers the 33%-share gate at 2 cells even if the true spread is sd(ln) ≈
1.0 (36 ≈ 30) and covers sd(ln) ≈ 0.6 twice over. E1 as designed IS the
gate-opener; no re-scoping of E1 is implied.

## What E2 CAN test before the gate, and only after

**Before** (calendar-free — the simulator's ungated outputs; [R5] shows
the G8 gate physically refusing the E2 calendar under honest prior
labels, so the pre-gate protocol cannot over-claim through this
machinery): token/cost/scope aggregation against per-item measurement
rows; N and consumption for REAL (unfrozen) backlog items; spec-authoring
and integration-overhead measurement rows; rework-round counts and
failure outcomes as counts; cross-item correlation through the
consumption channel (shared-factor evidence; the E2-shaped run shows
sharedShareOfVariance ≈ 0.97). These are precisely the
ProgramItemMeasurement quantities the frozen design records.

**Only after**: any calendar prediction-interval claim, any
reviewer-bound duration claim, any total-delivery-cost claim (which
additionally needs the rate-card policy acceptance), and any statement
that E2 "validated" or "falsified" the aggregation model's calendar
behavior.

## Caveats

The derived constants (sigma_test 0.321, beta 0.851, and therefore F80
and every n) are conditional on the simulator's current widths (q/f
centrals, shared sigmas, A2's reviewer shape). That is the point of
shipping the derivation as a seeded script rather than a number: when E1
data starts landing, re-running it against updated widths re-derives the
gate — the criterion's FORM (posterior share of calendar log-variance)
is the stable part. The 33%/50% share choice is a policy threshold and
is labeled as one; both are reported. sd(ln) service-time spreads of
0.3–1.0 bracket plausible engineering-review behavior, and the first ~5
E1 observations will locate the true spread well enough to pick the row.
