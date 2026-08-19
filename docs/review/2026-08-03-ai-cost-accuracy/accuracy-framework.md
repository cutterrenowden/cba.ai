# AI-cost forecast accuracy framework

Implements section 4 of `standard.md`, under the rule in section 0:
**arithmetic reconciliation is not forecast validation.**

Code: `packages/evals/src/ai-accuracy/`
Run: `pnpm --filter @cba/evals test` (32 tests) and
`pnpm --filter @cba/evals run ai:accuracy` (writes
`packages/evals/results/ai-accuracy/REPORT.md` + `report.json`).

---

## 0. Read this before quoting any number from it

**Every fixture in the corpus is synthetic and hand-authored.** This
repository contains no company telemetry. Each "actual" outcome was chosen
by a fixture author to exercise a regime of the metric code — over-forecast,
under-forecast, inside range, outside range, unfamiliar shape.

So the error figures the framework currently produces measure **the
framework**, not the forecast. The corpus proves the metrics compute,
group, gate, and *move* when a forecast is wrong. It proves nothing about
how accurate ARCHITECT's AI-cost forecasts are in the world.

The framework enforces this itself rather than trusting a reader to
remember it:

- The report's first block is a banner naming the corpus as synthetic.
- Every per-fixture row carries `**SYNTHETIC**` and its own provenance
  sentence.
- **No headline accuracy claim is emitted at any sample size while the
  corpus contains no recorded outcome.** Synthetic inputs cannot become
  evidence by being numerous.

---

## 1. What it measures

Every metric is reported with its N. Nothing is a bare percentage.

| Metric | Where |
|---|---|
| Median forecast error (absolute) | `overall[family].medianAbsError` |
| Systematic over/under-estimation (signed bias) | `overall[family].medianSignedError` |
| Prediction-range coverage | `overall[family].coverage` (`inside` / `n`) |
| Error by company | `grouped[dimension="company"]` |
| Error by project type | `grouped[dimension="project type"]` |
| Error by execution strategy | `grouped[dimension="execution strategy"]` |
| Error by model | `grouped[dimension="model"]` |
| Error by provider | `grouped[dimension="provider"]` |
| Performance on unfamiliar projects | `grouped[dimension="familiarity"]` |

Three metric families are scored per fixture:

| Family | Forecast source | Range? |
|---|---|---|
| `tokens` | `workload.totalTokens` | yes (optimistic–pessimistic) |
| `cost` | `cost.providerTotal` | yes |
| `agentHours` | `workload.agentHours` | **no** |

Signed error is `(forecast expected − actual) / actual`; **positive means
the forecast ran high**. Bias is the median of the signed errors, so it is a
direction, not a magnitude — a corpus of only-over fixtures reports a
positive bias, only-under a negative one, and the test suite asserts both.

`agentHours` is scored deliberately even though it has no forecast range.
It is the scale driver: the whole forecast is proportional to it with gain
1.0. That it has no low–high band is itself reported, as a stated
limitation, not papered over with an invented range.

### Sample-size discipline

| Gate | Value | Mirrors |
|---|---|---|
| Headline accuracy claim | 3 recorded outcomes | `AI_ACTUALS_MIN_SAMPLES` in `packages/core/src/plan/ai-actuals.ts` (asserted equal by test) |
| Coverage **percentage** (as opposed to a count) | 20 outcomes | `packages/core/src/plan/accuracy.ts` — a 4-of-6 coverage observation has a 95% CI of roughly [0.22, 0.96] |
| Any headline at all | corpus must contain ≥1 recorded outcome | this framework |

Below a gate the field is `null` with a `withheldReason` string, never a
zero and never a dash. Groups below 3 samples are listed in the rendered
report as "below the 3-sample gate, so no claim is made for: …".

### The two questions, kept apart

Reported as separate sections that are never summed:

- **Question A — arithmetic.** `reconcileAiUsage(...).reconciles`: do the
  five token categories and their prices sum exactly to the reported
  totals? Aggregated as `arithmeticReconciliation: { passed, n }`.
- **Question B — scale.** The 13-method ledger from
  `AiValidationResult.scaleChecks`, where `unavailable` is a first-class
  outcome. Aggregated per method as passed / failed / unavailable, plus a
  per-fixture `standing`:
  - `checked_against_recorded_history` — `company_history_burn` ran and
    passed against same-company outcome records
  - `benchmark_only` — nothing failed, but everything that ran was a
    benchmark checking a benchmark
  - `failed` — a scale method rejected the estimate

A fixture that reconciles while its scale standing is `benchmark_only` is
counted in `reconciledButScaleUnvalidated`. **It is never counted as an
accuracy success**, and the test suite asserts that.

The framework's sharpest output is
`scalePassedWhileForecastMateriallyWrong`: fixtures where *every scale
check that could run passed* and the forecast was still wrong by more than
50%. That number is the measured form of the finding this framework was
built around.

### Hold-out behaviour

`familiarity` is **derived, never declared**: a fixture is `unfamiliar` when
its project type appears in no other reference fixture. Fixtures marked
`holdout: true` are additionally excluded from the reference corpus, and no
evidence derived from a hold-out outcome ever reaches any forecast. The
suite asserts:

- every hold-out project type is absent from the reference set;
- every reference project type appears at least twice, so "familiar" means
  the corpus genuinely saw the shape more than once;
- a company whose only peer is a hold-out fixture gets `sampleSize: 0`
  evidence — no leakage.

---

## 2. How to add a fixture

Append a `CompletedProjectFixture` to `COMPLETED_PROJECT_FIXTURES` in
`packages/evals/src/ai-accuracy/fixtures.ts` and bump
`AI_ACCURACY_FIXTURES_VERSION`.

A fixture carries five things, all required by the standard's grouping list:

```ts
{
  id, companyId, projectType, strategy, modelId, provider,
  challenge,          // what this fixture exists to stress
  holdout,            // reference corpus, or scored as unfamiliar?
  packets: [ { id, effortHours, ai: true|false, reviewIntensity? } ],
  durationWeeks, agentQuantity, aiPricing, costProfile?,
  actual: {
    origin,           // THE field the metric code branches on
    provenance,       // one sentence, rendered next to every number
    totalTokens, providerSpendUsd, agentHours,
    aiEffortHours, aiItems, loops, retriesObserved,
  },
}
```

Rules the suite enforces:

- `provenance` must be a real sentence (>20 chars) — it is printed, not
  stored.
- The fixture must produce a scorable estimate whose Layer-3 status is not
  `unresolved`.
- A hold-out fixture's project type must be unique to the hold-out set; a
  reference fixture's project type must appear at least twice in the
  reference set.
- Nothing may use the clock or a random number. A source scan asserts no
  `Date.now(`, `Math.random(`, or `new Date` in the framework's code.

If a new fixture changes the numbers, regenerate the artifact with
`pnpm --filter @cba/evals run ai:accuracy` and review the diff — the output
is byte-identical across runs and machines.

---

## 3. How real telemetry replaces the synthetic corpus

**The metric code branches on exactly one field: `actual.origin`.**

```
synthetic_authored        → never evidence; banner on, headline suppressed
recorded_provider_export  → evidence
recorded_manual           → evidence
```

Dropping in a real outcome is: build a `CompletedProjectFixture` from the
workspace's recorded analysis + AI-usage actuals, set `origin` to a
recorded value, and add it to the corpus. `metrics.ts` and `report.ts` do
not change. A dedicated test asserts this: relabelling the corpus's origins
produces **identical** median errors, biases, and coverage counts, and
changes only the presentation gates (banner off, headline emitted).

The rest of the wiring that would be needed for a workspace-driven run,
none of which this framework owns:

1. A reader that turns `(analysis, outcome, ai_usage_actuals)` rows into
   fixtures. `toActualsSample()` already converts a fixture into the
   `AiActualsSample` shape `@cba/core` consumes, so half of that mapping
   exists.
2. Recording of `aiEffortHours` and `aiItems`. Neither is captured by any
   current surface; `ai-actuals.ts` declares them optional precisely so the
   gap is visible in the type. Without them,
   `agentHoursPerEffortHour` — the estimator's most load-bearing
   constant — stays unmeasurable.
3. ~~`scenario.ts` passing `evidence` (and, separately, `calibration`) into
   `estimateAiUsage`. It passes neither today.~~ **Corrected 2026-08-03 —
   this was already stale when written.** `scenario.ts:1088-1100` passes
   both, on the two deliberately separate routes documented at `:59-76`
   (calibration is plausibility-gated because it CHANGES the estimate;
   evidence is ungated because it only CHECKS it), and since the Layer-1
   pass it also passes `repositorySignals` and the plan's phase bands. So a
   workspace with at least three qualifying recorded outcomes IS backed by
   measurement in production. This framework still assembles evidence
   itself, leave-one-out per company, because its fixtures are synthetic and
   have no workspace to read from.

### Leave-one-out company history

For each fixture, evidence is derived via `deriveAiScaleEvidence` from the
**reference** outcomes of the **same company**, excluding the fixture being
scored. Below `AI_ACTUALS_MIN_SAMPLES` (3) that yields nulls and Layer 3
correctly reports `company_history_burn: unavailable`.

On the current corpus that produces 5 fixtures with a company-history check
and 5 without — a deliberate mix, so the report shows both the working
mechanism and the honest gap.

Evidence is meant to *check* an estimate, not move it. A per-fixture flag
`evidenceChangedForecast` records whether attaching evidence changed the
forecast numbers (it can, via `COMPANY_HISTORY_MISMATCH`'s revision hint),
and the suite asserts it is `false` for every committed fixture. If a future
fixture trips it, the report says so rather than silently scoring one
workload while reporting another's scale ledger.

---

## 4. What the current numbers do and do NOT prove

Current output (fixtures version 1.0.0, 10 fixtures, 3 companies):

| metric | N | median abs error | bias | range coverage |
|---|---:|---:|---:|---|
| Total tokens | 10 | 24.3% | −2.1% | 7/10 (% withheld, N<20) |
| Provider spend | 10 | 26.6% | −2.5% | 7/10 (% withheld, N<20) |
| Agent operating hours | 10 | 22.7% | −1.2% | no range forecast |

- Arithmetic reconciliation: **10 of 10**.
- Scale checked against same-company recorded history: **5 of 10**.
  Benchmark-only: **5 of 10**. Failed a scale check: **0**.
- Reconciled but scale unvalidated: **5 of 10**.
- **Passed every runnable scale check while materially mis-forecast: 3 of
  10.**
- Familiar shapes: median absolute cost error 24.0%. Unfamiliar (hold-out)
  shapes: 94.0%, with 0 of 2 inside the forecast range.

### What they prove

1. The metric code computes median error, signed bias, range coverage, and
   all six groupings, and gates every one of them on N.
2. The framework **moves** when a forecast is deliberately broken (section
   5), so it is not silently measuring nothing.
3. Reconciliation and scale credibility are genuinely independent readings:
   a 10-of-10 reconciliation rate coexists with 5 fixtures whose scale is
   backed by nothing measured and 3 whose forecasts passed every runnable
   check while being materially wrong.
4. `unavailable` survives all the way to the report. `repository_scale` and
   `comparable_completed_projects` are unavailable on 10 of 10 fixtures and
   are printed as such.

### What they do NOT prove

1. **Nothing about real-world forecast accuracy.** Every actual is
   authored. The 24.3% median error is the median of numbers a human chose;
   so is the −2.1% bias, and so is the finding that unfamiliar shapes are
   four times worse. These are properties of the authoring.
2. **The `agentHoursPerEffortHour = 2.0` benchmark is not validated by the
   corpus median agreeing with it.** The actuals were authored around the
   benchmark, so agreement confirms the fixture author. The ledger prints
   `CIRCULAR ON THIS CORPUS` on exactly this row.
3. **Coverage is a count, not a rate.** 7 of 10 is not "70% coverage" at
   this N and the report refuses to render it as one.
4. **Repository scale remains unmeasured** — the largest single term in the
   forecast (per-loop cached reads), with no signal anywhere in the system
   to check it against. No fixture can close this.
5. **The cache-read-under-retry convention remains unsettled** — worth about
   27% of the token total. Settling it needs per-request usage; fixtures and
   the product's actuals surface both record project totals.
6. **Model/provider breakdowns are confounded.** Model, provider, project
   type, and company are correlated in a 10-fixture corpus; a per-model
   error figure here cannot be attributed to the model.

---

## 5. The mis-forecast regression

`withEffortScaled(fixture, 10)` multiplies every packet's human-equivalent
effort by 10, leaving the item count and the recorded actual untouched. That
is exactly the defect the system is known to be blind to: the forecast is
proportional to AI effort-hours with gain 1.0.

Applied to `nw-payments-ledger`, the suite asserts:

**The error metrics move.**

- Forecast agent-hours ×10, forecast tokens ×10.
- Per-family absolute error goes from <0.5 to >5 (i.e. >500%), signed
  positive.
- Range coverage flips from inside to outside for both tokens and cost.
- Corpus-level median absolute error and max signed error both rise; the
  affected company's bias rises and the untouched company's is bit-identical.
- The rendered report *names* the defective fixture instead of averaging it
  away.
- The mirror injection (`0.1x`) drives every signed error below −0.8 —
  the metrics are directional, not magnitude-only.

**And the scale checks do not.**

- `burn_per_agent_hour`, `cost_per_agent_hour`, `bottom_up_vs_top_down`,
  and `agent_hours_proportionate` report **identical `passed` statuses
  before and after**, and all four declare
  `independentOfEffortEstimate: false`.
- Layer 3 as a whole never noticed: 0 failures, status not `unresolved`,
  reconciliation still true.
- Sharpest form: `company_history_burn` — the only check backed by recorded
  outcomes — **passed on the 10x-wrong forecast**, because burn per
  agent-hour is unchanged when only the hours are wrong.

If any of those four invariant checks ever starts moving under this
injection, the expectation must be updated deliberately: it would mean
Layer 3 gained a genuinely new scale axis.

---

## 6. Honesty ledger — benchmark vs calibrated vs missing

Rendered in every report; reproduced here with the current values.

| driver | today | measurable from a corpus? | status |
|---|---|---|---|
| `agentHoursPerEffortHour` | **benchmark** 2.0 (range 1.2–4.0) | yes, from `agentHours / aiEffortHours` | `measurable_from_corpus`, but **neither field is recorded by any product surface** |
| `tokensPerAgentHour` (sustained burn) | benchmark; Layer 3 anchor 500k (300k–900k) | yes, and recordable through the existing actuals surface | `measurable_from_corpus`; ran on 5 of 10 fixtures via leave-one-out |
| `tokensPerAiItem` | benchmark envelope [100k, 1B] | yes, needs `aiItems` | `measurable_from_corpus`; **not recorded today**; band so wide a 10x error can sit inside it |
| repository scale (per-loop cached context) | benchmark 50k tokens/loop, largest single share of the forecast | **no** | `not_measurable` — no VCS integration, no LOC / file-count / codebase-size input anywhere |
| cache-read scaling under retries | stated convention (retry ×1.3, review ×1.12 on non-cached only) | **no** | `not_measurable` — needs per-request usage; ~27% of the token total rides on it |

**Calibrated from company history today: nothing, because nothing has been
recorded** — not, as this section previously claimed, because the wiring is
missing. `scenario.ts` passes both `calibration` and `evidence`, so a
workspace with three qualifying recorded outcomes is calibrated and checked
against its own history. None has any. Every number the product currently
shows is benchmark-derived, for want of data rather than for want of a path.

**Superseded 2026-08-03 by the Layer-1 pass**, which closes two rows of the
table above:

- *repository scale* is no longer `not_measurable`. `repo-signals.ts` sizes
  the per-loop codebase context from aggregate repository metadata, so the
  largest term in the forecast now varies with the project. The MAPPING from
  codebase size to context remains a benchmark; the SIZE is a measurement.
- *the 10x effort error* is no longer invisible. `backlog_operating_hours`
  in `ai-topdown.ts` bounds operating hours per AI-assigned item against a
  complexity envelope keyed on the customer's own backlog, so a tenfold
  over-estimate now fails validation instead of passing every check. A
  tenfold UNDER-estimate is still invisible without a measured size signal,
  and that asymmetry is pinned by test rather than smoothed over.

**Still missing, in priority order:**

1. `aiEffortHours` and `aiItems` on recorded outcomes — without them the
   most load-bearing constant in the model cannot be measured, and the one
   scale check that is not effort-invariant cannot be keyed on measurement.
2. `evidence` wired into `scenario.ts` — until then, no production scale
   check is backed by anything measured.
3. A range on forecast agent-hours — the scale driver is the one quantity
   with no prediction interval, so its coverage cannot be scored.
4. Any repository signal at all.
5. Per-request usage records, to settle the cache-read convention.
6. Real recorded outcomes. Until at least three exist for a workspace, this
   framework will keep withholding every headline it computes — by design.
