# Agent C — Statistical calibration: candidate architectures vs corpus-v1

Date: 2026-08-14. Branch: `accuracy/layer1-calibration`.
Data: `packages/evals/results/calibration/corpus-v1.json` (immutable; 14 measured runs, 12 confirmatory-eligible).
Fitting code: `packages/evals/scripts/scratch-c/fit-candidates.ts` — run from `packages/evals` with
`pnpm exec tsx scripts/scratch-c/fit-candidates.ts`. Every number below is reproduced by that one script; nothing was fit by hand.

Headline numbers use the 12 confirmatory-eligible runs only. The all-14 tables (including the two
`auth-5` ineligible ignorerules reps) are reported separately and never headlined.

---

## 1. Method

**Metrics.** Three, evaluated separately: implementation tokens (`implementationTotalTokens`),
implementation cost (`implementationCostUsd`), active agent-hours (`activeAgentHours`).
Evaluator/harness usage is excluded per the corpus's own rule.

**Error definitions.** Log error = ln(prediction/actual), natural log; positive = over-forecast.
Reported per candidate x metric x holdout: median |log error|, max |log error|, median signed % error
((pred − actual)/actual), median |% error|, and interval coverage (actual inside
[optimistic, pessimistic]).

**Holdouts.** Never fit-set accuracy:

- **LORO** — leave-one-run-out: 12 folds, fit on 11, score the held-out run.
- **LOGO** — leave-one-task-group-out: 4 folds (changesurface x3, globtoregexp x5, ignorerules x1, express x3).
- **LOREPO** — leave-one-repository-out, both directions: fit on cba-ai-layer1's 9, score express's 3; and the reverse (fit on 3, score 9).

**Intervals.** The production candidate uses its own frozen [optimistic, pessimistic]. Every corrected
candidate proposes exp(point ± 1.6449·σ) where σ is the sample sd of the candidate's own log residuals
**on the fit set of that fold** — a nominal ~90% band. The hybrid additionally widens per-run by half
the disagreement between its two paths (Section 7 rule). Coverage claims at n=12 are weak by
construction: see Section 8.

**Cost is derived, not fitted** (candidates C2d, C3, C4, C5): predicted cost = predicted tokens x an
effective $/token built from fit-set median composition fractions priced at list rates
($3/M uncached-in, $15/M output, $0.30/M cache-read, cache-write at the fit set's implied rate —
Section 3). C2 is additionally reported in its literal task-specified form (one direct factor on the
forecast cost) as "C2"; the derived-cost variant is "C2d". No candidate fits cost as a free scalar
except C2's literal form, which is labeled as such.

---

## 2. The corpus at a glance (eligible runs, geometric means)

| Task group | n | Actual tokens | Actual cost | Actual hours | Forecast exp. tokens | cost | hours |
|---|---|---|---|---|---|---|---|
| cba changesurface (backend_feature, simple, 2h) | 3 | 610,627 | $0.365 | 0.0190 | 3,262,623 | $5.59 | 4 |
| cba globtoregexp (test_expansion, simple, 2h) | 5 | 733,033 | $0.573 | 0.0459 | 3,262,623 | $5.59 | 4 |
| cba ignorerules (backend_feature, medium, 4h) | 1 | 734,624 | $0.698 | 0.0430 | 6,525,245 | $11.18 | 8 |
| express utils (test_expansion, simple, 2h) | 3 | 419,433 | $0.409 | 0.0259 | 2,334,152 | $4.97 | 4 |

Two structural facts fall straight out of this table, before any fitting:

1. **The production model over-forecasts by roughly x5 (tokens), x12–15 (cost), x150–200 (hours), uniformly.** No actual is anywhere near any optimistic bound.
2. **Actuals do not scale with the forecast's effort axis.** The 4h-effort ignorerules task consumed
   almost exactly what the 2h globtoregexp task did (735k vs 733k tokens; 11 vs 11–12 requests), while
   its forecast doubled. At n=1 for the 4h point this is indicative, not conclusive — but it is the
   only scale variation the corpus has, and it contradicts effort-proportionality rather than
   supporting it.

---

## 3. Pricing consistency (documented finding)

Assuming list rates $3/M uncached-in, $15/M output, $0.30/M cache-read, and solving each record's
residual for the implied cache-write rate:

- Implied cache-write rates span **$5.59–$10.56/M** (median of eligible runs **$7.08/M**).
- The 5-minute-TTL list rate is $3.75/M and the 1-hour-TTL rate is $6.00/M. Six of 14 runs sit near
  $5.6–6.0 (consistent with predominantly 1-hour-TTL writes); eight sit **above $6/M**, which no
  single-TTL composition can produce. The plausible mechanism is cache re-creation (the same prefix
  written more than once after expiry or invalidation, with only net creation tokens recorded), but
  the corpus's aggregates cannot distinguish that from any other attribution. **Recorded costs are
  therefore NOT reproducible from recorded composition at list prices to better than ~±20%**; this is
  documented, not repaired.
- Blended actual cost/token spans **$0.59–$1.15/M** across runs (median $0.74/M); the
  composition-derived effective rate from eligible medians is **$0.689/M**. The ~7% gap plus the
  per-run spread is the price every derived-cost candidate pays relative to fitting cost directly.

## 4. Repository-context mapping check (input to C4)

`repositoryContextPerLoop` (constants mirrored from `packages/core/src/plan/repo-signals.ts`) vs
measured `medianContextPerRequest`:

| Repo | Mapped tok/loop | Measured median (range) | measured/mapped |
|---|---|---|---|
| cba-ai-layer1 (112,738 LOC, 12 pkgs, monorepo) | 66,983 | 60,015 (54,028–71,509) | 0.896 |
| express (21,478 LOC, 1 pkg) | 41,077 | 51,152 (47,437–53,247) | 1.245 |

The mapping is within its own x3 plausibility band on both repos — but the measured spread across a
5.2x LOC difference is only 1.17x while the mapping predicts 1.63x. **Direction right, slope
overstated** on these two repos (n=2 repos; not a slope re-fit, just the observation).

## 5. Noise floor (irreducible run-to-run stochastic variation)

Within-group sd of ln(actual) across identical repeated runs:

| Group | n | tokens | cost | hours |
|---|---|---|---|---|
| globtoregexp x5 | 5 | 0.245 | 0.141 | 0.134 |
| express x3 | 3 | 0.215 | 0.023 | 0.149 |
| changesurface x3 (bonus — also >=3 identical reps) | 3 | 0.060 | 0.033 | 0.019 |
| **Pooled (task-specified two groups)** | | **0.235** | **0.116** | **0.140** |
| Pooled (all three groups) | | 0.206 | 0.102 | 0.121 |

For a perfect predictor of each task's true mean, expected median |log error| ≈ 0.6745σ:
**~0.16 (tokens), ~0.08 (cost), ~0.09 (hours)** using the two-group pooled σ. Any candidate showing
holdout median |log error| at or below these values has hit the floor; anything **below** it is
sampling luck or leakage, not skill. Note the floor itself is uncertain: changesurface's much tighter
spread shows the noise level is task-dependent, and 6 df (tokens) is a thin basis.

---

## 6. Headline comparison table — eligible 12, all holdouts

Candidates: **C1** production frozen forecast; **C2** global multiplicative factor per metric
(cost factored directly, literal task spec); **C2d** same but cost derived from corrected tokens;
**C3** hour-based (human effort -> agent-hours ratio -> tokens/hour -> derived cost); **C4**
request/loop-based (median requests per taskType -> repo-mapped context/loop x fitted k_ctx ->
tokens; hours = requests x median time/request; derived cost); **C5** hybrid geomean(C4, C3) with
disagreement-widened intervals.

### Tokens

| Cand | Scheme | med \|lnErr\| | max \|lnErr\| | med signed % | med \|%\| | Coverage |
|---|---|---|---|---|---|---|
| C1 | LORO | 1.641 | 2.184 | +416% | 416% | 0/12 |
| C1 | LOGO | 1.641 | 2.184 | +416% | 416% | 0/12 |
| C1 | LOREPO | 1.641 | 2.184 | +416% | 416% | 0/12 |
| C2 | LORO | 0.189 | 0.548 | 0.0% | 17% | 10/12 |
| C2 | LOGO | 0.193 | 0.548 | +9% | 19% | 10/12 |
| C2 | LOREPO | 0.196 | 0.579 | −13% | 18% | 9/12 |
| C3 | LORO | 0.349 | 0.824 | −16% | 37% | 9/12 |
| C3 | LOGO | 0.481 | 0.958 | +4% | 46% | 6/12 |
| C3 | LOREPO | 0.525 | 0.914 | −35% | 41% | 3/12 |
| **C4** | LORO | **0.181** | 0.526 | −7% | 18% | 10/12 |
| **C4** | LOGO | **0.168** | 0.604 | −4% | 18% | 11/12 |
| **C4** | LOREPO | **0.154** | **0.396** | −1% | 15% | 11/12 |
| C5 | LORO | 0.209 | 0.675 | −8% | 21% | 11/12 |
| C5 | LOGO | 0.264 | 0.781 | +6% | 26% | 8/12 |
| C5 | LOREPO | 0.266 | 0.655 | −15% | 23% | 11/12 |

(C2d tokens ≡ C2 tokens.) C4's LOREPO 0.154 sits **at** the ~0.16 noise floor — that is the ceiling
of achievable accuracy, and per Section 5 it must be read as "as good as possible", not "better than
the noise".

### Cost (USD)

| Cand | Scheme | med \|lnErr\| | max \|lnErr\| | med signed % | med \|%\| | Coverage |
|---|---|---|---|---|---|---|
| C1 | LORO/LOGO/LOREPO | 2.488 | 2.774 | +1103% | 1103% | 0/12 |
| C2 | LORO | 0.238 | 0.361 | +0.1% | 24% | 10/12 |
| C2 | LOGO | 0.278 | 0.566 | +3% | 29% | 7/12 |
| C2 | LOREPO | 0.204 | 0.361 | +3% | 22% | 3/12 |
| C2d | LORO | 0.243 | 0.439 | −19% | 24% | 10/12 |
| C2d | LOGO | 0.426 | 0.606 | −25% | 35% | 6/12 |
| C2d | LOREPO | 0.287 | 0.538 | +9% | 25% | 4/12 |
| C3 | LORO | 0.214 | 0.814 | −19% | 19% | 7/12 |
| C3 | LOGO | 0.481 | 1.025 | +9% | 56% | 4/12 |
| C3 | LOREPO | 0.166 | 0.427 | +13% | 17% | 3/12 |
| C4 | LORO | 0.327 | 0.525 | −28% | 28% | 9/12 |
| C4 | LOGO | 0.474 | 0.671 | −29% | 40% | 8/12 |
| C4 | LOREPO | 0.305 | 0.713 | +16% | 26% | 4/12 |
| C5 | LORO | 0.253 | 0.669 | −22% | 22% | 9/12 |
| C5 | LOGO | 0.497 | 0.848 | −14% | 49% | 6/12 |
| C5 | LOREPO | **0.130** | 0.454 | +1% | 14% | **9/12** |

Cost is the messiest metric: composition (cache-write share, $/token) varies ~2x across task groups
(Section 3), so deriving cost from tokens pays a real penalty in-corpus, while fitting it directly
(C2) transfers badly across repos (LOREPO coverage 3/12, and 0/9 on the express->cba direction below).

### Active agent-hours

| Cand | Scheme | med \|lnErr\| | max \|lnErr\| | med signed % | med \|%\| | Coverage |
|---|---|---|---|---|---|---|
| C1 | LORO/LOGO/LOREPO | 4.982 | 5.363 | +14569% | 14569% | 0/12 |
| C2=C3 | LORO | 0.470 | 0.815 | +2% | 45% | 10/12 |
| C2=C3 | LOGO | 0.703 | 0.950 | +34% | 56% | 4/12 |
| C2=C3 | LOREPO | 0.451 | 0.815 | +20% | 40% | 5/12 |
| C4 | LORO | 0.433 | 0.595 | +2% | 41% | **12/12** |
| C4 | LOGO | 0.593 | 0.820 | +5% | 53% | 7/12 |
| C4 | LOREPO | 0.523 | 0.815 | −5% | 44% | 4/12 |
| C5 | LORO | 0.431 | 0.704 | +2% | 41% | **12/12** |
| C5 | LOGO | 0.656 | 0.885 | +17% | 56% | 4/12 |
| C5 | LOREPO | 0.461 | 0.815 | +4% | 40% | 5/12 |

C2 and C3 produce **identical** hour predictions because the production forecast's expected hours are
exactly 2x human effort in this corpus, so a global factor on the forecast and a fitted ratio on
effort are the same model. No candidate gets hours below ~0.43 median log error (±40–55%) against a
noise floor of ~0.09: **most hour error is real between-task structure nobody's inputs explain**
(measured time/request spans ~6.4 s on changesurface to ~9–18 s on globtoregexp, ~11 s on express,
~14 s on ignorerules — a 2–3x spread at identical or near-identical taskComplexity labels).

### LOREPO direction detail (eligible)

| Cand | Direction | tokens med/max | cost med/max | hours med/max | Coverage t/c/h |
|---|---|---|---|---|---|
| C2 | fit express(3) -> score cba(9) | 0.232 / 0.579 | 0.248 / 0.361 | 0.451 / 0.815 | 6/9, **0/9**, 2/9 |
| C2 | fit cba(9) -> score express(3) | 0.160 / 0.252 | 0.049 / 0.059 | 0.451 / 0.518 | 3/3, 3/3, 3/3 |
| C3 | fit express -> cba | 0.483 / 0.914 | 0.195 / 0.427 | 0.451 / 0.815 | 2/9, 0/9, 2/9 |
| C3 | fit cba -> express | 0.581 / 0.686 | 0.142 / 0.151 | 0.451 / 0.518 | 1/3, 3/3, 3/3 |
| C4 | fit express -> cba | **0.144 / 0.396** | 0.336 / 0.713 | 0.559 / 0.815 | 8/9, 1/9, 1/9 |
| C4 | fit cba -> express | 0.157 / 0.256 | 0.288 / 0.322 | 0.490 / 0.557 | 3/3, 3/3, 3/3 |
| C5 | fit express -> cba | 0.224 / 0.655 | 0.164 / 0.454 | 0.451 / 0.815 | 8/9, **6/9**, 2/9 |
| C5 | fit cba -> express | 0.366 / 0.471 | 0.073 / 0.107 | 0.470 / 0.537 | 3/3, 3/3, 3/3 |

The hard direction is fitting on express's 3 runs and scoring cba's 9. C4 is the only candidate whose
token accuracy barely degrades there (0.144 median), because its repo-context input moves with the
repository instead of being learned from it. C5's disagreement-widening is the only thing that keeps
any cost coverage alive in that direction (6/9 vs 0–1/9 for everyone else).

---

## 7. Fitted parameters (full eligible set — descriptive, not evidence)

- **C2 factors**: tokens x0.194 (÷5.16), cost x0.083 (÷12.0), hours x0.00686 (**÷146**).
- **C3**: agentHours = humanHours x 0.0137; tokens/hour = 1.75e7.
- **C4**: requests[backend_feature] = 11.0, requests[test_expansion] = 11.0 (taskType carries no
  signal at this n); k_ctx = 0.861 (actual tokens/request vs mapped context — the mapping is only 14%
  hot); hours/request = 11.1 s.
- Derived cost rate: $0.689/M tokens (composition-priced).
- **C5 interval rule**: half-width(log) = 1.6449·σ_hybrid + |ln(pathA/pathB)|/2 per run.

The hours factor deserves its own sentence: ÷146 is not a bias, it is a category error in the
production model — it prices agent wall-clock at human-scale hours. Any UI showing "agent hours"
from the uncorrected model is wrong by two orders of magnitude.

## 8. Coverage honesty at n=12

Twelve scoring points cannot certify an interval. Observed 10/12 coverage has a Wilson 95% CI of
roughly 55%–95%; even 12/12 only bounds true coverage above ~74%. So the coverage column separates
catastrophic (C1's 0/12 — intervals that never contain reality) from plausible (9–12/12), and
**nothing finer**. The proposed ±1.64σ bands also use σ estimated from ≤11 residuals (3 in the
express-fit LOREPO direction), so their nominal 90% is itself approximate.

## 9. Failure behavior

All 14 runs reached `exitStatus: completed` with acceptance passing (five globtoregexp runs record
`completedScopeFraction: 0.8` — partial scope, delivered anyway). **P(failure) cannot be fit from
this corpus**: zero failures in 14 trials bounds it only weakly (rule-of-three upper 95% bound ≈
3/14 ≈ 21%), and no candidate here models it. A calibration that multiplies cost down by 12 says
nothing about the run that never converges.

## 10. Secondary: all 14 runs (ineligible included, flagged)

Same rank order, slightly different numbers; nothing reverses. Sample: C4 LORO tokens 0.219 (cov
12/14), LOREPO tokens 0.161 (13/14); C2 LORO tokens 0.256, cost 0.231, hours 0.278; C1 tokens 1.695 /
cost 2.509 / hours 5.125, coverage 0/14 on all metrics. Full tables print from the script.

---

## 11. Ranked verdict

1. **C4 request/loop-based — best overall, and the only architecture that transfers.** Best token
   accuracy under every holdout (0.154–0.181 median |lnErr|, ~15–18%), sitting at the measured noise
   floor, with its cross-repo error the LOWEST of its three schemes — because context/loop comes from
   repository signals, not from the fit set. Weaknesses: derived cost runs ~25–30% low (composition
   varies by task group), and its request predictor is currently just "median ≈ 11" (taskType and
   effort carry no signal at n=12 — that is an honest statement of ignorance, not a feature).
2. **C2 global multiplicative — the right immediate stopgap, wrong resting place.** Within 0.01–0.04
   of C4 on tokens, best direct-cost accuracy in-distribution, one line of code: tokens ÷5.16, cost
   ÷12.0, hours ÷146. But it rescales the production model's structure, and the corpus's single
   scale-variation point (ignorerules) contradicts that structure; its cross-repo cost coverage is
   0/9 in the hard direction. Ship it now as a correction layer, expect it to break first on any
   task unlike these.
3. **C5 hybrid — best interval honesty, mediocre points.** Never the best point estimate, but its
   disagreement-widening is the only mechanism that kept cost coverage alive cross-repo (9/12
   LOREPO, 6/9 in the hard direction). The combination rule, not the geomean, is the part worth
   keeping — attach it to C4's paths.
4. **C3 hour-based — the weakest corrected candidate.** Human-effort anchoring is the least
   predictive input in the corpus (tokens 0.35–0.53 median |lnErr|), and its hour path is literally
   identical to C2's. The ignorerules point argues the effort axis itself is the problem.
5. **C1 production — must not ship uncorrected.** Median errors: tokens e^1.64 ≈ x5.2, cost e^2.49 ≈
   x12, hours e^4.98 ≈ x146 over. Interval coverage 0/12 on every metric under every scheme. The
   intervals are not wide bands around a biased point — the entire band is disjoint from reality.

**Recommendation:** adopt C4's architecture with C5's disagreement-widened intervals, keep C2's
global factors as the printed sanity check, and treat hours as ±50% at best until something measures
what actually drives time/request.

**Caveats that bound everything above:** n=12 eligible from 4 task groups, 2 repositories, 1 model
(claude-sonnet-5), 2 adjacent agent versions; all tasks simple/medium at 2–4h human-equivalent; actual
consumption spans only 2.8x (353k–977k tokens), so no candidate's scaling behavior is tested beyond
one contradictory 4h point; all runs succeeded; cost records are not reproducible from composition at
list prices (Section 3); the noise floor itself is task-dependent (Section 5). LOGO, not LORO, is the
honest estimate for "a new task in a known repo" (hours degrade to ~0.6–0.7 there); LOREPO is the
honest estimate for "a new repo".

## 12. Reproduction

```
cd packages/evals
pnpm exec tsx scripts/scratch-c/fit-candidates.ts
```

Deterministic; reads only the immutable corpus; no network, no cost.
