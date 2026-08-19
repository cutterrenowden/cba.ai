# Agent A — Round-2 revision (supersedes round-1 §2.1, §5 Model A, §6 sigma structure)

Responds to `round1/agent-E-review.md` objections A1–A5 (verdict REVISE). Every number here
reproduces from `packages/evals/scripts/scratch-a/revise_r2.py` (run from `packages/evals`:
`python scripts/scratch-a/revise_r2.py`; sections [R1]–[R8]). Inputs: **corpus-v2.json**
(finalized `outputTokens`; [R1] verifies all 14 rows equal the raw rollups and the token
identity holds exactly) and raw records under `results/benchmark/**`. FREE-only; results
read-only. Round-1 sections not named here stand unchanged (per-run table, tool mix,
cost identity, dispersion table, §6 quantile/coverage machinery, §7 limits, §8 questions).

Disposition summary: **A1 accept, A2 accept (E is right, and the corpus contains a
second, independent confirmation E didn't cite), A3 accept, A4 accept, A5 accept the
convention points and resolve the evaluator-ratio discrepancy in both parties' favor.**

---

## A1 (accepted): the "reconstruction ratio 1.000" claim is withdrawn

E is correct: for any per-run OLS line the residuals sum to zero, so Σfitted ≡ Σactual
identically. The claim was vacuous as validation and is withdrawn.

Replacement statistics [R2]:

- **Per-run linear R²: 0.62–0.93 (cba), 0.91–0.97 (express)** — matches E's [3].
- Per-run saturating-exponential R² (`C_i = P − (P−C0)·e^(−i/τ)`, 3 params): **0.79–0.995**,
  beating the line in 11/14 runs; τ = 1.25–2.75 requests for feature tasks (plateau by
  request ~3), τ = 4–10 for test-expansion runs (slower ramp — continued mid-session reads).
- The honest out-of-sample statement is the LOGO back-test in §A2 below, which replaces
  round-1's in-sample §5 back-test as Model A's headline evidence.

## A2 (accepted): trajectory is floor + saturating exploration budget; quadratic withdrawn

I reproduce E's dependence findings exactly [R3]: **corr(ln N, ln s_linfit) = −0.563 across
all 14 runs and −0.949 within the 5 globtoregexp reps.** The fitted linear slope is an
artifact: a line forced through a saturating curve gets a slope ∝ 1/N, which is precisely
the observed anticorrelation. Round-1's independent (N, s) sampling mis-stated the variance
and the quadratic `s·N(N−1)/2` extrapolated without data support. Both are withdrawn.

**Corroboration E did not cite, from the corpus itself:** within-group regression of
ln(tokens) on ln(N) gives pooled elasticity **0.998** (per group: 1.09, 0.92, 1.14, 1.18)
[R3]. Tokens are empirically *linear* in N. The quadratic model predicts elasticity ≈ 1.23
at N=11 — the corpus had already falsified it, latent in round-1's own numbers: pooled
logSD(tok)/logSD(N) = 0.207/0.202 = 1.025 ≈ 1. I reported that near-equality in round 1
and failed to read it as shape evidence. E's saturation reading is confirmed twice over.

### Revised trajectory model (Model A′)

```
C_floor : first-request context, harness-dominated, repo-invariant in corpus
          (39,243–40,064 in ALL runs of BOTH repos)              [R2]
B       : session exploration budget = context growth to plateau  [R2]
          task/repo property, N-INDEPENDENT: corr(ln N, ln B) = −0.032 and
          corr(ln N, ln P) = −0.028 within the 5 globtoregexp reps (N 9→18,
          B stays 23.1k–31.8k)                                    [R3]
          group medians: express 16.6k | changesurface 22.4k | globtoregexp 25.4k
                         | ignorerules 31.2k
P       = C_floor + B                     # plateau context/request
input   = P·N − D                         # exact identity per run, any curve shape
D       = ramp deficit Σ(P − C_i); observed D ≈ δ·N with δ ≈ 4.4k–11.4k
          (group medians 4.8k–10.2k), so input ≈ (P − δ)·N — LINEAR in N
output  = ω·N                             # ω from corpus-v2 outputTokens (finalized)
tokens  = input + output
```

Sampled quantities: **N** (unchanged, LogNormal, σ = 0.30 carries the run-to-run and
class-placement variance) and **B** (LogNormal, within-group logSD ≈ 0.10–0.12), now
justifiably independent — the −0.95 pathology belonged to the s parameterization and
vanishes under (N, B). δ and ω are class-level constants until more groups exist.

### Honest out-of-sample check (replaces the withdrawn identity and the in-sample back-test)

Leave-one-group-out: predict each run's tokens as `P·N − D + ω·N` with P, D, ω medians
taken **only from the other three task groups**, N = the run's actual N [R4]:

- **LOGO ratio predicted/actual: 0.85–1.14 across all 14 runs.** (Round-1's quadratic
  managed 0.84–1.21 *in-sample*.) Residual structure: ignorerules 0.85 (its B = 31k is the
  corpus max, out-of-group medians undershoot it) — the remaining error is exactly where a
  task-scoped B prior would absorb it.
- This is conditional on N (it validates the transform, not an N forecast); the N
  distribution remains the forecast's dominant uncertainty, as stated in round 1.

### Extrapolation correction

At N=300: withdrawn quadratic → 118.0M input tokens; Model A′ → **19.1M** (6.2× lower)
[R4], consistent with E's [8]. A′ is linear beyond the ramp, so long-session error grows
linearly with N, not quadratically — but N > 18 remains **unmeasured** (compaction,
mid-session re-exploration, and context-limit effects are all outside data support; the
round-1 §7.2 caveat now attaches to the linear term).

Repo-mapping consequence (aligning with E's Rulings 2–3, which favored my C0 story): the
repo mapping's proper role in Model A′ shrinks to predicting **B** (the only repo/task-
sensitive piece: express 16.6k vs cba 22–31k), not the context level. I no longer cite
R_ctx 1.245 as validation of the per-request level; the level is mostly floor.

## A3 (accepted): §4 effort claim restated on eligible runs only

Round-1's "the heh=4 task → 8 requests (the fewest)" drew its 8s from the two auth-5
confirmatory-forbidden ignorerules runs. Withdrawn. Eligible-only [R7]:

| task | heh | eligible n | N_req | median |
|---|---|---|---|---|
| changesurface | 2 | 3 | 10–11 | 11 |
| globtoregexp | 2 | 5 | 9–18 | 13 |
| ignorerules | 4 | **1** | 11 | 11 |
| express | 2 | 3 | 7–10 | 8 |

Restated claim (downgraded to **exploratory**): doubling human-effort from 2h to 4h
produced no increase in request count in the one eligible observation (N=11, tied with
changesurface, below globtoregexp's median) — no *positive* scaling was observed, but with
eligible n=1 at heh=4 this is a non-observation of an effect, not a demonstrated reversal.
The demotion of `humanEquivalentEffortHours` as a forecast driver rests primarily on
Experiment 4's closed findings (hours 131–174×), which need no help from this contrast.
Round-1 §7.5's "change no conclusion" is corrected to: *the flagged runs sharpened
dispersion estimates and one rhetorical superlative depended on them; the superlative is
withdrawn.*

## A4 (accepted): coverage check relabeled

The σ=0.30 lognormal coverage table (round-1 §6) is an **in-sample consistency check** —
bands centered on each group's own geomean trivially favor coverage. It shows the proposal
is not self-contradictory (messiest run at ~P83), nothing more. Out-of-sample interval
validation requires task groups not used to set σ; flagged as an open item for the next
corpus increment.

## A5 (accepted/resolved): latency law, evaluator ratio, indexing convention

- **Ratio-correlation objection:** valid concern; per-request timestamps do not exist in
  the raw rows (checked — usage rows carry token fields only), so a per-request-level fit
  is impossible with current capture. The strongest available non-ratio check: joint fit
  on **totals**, `apiSecTotal = a·N + b·outTokTotal`, no shared divisor [R5]:
  **a = 1.90 s/request, b = 0.00872 s/token (115 tok/s), R² = 0.964** — statistically
  identical to round-1's per-run-ratio fit (1.87, 0.00860, 116 tok/s). The law survives.
  Harness request: record per-request wall time in future runs so this stops being a
  totals-level inference.
- **Evaluator cost ratio (my 1.16 vs E's 1.22): both correct, different conditioning** [R6].
  All-14 median = 1.157 ≈ 1.16 (round 1, unlabeled); eligible-12 median = 1.216 ≈ 1.22
  (E's convention, which is the right one for confirmatory use). Token ratio 1.39
  reproduces under both. Round-1 §7.6 amended to: eligible-only evaluatorCost/implCost
  median **1.22**.
- **Indexing convention:** round-1's fitted intercepts (36k–51k, median 44.7k) are under
  **0-based request indexing** (C0 = fitted value at the first request). Now stated; moot
  going forward since Model A′ uses the measured first-request context, not a fitted
  intercept.

## Corpus-v2 refit ([R1], [R8])

- All 14 v2 `outputTokens` equal raw rollups; `implementationTotalTokens` identity exact.
- Round-1's numbers already used raw rollups (per §0's own diagnosis), so **no round-1
  figure changes**; the refit on v2 columns reproduces the price vector
  **(2.994, 3.766, 0.301, 14.997) $/Mtok, max residual $0.00055** — now computable from
  the corpus alone without touching raw records. ω (output/request) estimates: unchanged.
- E's Ruling 1 (pricing) required no action from me; noted for the record that the v2
  column closes the pathway by which the corrupted field produced C's false finding.

## Updated honest limits (delta over round-1 §7)

1. Model A′'s linear extrapolation is *safer* than the quadratic but equally unmeasured
   above N=18; the ramp/plateau shape is established only for N ≤ 18, single-session,
   2 repos, one model family, all-success.
2. δ (ramp deficit per request) spans 4.4k–11.4k with visible task-type structure and only
   4 groups to estimate it; it is the least-pinned parameter in A′.
3. B's N-independence is demonstrated within one task group (5 reps); it is a structural
   assumption elsewhere.
4. The LOGO transform check conditions on the observed N; it cannot validate the N prior,
   which remains the dominant forecast uncertainty (σ_N = 0.30, within+between decomposition
   unchanged from round 1).

Open question added for round 3: does B correlate with repo size, task type, or acceptance
structure once ≥10 task groups exist? That single fit decides whether the repo mapping's
residual role (predicting B) is real or whether B is a task-spec property with no repo term.
