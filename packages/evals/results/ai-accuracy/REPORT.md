# AI-cost forecast accuracy report

> ## ⚠ SYNTHETIC CORPUS — NOT EVIDENCE OF FORECAST ACCURACY
>
> EVERY INPUT BELOW IS SYNTHETIC. This corpus contains no recorded company telemetry: all 10 "actual" outcomes were hand-authored by a fixture author to exercise the metric code. The error figures below therefore measure the FRAMEWORK, not the forecast. No number here is evidence that ARCHITECT's AI-cost forecasts are accurate.

Fixtures version `1.1.0` · 10 completed projects (8 reference, 2 hold-out).

Outcome origins: `synthetic_authored` × 10.

Dataset categories: `synthetic_adversarial` × 3, `benchmark_fixture` × 5, `real_historical` × 0, `holdout_evaluation` × 2.

## How to read this report — five readings, never summed

Five different questions, answered with five different kinds of evidence. They are reported separately and are **never combined into a single score**: a perfect multiplication check does not offset an absent backtest, and small errors on authored fixtures are not evidence about anything.

| # | reading | question | why it is never summed with the others |
|---:|---|---|---|
| 1 | **Arithmetic correctness** | Do the five token categories and their rates sum exactly to the totals the product displays? | A multiplication that reconciles is a property of the calculator, not of the forecast. It can be perfect on a number that is wrong by three orders of magnitude. |
| 2 | **Structural validation coverage** | How many independent scale methods could actually RUN, and what did they say? Coverage of the checks — not a pass rate to be celebrated. | `unavailable` is a first-class outcome here. Folding a check that could not run into a pass rate would convert missing data into evidence. |
| 3 | **Synthetic performance** | On the authored corpus, how far is the forecast from the authored outcome — by median, by token weight, by fold, and by band? | Every actual here was chosen by a fixture author. These figures describe the AUTHORING and the metric code; they are not a measurement of the estimator and may never be averaged with anything that is. |
| 4 | **Historical backtest performance** | Against completed projects with RECORDED telemetry, how accurate were the forecasts? | This is the only reading that could ever support a claim about real-world accuracy, which is exactly why nothing else may be counted toward it. |
| 5 | **Unresolved predictive uncertainty** | What does the system still not know, and what would it take to know it? | These are open questions, not results. A count of unresolved items cannot offset a measurement, and a measurement cannot close an unresolved item. |

## Headline

- Total tokens: headline claim WITHHELD — No recorded outcome exists in this corpus. Every input is synthetic, so no sample size makes this an accuracy claim.
- Provider spend (USD): headline claim WITHHELD — No recorded outcome exists in this corpus. Every input is synthetic, so no sample size makes this an accuracy claim.
- Agent operating hours: headline claim WITHHELD — No recorded outcome exists in this corpus. Every input is synthetic, so no sample size makes this an accuracy claim.

## Dataset separation — what each record may be used for

| category | count | may be evidence? | purpose |
|---|---:|---|---|
| `synthetic_adversarial` | 3 | **no** | Authored to drive the metric code into a specific regime. Measures the authoring, never the forecast. |
| `benchmark_fixture` | 5 | **no** | Authored as a well-behaved reference case. Pins arithmetic and report shape; cannot confirm the benchmark it was authored around. |
| `real_historical` | 0 | yes — but **none exist** | A completed project with recorded telemetry. The only category that may be counted as evidence about real-world accuracy. |
| `holdout_evaluation` | 2 | **no** | Reserved for scoring unfamiliar shapes. Never in the reference corpus, never evidence for any forecast. |

- Four dataset categories are declared and enforced by the suite, not by convention: `synthetic_adversarial` x 3, `benchmark_fixture` x 5, `real_historical` x 0, `holdout_evaluation` x 2.
- REAL HISTORICAL RECORDS: ZERO. This repository contains no company telemetry, so no fixture may be counted as evidence about real-world forecast accuracy. The suite asserts this count is zero rather than leaving it to a reader to check.
- Categories do NOT replace `actual.origin`. Origin says where a number came from and is the only field the metric code branches on; category says what the number may be used for. A `real_historical` label on an authored outcome is a labelling mistake, and `isMarketAccuracyEvidence` requires both axes to agree before anything counts as evidence.
- Hold-out records are excluded from the reference corpus on BOTH axes: `category = holdout_evaluation` and `holdout = true` are asserted equivalent, so setting one and forgetting the other fails the suite instead of silently leaking a hold-out outcome into company-history evidence.

### Dataset contract coverage

What the standard asks a completed-project record to carry, and how much of it the corpus actually carries. An absent field is absent — it is never defaulted to a benchmark, because a defaulted benchmark reads as a measurement two files later.

| contract field | records carrying it | what stays unmeasurable without it |
|---|---|---|
| `preExecutionContext` | 3 of 10 | What was known BEFORE execution. Without it there is no way to tell a forecast from hindsight, because nothing separates an input that existed at forecast time from one that did not. |
| `aiEnvironment` | 3 of 10 | The company's approved tools, models, providers, policies and concurrency limits, by reference. No editable surface exists for this in the product today (`aiCostProfile` appears in zero client files). |
| `backlog` | 3 of 10 | Item count and complexity mix. Item count is the ONE scale axis a mis-scaled effort estimate cannot move, and it is the input `tokens_per_work_item` is keyed on. |
| `repositorySignals` | 3 of 10 | The codebase the agents read. Per-loop cached context is the largest single term in the forecast and is a CONSTANT; no signal in this system varies it. Every value carried here is authored, never scanned. |
| `actual.tokensByType` | 3 of 10 | Tokens split the way an invoice splits them. Needed to check the estimator's category PARTITION against reality rather than against itself. |
| `actual.tokensByModel` | 1 of 10 | Tokens by model. Layer 1 hard-codes `modelMix: [{ modelId, share: 1 }]`, so any record with more than one model is UN-FORECASTABLE as delivered — the estimate prices all tokens at one rate. |
| `actual.internalComputeUsd` | 4 of 10 | Self-hosted or committed-capacity compute. Layer 2 forecasts it from `agentHours x rate`; without the actual, that term is never checked. |
| `actual.durationWeeksActual` | 5 of 10 | Elapsed duration as delivered. Duration is one of the standard's independent top-down scale methods and is not currently used as one. |
| `actual.toolUsage` | 3 of 10 | Tool and test-output ingestion. It is a disjoint billed category worth ~18% of the forecast, and nothing measures it. |
| `actual.reviewHours` | 5 of 10 | Human review hours. The standard requires human review cost in Layer 2's output; the corpus can only check it where the actual exists. |
| `actual.reworkHours` | 5 of 10 | Human rework hours after AI output was accepted. Distinct from review: it is the cost of output that looked right. |
| `actual.scopeChanges` | 2 of 10 | Scope that moved after the forecast. A forecast may not be judged against a project whose scope changed without the change being visible — this field makes it visible; it does not excuse the error. |
| `actual.dataProvenance` | 5 of 10 | Machine-gateable provenance (method, capture, completeness, caveats) alongside the provenance SENTENCE, which every record carries and the report always prints. |

## Reading 1 — arithmetic correctness

*Do the five token categories and their rates sum exactly to the totals the product displays?*

- QUESTION A (multiplication): 10 of 10 forecasts have token categories and prices that sum exactly to the reported totals. This says nothing about whether the token volume itself is right.
- Reconciled: 10 of 10.

## Reading 2 — structural validation coverage

*How many independent scale methods could actually RUN, and what did they say? Coverage of the checks — not a pass rate to be celebrated.*

- Across 10 fixtures and 16 declared scale methods each, 130 method-runs produced a verdict and 30 were UNAVAILABLE for want of data.
- Checked against same-company recorded history: 5. Benchmark-only (a benchmark checking a benchmark): 5. Failed a scale check: 0.
- Reconciled but scale unvalidated: 5. Passed every runnable scale check while materially mis-forecast: 3.
- Coverage of a check is not accuracy of a forecast. A method that reports `unavailable` is printed as unavailable, not omitted, and never counted toward a pass rate.
- Detectability was MEASURED, not asserted: 2 known defect(s) were injected into `nw-payments-ledger` and Layer 3 re-run in TWO evidence worlds each. With measured company history 2 of 2 were caught; with none, 1 of 2. See "Which defects Layer 3 can actually catch".

- Arithmetic reconciliation and scale credibility are DIFFERENT metrics. 10 of 10 forecasts reconcile arithmetically; 5 of those have no scale check backed by a recorded outcome. A reconciling price is not a validated scale, and no fixture is counted as an accuracy success for reconciling.
- 5 of 10 fixtures had their burn checked against same-company recorded history; 5 were checked only by benchmarks validating benchmarks; 0 failed a scale check.
- 3 of 10 fixtures passed EVERY scale check that could run while the forecast was still wrong by more than 50%. This is the finding the framework exists to make visible: the ratio-based methods are invariant under an error in the operating-hours driver, so "all checks passed" does not mean "the forecast was right".

| scale method | passed | failed | unavailable | moves under a 10× effort error? |
|---|---:|---:|---:|---|
| `agent_hours_proportionate` | 10 | 0 | 0 | **no** |
| `backlog_operating_hours` | 10 | 0 | 0 | yes |
| `bottom_up_vs_top_down` | 10 | 0 | 0 | **no** |
| `burn_per_agent_hour` | 10 | 0 | 0 | **no** |
| `cache_mix` | 10 | 0 | 0 | yes |
| `company_history_burn` | 5 | 0 | 5 | **no** |
| `company_history_per_item` | 5 | 0 | 5 | yes |
| `comparable_completed_projects` | 0 | 0 | 10 | yes |
| `context_window_fit` | 10 | 0 | 0 | yes |
| `cost_per_agent_hour` | 10 | 0 | 0 | **no** |
| `provider_rate_sanity` | 10 | 0 | 0 | yes |
| `repository_scale` | 0 | 0 | 10 | yes |
| `retry_modeled` | 10 | 0 | 0 | yes |
| `schedule_capacity` | 10 | 0 | 0 | yes |
| `token_partition` | 10 | 0 | 0 | yes |
| `tokens_per_work_item` | 10 | 0 | 0 | yes |

### Which defects Layer 3 can actually catch

Measured by injecting a known effort defect into `nw-payments-ledger` and re-running Layer 3. A ledger of checks that all report `passed` means nothing unless something could have reported otherwise.

**One row per (defect, evidence world).** Every column of a row is read from that row's single estimate — the ledger, the status, the codes and the revisions all describe the same run. Comparing two rows tells you what measured company history buys; reading across a row tells you what Layer 3 did.

- Measured on `nw-payments-ledger` by injecting a known effort defect and re-running Layer 3, rather than asserting what the validator can do. Each defect is run TWICE — once with leave-one-out company evidence attached, once with none — and every column of a row comes from that row's SINGLE estimate. An earlier version of this probe read the ledger from one run and the status from the other, and reported a Layer 3 defect that does not exist; the split below is what makes that mistake unstateable.
- WITH measured company history, 2 of 2 injected defects were caught. With NO company history, 1 of 2 were.
- In every run, a failing scale method also changed the published verdict: a non-empty `caughtBy` always coincides with a status other than `passed` AND a raised failure code. The detailed ledger and the headline agree — Layer 3 does not report a scale failure it then publishes over.
- DETECTION IS ASYMMETRIC, and the asymmetry is about DATA, not about logic. AI effort UNDER-estimated 10x — nothing catches this without measured company evidence. A backlog-keyed bound on operating hours per item has an upper edge a runaway forecast crosses, but a per-item floor sits between a collapsed forecast and the lower edge, so only a method keyed on MEASURED tokens-per-item can see that direction.
- THIS IS THE ARGUMENT FOR RECORDING `aiItems` AND `aiEffortHours` ON COMPLETED OUTCOMES. AI effort UNDER-estimated 10x is invisible to every method a workspace can run today, and becomes a caught, publication-blocking failure the moment 3 recorded outcomes carry a measured tokens-per-item. The gap is a MISSING INPUT FIELD, not a missing algorithm: Layer 3 already has the check and reports it `unavailable` for want of data.
- No injected defect was silently repaired: `revisions` stayed 0 in every run. A forecast out of scale against its own backlog is an INPUT problem, and capping the hours to the nearest bound would publish a number chosen to quiet a validator rather than one anybody believes.
- Every method's `independentOfEffortEstimate` declaration matched its measured behaviour under both injections in both worlds: nothing declaring invariance moved, and the ledger's central promise holds.

| injected defect | evidence world | bare forecast error | Layer 3 status | blocked publication? | revisions | codes | caught by | still passed |
|---|---|---:|---|---|---:|---|---|---:|
| AI effort OVER-estimated 10x | with company history | 1088% | **unresolved** | yes | 0 | `INDEPENDENT_SCALE_MISMATCH` x2 | `backlog_operating_hours`, `company_history_per_item`, `schedule_capacity` | 11 |
| AI effort OVER-estimated 10x | **no company history** | 1088% | **unresolved** | yes | 0 | `INDEPENDENT_SCALE_MISMATCH` | `backlog_operating_hours`, `schedule_capacity` | 10 |
| AI effort UNDER-estimated 10x | with company history | 88% | **unresolved** | yes | 0 | `INDEPENDENT_SCALE_MISMATCH` | `company_history_per_item` | 13 |
| AI effort UNDER-estimated 10x | **no company history** | 88% | passed | **no** | 0 | none | **nothing** | 12 |

- AI effort OVER-estimated 10x: bare forecast wrong by 1088%. WITH measured company history: CAUGHT — `backlog_operating_hours`, `company_history_per_item`, `schedule_capacity` failed, status `unresolved`, codes `INDEPENDENT_SCALE_MISMATCH` x2, revisions 0; 11 other method(s) still reported `passed`, so "all checks passed" would still have been the wrong summary. with NO company history (every workspace today): CAUGHT — `backlog_operating_hours`, `schedule_capacity` failed, status `unresolved`, codes `INDEPENDENT_SCALE_MISMATCH`, revisions 0; 10 other method(s) still reported `passed`, so "all checks passed" would still have been the wrong summary.
- AI effort UNDER-estimated 10x: bare forecast wrong by 88%. WITH measured company history: CAUGHT — `company_history_per_item` failed, status `unresolved`, codes `INDEPENDENT_SCALE_MISMATCH`, revisions 0; 13 other method(s) still reported `passed`, so "all checks passed" would still have been the wrong summary. with NO company history (every workspace today): NOT CAUGHT — all 12 runnable method(s) still reported `passed`, status `passed`, no failure code. The whole of the detection (`company_history_per_item`) rests on MEASURED company evidence and disappears without it.

### Forecasts that passed every runnable scale check and were still materially wrong

- `hl-payments-gateway` — cost error -56.5%, agent-hours error -51.2%, scale standing `benchmark_only`, 12 check(s) passed / 4 unavailable / 0 failed.
- `cb-ml-experimentation` — cost error -69.4%, agent-hours error -65.5%, scale standing `benchmark_only`, 12 check(s) passed / 4 unavailable / 0 failed.
- `hl-embedded-firmware` — cost error +118.6%, agent-hours error +112.1%, scale standing `checked_against_recorded_history`, 14 check(s) passed / 2 unavailable / 0 failed.

## Reading 3 — synthetic performance

*On the authored corpus, how far is the forecast from the authored outcome — by median, by token weight, by fold, and by band?*

> Every actual here was chosen by a fixture author. These figures describe the AUTHORING and the metric code; they are not a measurement of the estimator and may never be averaged with anything that is.

- All 10 outcomes are synthetic. Every figure in this reading measures the framework, and every headline claim derived from it is suppressed at every sample size.
- Total tokens (N=10): MdAPE 24.3%, WAPE 37.2%, typical fold error 1.29x, range coverage 7 of 10.
- Provider spend (USD) (N=10): MdAPE 26.6%, WAPE 30.0%, typical fold error 1.31x, range coverage 7 of 10.
- Agent operating hours (N=10): MdAPE 22.7%, WAPE 35.9%, typical fold error 1.26x, range coverage no range forecast.
- MdAPE weights every PROJECT equally; WAPE weights every TOKEN equally. Quoting only the median lets a badly forecast large project hide behind many well forecast small ones, so both are reported and the gap between them is named.
- WAPE materially exceeds MdAPE on 2 of 3 metric families. Large projects ARE being forecast worse than small ones on this corpus.
- Token-scale coverage is INCOMPLETE: no fixture falls in `>1B`. The largest recorded total in this corpus is 980M tokens, so the largest scale band is untested and any statement about it would be extrapolation.

### Central error and range coverage

Signed error is `(forecast expected − actual) / actual`; positive means the forecast ran HIGH.

| metric | N | median abs error | median signed error (bias) | over | under | min | max | range coverage |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Total tokens | 10 | 24.3% | -2.1% | 5 | 5 | -66.5% | +121.2% | 7/10 (% withheld, N<20) |
| Provider spend (USD) | 10 | 26.6% | -2.5% | 5 | 5 | -69.4% | +118.6% | 7/10 (% withheld, N<20) |
| Agent operating hours | 10 | 22.7% | -1.2% | 5 | 5 | -65.5% | +112.1% | no range forecast |

- Total tokens coverage: 10 of 20 outcomes needed before a coverage COUNT becomes a coverage PERCENTAGE.
- Provider spend (USD) coverage: 10 of 20 outcomes needed before a coverage COUNT becomes a coverage PERCENTAGE.
- Agent operating hours coverage: This quantity is forecast as a point, not a range — there is no low-high band to fall inside.

### Error on a positive, heavily skewed quantity

Token consumption is strictly positive and spans orders of magnitude, so one central number cannot describe it. **MdAPE** weights every project equally. **WAPE** (`Σ|forecast−actual| / Σactual`) weights every token equally, so a large project cannot hide inside a favourable median. The **log-ratio** error is symmetric under inversion — 2× too high and 2× too low are the same size of mistake — and its exponential is the **fold error**, the number an engineering leader actually reasons in.

Each statistic carries its OWN N, which is not always the fixture count: MdAPE and WAPE drop points with a non-positive actual, the log-ratio drops points where either side is non-positive, and the band width drops point forecasts.

MdAPE and the median absolute error above are the same statistic when every actual is positive; they can differ in the last displayed digit because MdAPE is taken over unrounded ratios and the median absolute error over per-fixture values already rounded to four places. MdAPE additionally states how many points it dropped, which the median absolute error does not.

| metric | N (MdAPE) | MdAPE | WAPE | median &#124;ln(forecast/actual)&#124; | fold error | median band width (high/low) |
|---|---:|---:|---:|---:|---:|---:|
| Total tokens | 10 | 24.3% | 37.2% | 0.252 | 1.29× | 3.19× (N=10) |
| Provider spend (USD) | 10 | 26.6% | 30.0% | 0.270 | 1.31× | 3.95× (N=10) |
| Agent operating hours | 10 | 22.7% | 35.9% | 0.229 | 1.26× | withheld |

- Agent operating hours: band width — This quantity is forecast as a point, not a range — there is no low-high band whose width could be measured.

### How often the forecast landed within a fold of the actual

Counts, always. Percentages only above the 20-outcome gate — a "7 of 10" observation is an honest count and a dishonest rate.

| metric | within 1.25× | within 1.5× | within 2× |
|---|---|---|---|
| Total tokens | 4/10 (% withheld, N<20) | 7/10 (% withheld, N<20) | 7/10 (% withheld, N<20) |
| Provider spend (USD) | 4/10 (% withheld, N<20) | 7/10 (% withheld, N<20) | 7/10 (% withheld, N<20) |
| Agent operating hours | 5/10 (% withheld, N<20) | 7/10 (% withheld, N<20) | 7/10 (% withheld, N<20) |

### Large-project guard — WAPE against MdAPE

The check that a favourable median is not hiding badly forecast large projects. Its summary sentences are the last bullets of this reading, above; the detail follows.

| metric | MdAPE (per project) | WAPE (per token) | excess | verdict |
|---|---:|---:|---:|---|
| Total tokens | 24.3% | 37.2% | +12.9% | **LARGE PROJECTS FORECAST WORSE** |
| Provider spend (USD) | 26.6% | 30.0% | +3.4% | no material divergence |
| Agent operating hours | 22.7% | 35.9% | +13.2% | **LARGE PROJECTS FORECAST WORSE** |

- Total tokens: WAPE 37.2% EXCEEDS MdAPE 24.3% by 12.9 points across N=10. Weighting every token equally is worse than weighting every project equally, which is the signature of LARGE PROJECTS BEING FORECAST WORSE THAN SMALL ONES. The per-project median is therefore an over-favourable reading of this corpus and must not be quoted on its own.
- Provider spend (USD): WAPE 30.0% and MdAPE 26.6% agree within 5 points across N=10 — no scale-dependent error is visible ON THIS CORPUS. With every actual authored, that is a statement about the fixtures, not about the estimator.
- Agent operating hours: WAPE 35.9% EXCEEDS MdAPE 22.7% by 13.2 points across N=10. Weighting every token equally is worse than weighting every project equally, which is the signature of LARGE PROJECTS BEING FORECAST WORSE THAN SMALL ONES. The per-project median is therefore an over-favourable reading of this corpus and must not be quoted on its own.

The largest-actual fixtures, named individually so the verdict above can be checked against the rows rather than taken on trust:

| fixture | recorded tokens | scale band | tokens err | cost err | agent-hours err |
|---|---:|---|---:|---:|---:|
| `cb-ml-experimentation` | 980M | 100M-1B | -66.5% | -69.4% | -65.5% |
| `hl-payments-gateway` | 880M | 100M-1B | -52.5% | -56.5% | -51.2% |
| `cb-legacy-migration` | 574M | 100M-1B | -7.5% | -7.4% | -5.3% |

### Error breakdowns

#### Error by company

*Does the forecast run high or low for a particular customer?*

| company | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | MdAPE (tokens) | WAPE (tokens) | fold err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| synthetic-cobalt | 2 | 38.4% | -38.4% | 1/2 (% withheld, N<20) | 37.0% | 37.0% | 44.7% | 1.80x | -35.4% |
| synthetic-harborlight | 4 | 43.1% | -1.0% | 2/4 (% withheld, N<20) | 40.0% | 40.1% | 48.2% | 1.65x | +2.1% |
| synthetic-northwind | 4 | 20.6% | +10.6% | 4/4 (% withheld, N<20) | 20.7% | 20.7% | 13.4% | 1.21x | +6.0% |

Below the 3-sample gate, so no claim is made for: synthetic-cobalt (N=2).

#### Error by project type

*Is a particular kind of work systematically mis-forecast?*

| project type | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | MdAPE (tokens) | WAPE (tokens) | fold err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| embedded_firmware | 1 | 118.6% | +118.6% | 0/1 (% withheld, N<20) | 121.2% | 121.2% | 121.2% | 2.21x | +112.1% |
| internal_tooling | 2 | 26.6% | +1.0% | 2/2 (% withheld, N<20) | 26.6% | 26.6% | 26.3% | 1.31x | +0.2% |
| legacy_migration | 3 | 7.4% | -7.4% | 3/3 (% withheld, N<20) | 7.5% | 7.5% | 9.4% | 1.08x | -5.3% |
| ml_experimentation | 1 | 69.4% | -69.4% | 0/1 (% withheld, N<20) | 66.5% | 66.5% | 66.5% | 2.98x | -65.5% |
| payments_platform | 3 | 22.4% | +18.7% | 2/3 (% withheld, N<20) | 22.5% | 22.5% | 42.4% | 1.22x | +9.1% |

Below the 3-sample gate, so no claim is made for: embedded_firmware (N=1), internal_tooling (N=2), ml_experimentation (N=1).

#### Error by execution strategy

*Does the error depend on how the plan staffs AI?*

| execution strategy | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | MdAPE (tokens) | WAPE (tokens) | fold err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| ai_heavy | 5 | 18.7% | -7.4% | 3/5 (% withheld, N<20) | 18.8% | 18.8% | 38.0% | 1.19x | -5.3% |
| balanced_hybrid | 4 | 26.6% | +25.1% | 3/4 (% withheld, N<20) | 26.6% | 26.6% | 40.3% | 1.31x | +17.1% |
| intern_friendly | 1 | 29.6% | -29.6% | 1/1 (% withheld, N<20) | 22.9% | 22.9% | 22.9% | 1.30x | -20.9% |

Below the 3-sample gate, so no claim is made for: intern_friendly (N=1).

#### Error by model

*Is the error specific to a model's pricing or behaviour?*

| model | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | MdAPE (tokens) | WAPE (tokens) | fold err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| anthropic/claude-opus-5 | 2 | 60.6% | +60.6% | 1/2 (% withheld, N<20) | 62.3% | 62.3% | 19.7% | 1.51x | +57.5% |
| anthropic/claude-sonnet-5 | 5 | 22.4% | +18.7% | 5/5 (% withheld, N<20) | 22.5% | 22.5% | 16.0% | 1.22x | +9.1% |
| openai/gpt-frontier | 3 | 56.5% | -56.5% | 1/3 (% withheld, N<20) | 52.5% | 52.5% | 54.6% | 2.11x | -51.2% |

Below the 3-sample gate, so no claim is made for: anthropic/claude-opus-5 (N=2).

#### Error by provider

*Is the error specific to a provider's rate card?*

| provider | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | MdAPE (tokens) | WAPE (tokens) | fold err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| anthropic | 7 | 22.4% | +18.7% | 6/7 (% withheld, N<20) | 22.5% | 22.5% | 17.2% | 1.22x | +9.1% |
| openai | 3 | 56.5% | -56.5% | 1/3 (% withheld, N<20) | 52.5% | 52.5% | 54.6% | 2.11x | -51.2% |

#### Error by token scale

*Are LARGE projects forecast worse than small ones? Bucketed on the RECORDED total, which the forecast cannot move.*

| token scale | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | MdAPE (tokens) | WAPE (tokens) | fold err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| <100M | 1 | 118.6% | +118.6% | 0/1 (% withheld, N<20) | 121.2% | 121.2% | 121.2% | 2.21x | +112.1% |
| 100M-1B | 9 | 25.6% | -7.4% | 7/9 (% withheld, N<20) | 22.9% | 22.9% | 35.4% | 1.28x | -5.3% |

Below the 3-sample gate, so no claim is made for: <100M (N=1).

#### Error by familiarity

*How does the forecast behave on a project shape the corpus has never seen?*

| familiarity | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | MdAPE (tokens) | WAPE (tokens) | fold err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| familiar | 8 | 24.0% | -2.5% | 7/8 (% withheld, N<20) | 22.7% | 22.7% | 25.2% | 1.25x | -1.2% |
| unfamiliar | 2 | 94.0% | +24.6% | 0/2 (% withheld, N<20) | 93.8% | 93.8% | 70.8% | 2.57x | +23.3% |

Below the 3-sample gate, so no claim is made for: unfamiliar (N=2).

### Per-fixture ledger

| fixture | origin | category | company | type | strategy | model | familiarity | scale band | cost err | tokens err | agent-hours err | in range (cost) | reconciles | scale standing |
|---|---|---|---|---|---|---|---|---|---:|---:|---:|---|---|---|
| `nw-payments-ledger` | **SYNTHETIC** (`synthetic_authored`) | `benchmark_fixture` | synthetic-northwind | payments_platform | ai_heavy | anthropic/claude-sonnet-5 | familiar | 100M-1B | +18.7% | +18.8% | +17.1% | yes | yes | checked_against_recorded_history |
| `nw-internal-tooling` | **SYNTHETIC** (`synthetic_authored`) | `benchmark_fixture` | synthetic-northwind | internal_tooling | balanced_hybrid | anthropic/claude-sonnet-5 | familiar | 100M-1B | -25.6% | -25.6% | -24.5% | yes | yes | checked_against_recorded_history |
| `nw-legacy-migration` | **SYNTHETIC** (`synthetic_authored`) | `benchmark_fixture` | synthetic-northwind | legacy_migration | ai_heavy | anthropic/claude-opus-5 | familiar | 100M-1B | +2.5% | +3.4% | +2.9% | yes | yes | checked_against_recorded_history |
| `nw-payments-fraud` | **SYNTHETIC** (`synthetic_authored`) | `benchmark_fixture` | synthetic-northwind | payments_platform | balanced_hybrid | anthropic/claude-sonnet-5 | familiar | 100M-1B | +22.4% | +22.5% | +9.1% | yes | yes | checked_against_recorded_history |
| `hl-payments-gateway` | **SYNTHETIC** (`synthetic_authored`) | `synthetic_adversarial` | synthetic-harborlight | payments_platform | ai_heavy | openai/gpt-frontier | familiar | 100M-1B | -56.5% | -52.5% | -51.2% | **no** | yes | benchmark_only |
| `hl-legacy-migration` | **SYNTHETIC** (`synthetic_authored`) | `synthetic_adversarial` | synthetic-harborlight | legacy_migration | intern_friendly | openai/gpt-frontier | familiar | 100M-1B | -29.6% | -22.9% | -20.9% | yes | yes | benchmark_only |
| `hl-internal-tooling` | **SYNTHETIC** (`synthetic_authored`) | `benchmark_fixture` | synthetic-harborlight | internal_tooling | balanced_hybrid | anthropic/claude-sonnet-5 | familiar | 100M-1B | +27.7% | +27.6% | +25.0% | yes | yes | benchmark_only |
| `cb-legacy-migration` | **SYNTHETIC** (`synthetic_authored`) | `synthetic_adversarial` | synthetic-cobalt | legacy_migration | ai_heavy | anthropic/claude-sonnet-5 | familiar | 100M-1B | -7.4% | -7.5% | -5.3% | yes | yes | benchmark_only |
| `cb-ml-experimentation` | **SYNTHETIC** (`synthetic_authored`) | `holdout_evaluation` | synthetic-cobalt | ml_experimentation | ai_heavy | openai/gpt-frontier | unfamiliar (hold-out) | 100M-1B | -69.4% | -66.5% | -65.5% | **no** | yes | benchmark_only |
| `hl-embedded-firmware` | **SYNTHETIC** (`synthetic_authored`) | `holdout_evaluation` | synthetic-harborlight | embedded_firmware | balanced_hybrid | anthropic/claude-opus-5 | unfamiliar (hold-out) | <100M | +118.6% | +121.2% | +112.1% | **no** | yes | checked_against_recorded_history |

## Reading 4 — historical backtest performance

*Against completed projects with RECORDED telemetry, how accurate were the forecasts?*

- NO HISTORICAL BACKTEST EXISTS. There are zero `real_historical` records in this repository, so this reading is EMPTY — not zero, not passing, not pending: empty.
- Nothing in readings 1-3 substitutes for it. Arithmetic that reconciles, scale checks that ran, and small errors on authored fixtures are, in combination, still no evidence that any ARCHITECT AI-cost forecast has ever been close to a real bill.
- What would populate it: a completed analysis with recorded AI-usage actuals, added as a fixture with `category: "real_historical"` and a recorded `actual.origin`. At 3 such records a headline is emitted; below that it stays withheld with the count in the reason.
- Until then this section will keep saying exactly this, at any corpus size.

## Reading 5 — unresolved predictive uncertainty

*What does the system still not know, and what would it take to know it?*

- The forecast is proportional to AI effort-hours with gain 1.0, and no RATIO-based scale check moves when that driver is wrong — burn per hour, cost per hour, bottom-up vs top-down and hours-proportionality all divide the error out.
- UNDETECTABLE ON A WORKSPACE WITH NO RECORDED OUTCOMES — AI effort UNDER-estimated 10x on `nw-payments-ledger` produced a 88% error that no scale method rejects without measured company evidence. With 3+ outcomes carrying a measured tokens-per-item it becomes a unresolved estimate via `company_history_per_item` — so the fix is the missing `aiItems` FIELD, not a new check.
- Forecast agent-hours have NO prediction interval, so the one quantity the whole forecast is proportional to has no coverage reading at all (N=0 for coverage).
- The token forecast band is 3.19x wide (high/low) on ALL 10 fixtures — one distinct value across every company, project type, execution strategy and size in the corpus. The band's width is therefore a function of the benchmark triplets alone and carries NO information about the project it is attached to, while looking to a reader exactly like project-specific uncertainty. Coverage cannot be improved by knowing more about a project; it can only be improved by widening a constant.
- Repository scale — the largest single term in the forecast — is unmeasurable from any input this system has. No fixture can close it.
- The cache-read-under-retry convention, worth about 27% of the token total, needs per-request usage records that neither the fixtures nor the product's actuals surface carry.
- UNRESOLVED SCALE DEPENDENCE — Total tokens: WAPE 37.2% EXCEEDS MdAPE 24.3% by 12.9 points across N=10. Weighting every token equally is worse than weighting every project equally, which is the signature of LARGE PROJECTS BEING FORECAST WORSE THAN SMALL ONES. The per-project median is therefore an over-favourable reading of this corpus and must not be quoted on its own.
- UNRESOLVED SCALE DEPENDENCE — Agent operating hours: WAPE 35.9% EXCEEDS MdAPE 22.7% by 13.2 points across N=10. Weighting every token equally is worse than weighting every project equally, which is the signature of LARGE PROJECTS BEING FORECAST WORSE THAN SMALL ONES. The per-project median is therefore an over-favourable reading of this corpus and must not be quoted on its own.

### Honesty ledger — benchmark vs measured vs missing

| driver | benchmark today | measured from this corpus | measurement origin | status |
|---|---|---|---|---|
| `agentHoursPerEffortHour` | 2 operating hours per human-equivalent AI effort-hour (range 1.2-4) | 2 (median of 8 outcome(s)) | SYNTHETIC (synthetic_authored) — authored, not measured | `measurable_from_corpus` |
| `tokensPerAgentHour (sustained burn)` | derived from the per-loop model; Layer 3's independent anchor is 500k (band 300k-900k) | 676k (median of 8 outcome(s)) | SYNTHETIC (synthetic_authored) — authored, not measured | `measurable_from_corpus` |
| `tokensPerAiItem` | order-of-magnitude envelope [100k, 1B] tokens per AI-assigned item | 51M (median of 8 outcome(s)) | SYNTHETIC (synthetic_authored) — authored, not measured | `measurable_from_corpus` |
| `repository scale (per-loop cached context)` | 50k cached-read tokens per loop, the largest single share of the forecast | not measurable | n/a | `not_measurable` |
| `cache-read scaling under retries` | retry x1.3 and review x1.12 scale the NON-cached components only | not measurable | n/a | `not_measurable` |

- **agentHoursPerEffortHour** — The estimator's most load-bearing unevidenced constant. The whole forecast is proportional to it with gain 1.0, and no ratio-based scale check can see an error in it. No product surface records the two fields (agentHours, aiEffortHours) needed to measure it. CIRCULAR ON THIS CORPUS: the actuals were authored around the benchmark, so a corpus median that agrees with it confirms the fixture author, not the constant.
- **tokensPerAgentHour (sustained burn)** — Recordable through the existing AI-usage actuals surface. 5 of 10 fixtures had enough same-company history for Layer 3 to run company_history_burn at all. Invariant under a mis-scaled effort estimate: it checks the per-hour token model, not the hours. CIRCULAR ON THIS CORPUS: the actuals were authored around the benchmark, so a corpus median that agrees with it confirms the fixture author, not the constant.
- **tokensPerAiItem** — The only bound keyed on the customer's backlog rather than on an estimate, so it moves under an effort-scale error — but the band is deliberately order-of-magnitude wide, so a 10x error can still sit inside it. `aiItems` is not recorded by any product surface. CIRCULAR ON THIS CORPUS: the actuals were authored around the benchmark, so a corpus median that agrees with it confirms the fixture author, not the constant.
- **repository scale (per-loop cached context)** — No repository signal exists anywhere in this system — no VCS integration, no lines-of-code, file-count or codebase-size input. A 5k-line service and a 5M-line monorepo produce identical per-loop cached reads. Fixtures cannot close this; a repository integration can.
- **cache-read scaling under retries** — An open modeling question worth ~27% of the token total. Settling it needs PER-REQUEST recorded usage (cache_read_input_tokens per call), which neither the fixtures nor the product's actuals surface carry — they record project totals.

### What these numbers do NOT prove

- No recorded telemetry: every actual is authored, so every error figure is a property of the authoring. Headline accuracy claims are suppressed at every sample size.
- Sample size: 10 completed projects across 3 companies. Coverage percentages are withheld below 20 outcomes and headline claims below 3.
- Agent operating hours are forecast as a point, not a range, so prediction-range coverage cannot be computed for the one quantity the whole forecast is proportional to.
- The corpus scores the BARE forecast — the one a workspace with no qualifying recorded outcomes and no connected repository receives, which is every workspace today. `scenario.ts` does supply `calibration`, `evidence` and `repositorySignals` to Layer 1 when a workspace has them; what is missing is the data, not the wiring. The company-history readings in this report come from evidence the framework assembles leave-one-out, to show the mechanism working on a corpus that has enough peers.
- Repository scale is unmeasurable from any input this system has. It is the largest single term in the forecast and no fixture can validate it.
- Per-request usage is not recorded anywhere, so the cache-read-under-retry convention (worth about 27% of the token total) cannot be settled by this corpus.
- Token-scale coverage: the corpus spans 84M to 980M recorded tokens. Bands with no fixture are reported as absent, and nothing is claimed about them — an untested order of magnitude is not a passing one.
- Model mix is not forecastable: Layer 1 hard-codes a single-model mix, so a completed project that ran two models (the fixture contract can now record one) is priced entirely at one rate. Per-model error figures in this report are confounded with company, project type and provider at this sample size and cannot be attributed to a model.
- MdAPE and WAPE are reported side by side precisely because either alone can be quoted misleadingly. Neither is a headline claim, and both are suppressed as headlines while the corpus is synthetic.

## Fixture provenance

- `nw-payments-ledger` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `benchmark_fixture`. Authored: forecast reduced by ~16% to model a team that hit first-pass review more often than the benchmark assumes. Carries: `preExecutionContext`, `aiEnvironment`, `backlog`, `repositorySignals`, `actual.tokensByType`, `actual.internalComputeUsd`, `actual.durationWeeksActual`, `actual.toolUsage`, `actual.reviewHours`, `actual.reworkHours`, `actual.scopeChanges`, `actual.dataProvenance`.
- `nw-internal-tooling` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `benchmark_fixture`. Authored: forecast raised by ~35% to model a tooling project that churned on unclear requirements. Carries: `actual.durationWeeksActual`, `actual.reviewHours`, `actual.reworkHours`, `actual.dataProvenance`.
- `nw-legacy-migration` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `benchmark_fixture`. Authored: within a few percent of forecast, to keep a well-behaved case in the corpus. Carries: `actual.tokensByModel`, `actual.internalComputeUsd`, `actual.durationWeeksActual`, `actual.reviewHours`, `actual.reworkHours`, `actual.dataProvenance`.
- `nw-payments-fraud` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `benchmark_fixture`. Authored: forecast reduced by ~18%, the same direction as nw-payments-ledger so the company shows a consistent signed bias. Carries no optional dataset-contract block.
- `hl-payments-gateway` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `synthetic_adversarial`. Authored: 2.1x the forecast, above the pessimistic bound, to give the coverage metric a genuine miss. Carries: `preExecutionContext`, `aiEnvironment`, `backlog`, `repositorySignals`, `actual.tokensByType`, `actual.internalComputeUsd`, `actual.durationWeeksActual`, `actual.toolUsage`, `actual.reviewHours`, `actual.reworkHours`, `actual.scopeChanges`, `actual.dataProvenance`.
- `hl-legacy-migration` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `synthetic_adversarial`. Authored: ~30% above forecast, inside the range. Carries no optional dataset-contract block.
- `hl-internal-tooling` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `benchmark_fixture`. Authored: ~22% below forecast. Carries no optional dataset-contract block.
- `cb-legacy-migration` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `synthetic_adversarial`. Authored: ~8% above forecast. Carries no optional dataset-contract block.
- `cb-ml-experimentation` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `holdout_evaluation`. Authored: 3x the forecast — exploratory research work with far more discarded attempts than sustained delivery. Carries: `preExecutionContext`, `aiEnvironment`, `backlog`, `repositorySignals`, `actual.tokensByType`, `actual.internalComputeUsd`, `actual.durationWeeksActual`, `actual.toolUsage`, `actual.reviewHours`, `actual.reworkHours`, `actual.dataProvenance`.
- `hl-embedded-firmware` — origin `synthetic_authored` (SYNTHETIC — authored, not measured), category `holdout_evaluation`. Authored: 0.45x the forecast — tightly-scoped firmware work where agents needed far less repository context than the benchmark assumes. Carries no optional dataset-contract block.
