# E4 decision: three sequential tiers (owner directive — the $72–123 design is NOT to be run)

Agent X, 2026-08-15. Supersedes the execution recommendation of
`overnight/E4-n-scaling.md` §6 (the design content there — hypotheses,
H-map bands, off-ramp thresholds, ceilings analysis — is reused, not
withdrawn). Every power/spend number reproduces from the committed sim:

```
cd packages/evals && pnpm exec tsx scripts/scratch-x/e4-power-sim.ts
```

(sections `TIER POWER`, `TIER THRESHOLD TESTS`, `TIER SPEND`; task
random effect honestly included — new-level σ_task ∈ {0.10, 0.20},
corpus-baseline cells at their measured 0.39 spread).

## 0. Decision summary

| tier | cells × reps | max spend | headline power |
| --- | --- | --- | --- |
| MINIMAL | 4 free corpus baseline cells (N=8/11/11/13) + ONE frozen task at N≈50 ×2 | **$10** | flatness rejected at >99.9% (false-reject 0.5%); N50 quad off-ramp ≥99.7%/run; quad β-band 100% |
| MODERATE | + ONE frozen task at N≈100 ×1 (entry gated by the N50 off-ramp) | **$20 cumulative** | linear-vs-superlinear ≥99.7% per level at TWO out-of-support points; mild-superlinear (β=1.3) flag 88–90% |
| FULL | + 25/50/100/150 ×3, distinct variant subsets per rep (reuses MIN/MOD runs) | **$130 cumulative** (≈ +$73–100 over MODERATE) | sat-vs-lin 83% (own-levels fit, σ_task=0.10; ≤68% at MODERATE); affirmative LINEAR-band verdict 87–89%; σ_task itself measured |

Escalation between tiers is an OWNER DECISION POINT with the tier's
report in hand — never automatic. Every tier keeps full validity
machinery: pre-committed frozen tasks, deterministic acceptance, freeze
mechanics, validity gate + transcript cross-check, per-link ledger,
regime pin (any agent/model version change = STOP). Cheapness buys less
INFERENCE, never less INTEGRITY (§5).

## 1. Shared machinery (all tiers)

Repo `expressjs/express` at the Experiment-4 pin; test-expansion task
class; behaviour catalogue authored and frozen free of charge BEFORE any
tier runs (MIN needs 25 behaviours; the full 75 only if FULL is
granted). Baseline cells are FREE: the four measured corpus task-group
medians (N=8/11/11/13) anchor the in-support end, carried at their
measured between-group spread 0.39 — conservative: 4 group cells, not
12 runs, because runs within a group share the task effect. Frozen
decision thresholds (from `overnight/E4-n-scaling.md` §5b, computed
before any run): N50 geometric midpoint 6.36M tokens; N100 midpoint
18.08M. Prices: central $0.741/Mtok blended; evaluator ratio 1.22.

## 2. MINIMAL — "is request count grossly flat, or does it scale?" (max $10)

**Cells/reps.** One task authored at 25 behaviours (≈5× the corpus
task scale), targeting N≈50, run ×2 (same frozen task — reps share the
task effect and are labeled so). Plus the free baseline cells.
**Why N≈50, not 25:** 2.8× beyond the N=18 support edge, far enough
that (a) flat-vs-scaling separates by ≈3.5σ and (b) the quad/linear
token ratio (×4.9) exceeds any plausible task effect; close enough that
even a quadratic-truth run is boundable by a ceiling without destroying
the tier's verdicts (below).
**Controlled.** Everything in §1; single session; single agent; scope
is the only lever.

**Stopping rules.**
1. Per-run implementation ceiling $6 (tier-local), evaluator ceiling
   unchanged. Run 2 only if settled(run 1) ≤ $10 − max settled run cost
   (Experiment-4 arithmetic); else report with n=1 + baseline.
2. A ceiling-hit is NOT wasted spend — it is decisive: impl ≥ $6 ⇒
   tokens ≥ 8.1M at N≈50, above the 6.36M quad midpoint ⇒ "not flat AND
   superlinear-flagged" is already the answer; STOP tier, escalate the
   finding. Both tier verdicts key on thresholds BELOW the ceiling, so
   censoring cannot bias them.

**Expected information (sim + analytic).**
- Flatness (primary): band on realized median N — < 25 ⇒ GROSSLY FLAT
  (agent batches; the scope→N mapping falsified in the flat direction);
  ≥ 25 ⇒ meaningful scaling. P(reject flat | scaling) = 99.97%;
  P(false reject | flat, N stays ≈15) = 0.53%. Robust to token
  censoring (N is observable on an aborted run as a lower bound).
- Gross shape (secondary): N50 off-ramp threshold — per-run correct
  ≥99.7% even at σ_task 0.20; quad β-band 100%; mild flag 80–84%.

**Justified at this spend:** "request count scales / does not scale
with task size"; "grossly superlinear / not, at N≈50". **NOT
justified:** any affirmative linear verdict (lin β-band power is only
51–59% — a true linear world frequently fails to land in its own band
at n=2); sublinear-vs-linear (60–64%, near coin toss); any σ_task or
driver statement (one task = task and level fully confounded, stated,
not hidden); anything beyond N≈50.

## 3. MODERATE — "linear vs superlinear, and first drivers" (max $20 cumulative)

**Cells/reps.** MINIMAL's cells + one task at 50 behaviours targeting
N≈100, ×1. Entry gated: runs ONLY if the N50 median passed the 6.36M
off-ramp (in a quadratic world the N100 run is unnecessary — the answer
exists — and unpayable: $42 central per run).
**Stopping rules.** Cumulative settled ≤ $20; N100 per-run impl ceiling
$13 (covers linear/sat/mild P95; a hit ⇒ tokens ≥ 17.5M ≈ the 18.08M
midpoint ⇒ superlinear answer delivered by the censoring event itself);
project the N100 run from the current best-fit shape before starting it
— if settled + projection > $20, STOP and report (mild-world
checkpoint).

**Expected information.**
- Linear-vs-superlinear: threshold verdicts at TWO out-of-support
  points (≥99.7% per level), quad β-band 100%, mild flag 88–90% —
  the owner's "is the naive linear extrapolation catastrophically
  optimistic?" question is answered to N≈100 (5.6× beyond support).
- First drivers: scope→N transfer measured at two scope points
  (2 requests/behaviour holds or breaks); per-request context
  trajectory at N≈100 (plateau vs re-exploration ramps — mechanism
  evidence that is immune to the task effect because it is within-run);
  tokens/request drift beyond support.

**Justified:** "not superlinear up to N≈100" (or superlinear, with
direction); driver readouts above as measured levels. **NOT justified:**
affirmative LINEAR-SUPPORTED band (64–71%); saturating-vs-linear
(64–68% — do not present a verdict); σ_task (still one task per level);
any statement at N>100. If MODERATE ends "not superlinear", the honest
release statement is "linear remains unfalsified to N≈100" — NOT
"linear confirmed".

## 4. FULL — the re-scoped strong design (cap $130 cumulative; ≈ +$73–100 over MODERATE)

Design as `overnight/E4-n-scaling.md` §2/§4b/§5b/§6–7 (variant subsets
per rep, off-ramp ascent, per-level ceilings $8/$25/$25/$30, mild-world
checkpoint), reusing MIN/MOD runs (MIN's task = one L2 variant cell;
MOD's task = one L3 variant cell), so the increment over MODERATE is
~10 runs ≈ $73 central / $100 adversarial.

**What the extra money buys — precisely, and only this:**
1. **Saturating-vs-linear discrimination** — the one contrast cheaper
   tiers cannot touch: own-levels fit 83% at σ_task=0.10 (3 reps;
   sim §4b; extension path to 89–94% at 5 reps for +$60 if the measured
   σ_task supports it) vs 64–68% at MODERATE. If σ_task ≈ 0.20 even
   FULL reports "undecidable at this scale" — pre-registered, not
   discovered after spend.
2. **An affirmative LINEAR-SUPPORTED verdict** (87–89% band power vs
   64–71%): the license to extend the linear chain to N≈150 with stated
   bands, rather than "unfalsified to 100".
3. **σ_task itself measured** (variant spread at L1/L2) — the quantity
   MODERATE structurally confounds; it prices every future
   out-of-support forecast's task-heterogeneity term.
4. **Support to N≈150** (8.3× beyond corpus edge vs 5.6×) + replicate
   σ_resid beyond support.

If the owner's question is safety ("is naive linear extrapolation
catastrophically wrong?"), MODERATE answers it; FULL buys refinement
(which flavour of ~linear, with what heterogeneity), i.e. narrower
honest bands, not a different safety answer.

## 5. Sequential protocol, and where cheapness costs inference

Order: MINIMAL → report → OWNER DECIDES → MODERATE → report → OWNER
DECIDES → FULL. Pre-registered early-stop: if MINIMAL's off-ramp fires
(superlinear at N≈50), MODERATE's question is already answered — the
recommended action is STOP (report + re-plan), since MODERATE adds no
information under superlinearity and FULL is unpayable under quadratic
truth. No tier auto-triggers the next; each escalation memo must state
the tier verdict, settled spend, and which §2–4 "NOT justified" line the
next tier would convert.

Validity is never traded: all tiers keep frozen pre-committed tasks,
deterministic acceptance, the 21-check gate, ledger, and regime pinning.
What cheapness DOES cost, stated: MINIMAL/MODERATE run single tasks per
level (task/level confound — verdicts restricted to threshold tests
whose effect sizes dwarf the confound); n=1–2 per level means no
replicate variance out-of-support; lin/sat bands stay unresolvable; a
MINIMAL flatness verdict rests on one task's scope lever (a
task-specific batching quirk cannot be excluded at $10 — it is excluded
at FULL, where variants exist). These are information losses, priced
above; none of them can silently produce a wrong verdict inside the
questions each tier claims.
