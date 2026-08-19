# Agent C — Round 2 revision: retraction, refit on corpus-v2, decomposition, re-ranking

Date: 2026-08-14. Branch: `accuracy/layer1-calibration`. Verdict on my round-1 report: REVISE — accepted in full.
Responds to `docs/review/2026-08-15-calibration-phase/round1/agent-E-review.md`, objections C1–C4 and Ruling 1.

Data: `packages/evals/results/calibration/corpus-v2.json` (14 runs, 12 eligible; `outputTokens`
finalized from session rollups, streamed snapshot preserved as `outputTokensStreamedSum`).
Every number in this document reproduces from **one committed script**:

```
cd packages/evals
pnpm exec tsx scripts/scratch-c/fit-candidates-v2.ts
```

(Deterministic, offline, free. The round-1 script `scratch-c/fit-candidates.ts` is kept unchanged so
the round-1 numbers remain reproducible; this document supersedes its conclusions. This revision is
also the Round-3 empirical-challenge reproduction: section ↔ script-output mapping at the end.)

---

## 1. RETRACTION of round-1 §3 "Pricing consistency (documented finding)"

**Retracted in full.** My round-1 claims — implied cache-write rates of $5.59–$10.56/M, "eight runs
above $6/M, which no single-TTL composition can produce", the cache re-creation mechanism, and
"recorded costs are NOT reproducible from composition at list prices to better than ~±20%" — were
**all artifacts of fitting on the corrupted v1 `outputTokens` column** (streamed snapshot sums of
23–122 tokens where the true rollup outputs are 4,593–16,118). Agent A diagnosed the column; Agent E
ruled my section wrong; my own refit on corpus-v2 confirms the ruling exactly:

- Implied cache-write rate: **$3.763–$3.786/M in every one of 14 runs** (5-minute-TTL list rate
  $3.75/M plus rounding residue). The v1-based $7.08 median was unrecorded output cost
  ($0.07–0.24/run at $15/M) misattributed to the cache-write residual.
- The list-price identity `cost = (3·uncached + 3.75·cacheWrite + 0.30·cacheRead + 15·output)/1e6`
  reproduces every recorded cost to **max |residual| $0.00142**. Costs are reproducible from
  composition to ~0.1–0.3%, not ±20%.
- The composition-derived effective rate with true output fractions is **$0.7472/M vs actual per-run
  median $0.7408/M** (round 1 said $0.689 vs $0.741). The "~7% derived-cost penalty" I documented was
  mostly self-inflicted contamination, and my round-1 reading of weak LOREPO cost rows as "derived
  cost pays a real penalty" was substantially wrong: see §2.

Corollary retraction: round-1 §11's C4 weakness "derived cost runs ~25–30% low (composition varies by
task group)" is withdrawn as stated; on v2 the residual under-prediction is much smaller (LORO median
signed −9 to −22% → mostly reflecting token-path error, not composition error).

## 2. Refit on corpus-v2 — headline table (eligible 12)

Tokens and agent-hours rows are numerically identical to round 1 (they never consumed the corrupted
column). All cost rows below are refit with the derived path re-based on true output fractions at
verified list rates (cache-write fixed $3.75/M, no longer a fitted residual). **New: C0, the
no-feature null** — predict the fit set's geometric mean, zero features (E objection C3).

### Tokens (med |lnErr| / max / coverage)

| Cand | LORO | LOGO | LOREPO |
|---|---|---|---|
| C0 null | 0.207 / 0.595 / 9/12 | 0.258 / 0.670 / 9/12 | 0.530 / 0.846 / 3/12 |
| C1 production | 1.641 / 2.184 / 0/12 | 1.641 / 2.184 / 0/12 | 1.641 / 2.184 / 0/12 |
| C2=C2d global | 0.189 / 0.548 / 10/12 | 0.193 / 0.548 / 10/12 | 0.196 / 0.579 / 9/12 |
| C3 hour-based | 0.349 / 0.824 / 9/12 | 0.481 / 0.958 / 6/12 | 0.525 / 0.914 / 3/12 |
| C4 request-based | 0.181 / 0.526 / 10/12 | 0.168 / 0.604 / 11/12 | 0.154 / 0.396 / 11/12 |
| C5 hybrid | 0.209 / 0.675 / 11/12 | 0.264 / 0.781 / 8/12 | 0.266 / 0.655 / 11/12 |

Null-relative reading: in-distribution (LORO) the corrected candidates clear the null by thin margins
(0.181–0.189 vs 0.207). The only decisive skill is cross-repo, where the null collapses (0.530) and
C2/C4 hold (0.196/0.154) — but see §3 for what C4's 0.154 is actually made of.

### Cost USD (med |lnErr| / max / coverage) — all refit on v2

| Cand | LORO | LOGO | LOREPO |
|---|---|---|---|
| C0 null | 0.246 / 0.412 / 11/12 | 0.335 / 0.443 / 8/12 | 0.221 / 0.534 / 3/12 |
| C1 production | 2.488 / 2.774 / 0/12 | 2.488 / 2.774 / 0/12 | 2.488 / 2.774 / 0/12 |
| C2 (direct factor) | 0.238 / 0.361 / 10/12 | 0.278 / 0.566 / 7/12 | 0.204 / 0.361 / 3/12 |
| C2d (derived) | 0.237 / 0.347 / 12/12 | 0.299 / 0.471 / 7/12 | 0.211 / 0.518 / 4/12 |
| C3 | 0.179 / 0.722 / 7/12 | 0.395 / 0.837 / 6/12 | 0.193 / 0.448 / 3/12 |
| C4 | 0.278 / 0.433 / 12/12 | 0.384 / 0.483 / 9/12 | 0.229 / 0.693 / 4/12 |
| C5 | 0.198 / 0.577 / 10/12 | 0.383 / 0.660 / 7/12 | **0.109** / 0.434 / **9/12** |

Round-1 vs v2 movement confirms E's prediction that the artifact was degrading the derived path:
C4 LOREPO 0.305→0.229, C2d LOREPO 0.287→0.211, C5 LOREPO 0.130→0.109, C2d LOGO 0.426→0.299.
**Corrected statement: with true output fractions, deriving cost from tokens at verified list rates
is as accurate as fitting cost directly (C2d ≈ C2 everywhere), and strictly more defensible.** The
round-1 "derivation penalty" is retracted. Margins over the null remain thin except C5's LOREPO row
(its fit-cba→express direction hits 0.012 median — n=3, luck, not skill; do not quote it).

### Agent-hours (med |lnErr| / max / coverage)

| Cand | LORO | LOGO | LOREPO |
|---|---|---|---|
| **C0 null** | **0.364** / 0.612 / 12/12 | **0.598** / 0.825 / 5/12 | **0.395** / 0.765 / 3/12 |
| C1 production | 4.982 / 5.363 / 0/12 | 4.982 / 5.363 / 0/12 | 4.982 / 5.363 / 0/12 |
| C2=C3 | 0.470 / 0.815 / 10/12 | 0.703 / 0.950 / 4/12 | 0.451 / 0.815 / 5/12 |
| C4 | 0.433 / 0.595 / 12/12 | 0.593 / 0.820 / 7/12 | 0.523 / 0.815 / 4/12 |
| C5 | 0.431 / 0.704 / 12/12 | 0.656 / 0.885 / 4/12 | 0.461 / 0.815 / 5/12 |

**Stated plainly, as required — and the corpus says something stronger than E's objection: the
no-feature null wins or ties on hours under EVERY holdout scheme, not only out-of-group** (LORO
0.364 vs best candidate 0.431; LOGO 0.598 vs 0.593, a tie within noise; LOREPO 0.395 vs 0.451).
No candidate input — human effort, task type, request count — has demonstrated any out-of-sample
skill for active agent-hours in this corpus. The honest hours forecast today is a constant
(eligible geomean 0.0317 h ≈ 114 s) with a wide band (residual σ ≈ 0.36–0.42 log), clearly labeled
as having no explanatory structure. The effort-scaled versions (C2=C3) actively LOSE to the constant,
which is additional evidence against the effort axis, consistent with the ignorerules contradiction.

## 3. C4 per-link decomposition — the cross-repo transfer is accidental cancellation

E's objection C2, reproduced per-run by my own script (requests link = predicted/actual requests;
per-request link = predicted/actual tokens-per-request; total = their product):

### fit on express (3) → score cba (9)

| Run | predReq | actReq | req link | predTok/req | actTok/req | per-req link | total |
|---|---|---|---|---|---|---|---|
| changesurface r1 | 8.00 | 11 | 0.73 | 82,229 | 57,737 | 1.42 | 1.04 |
| changesurface r2 | 8.00 | 10 | 0.80 | 82,229 | 56,978 | 1.44 | 1.16 |
| changesurface r3 | 8.00 | 11 | 0.73 | 82,229 | 57,199 | 1.44 | 1.05 |
| globtoregexp r4 | 8.00 | 12 | 0.67 | 82,229 | 57,576 | 1.43 | 0.95 |
| globtoregexp r5 | 8.00 | 18 | 0.44 | 82,229 | 54,287 | 1.52 | 0.67 |
| globtoregexp r6 | 8.00 | 9 | 0.89 | 82,229 | 55,830 | 1.47 | 1.31 |
| globtoregexp r7 | 8.00 | 15 | 0.53 | 82,229 | 51,685 | 1.59 | 0.85 |
| globtoregexp r8 | 8.00 | 13 | 0.62 | 82,229 | 61,905 | 1.33 | 0.82 |
| ignorerules r1 | 8.00 | 11 | 0.73 | 82,229 | 66,784 | 1.23 | 0.90 |

Median |ln| by link: **requests 0.318, per-request 0.363 — total 0.144.** The total is smaller than
either of its factors.

### fit on cba (9) → score express (3)

| Run | predReq | actReq | req link | predTok/req | actTok/req | per-req link | total |
|---|---|---|---|---|---|---|---|
| r1-valid | 13.00 | 8 | 1.63 | 35,077 | 48,990 | 0.72 | 1.16 |
| r2-valid-b | 13.00 | 7 | 1.86 | 35,077 | 50,426 | 0.70 | 1.29 |
| r3-valid | 13.00 | 10 | 1.30 | 35,077 | 53,338 | 0.66 | 0.86 |

Median |ln| by link: **requests 0.486, per-request 0.363 — total 0.157.** Same cancellation, mirrored
in sign.

LOGO shows the same pattern where repo changes (express held out: requests 1.30–1.86× × per-request
0.66–0.72×) and honest links where it does not (changesurface held out: 1.00–1.10× × 1.07–1.09×).

**Corrected attribution (replacing round-1 §11's rationale).** Round 1 credited C4's cross-repo
tokens to "its repo-context input moves with the repository instead of being learned from it." That
sentence is withdrawn. What the decomposition shows: both of C4's links carry large systematic
cross-repo errors (~±35–45%) of opposite sign, and the total is right because they multiply out —
the same pathology Experiment 4 diagnosed in hours×burn, relocated into requests×context. The
per-request link errs exactly the way my own §4 slope finding predicts (mapping over-predicts on the
large repo, under-predicts on the small one — 1.63× mapped spread vs 1.17× measured), and the
cancellation works because that slope error (≈1.39×) happens to approximate the repos' request-count
ratio (≈1.44×). At n=2 repos this is a coincidence with no mechanism, and there is no reason to
expect it at repository three. C4 does still beat the null cross-repo (0.154 vs 0.530), so *some*
genuine transfer exists — the level of requests×context is far better than a repo-blind constant —
but any adoption of C4 **must ship with the per-link ledger** (Agent D's mechanism) so the next repo
surfaces link errors instead of hiding them in a lucky product, and the context link should be
re-anchored on the floor+increment structure E's Ruling 2/3 established rather than the current
mapping slope.

## 4. Additional disclosures (E objection C4)

- **LOGO backend_feature fragility:** in the LOGO fold that holds out changesurface,
  `requests[backend_feature]` is fit from a single eligible run (ignorerules r1, N=11, which happens
  to equal changesurface's 10–11). Part of C4's strong LOGO tokens row (0.168) is that single-run
  luck. Disclosed here; round 1 did not say it.
- **Kept, per E's audit:** the holdout machinery is clean — LOGO/LOREPO folds leak nothing, all
  fitting is train-only, and no evaluator/harness usage contaminates any implementation figure. The
  noise floor (pooled σ tokens 0.235 / cost 0.116 / hours 0.140; median-|lnErr| floor ≈
  0.16/0.08/0.09), the C2 factors (÷5.16 / ÷12.03 / ÷145.8), and the C1 catastrophic-miscalibration
  finding (0/12 coverage everywhere; hours off by ×146) all reproduce unchanged on v2.
- **Failure behavior, unchanged:** all 14 runs completed; P(failure) is not fittable from this
  corpus (rule-of-three 95% upper bound ≈ 21%); no candidate models it.

## 5. Revised ranking

1. **C2d — global multiplicative factor with cost derived at verified list prices.** Promoted to
   first. Tokens within 0.01–0.04 of C4 under every scheme with no cancellation risk; cost as good as
   any direct fit now that the pricing identity is exact (LORO 0.237 with 12/12 coverage); three
   transparent constants (tokens ÷5.16; cost = tokens × $0.747/M; hours: see rank 5's warning — use
   the constant). Known structural debt: it rescales a forecast whose effort axis the corpus
   contradicts; expect it to break first on tasks unlike these, and say so wherever it surfaces.
2. **C4 — request/loop-based.** Demoted from first despite the best token numbers (0.154–0.181):
   its cross-repo accuracy is cancellation-assisted (§3), its request predictor is "median ≈ 11"
   dressed as structure, and one of its LOGO cells rests on an n=1 fit. Worth developing — it is the
   only architecture whose links are independently measurable — but only with the per-link ledger
   attached and the context link re-anchored on floor+increment. Not adoptable as a black box.
3. **C5 — hybrid.** Point estimates mediocre; disagreement-widened intervals remain the only
   mechanism that kept cross-repo cost coverage alive (9/12 LOREPO). Keep the widening rule, attach
   it to whatever point model ships.
4. **C3 — hour-based.** Tokens 0.35–0.53 across schemes; its one good v2 cell (LORO cost 0.179) is
   inherited group memorization, and its effort anchor loses to a constant on the metric it was
   built for. No adoption case.
5. **C1 — production.** Unchanged: ×5.2 / ×12 / ×146 over; 0/36 coverage. Must not ship uncorrected.
   — And for **hours specifically, the recommendation is C0**: a constant (0.0317 h) with a wide
   labeled band beats every structured candidate under every holdout. Publishing a structured hours
   forecast from this corpus would be manufacturing precision that measurably is not there.

Caveats carried forward from round 1 (all still binding): n=12 eligible, 4 task groups, 2 repos,
one model, 2 adjacent agent versions, 2.8× total consumption range, one contradictory 4h point,
all-success corpus, task-dependent noise floor, coverage at n=12 distinguishes only catastrophic
from plausible (Wilson 95% CI on 10/12 ≈ 55–95%).

## 6. Reproduction map (Round-3 empirical challenge)

`pnpm exec tsx scripts/scratch-c/fit-candidates-v2.ts` prints, in order:
§1's pricing table ("PRICING ON V2"), §4's noise floor ("NOISE FLOOR"), §2's three tables
("HOLDOUT RESULTS ON V2 ... HEADLINE" — C0 rows included; all-14 secondary follows), §3's
decomposition ("C4 PER-LINK DECOMPOSITION, LOREPO" per-run rows and SUMMARY lines; LOGO summary
after), and §5's constants ("FULL-SET FITTED PARAMETERS ON V2", including the C0 null constants).
Round-1 numbers reproduce from the unchanged `scripts/scratch-c/fit-candidates.ts` against
corpus-v1.
