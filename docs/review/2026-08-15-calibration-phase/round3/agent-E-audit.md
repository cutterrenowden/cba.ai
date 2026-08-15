# Agent E — Round-3 methodology audit

Date: 2026-08-14. Audits: `round2/agent-{A,B,C,D}-revision.md`, `round3/agent-C-empirical.md`,
scripts `scratch-a/revise_r2.py`, `scratch-b/verify-b.ts`, `scratch-c/fit-candidates-v2.ts` +
`fit-candidates-v3.ts`, `scratch-d/agent-d-round2-verify.mjs`, and `corpus-v2.json`.
All five scripts were re-run by me (exit 0, outputs match the documents' cited numbers).
Independent probes: `packages/evals/scripts/scratch-e/verify-e-r3.py` (sections [1]–[6] cited
below; read-only, deterministic). Round-1 baseline: `round1/agent-E-review.md`,
probes `scratch-e/verify-e.py`.

---

## 1. Round-1 objection resolution ledger

Every objection was addressed; none was quietly dropped. One was rebutted, correctly.

| Objection | Disposition | E verification |
|---|---|---|
| A1 vacuous reconstruction ratio | Withdrawn; replaced with per-run R² (lin 0.62–0.93 cba / 0.91–0.97 express) + saturating fit (R² 0.79–0.995, wins 11/14) | [R2] output matches my round-1 [3]; the 11/14 count is correct |
| A2 quadratic / independent (N,s) | Withdrawn; Model A′ = floor + budget; corroborated by pooled elasticity dln(tok)/dln(N) = 0.998 vs quadratic's 1.23 — a genuinely new, correct falsification A found in its own round-1 numbers | [R3] reproduces my corr −0.563/−0.949; elasticity check verified in output; B N-independence (corr −0.032) is one group, disclosed |
| A3 forbidden-run superlative | Withdrawn; eligible-only table; claim downgraded to "non-observation, n=1" | [R7] correct |
| A4 in-sample coverage | Relabeled; out-of-sample deferred — and round-3 §4 then measured it (LOGO/LOREPO under-coverage), closing the loop | Confirmed |
| A5 latency ratio-correlation; evaluator ratio; indexing | Totals-fit a=1.90 s, 115 tok/s, R²=0.964, no shared divisor; per-request timestamps verified absent from raw rows (I confirmed: usage rows carry token fields only); 1.157 all-14 vs 1.216 eligible both right | [R5]/[R6] verified. NEW CAVEAT from my probe [4]: the per-request constant is subset-fragile — a = 0.87–2.70 s across LOGO training subsets (N and output totals are collinear at n≤12); the output-rate term (98–122 tok/s) is the robust part. Neither A nor C flags that A quotes all-14 params (1.90/115) while C's fold fits give 1.44/107 |
| B1 no script / 159× unreproducible | Script shipped; estimator named (group-median, all-14, incl. forbidden reps); all six estimator variants printed (134–159×); primary re-pinned to eligible group-geomean 152× | [B2] reproduces my 143× variant to the digit |
| B2 G3 unfalsifiable floor | Split G3a (measured 1.48 between-group), G3b (measured 15–25% cross-repo), G3c (named POLICY dial with a retirement criterion) | Structure is a real fix. Residual flag: G3a's sd(ln)=0.391 sits on df=3; the sd's own 95% CI is ≈[0.22, 1.46] (floor 1.25×–4.3×) — the floor should carry that meta-uncertainty |
| B3 forbidden-run leaning | Eligible-only restatement; size-flatness → "consistent-with-flat at n=1"; tokens range corrected 3.34–8.88× | [B3]/[B4] verified |
| B4 interface unspecified; ε "0.33" | Consumes D's envelope; ε retired to a residual check against pooled 0.206; 0.33 conceded as half-range | Verified; the push-forward residual check is the right discipline |
| B5 median 0.025 h | Corrected to 0.0346 h; absorption arithmetic re-derived (231 attempts/day, 58–347× review capacity) | [B5] verified |
| C1 pricing artifact | Retracted in full; refit on v2 (cache-write $3.763–3.786, identity to $0.00142, rate 0.747 vs 0.741); derivation-penalty claim also retracted | v2 refit matches my Ruling 1 numbers exactly |
| C2 C4 cancellation | Reproduced per-run by C's own script; §11 rationale withdrawn; C4 demoted | Verified (link medians 0.318/0.363 → total 0.144) |
| C3 no null baseline | C0 added to every table; hours conclusion restated null-relative | Verified — then amended in round 3; see Ruling (a) |
| C4 LOGO n=1 fragility | Disclosed | Verified |
| D1 mapping "validated" | Accepted; floor+increment; mapping demoted to increment-only; ledger made mandatory (DRIVER_INTEGRITY); large-repo over-prediction quantified (~1.7× at 5M LOC) | [4]/[5] of D's script verified; corr −0.708/−0.922 with raw last−first B confirms structure |
| D2 criteria-scaling | Retracted without replacement dressing; N_req = group median, honestly labeled | Verified |
| **D3 "47–93" arithmetic** | **REBUTTED — D is right, my round-1 objection was wrong.** Division against the frozen forecasts recovers implied loops of exactly 32.000/32.000/64.000/32.000 and loops/h = 8.000 for every group: the frozen forecasts used the MEDIUM band (8/h), not the corpus's `simple` label I applied. Implied requests 46.6–93.2; forecast tok/req 70,025 (cba) / 50,098 (express); express per-request F/A 0.94–1.02, not my "20% LOW" | My probe [2] reproduces the division EXACTLY. I withdraw the 58.2–93.2 claim. D's one conceded figure (57–84k → 70.0/50.1k) is also correct. The request-link diagnosis strengthens |
| D4 Path B shares N_req | Accepted; divergence anchor → effort-route (242k tok/effort-h); latency route reclassified as an output; session-budget invariant added as the non-linear check | Verified in doc + script. NOTE: the budget invariant and the M multiplier are NOT implemented in C's C7 — they remain untested (see §2) |
| D5 governance labels | Accepted; eligible-only table; n=1 label | Verified |
| §7.1 failure gap | Closed by B (B7 bound 0.221, selection caveat stated) and D (M ∈ [1, 1.27] labeled benchmark) | Verified |
| corpus-v2 recommendation | Implemented: only `outputTokens`/`outputTokensStreamedSum`/`outputFinalizedFromRollup` changed; identity exact 14/14; streamed sums preserved; eligibility and forecasts unchanged | My probe [1] — clean |

Nothing hand-waved. The one rebuttal (D3) is evidence-backed and I concede it.

## 2. Leakage / cherry-picking audit of `fit-candidates-v3.ts`

Read line-by-line; C6/C7 fitting audited fold-by-fold.

- **New-group (forecast-mode) protocol: honest.** `fitAPrimeParams` builds group params from
  train only; a held-out group hits the fallback = median of the OTHER groups' group-level
  medians (equal group weight). Verified per-fold in my probe [3]/[6]: fallback N_pred = 11 in
  all four eligible LOGO folds, never informed by the held-out group. Latency law, overhead,
  cost share, Path-B anchors, chain-σ, noise-floor σ: all train-only per fold. No leakage.
- **C0_FLOOR = 39,600 is hardcoded from all-14 data (including test folds and auth-5 rows) —
  but it cancels algebraically.** C6 tokens = N_med·(C0+G_med)+N_med·ω_med with
  G_med = median(input/N) − C0, so predictions ≡ N_med × median(tokens/request) and are
  invariant to the floor constant (probe [5], exact to the token). Zero leakage effect on
  tokens/cost; the floor is presentation. Corollary, stated plainly: **corpus-granularity C6
  is "group-median requests × group-median tokens-per-request" — C4 minus the repo mapping.**
  It cannot distinguish A′'s floor+budget mechanism from any model matching group tok/req
  medians; the trajectory-level evidence for floor+budget lives in the raw records ([R2],
  my round-1 [3]/[13]), not in C6's holdout numbers. Removing the mapping *improved* in-repo
  tokens (C4 0.181 → C6 0.111 LORO) — further evidence the mapped-context link subtracts skill.
- **Collapse claim (C6l ≡ C7): true but the "0.00" check is by construction** — `fitDChain`
  calls the same `aPrimePoint` function, so point identity verifies code reuse, not D's spec.
  The spec-level collapse IS correct at corpus granularity (I compared both round-2 specs
  link-by-link), and C discloses the differences it could not evaluate. But three D-specific
  elements are therefore untested: the M attempt multiplier, the session-budget invariant
  (the one non-linear check), and the structural N–B covariance. "C7 evaluated" overstates;
  "C7's Path A evaluated, gate evaluated at C's own 1.5× threshold" is accurate. Minor
  code/doc mismatch: the script comment promises gate-threshold sensitivity output; none is
  printed.
- **LOGO hours 0.388 vs null 0.598 — number real, "decisively" not.** Reproduced exactly by my
  independent re-implementation (probe [3]). Per-fold decomposition: globtoregexp fold (5 of
  12 runs) 0.276 vs 0.599 — the entire headline gap; changesurface fold 0.684 vs 0.693 — a
  dead heat between two bad constants; ignorerules n=1; express fold the NULL WINS (0.323 vs
  0.409). Fold wins 3/4; a 4-fold sign test bottoms out at p≈0.31. Effective n = 4, and the
  advantage is one-fold-driven. Combined with LOREPO loss (0.461 vs 0.395), 1/12 interval
  coverage, and the latency-constant instability (probe [4]), the out-of-group hours claim is
  suggestive, not established.
- **LOREPO collapse (C6 0.511 ≈ null 0.530): verified and structural** — C6/C7 contain no
  repository input anywhere in the code (floor constant, group/fallback params only). Both
  directions ≈ null (0.538 / 0.484). An honest negative result, correctly reported.
- **Cherry-picking scan:** headline tables are eligible-only; the all-14 aR4 variant is used
  only to show eligibility matters (0.357 vs 0.195) — legitimate; C6's sub-floor LORO tokens
  (0.111 < 0.16 floor) is flagged by C as ceiling/luck rather than trumpeted. The one
  borderline item is §2's "beats the null decisively … out-of-group" and §6's "the only
  out-of-group hours skill in the program" — see Ruling (a).

## 3. Rulings on the three new claims

**(a) "Hours skill exists via N × latency + output": SPLIT — conditional yes, deployment no.**
The mechanism is real and well-supported *given the group*: LORO hours 0.084 at the 0.094
noise floor, and the law's totals-fit (R² 0.964, no shared divisor) survives my round-1
objection. As a NEW-GROUP forecaster the 0.388-vs-0.598 win is real arithmetic but rests on
one fold (globtoregexp, 5/12 runs), with one dead-heat fold, one n=1 fold, one fold lost to
the null, effective n = 4, p ≈ 0.31 at best; cross-repo it loses to the null and its bands
cover 1/12. Additional fragility: the fitted per-request constant swings 0.87–2.70 s across
training subsets. Required wording: "in-group hours skill at the noise floor; out-of-group
advantage suggestive but not certifiable at 4 groups; intervals not deployable." C's own
caveats say most of this; "decisively" and "the only out-of-group hours skill" go beyond it.

**(b) "New-repo forecasting has no mechanism in C6/C7; use C2d until a G(repo) increment
model exists": SUPPORTED, with two bounds.** Verified in code and numbers (C6 LOREPO ≈ null,
both directions; no repo term exists). C2d's 0.196 transfer is genuine across THESE two
repos — but (i) it inherits the production mapping's overstated slope, so it must be bounded
to the measured 21k–113k LOC range (at 5M LOC the mapping's level runs ~1.7× hot per D's [5]);
(ii) n=2 repos means 0.196 is two directions of one boundary. The G(repo)-increment model as
the blocking gap for cross-repo deployment is the correct conclusion; repository #3 remains
the decisive measurement (it is simultaneously B's G3b falsifier and the R_incr/G(repo)
discriminator).

**(c) "C4's 0.154 stays rejected as cancellation": CONFIRMED.** My round-1 decomposition,
C's round-2 per-run reproduction (requests 0.318 / per-request 0.363 median |ln|, total
0.144 — total smaller than either factor, mirrored in the reverse direction), and round 3
adds an independent datum: deleting the mapped-context link (C6) improves in-repo accuracy,
so the link was subtracting skill even where it was fit. 0.154 must not justify cross-repo
deployment. Stands.

## 4. Contamination and governance verification

- **Evaluator usage: clean everywhere.** `fit-candidates-v2/v3.ts` and `verify-b.ts` never
  read evaluator fields; `agent-d-round2-verify.mjs` mentions evaluators only in prose;
  `revise_r2.py` touches `evaluatorTokens`/`evaluatorCostUsd` solely in [R6] to report the
  evaluator/implementation *ratio* as its own line item — never merged into implementation
  numbers. Corpus-v2 implementation fields remain implementer-session-only (re-verified
  against raw session rollups in round 1; v2 changed only output fields — probe [1]).
- **auth-5 discipline: held.** All headline tables are eligible-12 (v3 runs `runTable(eligible)`
  only); all-14 appearances are labeled and used to demonstrate eligibility effects (B's [B2]
  table, C's aR4 basis comparison, D's flagged r2/r3 rows). A's trajectory/latency structure
  fits use all 14 under the round-1 "dispersion/structure only" policy — acceptable, but the
  eligible-vs-all-14 latency parameter gap (1.44 vs 1.90 s/req) should be stated wherever the
  law's constants are quoted.
- **corpus-v2: implemented exactly as ruled** — three output fields changed, identity exact
  14/14, streamed snapshots preserved, eligibility flags and frozen forecasts byte-identical.

## 5. What survives a hostile referee at n=12, 4 groups, 2 repos

**Survives (deterministic, replicated, or effect sizes far beyond noise):**
price identity and composition (exact to ~0.1%, 14/14); the output-token field defect and its
v2 repair; production miscalibration ×5.2/×12/×146 with 0/36 interval coverage; elapsed ≡
active (harness artifact, 14/14); first-request floor 39.2–40.1k in both repos (geoSD 1.008);
saturating trajectories and the N–s anticorrelation (raw-verified, −0.92 to −0.95 within
replicates); tokens ≈ linear in N inside support (elasticity 0.998); scope 0.8 replicated 5/5;
D's request-link fault localization (exact division: 32/32/64 loops, 8/h band); both
cancellation decompositions (arithmetic identities); the noise-floor *estimates* (as
estimates); the LOREPO no-mechanism negative result.

**Over-claimed or fragile (must carry the stated caveat or be softened):**
1. C6l out-of-group hours "decisively beats null" / "only out-of-group hours skill" — one
   fold drives it; effective n=4; p≈0.31; amend per Ruling (a).
2. "C6 at the noise floor on all three metrics" — the LORO tokens 0.111 is sub-floor luck
   (C flags it; the rank-1 phrasing still leans on it).
3. Forecast-mode 0.195 as "the deployment error" — per-group spread 0.034–0.473 (probe [6]);
   a genuinely new group with atypical N looks like express (0.47), not like the average.
4. B's G3a floor 1.48 — between-group sd on 3 df; the sd's own CI spans ≈[0.22, 1.46].
5. Latency-law per-request constant — subset swing 0.87–2.70 s; quote the output-rate term
   as the stable part.
6. Any size-scaling statement — eligible n=1 at 4h (now correctly labeled by A/B/D).
7. C2d as new-repo stopgap — valid only inside 21k–113k LOC, n=2 repos.
8. A′'s B N-independence — demonstrated in one group; assumption elsewhere (A discloses).
9. "C7 evaluated" — Path A + gate only; M multiplier, session-budget invariant, N–B
   covariance remain unimplemented and untested.

## 6. Verdict on the round

The loop functioned: one objection produced a data repair (corpus-v2), one produced a full
retraction (C §3), one was correctly rebutted with better evidence than my objection (D3),
and the round-3 head-to-head was run fold-honestly with the null in every table. The
convergent architecture (group-median request envelope × measured tokens-per-request, latency-
derived hours, ledger + divergence gate, C2d fallback for new repos) is the right resting
point for this corpus. The two things I would block from any external claim today: the
out-of-group hours skill as established fact, and any cross-repo number from C4/C6/C7.

Reproduction: `cd packages/evals && python scripts/scratch-e/verify-e-r3.py`
([1] corpus diff, [2] D division, [3] hours per-fold, [4] latency sensitivity,
[5] floor cancellation, [6] forecast-mode drivers).
