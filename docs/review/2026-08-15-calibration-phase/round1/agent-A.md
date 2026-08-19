# Agent A — Short-horizon forecasting models for individual tasks / short agent sessions

Round 1, calibration phase. Corpus: `packages/evals/results/calibration/corpus-v1.json` (14 runs, 12 confirmatory-eligible; the 2 ineligible ignorerules runs are used only for dispersion/structure, never as confirmatory evidence). Raw per-request rows: `packages/evals/results/benchmark/**/*.json`. Analysis script: `packages/evals/scripts/scratch-a/analyze_corpus.py` (rerunnable; all numbers below reproduce from it). No paid runs were made; no benchmark files were modified.

---

## 0. Data-quality finding that gates everything else

**The corpus `outputTokens` field is NOT total output tokens.** It is the sum of streamed per-response snapshots (5–8 tokens each, "as of each event"); the runtime's rollup is the real figure. Raw records say so explicitly (`outputFinalizedFromRollup: true`, notes field). Example: changesurface r1 corpus `outputTokens: 56`, raw `totals.outputTokens: 4685`.

- True output tokens per run = `implementationTotalTokens − uncached − cacheCreation − cacheRead`, or read `execution.directUsage.totals.outputTokens` from the raw record. Both agree.
- `implementationTotalTokens` and `implementationCostUsd` are correct (verified by cost-identity fit below).
- **Recommendation for corpus-v2** (v1 stays immutable): carry `outputTokensFinal` alongside the snapshot sum.

All output-token numbers below use the rollup values.

---

## 1. Per-run derived table (implementation only)

| run | N_req | tokens | outTok (rollup) | cost $ | activeHrs | wall s/req | tok/req | $/Mtok |
|---|---|---|---|---|---|---|---|---|
| changesurface r1 | 11 | 635,107 | 4,685 | 0.372 | 0.0194 | 6.4 | 57,737 | 0.59 |
| changesurface r2 | 10 | 569,775 | 4,593 | 0.352 | 0.0187 | 6.7 | 56,978 | 0.62 |
| changesurface r3 | 11 | 629,184 | 4,773 | 0.373 | 0.0188 | 6.2 | 57,199 | 0.59 |
| globtoregexp r4 | 12 | 690,906 | 15,238 | 0.656 | 0.0485 | 14.6 | 57,576 | 0.95 |
| globtoregexp r5 | 18 | 977,164 | 16,118 | 0.653 | 0.0556 | 11.1 | 54,287 | 0.67 |
| globtoregexp r6 | 9 | 502,466 | 14,214 | 0.480 | 0.0443 | 17.7 | 55,830 | 0.96 |
| globtoregexp r7 | 15 | 775,270 | 11,256 | 0.513 | 0.0386 | 9.3 | 51,685 | 0.66 |
| globtoregexp r8 | 13 | 804,769 | 13,529 | 0.585 | 0.0443 | 12.3 | 61,905 | 0.73 |
| ignorerules r1 | 11 | 734,624 | 15,280 | 0.698 | 0.0430 | 14.1 | 66,784 | 0.95 |
| ignorerules r2 † | 8 | 510,899 | 11,494 | 0.462 | 0.0346 | 15.6 | 63,862 | 0.90 |
| ignorerules r3 † | 8 | 509,634 | 13,824 | 0.503 | 0.0387 | 17.4 | 63,704 | 0.99 |
| express r1 | 8 | 391,917 | 7,263 | 0.420 | 0.0246 | 11.1 | 48,990 | 1.07 |
| express r2 | 7 | 352,985 | 6,727 | 0.406 | 0.0230 | 11.8 | 50,426 | 1.15 |
| express r3 | 10 | 533,380 | 9,470 | 0.402 | 0.0306 | 11.0 | 53,338 | 0.75 |

† not confirmatory-eligible (auth-5 governance note); used for dispersion only.

Headline scales: a "2–4 human-hour" task costs the agent **$0.35–0.70 and 1.1–3.3 active minutes**, at 7–18 API requests. Turns ≈ requests (difference 0–2 in every run); turns is not an independent quantity worth modeling separately.

---

## 2. What the structure of a run actually is

### 2.1 Context trajectory is linear and reconstructs input tokens exactly

Per-request implementer input context (uncached + cacheCreation + cacheRead) fits `C_i = C0 + s·i` with reconstruction ratio 1.000 in all 14 runs:

- **C0 (first-request context): 39.2k–40.1k in BOTH repos** (cba-ai-layer1 112k LOC monorepo AND express 21k LOC). The session opener is harness/system/task-prompt dominated; repo size shows up in what gets read later, not in C0. Fitted intercepts 36k–51k (median 44.7k).
- **Growth slope s: 1,651–4,333 tokens/request, median 2,332.** Higher for the medium feature (ignorerules 2.9–4.3k) than simple tasks — the one place task weight visibly shows up in context structure.
- Median context per request 47k–72k across runs; the previously validated repo mapping (R_ctx 1.245, Experiment 4, closed) scales this median across repos and is consistent with what I see; I did not re-derive it.

So input tokens are **deterministic given N**: `input = N·C0 + s·N(N−1)/2`. Nearly all token randomness is request-count randomness (pooled within-task logSD: N_req 0.202, tokens 0.207 — statistically the same number).

### 2.2 Output tokens

True output per request: 426–1,728 tokens, strongly task-type structured: changesurface feature runs ~430–460/req; everything else 750–1,728/req (median ≈ 1,000). Output is 0.7–2.8% of total tokens but **~32% of cost** (see 2.4).

### 2.3 Runtime is a per-request latency law, not an "hours" quantity

`apiSeconds/request = 1.87 + 0.00860 · outputTokens/request` — correlation 0.979, residual SD 0.73 s. That is a ~1.9 s fixed cost plus generation at ~116 output tok/s. Non-API overhead (tool execution, harness) is 6–21% of elapsed (mean 11%). Wall sec/request: 6.2–17.7 (geomean 11.2, GSD 1.40) — the GSD is almost entirely explained by output length, per the regression.

`activeAgentHours == elapsedHours` in every corpus run (single uninterrupted session; no human-in-the-loop wait exists in this data).

### 2.4 Cost function recovered from the data itself

Least squares of cost on (uncached, cacheCreation, cacheRead, output) across 14 runs recovers an implied price vector of **(2.994, 3.766, 0.301, 14.997) $/Mtok** with max residual $0.00055 — i.e., recorded costs are exactly linear in the four token classes, and the rates match a Sonnet-class price card. Cost shares across the corpus: cacheCreation 33%, cacheRead 34%, output 32%, uncached 0.2%. **Total tokens is a bad cost proxy**: cacheRead is 81–95% of tokens but only a third of cost; realized $/Mtok varies 0.59–1.15 across runs. Any cost forecast must go through composition, not a single $/Mtok.

Composition split observed: cacheCreation fraction of input tokens φ = 0.036–0.16 (median ≈ 0.07); cacheRead = 1−φ; uncached ≈ 0.

### 2.5 Tool activity

Tool calls/request ≈ 0.92–0.97 (essentially one tool per request; the non-tool requests are the opening plan and closing summary). Mix by task type:

- backend_feature (6 runs): Bash 44%, Edit/Write 33%, Read/Grep 22%. Edit count is strikingly stable: **3 edits in all 6 feature runs**.
- test_expansion (8 runs): Bash 45%, Edit/Write 15%, Read/Grep 40%. More exploration, more test-execution cycles (Bash 2–8), and Write appears (new test files).

Bash count is the widest-varying component (2–8) and moves 1:1 with N_req — test/debug iteration is where run-to-run stochasticity lives. toolDenials = 0 and refusals = 0 in every corpus run; retries are unobserved in this corpus.

---

## 3. Stochastic variation (repeated-task groups; nothing dropped or trimmed)

| task | n | metric | max/min | GSD | logSD |
|---|---|---|---|---|---|
| changesurface | 3 | tokens | 1.11 | 1.05 | 0.049 |
| globtoregexp (5 identical reps) | 5 | tokens | 1.94 | 1.245 | 0.219 |
| ignorerules | 3 | tokens | 1.44 | 1.187 | 0.172 |
| express | 3 | tokens | 1.51 | 1.192 | 0.175 |

- **Pooled within-task logSD: tokens 0.207 (GSD 1.23), requests 0.202, cost 0.133, hours 0.119.** Cost and hours vary less than tokens because extra requests are cheap-cache-read-heavy and latency partially averages out.
- Between-task spread of median N_req (8, 8, 11, 13): logSD 0.209.
- The Experiment 4 "~51% variation on an identical frozen task" (352,985 vs 533,380) is express r2 vs r3 — an ordinary ±1.5σ draw under GSD 1.19, not an anomaly.
- Dispersion is heterogeneous: changesurface is almost deterministic (GSD 1.05, identical tool sequence every rep) while globtoregexp doubles its request count between reps. A single global σ is a compromise; per-task-type σ is the eventual goal.

**Scope is not iid noise.** globtoregexp finished at completedScopeFraction 0.8 in **all 5 reps** (while passing acceptance): a deterministic task-property shortfall — the spec asks for something the agent consistently doesn't do. Forecast scope as a per-task risk, not a per-run coin flip.

---

## 4. What predicts N_req? (honest answer: nothing in this corpus is validated)

Task-level medians: heh=2 tasks → 8, 11, 13 requests; the **heh=4 task → 8 requests (the fewest)**. Acceptance criteria 5 vs 6, commands 3 vs 4, backlog 1 vs 2 — all uncorrelated with N_req in the observed direction-consistent sense. With 4 task groups there is no degrees-of-freedom to fit any regression, and the one deliberate contrast we have (heh 2→4) moved N_req the *wrong* way for an hour-anchored model.

**The corpus actively contradicts humanEquivalentEffortHours as a driver of agent work.** This is consistent with (and must not be blended back into) the closed Experiment 4 finding that the hour-based forecast was 131–174x high on agent-hours. In this corpus the frozen forecasts were: tokens 3.3–12.8x high, cost 8.5–24.2x high, hours 72–231x high.

Until a predictor validates, N_req must be forecast as a class prior: all-corpus geomean 10.4, range 7–18, total logSD 0.254.

---

## 5. Candidate models

### Model A — Request-chain structural model (primary candidate)

Everything is generated from N (request count), which carries the randomness; tokens, cost, and runtime are near-deterministic transforms of N.

```
# Parameters (corpus-v1 estimates; per model-id claude-sonnet-5, agent 2.1.226/232)
N     ~ LogNormal(mu = ln N_med(class), sigma_N = 0.30)   # see distribution section
s     ~ LogNormal(ln 2332, 0.25)        # context growth tok/request (1.65k–4.3k observed)
C0    = 40_000 + task_prompt_tokens      # first-request context; repo-invariant in corpus
omega = out_tok_per_req(class)           # 430–1,730; median 1,000
phi   = 0.07                             # cacheCreation fraction of input (0.036–0.16)

input   = N*C0 + s*N*(N-1)/2
output  = omega*N
tokens  = input + output
cost    = 3.766*phi*input/1e6 + 0.301*(1-phi)*input/1e6 + 14.997*output/1e6   # $, implied prices
apiSec  = N * (1.87 + 0.00860*omega)
hours   = apiSec/3600 / (1 - 0.11)       # 11% non-API overhead
```

In-sample back-test using only corpus-median C0/s/omega and each run's actual N: predicted/actual tokens = **0.84–1.21 across all 14 runs** (a global-median fit; per-repo/per-task parameters tighten the tails). The model's residual risk is therefore concentrated where it belongs: in the N distribution.

Repo dependence enters through the validated context mapping (R_ctx 1.245) applied to median context / growth inputs — not through C0, which the corpus shows is harness-dominated.

### Model B — Direct lognormal per task class (fallback, 2 parameters)

```
tokens ~ LogNormal(ln median_class_tokens, 0.30)
cost   = tokens * classCostPerMtok      # only if composition unavailable; 2x error risk
hours  = N_implied * latency law, or LogNormal(ln class_hours, 0.25)
```

Simplest defensible model; use when a task can be matched to a measured class. Weakness: single $/Mtok varies 0.59–1.15 in-corpus, so Model B's cost is much weaker than its tokens.

### Model C — Tool-cycle decomposition (structural extension; NOT yet fittable)

`N ≈ 1(plan) + E(explore) + M(mutate) + V(verify) + 1(close)`, with M nearly deterministic per task (3 edits in every feature run; 1–3 in test tasks), E and V stochastic (E 2–6, V 2–8), and V the main variance carrier (test/debug cycles). Candidate predictors to test on future corpus rows: M ~ change-surface file count; V ~ acceptanceCommandCount + geometric retry count; E ~ repo unfamiliarity/size. Needs ≥10 task groups with varied AC/complexity to fit. Kept as a hypothesis register, not a model.

### Rejected: any model anchored on humanEquivalentEffortHours (see §4).

---

## 6. Distribution proposal (P50 / expected / pessimistic / P(success))

Monte-Carlo Model A (or closed-form via lognormal algebra since tokens ≈ monotone in N):

- **sigma_N = 0.30** = sqrt(within-task 0.202² + between-task-in-class 0.209²), covering both run stochasticity and our ignorance of where a new task sits inside its class. Report **P50** (median of simulated tokens/cost/hours), **expected** (mean; ≈ P50·exp(σ²/2) under lognormal), **pessimistic = P90** (≈ 1.47x P50 at σ=0.30; P95 ≈ 1.64x).
- Coverage check on corpus: per task group, LogNormal(group geomean, σ=0.30) puts **every one of the 14 observed runs inside P5–P95**, including the messiest (globtoregexp r5: 18 requests, 977k tokens sits at ≈ P83 of its class). A messy successful run is inside the distribution, as required — pessimistic is a quantile, not a "bad case multiplier."
- **P(success):** 14/14 corpus runs completed and passed acceptance. Zero observed failures means we can only bound: rule-of-three 95% upper bound on hard-failure probability ≈ **3/14 ≈ 0.21** per run for tasks like these. Report as "no failure observed in n=14; P(hard failure) < 0.21 at 95% confidence" — never as "P(success) = 1.0."
- **P(full scope) is separate from P(acceptance-pass)** and is task-property-like: 9/14 runs full scope, and all 5 shortfalls are one task at exactly 0.8 in every rep. Propose reporting scope as {expected scope fraction, per-task shortfall flag}, not folded into success.

---

## 7. Honest limits

1. **n = 4 task groups, 2 repos, 1 model (claude-sonnet-5), 1 agent family (2.1.226/.232), all tasks 2–4 nominal human-hours, all succeeded.** Every parameter above is conditional on that slice.
2. No failures, no tool denials, no refusals, no retries, no human interruption, no context compaction observed. The latency law and linear context trajectory are untested beyond N=18; long sessions (N ≳ 40, context ≳ 150k) may compact and break the quadratic input term.
3. sigma_N = 0.30 is a within-class number. A new task type or complexity band adds unmeasured between-class variance; corpus medians span only 8–13 requests.
4. Latency parameters (1.87 s, 116 tok/s) are provider-infrastructure facts that will drift; re-estimate per model/agent version. Implied prices are corpus-derived, not asserted from a price card.
5. Two of 14 runs (ignorerules r2/r3) are confirmatory-forbidden; all confirmatory claims here stand on the 12 eligible runs (the two flagged runs only sharpen dispersion estimates and change no conclusion — ignorerules dispersion from r1 alone would be undefined).
6. Evaluator burden is real and separate: median evaluatorTokens/implTokens = 1.39, evaluatorCost/implCost = 1.16. A deployment forecast should carry a distinct verification line item; it must never be merged into implementation numbers.
7. Corpus `outputTokens` under-reports (see §0); this file's numbers use raw rollups.

## 8. Open questions for the loop

1. What actually drives N_req between tasks? Need corpus rows that vary AC count / change-surface size / complexity independently (Model C's predictors are untested hypotheses).
2. Is the globtoregexp 0.8-scope shortfall a spec artifact (one criterion the agent consistently skips)? If yes, scope risk is forecastable from spec lint, which would be a large practical win.
3. How do the trajectory law and latency law behave at N ≫ 18 (compaction, mid-session summarization)?
4. Should pessimistic be P90 or P95 for the product surface? At σ=0.30 they differ by ~12% — a product/UX decision, not a statistics one.
5. What does a failure trajectory look like in these variables (N runaway? Bash-loop signature?) — we have zero examples, and gathering any is gated by the benchmark cost-safety policy.
