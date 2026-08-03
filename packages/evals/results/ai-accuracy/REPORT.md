# AI-cost forecast accuracy report

> ## ⚠ SYNTHETIC CORPUS — NOT EVIDENCE OF FORECAST ACCURACY
>
> EVERY INPUT BELOW IS SYNTHETIC. This corpus contains no recorded company telemetry: all 10 "actual" outcomes were hand-authored by a fixture author to exercise the metric code. The error figures below therefore measure the FRAMEWORK, not the forecast. No number here is evidence that ARCHITECT's AI-cost forecasts are accurate.

Fixtures version `1.0.0` · 10 completed projects (8 reference, 2 hold-out).

Outcome origins: `synthetic_authored` × 10.

## Headline

- Total tokens: headline claim WITHHELD — No recorded outcome exists in this corpus. Every input is synthetic, so no sample size makes this an accuracy claim.
- Provider spend (USD): headline claim WITHHELD — No recorded outcome exists in this corpus. Every input is synthetic, so no sample size makes this an accuracy claim.
- Agent operating hours: headline claim WITHHELD — No recorded outcome exists in this corpus. Every input is synthetic, so no sample size makes this an accuracy claim.

## Overall forecast error

Signed error is `(forecast expected − actual) / actual`; positive means the forecast ran HIGH.

| metric | N | median abs error | median signed error (bias) | over | under | min | max | range coverage |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Total tokens | 10 | 24.3% | -2.1% | 5 | 5 | -66.5% | +121.2% | 7/10 (% withheld, N<20) |
| Provider spend (USD) | 10 | 26.6% | -2.5% | 5 | 5 | -69.4% | +118.6% | 7/10 (% withheld, N<20) |
| Agent operating hours | 10 | 22.7% | -1.2% | 5 | 5 | -65.5% | +112.1% | no range forecast |

- Total tokens coverage: 10 of 20 outcomes needed before a coverage COUNT becomes a coverage PERCENTAGE.
- Provider spend (USD) coverage: 10 of 20 outcomes needed before a coverage COUNT becomes a coverage PERCENTAGE.
- Agent operating hours coverage: This quantity is forecast as a point, not a range — there is no low-high band to fall inside.

## Error breakdowns

### Error by company

*Does the forecast run high or low for a particular customer?*

| company | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|
| synthetic-cobalt | 2 | 38.4% | -38.4% | 1/2 (% withheld, N<20) | 37.0% | -35.4% |
| synthetic-harborlight | 4 | 43.1% | -1.0% | 2/4 (% withheld, N<20) | 40.0% | +2.1% |
| synthetic-northwind | 4 | 20.6% | +10.6% | 4/4 (% withheld, N<20) | 20.7% | +6.0% |

Below the 3-sample gate, so no claim is made for: synthetic-cobalt (N=2).

### Error by project type

*Is a particular kind of work systematically mis-forecast?*

| project type | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|
| embedded_firmware | 1 | 118.6% | +118.6% | 0/1 (% withheld, N<20) | 121.2% | +112.1% |
| internal_tooling | 2 | 26.6% | +1.0% | 2/2 (% withheld, N<20) | 26.6% | +0.2% |
| legacy_migration | 3 | 7.4% | -7.4% | 3/3 (% withheld, N<20) | 7.5% | -5.3% |
| ml_experimentation | 1 | 69.4% | -69.4% | 0/1 (% withheld, N<20) | 66.5% | -65.5% |
| payments_platform | 3 | 22.4% | +18.7% | 2/3 (% withheld, N<20) | 22.5% | +9.1% |

Below the 3-sample gate, so no claim is made for: embedded_firmware (N=1), internal_tooling (N=2), ml_experimentation (N=1).

### Error by execution strategy

*Does the error depend on how the plan staffs AI?*

| execution strategy | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|
| ai_heavy | 5 | 18.7% | -7.4% | 3/5 (% withheld, N<20) | 18.8% | -5.3% |
| balanced_hybrid | 4 | 26.6% | +25.1% | 3/4 (% withheld, N<20) | 26.6% | +17.1% |
| intern_friendly | 1 | 29.6% | -29.6% | 1/1 (% withheld, N<20) | 22.9% | -20.9% |

Below the 3-sample gate, so no claim is made for: intern_friendly (N=1).

### Error by model

*Is the error specific to a model's pricing or behaviour?*

| model | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|
| anthropic/claude-opus-5 | 2 | 60.6% | +60.6% | 1/2 (% withheld, N<20) | 62.3% | +57.5% |
| anthropic/claude-sonnet-5 | 5 | 22.4% | +18.7% | 5/5 (% withheld, N<20) | 22.5% | +9.1% |
| openai/gpt-frontier | 3 | 56.5% | -56.5% | 1/3 (% withheld, N<20) | 52.5% | -51.2% |

Below the 3-sample gate, so no claim is made for: anthropic/claude-opus-5 (N=2).

### Error by provider

*Is the error specific to a provider's rate card?*

| provider | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|
| anthropic | 7 | 22.4% | +18.7% | 6/7 (% withheld, N<20) | 22.5% | +9.1% |
| openai | 3 | 56.5% | -56.5% | 1/3 (% withheld, N<20) | 52.5% | -51.2% |

### Error by familiarity

*How does the forecast behave on a project shape the corpus has never seen?*

| familiarity | N | median abs err (cost) | bias (cost) | range coverage (cost) | median abs err (tokens) | bias (agent-hours) |
|---|---:|---:|---:|---|---:|---:|
| familiar | 8 | 24.0% | -2.5% | 7/8 (% withheld, N<20) | 22.7% | -1.2% |
| unfamiliar | 2 | 94.0% | +24.6% | 0/2 (% withheld, N<20) | 93.8% | +23.3% |

Below the 3-sample gate, so no claim is made for: unfamiliar (N=2).

## Question A — does the price reconcile? (arithmetic)

QUESTION A (multiplication): 10 of 10 forecasts have token categories and prices that sum exactly to the reported totals. This says nothing about whether the token volume itself is right.

Reconciled: **10 of 10**.

## Question B — is the scale defensible? (independent methods)

- Arithmetic reconciliation and scale credibility are DIFFERENT metrics. 10 of 10 forecasts reconcile arithmetically; 5 of those have no scale check backed by a recorded outcome. A reconciling price is not a validated scale, and no fixture is counted as an accuracy success for reconciling.
- 5 of 10 fixtures had their burn checked against same-company recorded history; 5 were checked only by benchmarks validating benchmarks; 0 failed a scale check.
- 3 of 10 fixtures passed EVERY scale check that could run while the forecast was still wrong by more than 50%. This is the finding the framework exists to make visible: the ratio-based methods are invariant under an error in the operating-hours driver, so "all checks passed" does not mean "the forecast was right".

| scale method | passed | failed | unavailable | moves under a 10× effort error? |
|---|---:|---:|---:|---|
| `agent_hours_proportionate` | 10 | 0 | 0 | **no** |
| `bottom_up_vs_top_down` | 10 | 0 | 0 | **no** |
| `burn_per_agent_hour` | 10 | 0 | 0 | **no** |
| `cache_mix` | 10 | 0 | 0 | yes |
| `company_history_burn` | 5 | 0 | 5 | **no** |
| `comparable_completed_projects` | 0 | 0 | 10 | yes |
| `context_window_fit` | 10 | 0 | 0 | yes |
| `cost_per_agent_hour` | 10 | 0 | 0 | **no** |
| `provider_rate_sanity` | 10 | 0 | 0 | yes |
| `repository_scale` | 0 | 0 | 10 | yes |
| `retry_modeled` | 10 | 0 | 0 | yes |
| `token_partition` | 10 | 0 | 0 | yes |
| `tokens_per_work_item` | 10 | 0 | 0 | yes |

Fixtures checked against same-company recorded history: **5**. Benchmark-only: **5**. Failed a scale check: **0**.

Reconciled but scale unvalidated: **5**. Passed every runnable scale check while materially mis-forecast: **3**.

## Per-fixture ledger

| fixture | origin | company | type | strategy | model | familiarity | cost err | tokens err | agent-hours err | in range (cost) | reconciles | scale standing |
|---|---|---|---|---|---|---|---:|---:|---:|---|---|---|
| `nw-payments-ledger` | **SYNTHETIC** (`synthetic_authored`) | synthetic-northwind | payments_platform | ai_heavy | anthropic/claude-sonnet-5 | familiar | +18.7% | +18.8% | +17.1% | yes | yes | checked_against_recorded_history |
| `nw-internal-tooling` | **SYNTHETIC** (`synthetic_authored`) | synthetic-northwind | internal_tooling | balanced_hybrid | anthropic/claude-sonnet-5 | familiar | -25.6% | -25.6% | -24.5% | yes | yes | checked_against_recorded_history |
| `nw-legacy-migration` | **SYNTHETIC** (`synthetic_authored`) | synthetic-northwind | legacy_migration | ai_heavy | anthropic/claude-opus-5 | familiar | +2.5% | +3.4% | +2.9% | yes | yes | checked_against_recorded_history |
| `nw-payments-fraud` | **SYNTHETIC** (`synthetic_authored`) | synthetic-northwind | payments_platform | balanced_hybrid | anthropic/claude-sonnet-5 | familiar | +22.4% | +22.5% | +9.1% | yes | yes | checked_against_recorded_history |
| `hl-payments-gateway` | **SYNTHETIC** (`synthetic_authored`) | synthetic-harborlight | payments_platform | ai_heavy | openai/gpt-frontier | familiar | -56.5% | -52.5% | -51.2% | **no** | yes | benchmark_only |
| `hl-legacy-migration` | **SYNTHETIC** (`synthetic_authored`) | synthetic-harborlight | legacy_migration | intern_friendly | openai/gpt-frontier | familiar | -29.6% | -22.9% | -20.9% | yes | yes | benchmark_only |
| `hl-internal-tooling` | **SYNTHETIC** (`synthetic_authored`) | synthetic-harborlight | internal_tooling | balanced_hybrid | anthropic/claude-sonnet-5 | familiar | +27.7% | +27.6% | +25.0% | yes | yes | benchmark_only |
| `cb-legacy-migration` | **SYNTHETIC** (`synthetic_authored`) | synthetic-cobalt | legacy_migration | ai_heavy | anthropic/claude-sonnet-5 | familiar | -7.4% | -7.5% | -5.3% | yes | yes | benchmark_only |
| `cb-ml-experimentation` | **SYNTHETIC** (`synthetic_authored`) | synthetic-cobalt | ml_experimentation | ai_heavy | openai/gpt-frontier | unfamiliar (hold-out) | -69.4% | -66.5% | -65.5% | **no** | yes | benchmark_only |
| `hl-embedded-firmware` | **SYNTHETIC** (`synthetic_authored`) | synthetic-harborlight | embedded_firmware | balanced_hybrid | anthropic/claude-opus-5 | unfamiliar (hold-out) | +118.6% | +121.2% | +112.1% | **no** | yes | checked_against_recorded_history |

### Forecasts that passed every runnable scale check and were still materially wrong

- `hl-payments-gateway` — cost error -56.5%, agent-hours error -51.2%, scale standing `benchmark_only`, 10 check(s) passed / 3 unavailable / 0 failed.
- `cb-ml-experimentation` — cost error -69.4%, agent-hours error -65.5%, scale standing `benchmark_only`, 10 check(s) passed / 3 unavailable / 0 failed.
- `hl-embedded-firmware` — cost error +118.6%, agent-hours error +112.1%, scale standing `checked_against_recorded_history`, 11 check(s) passed / 2 unavailable / 0 failed.

## Honesty ledger — benchmark vs measured vs missing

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

## What these numbers do NOT prove

- No recorded telemetry: every actual is authored, so every error figure is a property of the authoring. Headline accuracy claims are suppressed at every sample size.
- Sample size: 10 completed projects across 3 companies. Coverage percentages are withheld below 20 outcomes and headline claims below 3.
- Agent operating hours are forecast as a point, not a range, so prediction-range coverage cannot be computed for the one quantity the whole forecast is proportional to.
- The corpus scores the forecast the product makes TODAY: scenario.ts passes neither `calibration` nor `evidence`, so no company history reaches Layer 3 in production. The company-history readings below come from evidence this framework assembles itself, to show the mechanism working.
- Repository scale is unmeasurable from any input this system has. It is the largest single term in the forecast and no fixture can validate it.
- Per-request usage is not recorded anywhere, so the cache-read-under-retry convention (worth about 27% of the token total) cannot be settled by this corpus.

## Fixture provenance

- `nw-payments-ledger` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: forecast reduced by ~16% to model a team that hit first-pass review more often than the benchmark assumes.
- `nw-internal-tooling` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: forecast raised by ~35% to model a tooling project that churned on unclear requirements.
- `nw-legacy-migration` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: within a few percent of forecast, to keep a well-behaved case in the corpus.
- `nw-payments-fraud` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: forecast reduced by ~18%, the same direction as nw-payments-ledger so the company shows a consistent signed bias.
- `hl-payments-gateway` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: 2.1x the forecast, above the pessimistic bound, to give the coverage metric a genuine miss.
- `hl-legacy-migration` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: ~30% above forecast, inside the range.
- `hl-internal-tooling` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: ~22% below forecast.
- `cb-legacy-migration` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: ~8% above forecast.
- `cb-ml-experimentation` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: 3x the forecast — exploratory research work with far more discarded attempts than sustained delivery.
- `hl-embedded-firmware` — origin `synthetic_authored` (SYNTHETIC — authored, not measured). Authored: 0.45x the forecast — tightly-scoped firmware work where agents needed far less repository context than the benchmark assumes.
