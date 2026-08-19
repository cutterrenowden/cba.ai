# Baseline — the three-layer AI-consumption system as it stands at `b4e73b7`

Branch `accuracy/layer1-calibration`, cut from `b4e73b7` with a clean tree.
This document is **written before any code changed**. Everything in it was
read out of the source or produced by running the engine as committed; the
prompt's description of the system was treated as a set of hypotheses, and
each is marked confirmed, refined, or rejected below.

Suites on the untouched tree, so later runs have something to be compared
against: core 324 · contracts 23 · api 242 · evals 239 · ai 24 · pricing 17
· db 14 · client 578 · marketing 79. (`api` needs `DATABASE_URL`; `db`
needs a generated Prisma client. Neither was installed on this machine —
see §11.)

---

## 1. What Layer 1 actually receives

`inferAiWorkload(inputs: AiWorkloadInputs)` —
`packages/core/src/plan/ai-usage.ts:634`. Exactly nine inputs:

| Input | Type | Who supplies it |
|---|---|---|
| `templateId` | string | the composition template the candidate was generated from; only `"ai_heavy"` is treated specially |
| `packets` | `WorkPacket[]` | the customer's backlog, after LLM/heuristic profiling |
| `assignments` | `Assignment[]` | the engine's own staffing decision (`executionMode: "ai_generation"` marks AI work) |
| `durationWeeks` | `Triplet` | the scheduler's output |
| `agentQuantity` | number | AI resources staffed on the plan |
| `modelId` | string? | the AI resource's model |
| `benchmarks` | `AiUsageBenchmarks`? | `DEFAULT_AI_USAGE_BENCHMARKS` unless a cost config overrides |
| `calibration` | `{ tokensPerAgentHour }`? | median of this workspace's recorded actuals, gated |
| `revision` | 4 knobs | Layer 3 only, never a caller |

**What it does NOT receive, and this is the whole problem:** anything about
the repository, the codebase, the company's tooling, the model's context
window, the project's class, or any comparable project. `WorkPacket`
(`types.ts:24`) carries `effortHours`, `aiSuitability`, `reviewIntensity`,
`category`, `securitySensitivity`, `dependencies`, `priority` — and no size
signal beyond human-equivalent effort-hours.

## 2. What Layer 1 infers, and where each number comes from

| Value | Formula / source | Origin |
|---|---|---|
| `agents` | `min(agentQuantity, maxConcurrentAgents=4)` | benchmark cap over a customer-derived count |
| `activeHoursPerDay` | `8` | **benchmark constant** |
| `workingDays` | `ceil(durationWeeks.expected × 5)` | derived from the schedule |
| `aiEffortHours` | Σ `packet.effortHours.expected × assignment.share` over AI assignments | derived from customer backlog |
| `agentHours` | `max(aiEffortHours × 2.0, aiItemCount × 1)` | **benchmark** `agentHoursPerEffortHour` |
| `calendarCapacityHours` | `agents × 8 × workingDays` | informational only, never a cap |
| `loopsPerHour` | `{simple:10, medium:8, complex:6}` chosen by mean `reviewIntensity` | **benchmark**, band **derived** |
| `loops` | `agentHours × loopsPerHour` | derived |
| per-loop `uncachedInput` | 4k / 6k / 10k | **benchmark** |
| per-loop `cachedRead` | 30k / 50k / 80k | **benchmark** — described in-code as "repository context re-read per loop" |
| per-loop `cacheWrite` | `0.12 × cachedRead` | **benchmark** fraction |
| per-loop `tool` | 6k / 10k / 18k | **benchmark** |
| per-loop `output` | 1.5k / 2.5k / 4k | **benchmark** (includes billed reasoning) |
| `retryDebugMultiplier` | 1.15 / 1.30 / 1.55 | **benchmark** |
| `reviewIterationMultiplier` | 1.05 / 1.12 / 1.25 | **benchmark** |
| `modelMix` | `[{ modelId, share: 1 }]` | **hard-coded single entry** — a real mix is not expressible |
| calibration scale | `measuredBurn / benchmarkBurn`, applied uniformly to all five per-loop sizes | **company history**, when ≥3 plausible recorded outcomes exist |

Provenance today is a flat `assumptions: Array<{ text, source }>` where
`source ∈ {benchmark, company_history, customer_input, derived,
pricing_snapshot}` — a **sentence**, not a structured field, and attached to
the plan, never to a phase. The public contract adds
`workloadDrivers` (`packages/api/src/planning-map.ts:32`) with ten rows
carrying `{key, label, value, unit, origin, reason}` — but these are
**synthesised at the API boundary from the finished workload**, not emitted
by Layer 1, they are scalars with no range, and they are plan-level.

**Nothing is measured by default.** On a workspace with no recorded
outcomes — which is every workspace today — every number above is a labeled
benchmark, and the surfaces say so.

## 3. What Layer 2 calculates

`calculateAiCost` (`ai-usage.ts:880`) is a pure multiplication: five token
categories × four rates, an enterprise discount, internal compute
(`agentHours × rate`), and a subscription allocation (`workingDays / 21`
months × monthly × attribution). It emits `attributedTotal` and
`incrementalTotal` separately so committed spend does not double-count.
`reconcileAiUsage` (`:1003`) recomputes both totals from the five lines, so
`reconciles === false` genuinely means the parts stopped adding up.

The category partition is sound and well defended: tool traffic is a
disjoint category billed at the input rate, `billedInputTokens =
uncachedInput + tool` is the figure an invoice would show, and
`ai-usage.partition.test.ts` perturbs one benchmark knob at a time and
requires exactly one output category to move.

## 4. What Layer 3 validates

`validateAiEstimate` (`:1167`) produces up to 20 failure codes. The
`scaleChecks` ledger (`buildScaleChecks`, `:1501`) reports 13 methods, each
declaring `independentOfEffortEstimate`. Measured against the source:

| # | Method | Declared independent | Actually moves under a 10× effort error? |
|---|---|---|---|
| 1 | `burn_per_agent_hour` | no | no — a ratio; error divides out |
| 2 | `cost_per_agent_hour` | no | no — same |
| 3 | `bottom_up_vs_top_down` | no | no — both sides multiply the same `agentHours` |
| 4 | `agent_hours_proportionate` | no | no — a ratio |
| 5 | `tokens_per_work_item` | **yes** | **numerically yes, practically no — see §5** |
| 6 | `context_window_fit` | yes | no — per-request context is effort-invariant |
| 7 | `cache_mix` | yes | no — a share |
| 8 | `retry_modeled` | yes | no — a multiplier |
| 9 | `provider_rate_sanity` | yes | no — about rates, not volume |
| 10 | `token_partition` | yes | no — about arithmetic, not scale |
| 11 | `company_history_burn` | no | no — burn per hour is unchanged when only the hours are wrong |
| 12 | `comparable_completed_projects` | yes | **unavailable on every workspace** |
| 13 | `repository_scale` | yes | **unavailable on every workspace** |

So of thirteen methods, **one** is even nominally keyed on a quantity the
effort estimate cannot move, and two more are permanently unavailable. The
system's own module header says this plainly; the finding here is that the
one exception does not work either.

## 5. Hypotheses — confirmed, refined, rejected

Each was tested against the committed engine, not against the prior report.

### H1. "A 10× error in a major effort assumption can pass the ratio-based checks." — **CONFIRMED, and worse than reported.**

Run against the spec's own anchor fixture (ai_heavy, 8 items, 4 agents,
5-week schedule), varying only per-item effort-hours:

```
                agentHours   tokens     cost      validation   scale checks
truth (50h)          800     530.8M   $1,036.72   passed 0 fail  10 passed / 3 unavailable
10x inflated (500h) 8,000   5,307.9M  $10,367.23  passed 0 fail  10 passed / 3 unavailable
10x deflated (5h)      80      53.1M     $103.67   passed 0 fail  10 passed / 3 unavailable
```

Every one of the thirteen ledger rows reports a **byte-identical status** in
all three runs. The forecast moves by a factor of 100 across the range and
not one check notices.

### H2. "`tokens_per_work_item` is the check that catches it." — **REJECTED.**

The module header (`ai-usage.ts:148`) claims this bound "does move" under an
order-of-magnitude effort error. It moves, and it does not fire. Sweeping
the effort scale factor on the same fixture:

```
factor   effort/item   tokens/item    validation
0.001    0.05 h            0.17M      passed (after 1 revision)
0.005    0.25 h            0.66M      passed
0.1      5 h               6.63M      passed
1        50 h             66.35M      passed          <- truth
10       500 h           663.49M      passed
15       750 h           995.23M      passed
16       800 h         1,061.58M      TOKENS_PER_ITEM_OUT_OF_RANGE
```

The bound is silent across a **3,000× window** and only fires past ~15×
inflation. Downward it never fires at all: `MIN_AGENT_HOURS_PER_AI_ITEM`
floors `agentHours` at one hour per AI item, so tokens-per-item bottoms out
at ~0.66M — over six times the 100k floor — no matter how small the effort
estimate becomes. The floor that exists to stop the workload collapsing to
nothing also **blinds the only backlog-keyed scale check to every
under-estimate.** That interaction is not documented anywhere.

### H3. "Repository/codebase scale is not available, and repository context is a large share of consumption." — **CONFIRMED, with the share measured.**

On the reference case:

| category | expected tokens | share |
|---|---|---|
| cached context re-read | 320.0M | **60.3%** |
| tool traffic | 93.2M | 17.6% |
| fresh input | 55.9M | 10.5% |
| cache write | 38.4M | 7.2% |
| output | 23.3M | 4.4% |

The 60.3% line is `perLoopTokens.cachedRead = 50,000`, a constant. Searches
across `packages/{core,api,contracts}` and `apps/client/src` for `repoUrl`,
`repository`, `linesOfCode`, `fileCount`, `codebaseSize`, `sourceFiles`
return **no input, no field, and no plumbing** — only the display label
`repository_scale: "the size of the codebase agents read"`, which always
renders as "No data". A 5,000-line service and a 5-million-line monorepo
produce the identical forecast.

### H4. "Synthetic fixtures can pass the runnable checks while being materially wrong." — **CONFIRMED, and the framework already measures it.**

`packages/evals/src/ai-accuracy/` computes
`scalePassedWhileForecastMateriallyWrong` and reports 3 of 10. The framework
is honest about itself: no headline accuracy claim is emitted while every
outcome in the corpus is authored, and a relabelling test proves the gates —
not the metrics — are what change when real telemetry arrives.

### H5. "~690M predicted tokens reconcile but cannot be justified." — **CONFIRMED.** The arithmetic is exact and pinned; the justification chain terminates in `agentHoursPerEffortHour = 2.0` and `cachedRead = 50k`, neither of which has a citation, a measurement, or a project attribute that varies it.

### H6. "Layer 1 does not emit per-phase driver ranges with provenance." — **CONFIRMED.** `AiWorkload` has no phase dimension at all. `derivePlanPhases` (`phases.ts:163`) exists and produces 1–6 dependency-aware phases, but it runs *after* the AI estimate in `evaluatePlan` (`scenario.ts:1150` then `:1172`) and the two never meet.

### H7. "The company AI environment and the three-way project choice are unimplemented." — **CONFIRMED, and the gap is worse at the UI.** `AiCostProfile` exists in contracts and reaches Layer 2, but **there is no UI to edit it**: `aiCostProfile` appears in zero files under `apps/client/src`, and it is absent from the downloadable context-import template. Meanwhile `AiOperatingPlan.tsx` tells the customer three times to "enter them in the AI cost profile" and links to a page that has no such field. The project-level control is a two-state `Available / Not available` select.

### H8. "`scenario.ts` passes neither calibration nor evidence to `estimateAiUsage`." — **REJECTED. This is stale documentation.** `scenario.ts:1088-1100` passes both, on the two deliberately different routes described at `:59-76` (calibration gated on plausibility because it *changes* the estimate; evidence ungated because it only *checks* it). `accuracy-framework.md` §3 item 3 and `packages/evals/src/ai-accuracy/metrics.ts` still assert the opposite. The code is right and the docs are behind it.

### H9. "The revision loop can rescale burn into a plausible-looking number." — **REJECTED as a live defect; already fixed.** `estimateAiUsage:1777` prioritises shape repairs (`floor_loops`, `floor_iterations`, `cap_agent_hours`) ahead of `target_burn`, and `MAX_CONTEXT_TOKENS_PER_REQUEST` catches an inflated prompt independently of the benchmarks.

### H10. "Numeric customer-facing confidence scores are gone; internal vocabulary is gone." — **CONFIRMED with two exceptions.** `RecomputeForm.tsx:85` still renders the label `Effort multiplier` on the advanced panel, and `AiOperatingPlan.tsx:569` renders the link text `Provide measured burn or contract rates in company context`. Also: the banned-vocabulary test exists for the dashboard and the capacity board but **not** for the analysis result page.

## 6. What is visible to the customer today

`AiOperatingPlan.tsx` renders, un-collapsed: the expected consumption
sentence with range, the expected compute cost with range, a pricing-source
paragraph, a three-label honesty ledger (**Measured / Assumed / To improve
it**), validation wording when not `passed`, the model line, every engine
assumption with a source chip, an agent-operating-hours explainer, and a
five-line cost table with a reconciliation sentence. Behind one disclosure:
the token-type table, a footer identity line, and the 13-row scale-check
ledger with plain-language method names.

Two dead ends found in the rendered product:

1. The estimate repeatedly instructs the customer to enter rates "in the AI
   cost profile". **That surface does not exist.**
2. The honesty ledger asks the customer to "Record the actual agent hours
   and provider token usage against a completed analysis". `ActualsPanel.tsx`
   offers *AI supervision hours* and *AI provider spend (USD)* — **there is
   no field for token counts and none for agent hours.** The one input that
   would close the system's most load-bearing gap cannot be entered.

## 7. Why the scale question cannot currently be answered

Every route to an independent answer is blocked by a missing input, not by
a missing formula:

| Route | Blocked by |
|---|---|
| agent-hours × measured burn | burn is measurable, but `agentHours` shares the error, so the product is unchanged |
| repository scale | no repository signal exists |
| comparable completed projects | no corpus exists |
| backlog scale | exists, but the band is 10,000× wide and floored (§5, H2) |
| company history | measurable and wired, but ratio-based, so effort-invariant |
| provider billing | recordable in principle; no token or agent-hour field on the actuals form |

**The single highest-value change is to give Layer 3 a top-down estimate
that does not multiply `agentHours`.** Backlog size, repository size, and
project duration are all quantities the effort estimate cannot move, and
two of the three are obtainable safely.

## 8. Layer 2 regression surface

Anything that changes Layer 1's outputs moves: 12 golden files in
`packages/evals`, 49 contract fixtures stamped with `SCHEMA_VERSION`
(`1.10.0`), and `PLAN_ENGINE_VERSION` (`plan-engine-v11`), whose stated rule
is that output changing for identical inputs — including purely additive
fields — bumps the string. Goldens are regenerated, never hand-edited.

## 9. Ownership map for the work that follows

Chosen so no two workstreams write the same file:

| Owner | Files |
|---|---|
| Layer 1 + repository signals | `core/src/plan/ai-usage.ts`, `ai-phases.ts` (new), `repo-signals.ts` (new), `phases.ts` (extract banding only) |
| Layer 3 + adversarial tests | `core/src/plan/ai-validation.ts` (new), `ai-usage.adversarial.test.ts` |
| Accuracy + calibration | `evals/src/ai-accuracy/*`, `core/src/plan/ai-actuals.ts` |
| Customer surfaces | `apps/client/src/app/planning/**`, `e2e/*` |
| Contracts + API boundary | `contracts/src/plan.ts`, `api/src/planning-map.ts` |

## 10. What this baseline does not claim

It does not claim the current forecast is wrong. It claims the system
**cannot tell** whether it is wrong, that the one check advertised as being
able to tell does not fire in the range that matters, and that the largest
single term in the forecast is a constant no project attribute varies.

## 11. Environment notes

`node_modules` and the Prisma client were absent on this machine; `pnpm
install` and `pnpm db:generate` were run. Port 5432 was already held by a
container belonging to a different checkout, so a **separate** Postgres was
started on 5433 for this branch's tests rather than sharing that database.
One client test (`NewAnalysisForm`) failed on the first run and passed on
re-run at 578/578 — a timing flake, not a product defect, and it is
recorded here so a later green run is not mistaken for a fix.
