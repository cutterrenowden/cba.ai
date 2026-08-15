# Agent B — round-2 revision (verdict REVISE, all objections addressed)

Round 2, 2026-08-14. Responds to Agent E's review
(`round1/agent-E-review.md`, §4 objections B1–B5, Rulings 2–3, cross-cutting
§7) and the coordinator's round-2 directives. Every number below reproduces
from `packages/evals/scripts/scratch-b/verify-b.ts`
(run from `packages/evals`: `pnpm exec tsx scripts/scratch-b/verify-b.ts`;
deterministic, read-only, corpus-v2 only, no network, no cost). Bracketed
tags [B0]–[B7] are that script's output sections. FREE-only; nothing here
changes production; calibration remains DEFERRED.

Summary of dispositions: B1 REVISED (script shipped, weighting named,
numbers re-pinned on corpus-v2). B2 REVISED (correlation floor re-anchored
to measured quantities; the unmeasured regime term reframed as an explicit,
separately-named policy choice with a falsification criterion). B3 REVISED
(eligible-only restatement; size-flatness downgraded to n=1). B4 REVISED
(consumption interface specified; ε double-count retired; the "0.33" error
conceded). B5 REVISED (medians corrected; arithmetic re-derived; conclusion
unchanged). Mapping ruling ACCEPTED and propagated into the hierarchy
(R_repo is re-parameterized; this *strengthens* the correlation argument).
One gap E flagged round-wide (failure behavior) is closed for my proposal.
Nothing in the round-1 architecture is withdrawn; three of its numbers and
one of its factor definitions are corrected.

---

## B1 — Reproduction script and the "159x" (REVISED)

Shipped: `packages/evals/scripts/scratch-b/verify-b.ts`. It verifies
corpus-v2 integrity first [B0]: the token partition identity
`uncached + cacheWrite + cacheRead + output == implementationTotalTokens`
now closes **exactly on 14/14 rows** with the finalized `outputTokens`
(4,593–16,118; the v1 streamed snapshot-sums were 23–122), v1→v2 deltas are
confined to the output-token fields (totals/hours/cost byte-identical), and
`elapsedHours === activeAgentHours` on 14/14 rows — the zero-calendar-
evidence fact my round-1 G2 rests on survives the corpus revision untouched.

The weighting behind round-1's "159x", now stated: **group-weighted mean of
ln(per-group median hour error), over all 14 rows including the two auth-5
governance-ineligible ignorerules reps** — the script reproduces it to the
digit (e^5.071 = 159x) and reproduces E's variants (run-geomean all-14
e^4.965 = 143x; group-geomean all-14 156x) [B2]. E's B1 is correct: the
estimator was unstated and the ineligible rows were inside it.

Pinned from round 2 on, primary estimator = **eligible-only group-geomean**:

| Estimator [B2] | all-14 | eligible-12 |
|---|---|---|
| run-geomean | 143x | 134x |
| group-geomean | 156x | **152x (primary)** |
| group-median | 159x (round-1's) | 155x |
| between-group sd(ln) | 0.413 (x/÷1.51) | 0.391 (x/÷1.48) |
| within-group sd(ln) | 0.119 (x/÷1.13) | 0.121 (x/÷1.13) |

The structural claim — a shared offset two orders of magnitude larger than
either dispersion term, so independent-error aggregation is falsified — is
insensitive to every estimator choice (134–159x across all six), which is
why round 1's conclusion survives its own sloppy number. The number is now
pinned anyway.

## B2 — The correlation floor (G3), re-anchored (REVISED)

E's objection, accepted in substance: the ~150x offset is the *product of
two known-wrong deterministic constants*, not one draw of an irreducible
random factor; after this round's corrections the measured shared residual
across the one regime change we have (cba↔express) is ~15–25% (C's LOREPO
signed errors), not x150. Flooring program intervals at the P90/P50 of an
admittedly unmeasured benchmark made G3's magnitude a free parameter.
The coordinator's sharper framing is also accepted: an empirical quantity
must state what observation would move it, or be renamed a policy.

G3 is therefore split into three named layers, two measured, one policy:

- **G3a (measured, binding): group-composition floor.** Future items'
  task-group behavior is unknown at forecast time, and measured
  between-group dispersion is sd(ln) = 0.391 eligible [B2]. No program
  forecast in this regime may carry a shared-component spread narrower than
  x/÷e^0.391 ≈ 1.48. Falsifier: more task groups; the sd re-estimates and
  the floor moves with it.
- **G3b (measured, thin): recalibrated cross-context residual.** After a
  global correction is fitted, transferring it across the one measured
  repo boundary leaves a ~15–25% shift (C's LOREPO, E-verified). That is
  the measured lower bound on post-calibration shared error when the
  context changes within the regime. Falsifier: repository #3 — it either
  tightens or widens this bound directly (and unlocks the repo holdout).
- **G3c (POLICY, not empirical — named as such): regime-change reserve.**
  How much width to carry against a model/harness/agent-version change
  that no current observation constrains (the corpus is one regime:
  claude-sonnet-5, Claude Code 2.1.226/2.1.232). This is a risk-appetite
  choice by whoever signs the forecast, surfaced in the variance
  decomposition under its own name with provenance `generic_benchmark`,
  never blended into G3a/G3b. Retirement criterion (what makes it
  empirical): a second regime measured under identically frozen forecasts;
  the reserve is then set from the observed between-regime shift. Until
  then it is a dial, and the honest output labels it a dial.

Unchanged, because E endorses it: **no sqrt-n narrowing of any component
shared across items** (model, harness, floor context, repo, correction
constants). That is G3's existence claim, and it needs no magnitude to
bind: it forbids the aggregator from ever diversifying the shared terms,
whatever their calibrated width turns out to be.

(The coordinator's message calls this "the G3 domain-of-validity floor";
in round-1 numbering the domain gate is G1 and the correlation floor is
G3 — both are addressed: G3 above; G1's support region is now pinned from
the corpus rather than prose: N_req ∈ [7,18], tokens 353k–977k, 2 repos,
single-session, all-success **including evaluator success** — E's §7.1
selection channel, now disclosed inside the gate — one model+harness
regime [B3]. G1 was always a policy gate over a measured support; the
support is the falsifiable part and is now machine-checked.)

## B3 — Eligible-only restatement (REVISED)

All headline ranges, re-pinned on the 12 eligible rows [B3]:

- agent-hours error **72–213x HIGH** (was 72–231x; the 231x is forbidden r2);
- tokens error **3.34–8.88x HIGH** (was 3.3–12.8x; both 12.8s are the
  forbidden reps — this is the one round-1 range materially moved by
  eligibility);
- implied burn **11.3–33.4M tok/h** (unchanged; both extremes are eligible)
  vs forecast 0.58–0.82M/h;
- eligible medians: **0.0346 h / 0.632M tokens / $0.450** per attempt;
- scope: 5/5 globtoregexp reps at exactly 0.8 (all eligible; unchanged).

Size-flatness (round-1 §3 item 8 and the S_size row): E's B3 is correct
that "falsified-flat 2h→4h" rested on 1 eligible + 2 forbidden runs.
Downgraded to **consistent-with-flat at n=1**: the sole eligible 4h run
(ignorerules r1: 734,624 tokens, 367k/item across 2 items, N_req=11,
66.8k tok/req) sits inside the eligible 2h-task token range 353k–977k
[B4]. The architectural consequence is unchanged — S_size was already a
benchmark envelope outside the measured support, and n=1 inside it is a
*stronger* reason to keep it so — but the evidentiary label now says n=1,
and the ignorerules group is flagged wherever it appears (the [B1] table
marks the forbidden reps with `*`).

Decomposition on eligible rows only: shared 152x, between-group x/÷1.48,
within-group x/÷1.13 [B2]. Every round-1 structural conclusion survives
eligibility filtering; two range endpoints and one label do not.

## B4 — The consumption interface, specified (REVISED)

Round 1 asserted a hierarchy over per-attempt *totals* (M·R·T·S·ε) without
saying which primitive supplies the attempt. Specified now, adopting the
round's convergent architecture (E §8):

- **Primitive consumed: D's per-item link-ledger envelope**
  {N_req, context-per-request via floor+increment, output/request,
  activeHours via the latency law}, parameterized by A's corrected
  micro-structure (floor C0 + task exploration budget B_task = s·(N−1),
  true output tokens, price identity). B's aggregator consumes envelopes;
  it does not re-model the attempt.
- **Randomness carriers, not a separate ε.** Per-attempt dispersion enters
  through the primitive's own carriers — N_req (A's σ≈0.30 in log),
  B_task, output/request — with the measured N–s anticorrelation (E [13])
  respected inside the primitive. B's round-1 ε as an independent lognormal
  on totals is **retired as a parameter** and demoted to a *residual
  check*: the push-forward of the carriers must reproduce the measured
  pooled within-group sd of ln(tokens) = **0.206** eligible [B2]. If it
  does not, the primitive's dispersion accounting is wrong — that is the
  check's value; a second ε would have double-counted it.
- Conceded: round-1's "sd 0.12–0.33" upper figure was half the
  globtoregexp log-range, not a standard deviation [B2]. The correct
  token-side figure is 0.206 pooled (hours-side 0.121), bracketing
  consistently with C's pooled 0.235 (all-14, per-quantity differences
  expected).
- **B's hierarchy then applies at factor level only:** regime factor M
  (shared by everything — see the mapping section: it now also owns the
  context floor), context-increment factor per repo/task cluster, type
  factor, drawn per MC replicate; capacity/schedule machinery unchanged
  from round 1.

## B5 — Corrected medians; the demolition survives (REVISED)

"≈0.025 h median attempt" was eyeballed from the wrong center. Eligible
medians are **0.0346 h / 0.632M tokens / $0.450** [B3]. Re-derived
absorption arithmetic [B5]: at 8 active h/day one agent completes ~231
median attempts/day; at 0.5 / 1 / 3 review h/item that demands 116 / 231 /
694 review h/day per agent — **58x / 116x / 347x** a 10 h/week declared
review capacity. The round-1 conclusion ("review absorption, not compute,
binds an agent-heavy program; agent utilization is an output") is
unchanged and now carries reproducible constants. E's judgment that this
paragraph is decision-relevant is noted; it is now also correct in its
arithmetic.

## Mapping ruling (E Rulings 2–3) — accepted and propagated: R_repo is re-parameterized

E's finding: per-request context ≈ repo-invariant harness floor
(39.2–40.1k in every run of both repos) + a saturating early
exploration-read budget (~15–31k per session, task/repo confounded);
measured cross-repo per-request ratio 1.173 vs the mapping's 1.63x
(corpus-reproducible: cba 60,014.5 vs express 51,152 median-of-medians
[B6]); the mapping's level check passed largely for reasons unrelated to
its mechanism. Coordinator's question: does floor+increment change my
per-repo factor R? **Yes, materially, and it strengthens the aggregation
argument:**

1. **The floor leaves R_repo and joins the regime factor M.** ~39.6k of
   every request's context is harness-determined and repo-invariant. In a
   multi-repo program that component is perfectly correlated across ALL
   items in ALL repos — more correlated than round-1's per-repo factor
   modeled. A harness-version change moves it everywhere at once. This is
   additional measured support for G3's no-diversification rule.
2. **R_repo shrinks to R_incr: the repo-driven share of the exploration
   budget only.** Its measured dynamic range inside the corpus is small
   (per-request ratio 1.17 across a 5.25x LOC gap) and it is confounded
   with task type at n=2 repos. Accordingly it is sampled as a
   cluster-level factor with wide provenance-labeled uncertainty, and the
   log-LOC mapping is demoted from "validated driver" to *one candidate
   predictor of the increment* — round-1's "repo mapping … survives
   (H-map supported)" overstated this, exactly as E's ruling says of D.
3. **The extrapolation failure mode flips, and the guardrail sharpens.**
   Under the old mapping, large repos over-predict without bound. Under
   floor+increment, average context/request is bounded by
   floor + budget/N-ish saturation; the residual risk is *budget* growth on
   larger/unfamiliar repos. Falsifiable statement, as required: repository
   #3, materially larger, measures B_task directly — if the exploration
   budget scales with repo size, R_incr's predictor updates; the floor
   term, being harness-measured, should not move (and if it does, the
   regime factor — not the repo model — is what changed. That is a clean
   discriminating observation.)
4. Round-1's dependence on the mapping was confined to the R_repo row of
   the hierarchy table and one "survives" clause; the MC machinery,
   capacity coupling, and guardrails consume the factor abstractly and
   are unchanged by the re-parameterization.

## Failure branch (closing E's §7.1 gap for this proposal)

Round 1 routed failure to guardrails without a term. Added: a per-item
abandonment/escalation branch with P(fail) a labeled benchmark bounded by
the eligible record — 0/12 failures → one-sided 95% upper bound
1−0.05^(1/12) = **0.221** (rule-of-three 3/12 = 0.250) [B7] — with the
selection caveat stated: the corpus conditions on harness AND evaluator
success (r2-valid's completed-but-unevaluated run is invisible here), so
0.221 bounds the measured *pipeline-surviving* failure rate, not field
failure. A failed item consumes its attempts' tokens (measurement
directive: failures keep consumption), returns its scope to the human
lane, and re-enters the schedule as human work — which couples failure to
calendar through the same capacity machinery, where it belongs.

## What this revision does NOT change

The backlog-up attempt model; scheduler-in-the-loop seeded MC; capacity-
governed agent utilization; calendar severance (G2 — now v2-verified,
elapsed==active 14/14 [B0]); scope-as-output (G5 — 5/5 at 0.8, all
eligible); anchor-coupling trap (G6); evidence hygiene (G7); the
unmeasured-components table and its minimum-data list (review latency &
rounds instrumentation remains the cheapest high-value measurement, now
followed by repository #3, which this round makes doubly valuable: it is
simultaneously the G3b falsifier and the R_incr discriminator).
