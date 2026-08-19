# Agent D — Forecast architecture redesign from first principles (round 1)

Scope: map the production forecasting chain exactly as shipped, locate where
Experiment 4's errors enter it, and redesign the chain from the corpus
evidence. FREE analysis only. Production unchanged. All derived statistics are
reproducible with `packages/evals/scripts/scratch-d/agent-d-corpus-stats.mjs`
(reads `packages/evals/results/calibration/corpus-v1.json` only; n=14 runs,
12 confirmatory-eligible).

---

## 1. The current chain, mapped (diagram source)

Entry point: `inferAiWorkload` — `packages/core/src/plan/ai-usage.ts:806`,
which runs the seven Layer-1 stages via `runLayer1Pipeline`
(`ai-usage.ts:830-841`, stages in `packages/core/src/plan/layer1/`).

### 1.1 Inputs

| input | where it enters |
| --- | --- |
| Backlog packets with human-equivalent `effortHours` (Triplet) | `types.ts` `WorkPacket`; stage 3 `layer1/engineering-effort.ts` accumulates `aiAssignedEffort` |
| Assignments (`executionMode === "ai_generation"`, share) | `ai-usage.ts:808-811` |
| Repository signals (LOC, packages, monorepo) | `repo-signals.ts:89-126`; consumed at `token-burn.ts:145-147` |
| Company AI environment (models, limits, rates) | `ai-environment.ts:77-180` → concurrency cap, cost profile; never touches the token drivers |
| Benchmarks | `DEFAULT_AI_USAGE_BENCHMARKS`, `ai-usage.ts:307-322` |
| Optional measured-burn calibration | `ai-usage.ts:597`, applied `token-burn.ts:149-161` |

### 1.2 The multiplication chain (with the constants)

```
aiEffortHours  (stage 3: share-weighted human-equivalent hours of AI-assigned packets)
   |
   |  × agentHoursPerEffortHour {1.2, 2.0, 4.0}          ai-usage.ts:310
   |  floored by aiItemCount × MIN_AGENT_HOURS_PER_AI_ITEM (=1h)
   |                                                      layer1/constants.ts:20
   v
agentHours = max(aiEffortHours × 2.0, items × 1)          layer1/agent-intensity.ts:102-105
   |
   |  × loopsPerHourByComplexity {simple 10, medium 8, complex 6}
   |                                                      ai-usage.ts:311, token-burn.ts:142
   v
loops = agentHours × loopsPerHour                         ai-usage.ts:1020-1022
   |
   |  × perLoopTokens (uncached 6k, cachedRead 50k→repo-sized, tool 10k, output 2.5k)
   |       repo sizing: clamp(50k + 20k·log10(LOC/60k), 15k, 200k) × monorepo ≤1.25
   |                                                      ai-usage.ts:312-317,
   |                                                      repo-signals.ts:194-214, 244-279,
   |                                                      token-burn.ts:144-190
   |  × iteration multipliers on non-cached parts (1.3 × 1.12 = 1.456)
   |                                                      ai-usage.ts:319-320, token-burn.ts:163-175
   v
tokensByType / totalTokens (5-category partition)          ai-usage.ts:1180-1209
requests = loops × 1.456; contextPerRequest = inputSide/requests
                                                          ai-usage.ts:1240-1245
   |
   |  × pricing snapshot rates (input/output/cacheRead/cacheWrite per 1M,
   |     cache rates derived 10%/125% of input when absent)
   |                                                      ai-usage.ts:513-541, 1748-1770
   v
costUsd (Layer 2, deterministic)                           calculateAiCost, ai-usage.ts:1748
```

Duration/schedule outputs are deliberately informational: `calendarCapacityHours
= agents × activeHoursPerDay(8) × workingDays` (`layer1/execution-plan.ts:91-95`),
`executionDays = agentHours / (agents × 8)` (`agent-intensity.ts:108-109`).
Layer 3 (`computeTopDown`, `ai-topdown.ts:171-211`) checks the result against
`OPERATING_HOURS_PER_ITEM` (`ai-topdown.ts:85-92`), the repository-context
route (`repo-signals.ts:333-360`), company history, and schedule capacity;
`topDownBurnPerAgentHour` {300k, 500k, 900k} is the independent burn anchor
(`ai-usage.ts:321`).

### 1.3 Where Experiment 4's errors enter — precisely

Corpus, forecast/actual (F/A), all 14 runs:

| link | constant at fault | forecast | measured (corpus) | error |
| --- | --- | --- | --- | --- |
| **agent-hours** | `agentHoursPerEffortHour` expected **2.0** (`ai-usage.ts:310`, applied `agent-intensity.ts:102-105`) plus `MIN_AGENT_HOURS_PER_AI_ITEM` = 1h floor (`constants.ts:20`) | 2.0 h per effort-h | 0.0086–0.0278 h per effort-h, median 0.0115 | **F/A 72–231×, median 168× HIGH** (Exp-4 express: 131–174×) |
| **tokens per agent-hour** | `loopsPerHourByComplexity` 6–10/h (`ai-usage.ts:311`) — the RATE, not the sizes; also `topDownBurnPerAgentHour` 300–900k (`ai-usage.ts:321`) | burn ≈ 0.82–0.90 M/h | 11.3–33.4 M/h, median 17.3 M/h; 203–584 requests per active hour | **A/F 14–41×, median 23× LOW** (Exp-4 express: 26–30×) |
| **context per request** | repo mapping (`repo-signals.ts:194-214, 244-279`) | express 41,077; cba ≈67k | express median 51,152 (R_ctx **1.245**, SUPPORTED); cba medians 54,028–71,509 | **CORRECT** (within 2× band at both size points) |
| **total tokens** | product of the above | — | — | **F/A 3.3–12.8×, median 5.5× HIGH** — the two errors cancel by ~23× |

The cancellation is exact and structural: 168× (hours HIGH) ÷ 23× (burn LOW)
≈ 7.3× ≈ the residual token error. Equivalently: the chain's **implied request
count** (loops × 1.456 = 47–93 per task) is only 3.2–11.7× (median 5.8×) above
the measured 7–18 requests, and the per-request SIZE is nearly right (forecast
~57–84k vs measured 49–67k tokens/request). **Essentially all of the surviving
token error lives in the request-count link; almost none lives in the
per-request link.** Cost error is worse than token error (11.8–12.4× on
express) because the forecast composition is too fresh-input/output-heavy:
forecast 1.71–2.13 $/M vs measured 0.59–1.15 $/M — measured input side is
83.0–96.3% cache-read.

Nothing in Layer 3 could catch this: `OPERATING_HOURS_PER_ITEM` floors
(2–4 h/item) sit ~100× above measured hours per item (0.017–0.056), the burn
band's ceiling (900k) sits 12–37× below measured burn, and the two blind spots
point in opposite directions — the ledger's own bounds encode the same two
miscalibrated anchors that produced the error.

---

## 2. Proposed chain (first principles)

Principle: forecast the quantities the provider meters and the harness
measures — **requests and tokens-per-request** — and DERIVE time from
execution behavior. Keep a second, partially independent time-based path
whose disagreement with the first is REPORTED AND WIDENS THE BAND, never
silently netted. Every measured anchor is keyed to the regime that produced
it.

```mermaid
flowchart TB
  subgraph inputs [Inputs]
    WI["Work items: type, complexity,<br/>acceptance criteria count,<br/>human-effort as ORDINAL size prior"]
    REPO["Repository signals<br/>(LOC, packages, monorepo)"]
    REG["Regime key:<br/>modelId x agentVersion x harness tier"]
    HIST["Recorded actuals<br/>(per-request, per-run)"]
  end

  subgraph pathA [PATH A — consumption (PRIMARY)]
    NREQ["Requests per item N_req<br/>(scope prior -> request envelope;<br/>corpus: 7-18/item, med 10.5)"]
    CTX["Context per request<br/>repo mapping (RETAINED, validated<br/>R_ctx = 1.245)"]
    OUT["Output per turn<br/>(measured 426-1,728, med ~900)"]
    COMP["Input-side composition shares<br/>(measured: cache-read 83-96%)"]
    TOKA["Tokens_A = N_req x tokens/request<br/>by category (partition RETAINED)"]
    NREQ --> TOKA
    CTX --> TOKA
    OUT --> TOKA
    COMP --> TOKA
  end

  subgraph pathB [PATH B — time (SECONDARY, kept independent)]
    LAT["API latency per request<br/>(measured 4.8-16.6 s, med 10.4)"]
    TOOL["Tool/test runtime overhead<br/>(measured 6-21% of elapsed)"]
    HRS["ActiveHours_B = N_req x latency + overhead<br/>PLUS legacy route: effort x hours-per-effort-h<br/>(calibrated 0.009-0.028, regime-keyed)"]
    BURN["Measured burn band<br/>(11-33 M tokens/active-h, regime-keyed)"]
    TOKB["Tokens_B = ActiveHours_B x burn"]
    LAT --> HRS
    TOOL --> HRS
    HRS --> TOKB
    BURN --> TOKB
  end

  WI --> NREQ
  REPO --> CTX
  REG -. keys every measured anchor .-> pathA
  REG -. keys every measured anchor .-> pathB
  HIST -. calibrates .-> NREQ
  HIST -. calibrates .-> LAT
  HIST -. calibrates .-> BURN

  subgraph reconcile [Reconciliation — cancellation made visible]
    LEDGER["Link ledger: per-link ratio vs corpus<br/>(N_req, ctx/req, out/turn, latency, burn)"]
    DIVERGE{"Tokens_A vs Tokens_B<br/>within band?"}
    WIDE["Disagree -> published band WIDENS<br/>to convex hull + named divergence.<br/>Never averaged, never netted."]
    HEAD["Agree -> headline = Path A,<br/>band from quadrature spreads (RETAINED)"]
    DIVERGE -- no --> WIDE
    DIVERGE -- yes --> HEAD
  end

  TOKA --> DIVERGE
  TOKB --> DIVERGE
  TOKA --> LEDGER

  subgraph outputsG [Outputs]
    COST["Cost = SUM(category x pricing-snapshot rate)<br/>STRICT derivation, no other path (RETAINED)"]
    TIME["Active hours (from Path B derivation)<br/>Calendar duration: NOT claimed here"]
    ITEM["Per-item envelope<br/>{requests, tokensByCategory, activeHours} x regime<br/>-> hand-off to work-item AGGREGATOR<br/>(review/rework, human waits, calendar<br/>live THERE — unmeasured by corpus)"]
  end

  HEAD --> COST
  WIDE --> COST
  HRS --> TIME
  TOKA --> ITEM
  HRS --> ITEM
```

### The load-bearing change

`work-characteristics → requests → tokens-per-request → total tokens` becomes
the PRIMARY consumption model. Human-equivalent effort is demoted from a
multiplicand with hour units to an ORDINAL scope prior on the request
envelope (it helps pick the size bucket for N_req; it never multiplies
anything). Active time is DERIVED: `requests × per-request latency +
tool/test runtime` — not `effort × 2.0`.

---

## 3. Corpus-grounded justification, per link

Stability across all 14 runs (geoSD = exp(sd of ln x); lower = tighter link):

| candidate link | min | median | max | max/min | geoSD |
| --- | --- | --- | --- | --- | --- |
| **tokens per request** | 48,990 | 57,088 | 66,784 | **1.36×** | **1.097×** |
| median context per request | 47,437 | 59,925 | 71,509 | 1.51× | 1.120× |
| **requests per task** | 7 | 10.5 | 18 | **2.57×** | **1.301×** |
| requests per acceptance criterion | 1.33 | 1.83 | 3.60 | 2.70× | 1.349× |
| burn per active hour (M) | 11.35 | 17.26 | 33.42 | 2.94× | 1.400× |
| requests per active hour | 203 | 314 | 584 | 2.87× | 1.423× |
| api seconds per request | 4.84 | 10.36 | 16.57 | 3.42× | 1.492× |
| **active hours per effort-hour** | 0.0086 | 0.0115 | 0.0278 | 3.22× | 1.516× |
| requests per effort-hour | 2.00 | 5.00 | 9.00 | 4.50× | 1.577× |
| output per turn | 426 | 902 | 1,728 | 4.06× | 1.579× |

**Requests → tokens (Path A's spine).** Tokens-per-request is the tightest
quantity in the entire corpus (geoSD 1.097× — tighter than anything the
current chain multiplies), and it decomposes into two separately checkable
parts: context-per-request, which the retained repository mapping already
predicts within the validated 2× band at both size points (express 41,077
predicted vs 51,152 measured, R_ctx = 1.245; cba mapping ≈67k vs medians
54–71.5k), and output-per-turn (426–1,728, median ~900 — Exp-4's 747–908 on
express sits inside it). Composition is stable and measured: cache-read is
83.0–96.3% of input-side tokens, uncached input is negligible (≤1%). Cost
follows composition, which is why the current forecast's cost error (12×)
exceeds its token error (6×) — Path A prices measured shares instead of
benchmark shares.

**Is requests-per-task more stable than hours-per-effort-hour? Yes, and more
importantly it is more stable than requests-per-effort-hour.** Requests per
task: 2.57× spread, geoSD 1.301×. Active-hours per effort-hour: 3.22×, geoSD
1.516×. Requests per effort-hour: 4.50×, geoSD 1.577× — the WORST key in the
table, because the 4-effort-hour/2-item task (ignorerules) took 8–11 requests,
no more than the 2-effort-hour tasks (7–18). Request count scales with scope
STRUCTURE (items, criteria: 1.3–3.6 requests per acceptance criterion, geoSD
1.349×), sub-linearly with effort. That is the empirical basis for demoting
effort to an ordinal prior rather than keeping it as a multiplier under a new
constant.

**Time derived, not assumed (Path B).** Active hours reconstruct from
execution behavior: API latency 4.8–16.6 s/request (median 10.4) plus non-API
overhead 6.0–21.5% of elapsed (tool/test runtime — scales with acceptance
command count and suite runtime, both recorded per task). Check:
`requests × apiS/req ÷ 3600 + overhead` reproduces measured activeAgentHours
by construction on the corpus (apiDurationHours is 78–94% of elapsed on all
14 runs). The legacy `effort × multiplier` route survives INSIDE Path B as a
second time estimate, with the multiplier calibrated (0.0086–0.0278, median
0.0115, regime-keyed) — kept precisely so Path B retains a component that
does not share N_req with Path A.

**Why two paths must stay partially independent.** Experiment 4's lesson in
this corpus's numbers: hours 168× HIGH and burn 23× LOW netted to a 5.5×
token error that every hour-ratio check in Layer 3 was structurally blind to
(`ai-topdown.ts:85-92` hour envelopes and `ai-usage.ts:321` burn band are the
same two wrong anchors restated as bounds). In the proposed chain the link
ledger reports each link's ratio against its corpus anchor separately, and
Tokens_A vs Tokens_B disagreement beyond a stated band WIDENS the published
interval to the convex hull with the divergence named. Cancellation can still
happen inside a path; it can no longer happen invisibly across the headline.

**Regime keying.** Every measured anchor above is a property of
(claude-sonnet-5 × agent 2.1.226/2.1.232 × local_same_agent). The corpus
carries `modelId` and `agentVersion` on every record; the chain keys every
calibrated constant on that tuple. Out-of-regime forecasts fall back to
labeled benchmarks with widened spread — a model/agent upgrade must not
silently inherit another regime's burn or latency.

**Long-horizon hand-off (interface only).** Layer 1 emits a per-work-item
envelope: `{requests, tokensByCategory, activeHours, apiLatency}` triplets +
regime + provenance. The aggregator — not designed here — owns everything the
corpus explicitly does NOT measure (its own notes: review/rework burden and
calendar-duration-with-humans "do not exist rather than being zero"):
review-response iterations, human wait time, cross-item context reuse,
calendar scheduling. The current retry/review multipliers (`ai-usage.ts:319-320`)
move there: measured turns already contain within-session retries, so keeping
them per-request would double-count.

**Cost.** Strictly `Σ tokensByCategory × pricing-snapshot rate` — unchanged
mechanism (`calculateAiCost`, `ai-usage.ts:1748`), now fed measured
composition. Corpus check: measured cost/token (0.59–1.15 $/M) is exactly
reproduced by the four category totals at snapshot rates, so the derivation
needs no new degrees of freedom.

---

## 4. Retained / replaced / demoted

**Retained (validated or structurally sound):**
- Repository → context mapping, `repo-signals.ts:194-279` — the one validated
  link (R_ctx 1.245). Unit renamed per-loop → per-request.
- Five-category token partition + provider-line mapping
  (`AI_TOKEN_CATEGORIES`, `ai-usage.ts:424-464`) and Layer 2 pricing
  (`ai-usage.ts:1748`).
- Driver provenance discipline (`ai-drivers.ts`) and the measured-vs-benchmark
  labeling rules; calibration/accuracy separation (`accuracy.ts`,
  `calibration.ts`).
- Quadrature spread combination (`combineIndependentSpreads`,
  `ai-conditioning.ts:391-403`).
- Layer 3's multi-route pattern and honesty ledger (`ai-topdown.ts`) — with
  routes re-anchored (below).
- Work-metering principle (calendar never drives consumption) — carried over
  unchanged into Path A.

**Replaced (falsified by measurement):**
- `agentHoursPerEffortHour` {1.2, 2, 4} (`ai-usage.ts:310`) as the primary
  driver — measured 0.0086–0.0278. Survives only as Path B's calibrated,
  regime-keyed time route.
- `loopsPerHourByComplexity` 6–10/h (`ai-usage.ts:311`) — measured 203–584
  requests per active hour; also resolves the loops-vs-turns definitional gap
  (Exp-4 §7): "loop" was never a measured unit, `implementerApiRequests` is.
- `MIN_AGENT_HOURS_PER_AI_ITEM` = 1h (`constants.ts:20`) as a physical floor —
  measured 0.017–0.056 h/item. Becomes a minimum-requests-per-item floor (~7).
- `topDownBurnPerAgentHour` {300k, 500k, 900k} (`ai-usage.ts:321`) — measured
  11.3–33.4 M/h. Replaced by the regime-keyed measured band.
- `OPERATING_HOURS_PER_ITEM` envelopes (`ai-topdown.ts:85-92`) — re-anchored
  as requests-per-item envelopes (corpus: 4–18 per item).

**Demoted:**
- Human-equivalent effort: multiplicand → ordinal scope prior on N_req.
- Retry/review multipliers (`ai-usage.ts:319-320`): per-request model →
  aggregator-level review model (unmeasured; stays a labeled benchmark there).
- `ai-conditioning.ts` hours conditioning: already shelved; stays shelved
  (its spread machinery is retained).
- `activeHoursPerDay`/calendar capacity: already informational; unchanged.

---

## 5. Migration considerations

1. **No constant tweaks in place.** The invariance tests
   (`layer1.invariance.test.ts`) pin the current chain bit-exactly — correct
   behavior. The new chain is a new driver-key set, not a retune: extend
   `AI_DRIVER_KEYS` (`ai-drivers.ts:89-109`) with `requestsPerItem`,
   `contextPerRequest`, `outputPerRequest`, `apiLatencyPerRequest`,
   `burnPerActiveHour`; retire `loopsPerAgentHour`/`freshContextPerLoop`-era
   keys behind a schema version bump.
2. **Shadow mode first.** Compute Path A/B alongside the production chain,
   emit both in structured evidence, and score both against every future
   corpus run before the headline switches. The corpus's `inputsDigest` pins
   old forecasts; new-chain forecasts get fresh digests in new result files —
   corpus-v1 stays immutable.
3. **Gating.** All calibrated anchors go through the existing approval-gated
   correction path and sample-size floors (pattern:
   `MIN_REPOSITORY_CONTEXT_OBSERVATIONS`, `repo-signals.ts:412`;
   `calibration-tiers.ts`). Regime key becomes part of the calibration record;
   in-regime n≥3 before a measured anchor replaces a benchmark.
4. **Layer 3 re-anchoring.** `backlog_operating_hours` →
   `backlog_requests_per_item`; add a `path_divergence` route reporting
   Tokens_A/Tokens_B with the widening rule; keep `repository_context`,
   `company_history_per_item`, `schedule_capacity` as-is.
5. **Honest limits to carry on the tin.** n=14, 4 tasks, 2 repos, 2–4
   effort-hour single items, one model family, no human review loop.
   Sub-linearity of requests in effort rests on one 4-hour task (3 runs).
   The request envelope for large items is UNVALIDATED — the scope prior must
   carry wide bands above the measured size range, and Path A/B divergence is
   expected to widen forecasts there, which is the design behaving correctly,
   not a defect.
6. **Vocabulary.** Rename per-loop → per-request throughout surfaces;
   `contextPerRequestTokens` already exists (`ai-usage.ts:741, 1243`) and
   becomes the primary driver rather than a derived check.

Reproduction: `node packages/evals/scripts/scratch-d/agent-d-corpus-stats.mjs`.
