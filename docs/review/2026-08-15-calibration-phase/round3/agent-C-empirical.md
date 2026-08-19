# Agent C — Round 3 empirical challenge: the revised family (C6, C7) under the round-1/2 harness

Date: 2026-08-14. Branch: `accuracy/layer1-calibration`.
Independent re-implementation and evaluation of Agent A's round-2 Model A′ and Agent D's round-2
revised chain, in the same harness, same eligible-12 corpus-v2 headline, same LORO/LOGO/LOREPO
schemes and metrics as rounds 1–2. The numbers below are mine, not the proposers' self-evaluation.

Reproduction (every number in this document):

```
cd packages/evals
pnpm exec tsx scripts/scratch-c/fit-candidates-v3.ts
```

Implementation note: A′'s trajectory quantities are represented at corpus granularity through the
exact token identity — per-request increment G = inputTokens/N − C0_FLOOR (≡ B − δ in A's terms),
ω = outputTokens/N, C0_FLOOR = 39,600 (measured 39,243–40,064 in every run of both repos; a regime
constant, measurable in deployment from any single request). All group parameters (N, G, ω), the
cost composition, the latency law (refit train-only per fold: a = 1.44 s/req, b = 107 tok/s,
overhead 1.09 on the full set), and Path-B anchors are fit **fold-honestly**. For a task group
absent from the fit set — the deployment case — N, G, ω fall back to the median of the fit set's
group-level medians.

---

## 1. C7 collapses into C6 — verified, then quantified

Max |ln(C6l/C7)| over all LOGO predictions and metrics: **0.00** — D's revised Path A is
link-for-link the same model as A′ at corpus granularity (same N_req task-group median, same
floor+increment context, same output/turn, cost from categories at the E-verified price identity,
hours from N × latency). **They are one architecture and are collapsed below.** What D adds is not a
different point model but: (i) the Path-B divergence gate (effort × 0.0138 h/effH × 17.5M tok/h ≈
242k tok/effort-h; threshold unspecified by D — 1.5× is my stated benchmark choice), which fired on
6/12 LOGO and 1/12 LOREPO runs and bought +1 token coverage in each scheme (LOGO 7→8/12, LOREPO
3→4/12); (ii) the mandatory per-link ledger (process, not a number — and the right process); (iii)
the attempt multiplier M ∈ [1, 1.27] (unmeasured, labeled; not evaluable on an all-success corpus).

## 2. Head-to-head table (eligible 12; med |lnErr| / max / coverage)

C0 (null) and C4 included as reference. C6c = hours constant; C6l = hours via latency law
(C7 ≡ C6l in points; its gated tokens coverage shown in parentheses).

### Tokens

| Scheme | C0 null | C2d | C4 | C6 (=C7) |
|---|---|---|---|---|
| LORO | 0.207 / 0.595 / 9 | 0.189 / 0.548 / 10 | 0.181 / 0.526 / 10 | **0.111** / 0.442 / 9 (C7: 10) |
| LOGO | 0.258 / 0.670 / 9 | 0.193 / 0.548 / 10 | **0.168** / 0.604 / 11 | 0.195 / 0.589 / 7 (C7: 8) |
| LOREPO | 0.530 / 0.846 / 3 | **0.196** / 0.579 / 9 | (0.154) / 0.396 / 11 | 0.511 / 0.885 / 3 (C7: 4) |

(C4's LOREPO 0.154 stays in parentheses: round-2 §3 showed it is accidental cancellation of
±35–45% link errors; it is not honest transfer.)

### Cost USD

| Scheme | C0 null | C2d | C4 | C6 (=C7) |
|---|---|---|---|---|
| LORO | 0.246 / 0.412 / 11 | 0.237 / 0.347 / 12 | 0.278 / 0.433 / 12 | **0.140** / 0.436 / 9 |
| LOGO | 0.335 / 0.443 / 8 | 0.299 / 0.471 / 7 | 0.384 / 0.483 / 9 | **0.256** / 0.436 / 6 |
| LOREPO | 0.221 / 0.534 / 3 | 0.211 / 0.518 / 4 | 0.229 / 0.693 / 4 | **0.166** / 0.479 / 3 |

(C5's LOREPO 0.109 from round 2 remains the single best cost cell; C6 is the best per-scheme
consistent performer.)

### Agent-hours

| Scheme | C0 null | C2=C3 | C4 | C6c | C6l (=C7) |
|---|---|---|---|---|---|
| LORO | 0.364 / 12 | 0.470 / 10 | 0.433 / 12 | 0.364 / 12 | **0.084** / 8 |
| LOGO | 0.598 / 5 | 0.703 / 4 | 0.593 / 7 | 0.598 / 5 | **0.388** / 1 |
| LOREPO | **0.395** / 3 | 0.451 / 5 | 0.523 / 4 | 0.395 / 3 | 0.461 / 1 |

**Round-2 hours verdict AMENDED.** I wrote "no candidate input has out-of-sample hours skill; the
null wins everywhere." That statement does not survive C6l: the latency law (hours ≈ 1.09 ×
(1.44s·N + out/107 tok/s)), refit train-only, beats the null decisively in-group (0.084 vs 0.364 —
at the 0.094 hours noise floor) **and out-of-group** (LOGO 0.388 vs null 0.598). The structure the
round-2 search missed was never in effort or taskType — it is in N and output tokens. Cross-repo it
loses to the null again (0.461 vs 0.395), and its chain-σ intervals are badly overconfident
out-of-group (1/12 coverage): the point skill is real, the bands are not deployable as-is.

## 3. Agent A's [R4] LOGO check: reproduces conditional-on-N; the deployment case is 2–3× worse

Protocol audit first: A's [R4] takes P, D, ω medians **only from the other three task groups** — no
parameter leakage from the held-out group's reps (checked in my implementation of the same fold
structure; B/N medians never see the held-out group). But it sets **N = the run's actual N**, which
A discloses ("validates the transform, not an N forecast"). That is conditioning on the strongest
outcome variable, not leakage — and it is exactly the gap between a transform check and a forecast.

My harness, same protocol (corpus-granularity parameters):

| Basis | Conditional on actual N (A's protocol) | Forecast mode (N = out-of-group median) |
|---|---|---|
| all 14 (A's basis) | ratio range **0.83–1.18**, med \|lnErr\| 0.075 | range **0.47–1.80**, med \|lnErr\| 0.357 |
| eligible 12 (headline) | range 0.83–1.18, med \|lnErr\| 0.066 | range **0.65–1.80**, med \|lnErr\| 0.195 |

**Verdict: A's 0.85–1.14 reproduces** (my 0.83–1.18; the ±0.03 edge difference is my
identity-derived G vs A's trajectory-fit P−δ — same structure, same conclusion). And the
deployment-case correction is quantified: for a NEW task group, where N must come from the
out-of-group median, the transform's 0.066 median log error becomes **0.195** (eligible) —
i.e. the C6 LOGO tokens row. On the all-14 basis it is 0.357, inflated by the forbidden 8-request
ignorerules reps pulling N medians — one more reason the eligible-only headline discipline matters.
The N forecast is, as A states and as D's D2 retraction concedes, the dominant open uncertainty:
"~11 with σ≈0.30 and nothing measured predicts more."

## 4. C6 interval coverage with noise-floor bands

Bands = point × exp(±1.6449·σ_nf), σ_nf = pooled within-group sd from the fit set's replicate
groups (fold-honest), per the coordinator's specification:

| Scheme | tokens | cost | hours (C6l) |
|---|---|---|---|
| LORO | 9/12 | 8/12 | 8/12 |
| LOGO | 9/12 | 4/12 | 1/12 |
| LOREPO | 3/12 | 3/12 | 1/12 |

Reading: noise-floor bands are approximately honest only where the group is known (LORO ~75–83%
observed against 90% nominal — consistent at n=12). Out-of-group and cross-repo they under-cover
severely, because the point misses by the between-group/between-repo shift that within-group σ does
not contain. **This is direct quantitative support for B's G3 correlation-floor argument:
deployment intervals must carry the between-group component (measured between-group sd ≈ 0.42 log)
on top of the within-group noise floor.** A's A4 acceptance (in-sample coverage checks prove
nothing) is likewise confirmed out-of-sample.

## 5. Where the collapsed C6/C7 fails: the new-repo case has no mechanism

LOREPO detail (tokens): fit-express→cba 0.538 med / 0.885 max; fit-cba→express 0.484 / 0.589 —
statistically indistinguishable from the null (0.530). As specified by A and D, the architecture has
**no repository term at all**: C0 is repo-invariant by design, and G/B is a task-group parameter
with the repo mapping "demoted to predicting the increment" but no fitted increment-vs-repo model
supplied by anyone. The demotion left a vacuum. Meanwhile C2d transfers at 0.196 (it inherits the
production forecast's repo scaling, which is roughly right in this range) — and C4's 0.154 remains
cancellation. The single highest-value round-4 measurement is therefore a fitted G(repo signals)
model — E's open question ("does B correlate with repo size once ≥10 task groups exist?") is not
academic; it is the blocking gap for cross-repo deployment.

## 6. Final ranked recommendation (regime-keyed, as the data demands)

1. **Adopt the collapsed C6/C7 — floor+budget chain with D's ledger and gate — as the primary
   model wherever the workspace has ≥1 measured run of the same task group.** In that regime it is
   at the noise floor on all three metrics simultaneously (0.111 / 0.140 / 0.084 — nothing can
   measurably beat it), every parameter is per-link measurable, and the ledger renders cancellation
   visible. Flag: the sub-floor LORO readings are ceiling performance, not skill beyond noise.
2. **New task group, known repo (the common deployment case):** near-tie on tokens (C4 0.168 /
   C2d 0.193 / C6 0.195); C6 wins cost (0.256) and hours (0.388, the only out-of-group hours skill
   in the program). Recommend C6 as primary with deployment bands = within-group σ ⊕ between-group
   0.42 (not the noise-floor bands — §4), C2d retained as the printed sanity factor.
3. **New repository:** nothing honest currently beats C2d (0.196). C6/C7 must not be deployed
   cross-repo until a G(repo) increment model exists; C4's transfer number is cancellation and must
   not be the reason to ship it.
4. **Hours:** replace round 2's "constant only" advice with: latency-route hours (N × 1.44s +
   out/107 tok/s, ×1.09 overhead) as the point estimate, intervals widened to between-group spread;
   the constant remains the fallback where N and ω priors are absent.
5. **C1 production remains unshippable uncorrected** (0/12 coverage everywhere, ×5.2/×12/×146).

Caveats unchanged from rounds 1–2 and still binding: n=12, 4 groups, 2 repos, one model, one
regime, N ∈ [7,18], all-success corpus (M ≥ 1 unmeasured), coverage at n=12 separates only
catastrophic from plausible. The N-forecast (σ≈0.30, no measured predictor) is the dominant
uncertainty in every recommended configuration.

## 7. Reproduction map

Script sections, in print order: round-3 holdout table (all candidates × schemes × metrics),
LOREPO direction detail, C6l-vs-C7 point-identity check and gate activity, A's [R4] reproduction
(conditional + forecast mode, all-14 and eligible), C6 noise-floor-band coverage, full-set C6/C7
parameters (per-group N/G/ω, C0_FLOOR, input rate $0.497/M, latency fit, Path-B anchors).
Rounds 1–2 remain reproducible from `fit-candidates.ts` (corpus-v1) and `fit-candidates-v2.ts`
(corpus-v2), both unchanged.
