# Agent E — overnight item 12: adversarial review of code, tests, backtests, simulations, experiment designs

Date: 2026-08-15. Scope: streams H, A, B, X, D as committed on `accuracy/layer1-calibration`
(1c1ff02..bb6d0cc). Everything below was executed or inspected by me, not taken from the
stream reports. Verdict key: PASS / FIX-REQUIRED (named) / UNRESOLVED-preserve.

## 0. What I ran

- **Full evals suite: 30 files, 853/853 passed. Contracts: 4 files, 61/61 passed.** Matches
  both claimed counts exactly.
- The four prototype suites standalone (long-horizon-sim 16 + adapter 9+16-in-file + regime-sentinel 14
  + e2-program 14 = 53/53), A's `run-backtest.ts`, D's divergence script, X's `e4-power-sim.ts` —
  all deterministic, all reproducing their documents' quoted numbers (PROTO 0.111/0.195/0.511,
  stress z=+4.9 / z=−0.56 / +1.17, divergence-gate lnRatio −3.66; semver 0.50/9.1σ table;
  E4 94.3/84.0/97.9/85.4% and 6.83% ceiling risk).

## 1. Cross-cutting checks (attack list items 2 and part of 3) — all clean

- **Seeded determinism:** no `Date.now`/unseeded `Math.random`/`performance.now`/`new Date(` in any
  new prototype, script, or corpus-builder code (grep over all five streams' files; the only hit is
  a comment asserting the property). Simulator consumes shared-factor draws even when disabled
  (paired-seed hygiene); `capturedAt` is an ingest argument, not a clock read; harness timestamps
  are verbatim stream strings (test-pinned "no clock read").
- **Prototype→production leakage:** zero imports of `prototype/` anywhere under `packages/core`
  (grep). The prototype imports only node builtins, the evals-local seeded RNG, and read-only
  corpus results. B's `item-distribution.ts` stub still throws; A implemented the adapter as a
  sibling — contract discipline held.
- **Evaluator contamination:** none. Every computed number reads implementation columns only. The
  new corpus builder makes this arithmetic, not convention: `assertNoEvaluatorLeakage` requires the
  implementation columns to equal the implementer-only ledger totals and to sit strictly below the
  harness total; the instrumentation suite asserts the separation numerically under the new fields.
- **Closed records:** `git diff origin/accuracy/layer1-calibration..HEAD -- packages/evals/results/benchmark`
  is EMPTY; the overnight span (a885bc7..HEAD) touches results only by ADDING
  `corpus-v2-diagnostics.json` (a diagnostics artifact, not a record). Corpus-v2 byte-identity is
  now enforced by test — builder drift forces a v3. No closed-record edits anywhere.
- **A-adapter provenance upgrades:** none found. Mapping is conservative: tokens "measured" only in
  group mode (a direct statistic of measured runs), hours "derived" AT BEST everywhere with the
  E-contested status named in the source string, pricing "derived" (a verified input, not a future
  measurement), failure "prior" with the rule-of-three bound labeled as a bound.
- **Gate bypasses:** none. `calendarWeeks`/`totalDeliveryCostUsd` exist only as `Gated<T>` through
  `gateOutput`; the refusal payload carries the feasibility screen (the round-4b-sanctioned output)
  and never the refused distribution; injected prior/policy links gate structurally with no sweepable
  range ("provenance gates directly"); the narrowed-flat-prior defense is implemented and tested
  against exactly my round-4 authority-laundering construction.

## 2. Stream H — contracts 1.14.0 + harness 1.1.0 + corpus tooling: **PASS**

Everything claimed was verified: per-request `firstEventAt`/`lastEventAt`/latency with
absence-not-zero and negative-clock refusal semantics (tested); per-request tool attribution
deduplicated by `tool_use` id with unknown-vs-zero preserved (tested); implementer streams persisted
on every exit path with persistence failure non-fatal (tested); node-version provenance optional and
absent-when-unknowable (tested); corpus builder with strict zod schema, duplicate refusal,
leakage arithmetic, byte-identity reproduction of corpus-v2, and a diagnostics file whose
missing-value table currently shows zero missing (verified by running the suite that rebuilds it).

**The r2-valid failure class is genuinely simulated** (attack item 6): the pre-existing test
"persists the evaluator's streams and names the terminal status when it dies at its ceiling"
reproduces the incident exactly — evaluator exits 1 at `error_max_turns`, streams persisted, reason
carries `limit_reached` — and H's new tests add the implementer-side analogues that were the actual
gap (nonzero-exit-with-error-result, mid-stream timeout with partial usage counted and roll-up
refused, garbage-crash with durable unavailable record, persistence-failure survivability). The
whole failure lattice in H's §2 table maps to real tests; I located each one.

UNRESOLVED-preserve (H states it itself, honestly): the implementer stream shape is assumed
symmetric with the verified evaluator transcript; no timestamped implementer transcript exists yet,
so the first live run is the real test of the new capture path. Also true and stated: zero
timestamped ledger rows exist — the latency law still has no per-request measured observation.

## 3. Stream A — short-horizon prototype + backtest + adapter: **PASS with one FIX-REQUIRED**

Verified: backtest table reproduces round-3 exactly (PROTO ≡ C6; C2d/C4 comparators match
fit-candidates-v3); quantile calibration counts and both stress verdicts reproduce; the divergence
gate fires at 39× with hull-widening and two domain warnings; the type-fallback degradation
(0.195→0.418 LOGO) is a genuine adverse finding, shipped off-by-default with a regression pin —
this is what honest prototype work looks like. Pricing is the E-verified list table as a versioned
input. P95-not-P90 pessimistic is argued from a measured replicate (z≈+1.2 would breach P90) —
defensible, and the convention is stated on the output.

**FIX-REQUIRED (A + adapter jointly): the 1/k widening is routed to a channel that diversifies.**
In group mode `idioLn = within·√(1+1/k)` and the adapter subscribes only `regime`. The `1/k` part
is the estimation error of the group median — SHARED by every item forecast from that median, not
idiosyncratic. In B's simulator it will √n-away across same-group items, understating program width
by up to `within·√(1/k)` ≈ 0.12 (k=3) on the shared side. This is precisely the error class G3
polices. Fix: route the estimation-error component to a `group-estimation:<id>` shared factor (or
carry it as a named understatement in the contract until wired). Modest in magnitude today; wrong
in kind.

UNRESOLVED-preserve (documented by A, agreed): no contract channel for a FIRED divergence gate or
domain warnings ("contested" flag); tokens/hours correlation forced to 1.0 by the simulator's single
idio draw vs measured distinct widths; `pFail` bound-as-point needs a machine-readable marker.

## 4. Stream B — provenance + long-horizon simulator + injection contract: **PASS with one FIX-REQUIRED**

Verified by running: byte-identical same-seed summaries; the **non-collapse property is a real
executable assertion** (sd200 > 2.5× the √n prediction; idio-only run shows √n applying exactly
where it should — the mechanism is demonstrated on identical RNG streams, not asserted); consumption
never reads staffing; the chain floor holds; review capacity stretches calendar; the three
adversarial gate tests (narrowed-flat prior with green screen still refused; partial measurement
refused; all-friendly refused) implement my round-4b structural amendment faithfully. The G8 gate
code has no emission path outside `gateOutput`.

**FIX-REQUIRED: `totalDeliveryCostUsd` is permanently unemittable as coded, and nothing says so.**
`humanHourlyRateUsd` is provenance `policy` AND on the output's structural list; `gateOutput`
blocks policy. A rate card will never become "measured", so the per-output unlock story ("still
refuses total cost — spec authoring prior named as blocker") is misleading: after E1+E2 flip every
empirical link, total cost STILL refuses, forever. Either (a) add an owner-signed
`policy-accepted` pathway that emits with the policy dial named on the face of the output (the
round-2 G3c distinction between unmeasured-empirical and legitimate-policy, which this gate
currently collapses), or (b) state in code and report that total delivery cost is intentionally
never emittable. Decide; both are honest, silence is not.

Minor, disclosed, accepted: 40-replicate sweeps are screen-grade; scheduler simplifications are
named in `understatements`; idio-on-totals remains the round-2 interface debt with its residual
check stated (and the injection contract is the right seam for it).

## 5. Stream X — E1 schema/ingest + E4 power sim + E2 program: **FIX-REQUIRED (three named)**

**X-1 (E1 schema hole — fabrication).** The schema enforces internal consistency (rounds↔arrays,
span↔timestamps to 0.1 day, rework-basis coupling), class segregation by refusal, duplicate refusal,
all-or-nothing batches, pseudonymity, and a provenance map that a test holds congruent with the
schema keys — all good. But **nothing ties a `measured_pr` row to an actual PR**: `prUrl` is
OPTIONAL, `enteredBy` is OPTIONAL, and the ingest tool never cross-checks a single AUTOMATIC field
against the PR API. An internally-consistent fabricated row ingests as measured evidence. Contrast
the benchmark corpus, where the harness itself produces the record and the ledger identity proves
no call is missing — E1 has no analogous anchor. Fix (cheap): require `prUrl` and `enteredBy` for
`measured_pr` rows; add an ingest `--verify-with-gh` mode that recomputes the AUTOMATIC fields
(rounds, timestamps, diff stat, outcome) from `gh api` and refuses on mismatch, with offline ingest
allowed only with an explicit `--unverified` flag recorded into the corpus notes.

**X-2 (E4 power sim — two model errors, one each direction).** The simulation reproduces and its
mechanics (anchored shapes, realized-N regressor, banded H-map, censoring hazard) are sound. Two
attacks land:
1. **No level/task random effect.** Each level is ONE authored task; its 3 reps share that task's
   exploration-budget draw. The corpus itself shows task-level budget spread at fixed type (express
   16.95k vs globtoregexp 25.4k → ~0.14 in ln on plateau context). With a level effect σ≈0.1–0.2,
   β̂ is effectively fit on 4 level-means and the **sat-vs-lin power (the expensive question,
   quoted 94.3%) degrades toward coin-flip territory; the lin-vs-quad 100% survives** (the effect
   size is enormous). The nested-scope design mitigates but cannot eliminate this. Fix: add
   level-effect scenarios to the sim; if sat-power collapses, re-scope the claim to "decides
   linear-vs-quadratic and flags superlinearity."
2. **The spend/ceiling model assumes linear cost under all four truth hypotheses.** Under H-quad,
   T(150) ≈ 128M tokens ≈ $95/run — L3/L4 (and even L2 at ≈$10) smash the ceilings, so under
   exactly the hypothesis the design most needs to catch, the experiment as budgeted cannot run its
   upper levels and the preregistered OLS-on-completed-runs is biased toward the friendly answer
   (the doc knows censoring bias exists but prices its probability at 6.8% using linear-truth
   costs). Fix: per-hypothesis spend/censoring table; preregister ceiling-hit rate itself as a
   superlinearity signal (a $10 ceiling at N≈50 IS the quadratic signature); add a stage-1
   quad-tripwire before any L3 spend. (Minor: the evaluator-cost ratio is capped at 1.5 while
   evaluator burden scales with the behaviour count driving N — adversarial spend is understated.)

**X-3 (E2 — one hypothesis is not estimable as written).** The program definition, DAG, dry-run
validations, stop rules, and abandonment-as-data are all real and tested (14 green). But
**H-E2-1's readout — "mean pairwise correlation ρ̂ of residuals across ≥6 AI items" — is undefined
for one program with one residual per item.** Pairwise correlation requires replication; a single
program yields ONE draw of any shared factor, confounded with model bias. The estimable statistic
is the standardized mean residual (|mean| vs σ_idio/√6), reported as one draw of the shared factor,
exploratory. Rewrite the readout and bands; the current [0.15, 0.9] "SUPPORTED as measurement" band
promises an inference the design cannot deliver. Also state the selection caveat: E2's items are
measurement-infra tasks spec'd by the loop that built the forecaster — atypically well-specified,
so H-E2-5's frozen-vs-real transfer reading is biased toward transfer.

E1's completion criteria, pooled-headline-only analysis plan, and CI honesty (§5) are good and
pre-stated; no fix needed there beyond X-1.

## 6. Stream D — regime sentinel + semver survey/proposal: **PASS with one FIX-REQUIRED**

Sentinel: 14/14 deterministic tests verified; the design decisions are defensible and tested at
their edges (sd floor 0.08 against ~0.01 replicate spreads; one-soft-is-family-noise; acceptance
handled by counts never z; cold-start refusal; mixed-regime batches throw). Reads corpus-shaped
rows only; store wiring correctly out of scope. No contamination.

Survey: the self-adversarial section is real adversarial work — the dayjs demotion by calibrated
measurement (19,844 LOC ≈ express's cell, familiarity overridden by data) and the disclosed
OSS-cleanliness bias are exactly right. The information-gain table reproduces from the committed
script, and reading 8.3's "the large end is NOT where the tie breaks" out of computation rather
than intuition is the survey's best result.

**FIX-REQUIRED: the 9.1σ headline over-counts by treating replicate noise as the only
uncertainty.** σ3 = (0.59/0.113)·√3 reproduces mechanically — but 0.113 is within-task replicate
sd, and the C6-side prediction of semver's context level depends on the task-level budget B, whose
between-task spread D's own bracket-check quantifies (express vs cba test-expansion budgets →
≈0.14 ln on plateau context) and which does NOT shrink with 3 reps of one task. Honest separation:
0.59/√(0.14² + 0.113²/3) ≈ **3.8σ** — still decisive, semver still wins the slate, but the
headline number must be restated (same correction applies to the 7.0σ/5.1σ rows; the winner's
margin over iconv-lite survives). Two scoping notes for the proposal: (i) the first-request-context
readout is a near-foregone confirmation given the floor is harness-mechanical — the discriminating
readout is the median-context/plateau, and the proposal should not claim the first-request reading
as an independent test of C2d, whose mapping predicts a mid-session average, not an opening
context; (ii) semver's 6,917 LOC sits BELOW C2d's validated 21k–113k range — a C2d miss there
impeaches the mapping's downward extrapolation, not C2d inside the range where round 3 recommended
it; the tie-breaker verdict must carry that scope.

The frozen-task proposal itself is well-shaped (deterministic TAP acceptance, repo-enforced 100%
coverage as a free criterion, lockfile mitigation precedented, `parseTestCount` TAP branch named as
a testable harness addition); nothing in it is frozen or spent, as claimed.

## 7. Verdict table

| Stream | Verdict | Blocking item |
|---|---|---|
| H — contracts/harness/corpus builder | **PASS** | — (preserve: implementer-stream symmetry unconfirmed until first live run) |
| A — short-horizon + backtest + adapter | **FIX-REQUIRED** | route the shared 1/k estimation-error out of `sigmaIdio` (or name it as an accepted understatement in the contract) |
| B — provenance/simulator/injection | **FIX-REQUIRED** | total-delivery-cost is permanently policy-blocked; add a policy-accepted emission path or declare the output intentionally unreachable |
| X — E1/E4/E2 | **FIX-REQUIRED** | X-1 fabrication tie (prUrl/enteredBy required + gh cross-check); X-2 E4 level-effect + quad-world spend/censoring; X-3 E2 H-E2-1 statistic ill-defined |
| D — sentinel + semver | **FIX-REQUIRED** | restate 9.1σ as ≈3.8σ (task-level B term); scope the C2d-verdict claim to the mapping's extrapolation |

No stream fails outright; no fix invalidates a shipped number except D's σ headline and E4's
sat-power claim, both of which overstate confidence in conclusions that remain directionally
correct. The two cross-cutting properties this loop most needed — no closed-record edits, no
evaluator contamination, no prototype-to-production leakage, no unseeded randomness, no silent
provenance upgrades, no gate bypasses — all held under inspection.

Reproduction of this review's checks: the commands in §0 plus the greps in §1 (all standard tools;
no scripts were added for this review — every number quoted is from the streams' own committed
scripts or test suites, run as-is).
