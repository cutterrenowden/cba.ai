# Agent E — independent adversarial review of round-1 proposals (A, B, C, D)

Date: 2026-08-14. Reviewer had no part in the four proposals. Every number below was
recomputed from `packages/evals/results/calibration/corpus-v1.json` and the raw records
under `packages/evals/results/benchmark/**` by
`packages/evals/scripts/scratch-e/verify-e.py`
(run from `packages/evals`: `python scripts/scratch-e/verify-e.py`; deterministic,
read-only on results, no network, no cost). Bracketed tags like [2], [13] refer to that
script's output sections. Experiment 4's closed findings are treated as established and
are not re-litigated.

Posture: each proposal was assumed wrong until demonstrated otherwise. Verdicts at the end.

---

## 1. The three coordinator-flagged factual conflicts — rulings with recomputation

### Ruling 1: Implied cache-write price — A is right; C's §3 is an artifact of the corrupted `outputTokens` field

C solved each record for the implied cache-write rate using the corpus `outputTokens`
field — the very field A's §0 proves is a snapshot-sum artifact (23–122 tokens recorded vs
4,593–16,118 true rollup output; identity `implementationTotalTokens − uncached −
cacheCreation − cacheRead` matches the raw `directUsage.totals.outputTokens` exactly in
all 14 runs [1]). Re-solving per record with the TRUE output tokens [2]:

- Implied cache-write rate: **3.763–3.786 $/M in every one of 14 runs** (median 3.773) —
  i.e., the 5-minute-TTL list rate $3.75/M plus rounding residue. C's $5.59–$10.56
  (median $7.08) is exactly what you get when ~$0.07–0.24 of unrecorded output cost per
  run is misattributed to the cache-write residual.
- Four-rate OLS across all 14 runs reproduces A's vector to the digit:
  (2.994, 3.766, 0.3006, 14.997) $/M, max residual $0.00055 [2].
- Direct check: `cost = (3·uncached + 3.75·cacheWrite + 0.30·cacheRead + 15·output)/1e6`
  reproduces every recorded cost to **max $0.00142** [2].

Consequences for C: §3's headline claims — "eight runs above $6/M, which no single-TTL
composition can produce", the cache re-creation mechanism, and "recorded costs are NOT
reproducible from composition at list prices to better than ~±20%" — are **false**. Costs
are reproducible to ~0.1%. C's `effectiveRatePerToken` (0.689 $/M) is also contaminated:
with true output fractions the composition-derived rate is **0.747 $/M vs actual median
0.741 $/M** [14] — the ~7% derived-cost penalty C documents is mostly self-inflicted, and
part of the derived-cost transfer weakness C attributes to composition variance is this
artifact (output cost smeared into the fitted cache-write rate transfers badly whenever
fit-set and test-set composition differ).

A's cost-share claim (cacheWrite 33% / cacheRead 34% / output 32% / uncached ~0.2%) also
reproduces [2].

### Ruling 2: Repo-context mapping — level right within its band, slope overstated, mechanism mostly not what the mapping says it is

All three statements are simultaneously true and the agents talked past each other:

- **Point level (Exp-4, closed):** express mapped 41,077 vs measured median 51,152
  (R_ctx = 1.245) — inside the declared 2× band. cba mapped 66,983 vs measured 60,015
  (0.896). Both agents' arithmetic checks out; Exp-4's support claim stands as stated
  (a within-band level check).
- **Slope (C §4):** measured cross-repo median ratio 1.173 across a 5.25× LOC gap vs the
  mapping's 1.63×. Confirmed; it also holds within task type (globtoregexp 58,389 vs
  express 51,152 = 1.14×). n=2 repos, so this is an observation, not a re-fit — but it is
  the only slope evidence in existence and it points down.
- **Mechanism [3]:** first-request context is **39,243–40,064 in every run of both
  repos** — a 112,738-LOC 12-package monorepo and a 21,478-LOC single package open within
  2% of each other. The raw trajectories are saturating, not linear: cba runs jump
  39.5k → ~60k within 3 requests and then plateau (+0.1–0.3k/req); total session context
  growth `s·(N−1)` is a **task-group constant** (~17–19k changesurface, ~15–18k express,
  ~25–31k globtoregexp/ignorerules) [13]. So per-request context ≈ repo-invariant
  harness floor (~39.6k) + an early task/repo "exploration read" budget (~15–31k). Of the
  ~9k cross-repo median difference, the mapping attributes ~26k to repo size; the
  measured repo-attributable increment is a fraction of the early-read budget, confounded
  with task type.

**Ruling:** the mapping's LEVEL is right in the measured range largely because most of
the level is repo-invariant floor plus conversation growth; its SLOPE is overstated and
its mechanistic story (per-request context ∝ log repo size) has, at n=2 repos, more
evidence against than for. Extrapolating to substantially larger repos with the current
slope should be expected to over-predict; D's "RETAINED, validated" wording and B's
R_repo treatment both overstate what is validated. The re-parameterization that the data
actually supports: floor (harness-measured, repo-invariant) + repo/task-driven early-read
increment (the only part a repo mapping should predict).

### Ruling 3: A's C0 ≈ 40k vs mapped 41k at 21k LOC — same number, two stories, and the coincidence favors A's story

The mapping's 41,077 is supposed to be express's *repo-driven* per-request context. The
measured ~39.8k first-request context is a harness/system floor that is byte-for-byte
present at cba too (39.2–40.1k) [3]. These are different quantities that happen to
coincide at this repo size. Discriminating test, run both ways [3]:

- A **repo-invariant** trajectory model (cba-pooled floor 39,484 and slope 2,274, no repo
  term at all) predicts express's measured medians at ratios **0.905–1.000** — closer
  than the mapping's 1.245 miss.
- The same invariant model under-predicts cba's own medians (0.76–0.87 vs first-request
  floor; 5–10% under the fitted line's midpoint [15]) — that residual, concentrated in
  requests 2–4 and largest for the feature tasks, is the only measured repo/task-driven
  excess.

So yes: context/request is mostly harness + conversation, the "validated mapping"
interpretation weakens to "the level check passed inside a generous band at two points,
for reasons substantially unrelated to the mapping's mechanism," and the repo-mapping's
proper role shrinks to the increment above the floor. This does not touch Exp-4's closed
claims; it bounds what may be built on them.

---

## 2. Leakage audit — `packages/evals/scripts/scratch-c/fit-candidates.ts`

Read line by line. Findings:

- **Fold construction is honest.** `logoFolds` (lines 470–476) keys on `taskId` and holds
  out ALL reps of the group; no held-out rep remains in train. `lorepoFolds` likewise by
  repository. The coordinator's specific worry — does C4's request-count-by-class fit
  leak the held-out group's own reps? — **No, not in LOGO or LOREPO.** In LOGO the
  `taskType` median then comes only from the *other* group of the same type (globtoregexp
  held out → requests[test_expansion] from express only, and vice versa). In LORO the
  held-out run's 2–4 siblings do remain in train — that is what LORO measures, and C
  correctly labels LOGO, not LORO, as the honest new-task estimate (§11 caveats).
- All fitted quantities (`k` factors, `rH`, `tph`, `kCtx`, `hoursPerReq`,
  `effectiveRatePerToken`, `chainSigma`) are computed from `train` only. C1 uses frozen
  forecasts, no fitting. Eligible-only headline honored; all-14 correctly secondary.
- No evaluator contamination: only `implementationTotalTokens` / `implementationCostUsd`
  / `activeAgentHours` are consumed, and I verified against the raw records that these
  are implementer-session-only (635,107 of the 1,578,173 harness total in changesurface
  r1; evaluator ran after the implementer session closed, so `activeAgentHours` is clean
  too). The same holds for A's, B's, and D's numbers — **no proposal mixes evaluator
  usage into implementation figures.**
- Two non-leakage defects: (i) `impliedCacheWriteRate` (lines 101–109) and
  `effectiveRatePerToken` (117–126) consume the corrupted `outputTokens` field — Ruling 1;
  (ii) fragility, disclosed nowhere: in the LOGO fold that holds out changesurface,
  `requests[backend_feature]` is fit from **one** eligible run (ignorerules r1, N=11,
  which happens to equal changesurface's 10–11) — part of C4's excellent LOGO row is that
  single-run luck.

---

## 3. Objections — Agent A (short-horizon request-chain model)

**A1 (serious). The "reconstruction ratio 1.000 in all 14 runs" is a mathematical
identity, not evidence.** For ANY per-run OLS line, residuals sum to zero, so
Σfitted ≡ Σactual and the ratio is 1.000000 for arbitrary data [3]. Presenting it as the
trajectory model's headline validation is circular. The non-circular statistic — per-run
R², which A never reports — is 0.62–0.93 on cba and 0.91–0.97 on express [3].

**A2 (serious). The trajectory is not linear; it saturates — and the quadratic input
term is an artifact of forcing a line through it.** Raw trajectories: changesurface r1
context (k tokens) = 39.5, 49.2, 56.5, 58.8, 59.3, 60.3, 60.9, 61.2, 61.4, 61.6, 61.7 —
floor, three big exploration reads, then plateau. Corroborated by [15] (measured median
above the fitted line's midpoint in all 11 cba runs) and decisively by [13]:
`s·(N−1)` (total session context growth) is a tight task-group constant while N varies
2.6×, and **corr(ln N, ln s) = −0.56 across runs, −0.95 within the 5 globtoregexp
reps**. A's Model A samples N and s independently, which (i) mis-states the variance,
(ii) makes the `s·N(N−1)/2` term grow without bound at large N when the measured
structure (plateau, fixed exploration budget) implies near-linear growth in N at
~plateau-level tokens/request. At N=300 the independent-quadratic model produces 116.6M
input tokens and 389k average context/request vs ~17M for a plateau/linear model [8] — a
7× disagreement entirely outside data support, in the direction A's own §7.2 compaction
caveat cannot rescue (the plateau appears at N≈4, well inside the corpus, not at N≳40).
Required fix: re-parameterize as floor C0 + task exploration budget B (with B, not s, as
the sampled quantity) and delete the quadratic extrapolation.

**A3 (governance). §4's flagship datum uses confirmatory-forbidden runs while §7.5 claims
the flagged runs "change no conclusion."** "The heh=4 task → 8 requests (the fewest)":
N=8 comes from ignorerules r2/r3, both auth-5 confirmatory-forbidden. The sole eligible
rep has N=11 — not the fewest (tied with changesurface, below globtoregexp's median). The
direction of the effort-contradiction survives on eligible data (11 requests for 4h vs
7–18 for 2h); the superlative and its rhetorical force do not. Restate §4 on the 12
eligible runs.

**A4 (moderate). The coverage check is in-sample.** LogNormal(group geomean, σ=0.30)
centered on each group's own runs trivially favors coverage; verified all 14 inside ±1.64σ
[7], but this is a consistency check, not validation, and should be labeled so.

**A5 (minor).** The latency law reproduces exactly (1.87 s + 0.00860·outTok/req,
r=0.979 [7]) but both axes share the divisor N (ratio-correlation risk) and it is fit on
14 aggregate points; per-request-level validation would cost nothing and is the right
round-2 check. Evaluator cost ratio stated as 1.16; I get 1.22 (tokens ratio 1.39
reproduces). C0 "fitted intercepts 36k–51k median 44.7k" reproduces only under 0-based
request indexing — the convention should be stated.

Credit where due: the output-token discovery (A §0) is the single most consequential
data-quality finding in the round — it invalidates a section of C's report (Ruling 1) —
and the price-identity fit, cost shares, C0 invariance, latency law, tool-mix stability
(Edit=3 in all six feature runs), and σ decomposition (0.202/0.209 → 0.30) all reproduce.

---

## 4. Objections — Agent B (long-horizon aggregation)

**B1 (serious). Only proposal with no reproduction script, and its headline number does
not exactly reproduce.** I get shared offset e^4.965 = **143×** (run-weighted, all 14) or
~155× (group-weighted) vs B's "e^5.07 ≈ 159×"; between-group sd 0.424 (B: 0.40); within
0.119 (B: 0.12) [6]. The structure claim survives, but in a loop whose discipline is
"every number reproduces from a script," B is out of compliance, and the weighting that
produces 159 is unstated.

**B2 (serious). The "effective n=1 shared factor" conflates deterministic miscalibration
with an irreducible random draw, making G3 unfalsifiable as written.** The 159× offset is
the product of two known-wrong constants that every other proposal replaces; after
recalibration, the shared residual across the one measured regime change we have
(cba↔express) is ~15–25% (C's LOREPO signed errors), not ×159. B's G3 floors program
intervals at the P90/P50 of a distribution B admits is unmeasured and "benchmark-labeled"
— i.e., the program interval width becomes a free parameter chosen by whoever writes the
benchmark. Required revision: anchor the correlation floor to measured quantities (the
cross-repo transfer shift, the between-group sd 0.42) as a lower bound, with the
unmeasured regime-change term stated separately. The *existence* argument (no √n
narrowing for shared components) is correct and important; the floor's magnitude needs a
measurement discipline, not a label.

**B3 (moderate). The 2h→4h flatness evidence rests on 1 eligible + 2 forbidden runs, and
B does not flag it.** §3.1's S_size row ("falsified-flat inside 2–4h") and §3 item 8 lean
on the ignorerules group, of which r2/r3 are auth-5 confirmatory-forbidden. Eligible
evidence for size-flatness is a single run.

**B4 (moderate). The interface to A/D's primitives is asserted, not specified.** B's
hierarchy multiplies per-attempt *totals* (M·R·T·S·ε); D emits per-item envelopes of
{requests, tokensByCategory, activeHours}; A carries randomness in N with tokens as a
transform. Nothing in B says which primitive is consumed, so the round-1 set does not yet
compose into one model — and B's ε (sd 0.12–0.33; the 0.33 appears to be half the
globtoregexp log-range, not a sd) is not reconciled with A's σ_N=0.30-carried-by-N or C's
pooled 0.235.

**B5 (minor).** "Median measured attempt ≈ 0.025 active hours" — the eligible median is
0.0346 h [10] (tokens 0.632M and cost $0.450 check out). The review-absorption
arithmetic and the naive-extrapolation demolition are sound and, in my judgment, the
most decision-relevant paragraphs in the round.

B's guardrails G1–G7 are the right shape; G2/G5/G7 are directly supported by the corpus's
own fields; G6 correctly encodes the anchor-coupling trap.

---

## 5. Objections — Agent C (candidate comparison)

**C1 (serious — factual). §3 "Pricing consistency (documented finding)" is wrong.** See
Ruling 1. The implied-rate spread, the >$6/M impossibility claim, the cache re-creation
mechanism, and the ±20% irreproducibility claim are all artifacts of consuming the
corrupted `outputTokens` field that A's §0 had already diagnosed. The corrected picture:
every run consistent with 5-min-TTL writes at list $3.75/M, costs reproducible to ~0.1%,
composition-derived rate 0.747 vs actual 0.741 $/M [2][14]. §3 must be rewritten and the
cost-derivation path re-based on true output fractions (this will also improve the
derived-cost candidates' LOREPO cost rows, which C currently reads as evidence that
"derived cost pays a real penalty").

**C2 (serious — the headline ranking's stated rationale is falsified by decomposition).**
§11 credits C4's cross-repo transfer to "its repo-context input moves with the repository
instead of being learned from it." Decomposing C4's LOREPO predictions [4][12]:

- fit express → score cba: predicted requests 8.00 vs actual 9–18 (ratio 0.44–0.89) ×
  predicted tokens/request 82,229 vs actual 51,685–66,784 (ratio 1.23–1.59) — two large
  opposite-signed systematic errors multiplying to 0.67–1.31.
- fit cba → score express: request ratio 1.30–1.86 × per-request ratio 0.66–0.72 —
  the same cancellation, mirrored.

C4's celebrated 0.144–0.157 cross-repo token error is **accidental cancellation** — the
exact Exp-4 pathology (one link high × one link low ≈ right total), relocated from
hours×burn into requests×context. The repo-context input is 44% hot on cba precisely
because the mapping's slope is overstated — a fact C itself establishes in §4 and then
does not connect to §11. The cancellation is not even repo-stable in mechanism: it works
because the mapping's slope error (1.63/1.17 ≈ 1.39) happens to approximate the repos'
request-count ratio (≈1.44) — at n=2 repos, a coincidence with no reason to hold at repo
number three. C4 does genuinely beat the no-feature null cross-repo (0.154 vs 0.530 [11]),
so *something* transfers — but the report must attribute it honestly and carry the
cancellation decomposition as a per-link ledger, which is exactly D's proposed mechanism.

**C3 (moderate). No null-model baseline anywhere.** Predicting the fit-set geometric mean
with zero features achieves [11]: tokens LORO 0.207 / LOGO 0.258 (vs C4's 0.181/0.168 and
C2's 0.189/0.193); hours LOGO 0.598 (vs C4's 0.593, C2/C3's 0.703). So: in-distribution,
the corrected candidates clear the null by thin margins on tokens; on hours, **no
candidate beats a constant out-of-group**. That reframes §6's hours table — the honest
sentence is "for hours, nothing in the corpus has out-of-group skill beyond the global
rescale," which strengthens C's own ±50% recommendation but should be stated as
null-equivalence, not candidate accuracy.

**C4 (minor).** The LOGO backend_feature fragility (one eligible fit run when
changesurface is held out — §2 leakage audit) should be disclosed under §8's honesty
list. The noise floor, C2 factors (÷5.16 / ÷12.03 / ÷145.8), mapping ratios, and
within-group sds all reproduce exactly [9]; the holdout machinery is clean.

---

## 6. Objections — Agent D (chain inversion)

**D1 (serious). Path A inherits the C4 cancellation and re-labels the mapping "the one
validated link."** D's primary consumption path is requests × mapped-context — the
architecture whose cross-repo behavior is shown in [4]/[12] to succeed by offsetting
errors. Per Rulings 2–3, the mapping's level is mostly harness floor (repo-invariant) and
its slope is unsupported; retaining it uncorrected puts +17% (cba) / −20% (express) into
the primary path's per-request link *inside the measured range*, with unbounded error
above 112k LOC. D's own link-ledger design would catch this — but only if the ledger's
context anchor is the measured floor+increment structure, not the current mapping. The
"tightest link" argument (tokens/request geoSD 1.097 [5]) actually cuts against D's story:
tokens/request is tight *because* it is dominated by the repo-invariant floor and the
saturating budget [13], not because the repo mapping predicts it.

**D2 (serious). The scope-structure justification for the request envelope is
contradicted by D's own table.** "Request count scales with scope STRUCTURE (items,
criteria: 1.3–3.6 requests per acceptance criterion, geoSD 1.349×)" — but requests/AC
geoSD (1.349) is WORSE than raw requests (1.301) [5]: normalizing by criteria adds noise,
and the 2-item task drew the fewest requests of any group. AC count barely varies in the
corpus (5–6), so no criteria-scaling claim is testable at all. The honest statement is
C4's: the request predictor is "median ≈ 11" and nothing measured predicts N_req. D
dresses the same ignorance in structure it cannot support.

**D3 (moderate — arithmetic).** The implied production request count is 58.2 (2h simple)
to 93.2 (4h medium), not "47–93" [5] (47 is not producible from the chain's constants;
closest is 4h × 8/h × 1.456 with the wrong hours). "Forecast ~57–84k vs measured 49–67k
tokens/request" also does not reproduce: forecast-tokens ÷ implied-requests gives
40.1k–70.0k — and on express the forecast per-request size is 20% LOW (40.1k vs ~49k),
which weakens (without overturning) "essentially all of the surviving token error lives
in the request-count link." The headline cancellation diagnosis (168× ÷ 23× ≈ 7.3× ≈
token error) is verified and correct.

**D4 (moderate). Path B is not independent enough to do the job the design assigns it.**
The latency route shares N_req with Path A, so A-vs-B divergence is structurally blind to
request-count error — the dominant error source by D's own analysis; and "reproduces
measured activeAgentHours by construction" is an identity (apiDuration + overhead ≡
elapsed), not a check. The only independent component inside Path B is the calibrated
effort route — the falsified axis, kept at 3.2× spread [D's own table]. Both paths are
also linear in N, so neither detects context-regime change at large N. The divergence
gate needs at least one anchor that does not consume N_req (e.g., the session
exploration-budget B of [13], or burn×independently-estimated hours).

**D5 (minor — governance).** The §3 stability table is computed over all 14 runs
including the two auth-5-forbidden reps, and the effort-demotion contrast ("the
4-effort-hour/2-item task took 8–11 requests") gets its 8s from those forbidden runs;
eligible evidence is one run (N=11). §5.5 discloses "one 4-hour task (3 runs)" but not
that two of the three are confirmatory-forbidden. The demotion itself I judge directionally
right (it also survives on eligible data), but the evidentiary label must say n=1.

Credit: D's fault-localization table (§1.3) is verified correct and is the clearest
statement in the round of where Exp-4's errors physically live; the regime-keying rule
and shadow-mode migration plan are sound engineering; the per-link ledger is the right
antidote to cancellation — it just must be pointed at the links that actually carry the
risk (context floor/increment, N_req), per D1/D4.

---

## 7. Cross-cutting findings

1. **Success-only selection is real but process-driven, and no proposal overclaims
   against it.** The benchmark directory holds 21 records; the corpus's 14 exclude 3
   infrastructure-validation runs, 1 contract-refused run, and earlier express attempts
   invalidated by the measurement gate (including r2-valid, whose implementation
   completed but whose evaluator crashed — the corpus is conditioned on evaluator success
   too, which nobody notes). A and C both handle P(failure) correctly (rule-of-three,
   ≈0.21 bound); B routes it to guardrails; D does not address failure at all — a gap to
   close in round 2.
2. **The messy run is inside every candidate's intervals.** express r3-valid (10 requests,
   533k tokens, 1.51× its group's min) sits inside A's ±1.64σ band (max group deviation
   0.24 [7]) and C4/C5's LOREPO coverage (3/3). Inefficiency is being treated as data, as
   required.
3. **No evaluator/harness contamination in any proposal's numbers** (§2 audit; verified
   against raw session rollups).
4. **The round's models agree only where the data pinned them.** A (quadratic), C4/D
   (linear at fixed tokens/request), and the budget structure the data actually shows
   [13] coincide at N=7–18 and diverge up to 7× by N=300 [8]. Any production adoption
   must carry B's G1 domain gate with the measured support stated as: N ∈ [7,18],
   single-session, 2 repos, tokens 353k–977k, all-success, one regime.

## 8. Verdicts

| Proposal | Verdict | Required revision (binding for round 2) |
|---|---|---|
| **A** | **REVISE** | Replace the vacuous reconstruction-ratio claim with per-run R²; re-parameterize the trajectory as floor + task exploration budget (B = s·(N−1)) with the measured N–s anticorrelation, and withdraw the quadratic N(N−1)/2 extrapolation; restate §4 on eligible runs only; label the coverage check in-sample. |
| **B** | **REVISE** | Publish a reproduction script; state the weighting behind 159×; anchor G3's correlation floor to measured cross-repo transfer error instead of an unlabeled benchmark; flag the forbidden-run dependence of the size-flatness row; specify the consumption interface to D's envelopes. |
| **C** | **REVISE** | Rewrite §3 on rollup outputs (Ruling 1) and re-base the cost derivation on true output fractions; add the cancellation decomposition [4][12] to §6/§11 and correct C4's ranking rationale; add the null-model row; disclose the n=1 LOGO backend_feature fit. The holdout machinery itself is clean and should be kept as the round's evaluation harness. |
| **D** | **REVISE** | Re-anchor Path A's context link as floor + increment with a measured bias correction (not the raw "validated" mapping); withdraw the criteria-scaling justification; fix the §1.3/§3 arithmetic (58–93, 40–70k); give Path B an anchor independent of N_req; label the effort-demotion evidence n=1 eligible; add failure behavior. |

No proposal is SOUND as written; none is REJECT. The architecture consensus that
survives adversarial review: consumption-primary forecasting (D's inversion) evaluated
under C's holdout harness, with A's corrected micro-structure (floor + budget, true
output tokens, price identity) as the parameter source and B's guardrails (domain gate,
correlation floor re-anchored, calendar severance, scope-as-output) wrapped around
aggregation. The single fastest fix for round 2 is mechanical: corpus-v2 must carry
`outputTokensFinal`, because one corrupted column has now produced a false finding in one
of four proposals and silently degraded a second's cost path.

Reproduction: `cd packages/evals && python scripts/scratch-e/verify-e.py`
(output sections [1]–[15] map to the bracketed citations above).
