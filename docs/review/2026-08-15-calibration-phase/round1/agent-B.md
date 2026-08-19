# Agent B — Long-horizon aggregation: how 14 ninety-second measurements should (and must not) become a Q4 forecast

Round 1, calibration phase, 2026-08-15. Agent B (long-horizon project model).
Evidence base: `packages/evals/results/calibration/corpus-v1.json` (14 measured
observations, 12 confirmatory-eligible), the production plan engine in
`packages/core/src/plan/` (read: `layer1/pipeline.ts` and all seven stages,
`ai-drivers.ts`, `ai-topdown.ts`, `ai-conditioning.ts`, `capacity.ts`,
`timeline.ts`, `cost.ts`, `calibration-tiers.ts`, `ai-usage.ts` benchmarks),
and the large-plan invariant battery (`packages/evals/src/large-plan.test.ts`,
fixtures 16/104/320 packets). All analysis is FREE; nothing here changes
production. Production calibration remains DEFERRED per the 2026-08-10 phase
verdicts; this document is architecture for the aggregator, not a retune.

---

## 1. What the corpus actually measures

Fourteen runs, four task groups, two repositories, one model
(claude-sonnet-5), one agent harness (Claude Code 2.1.226/2.1.232), one
review shape (none — an automated evaluator, whose usage is recorded
separately and never added to implementation numbers).

| Task group | n | items | active h (range) | impl tokens | burn M tok/h | scope |
|---|---|---|---|---|---|---|
| cba-changesurface (backend_feature, 2h) | 3 | 1 | 0.0187–0.0194 | 570k–635k | 30.4–33.4 | 1.0 |
| cba-globtoregexp (test_expansion, 2h) | 5 | 1 | 0.0386–0.0556 | 502k–977k | 11.3–20.1 | 0.8 |
| cba-ignorerules (backend_feature, 4h) | 3 | 2 | 0.0346–0.0430 | 510k–735k | 13.2–17.1 | 1.0 |
| express-utils (test_expansion, 2h) | 3 | 1 | 0.0230–0.0306 | 353k–533k | 15.3–17.4 | 1.0 |

Errors against the frozen forecasts: agent-hours 72–231x HIGH on every run;
tokens 3.3–12.8x HIGH on every run; implied burn 14–41x LOW (forecast
0.58–0.82M tok/h vs measured 11.3–33.4M).

**The single most important structural fact for aggregation** — a log-space
decomposition of the hour error across the 14 runs:

- shared offset: e^5.07 ≈ **159x** (every run, both repos, both task types)
- between-task-group dispersion: sd(ln) ≈ 0.40 → **x/÷1.5**
- within-task run-to-run dispersion: sd(ln) ≈ 0.12 → **x/÷1.13**

The error is almost entirely a single project-level multiplier, not
per-item noise. Exp-4's preregistered cross-repo holdout said the same thing:
a correction fitted on cba transfers to express (hours 5.09→0.45 median log
error). Whatever is wrong is wrong the same way for every item that shares a
model, harness, and forecasting chain. **Independent-error aggregation is
empirically falsified for this system.**

Second structural fact: `elapsedHours === activeAgentHours` on all 14 rows,
exactly. The harness runs one continuous session; the measurement contains
**zero calendar information**. The corpus's own notes say it precisely:
"Review/rework burden and calendar-duration-with-humans are NOT measured by
any current run; those columns do not exist rather than being zero."

Third: scope shortfall is task-correlated, not stochastic. All five
globtoregexp runs delivered exactly `completedScopeFraction: 0.8` (with
acceptance commands passing). A model that treats completion as an
independent per-item coin flip is wrong; the miss replicates deterministically
given the task.

What one observation *is*, therefore: a draw from the distribution of **one
agent attempt** at a small (≤4h human-equivalent), pre-specified,
single-repo, single-session, review-free, integration-free work item, given
a fixed (model, harness, repo) triple. That is the only unit the corpus can
calibrate. Everything above that unit is currently a benchmark.

## 2. What production does today (the layers, verified in code)

The chain (`layer1/pipeline.ts`): backlog packets + assignments →
(3) effort band from the backlog's own estimates → (4) AI-addressable share
= AI-assigned hours / total hours; items carry `aiSuitability` 0–1 and
`executionMode: human | ai_generation`; policy keeps security-sensitive work
human → (5) execution plan: staffed agents capped at `maxConcurrentAgents: 4`,
`activeHoursPerDay: 8`, calendar capacity as *information never a driver* →
(6) agent-hours = AI effort × `agentHoursPerEffortHour` (2.0, band 1.2–4.0),
floored at `MIN_AGENT_HOURS_PER_AI_ITEM` = 1h/item → (7) tokens = agent-hours
× burn (loops/hour × five-way per-loop partition; retry 1.3 × review-response
1.12 on non-cached components).

The schedule (`timeline.ts`) is a real DAG machine: greedy list scheduling
with resource leveling; review chains run serially after execution and
consume declared reviewer h/week (`declaredReviewHoursPerWeek`, dedicated
review lanes); `reviewerBound` is a measured counterfactual (re-run at 4x
review capacity, material only if ≥15% and ≥0.5wk comes off);
`reviewCapacityToMeetDeadline` bisects to the minimal capacity; AI weekly
delivery capacity is 20 effort-h/agent-week (8×5/2.0). `capacity.ts` has the
absorption ceiling: reviewer h/week vs the review load of full-AI execution
(`reviewFraction` = 0.05 + 0.15×intensity ≈ 10% at default;
`avgReviewHoursPerAiPacket` = 3). Cost adds coordination (k=0.05 ×
communication pairs × weeks) and rework (probability × 0.3 of labor+AI-fix)
for humans. `large-plan.test.ts` pins: adding work never shrinks a plan; a
dependency chain is not parallelized away by agents; AI speed cannot move
routing/human labor/review; agent count leaves tokens untouched; 20→200
identical items scale near-linearly (9–11x tokens at 10x items).

So the *skeleton* for long-horizon forecasting — backlog decomposition,
dependency/critical-path waits, reviewer capacity, human/AI routing,
calendar-vs-consumption severance — already exists and is largely right in
shape. What is broken for long horizons is (a) the measurement-bearing
consumption chain (both anchors falsified in opposite directions: hours ~159x
high, burn ~14–41x low, partially cancelling into 3.3–12.8x token error),
and (b) the uncertainty calculus (triplets combined either fully-correlated
via `T.mul` or fully-independent via `combineIndependentSpreads` quadrature —
the measured correlation structure is neither).

## 3. The naive extrapolation, worked, and why each step is wrong

Take the seductive arithmetic: median measured attempt ≈ 0.025 active hours,
~0.6M tokens, ~$0.45. A 200-item Q4 program "therefore" costs:

> 200 × 0.025h = **5 agent-hours**; 200 × 0.6M = **120M tokens ≈ $90**;
> at 4 agents, elapsed ≈ **under one working day**.

Five agent-hours for a quarter. The absurdity is informative because every
missing term is a specific model component:

1. **Specification is unmeasured human work.** Each corpus task arrived with
   a human-authored statement, 5–6 acceptance criteria, and 3–4 runnable
   acceptance commands. Authoring those is exactly the decomposition work a
   Q4 program spends weeks on, and it appears in no measured column.
2. **Review does not appear.** No run was human-reviewed. Under production's
   own operating assumption (`human_review_of_every_change`), 200 items at
   even 1–3 review h/item is 200–600 reviewer-hours — at a typical 10
   declared review h/week, **20–60 weeks of reviewer-bound calendar**. At
   measured agent speed a single agent running 8h/day would emit ~160–400
   reviewable changes per day; review demand exceeds any real supply by 2–4
   orders of magnitude. The binding constraint of an agent-heavy program is
   review absorption, not compute.
3. **Rework/iteration is unmeasured.** The 1.12 review-response multiplier is
   a benchmark; the corpus is single-shot-accepted by construction and can
   say nothing about review rounds or post-review attempts.
4. **Dependencies serialize.** The DAG floor (pinned by large-plan property 3)
   means elapsed ≥ critical-path length regardless of agent count.
5. **Integration is absent.** Every run touched one repo area with no
   concurrent writers; merge conflicts, cross-item re-verification, and
   end-of-phase integration have zero observations.
6. **The tail is censored.** Only tasks that fit one clean session exist in
   the corpus. No abandonment, no multi-session context re-establishment
   (H_sess is explicitly unresolved), no human-unblocking events.
7. **Scope changes.** Item count at week 12 is not item count at week 0;
   unmeasured, and the 0.8-scope runs show silent partial delivery besides.
8. **Size does not extrapolate.** Exp-3 measured tokens ~flat from 2h→4h
   authored size (requests 8–11, ~57–67k tokens/request unchanged; only
   output scaled). That is evidence the tasks sat inside single-session
   capacity — not evidence that a 3-week epic costs what a 2h ticket costs.
   The fitted per-attempt distribution has a domain of validity and the Q4
   program is mostly outside it.
9. **Correlation.** Summing 200 independent draws would shrink relative
   spread by √200 ≈ 14x. The measured structure (shared 159x offset,
   ±13% idiosyncratic) means the program-level error is essentially ONE
   draw of the shared factor. √n narrowing at project scale is a lie.
10. **Calendar ≠ Σ active hours.** elapsed==active is an artifact of the
    harness. A project's calendar is waits: review queues, human decisions,
    dependency chains, deploys. Production already severs
    calendar↔consumption (correctly, twice defended); the aggregator must
    additionally refuse ever to present summed agent time as a duration.

## 4. Proposed aggregation architecture: seeded Monte Carlo over a hierarchical attempt model, with the scheduler in the loop

### 4.1 Unit of aggregation: the attempt, not the effort-hour

The corpus calibrates `tokens_per_attempt`, `active_hours_per_attempt`,
`cost_per_attempt` for AI-suitable items inside the measured support. The
long-horizon model should be built from work items UP:

```
per AI item i:   attempts_i = 1 + rework_i(review rounds) + retry_i
                 tokens_i   = Σ_attempts  M · R_repo · T_type · S_size(i) · ε_ia
                 activeH_i  = Σ_attempts  (analogous, sharing the same factors)
per human item:  existing human effort/cost model (untouched by the corpus)
project:         tokens = Σ tokens_i + integration items + scope-added items
                 calendar = DAG schedule(activeH_i, review service times,
                            reviewer capacity, agent concurrency, human capacity)
```

with a hierarchical (random-effects) correlation structure:

| Factor | Scope | Evidence today | Treatment |
|---|---|---|---|
| `M` model/harness/estimator systematic | shared by ALL items in a project | the 159x offset; n=1 (model,harness) config — effectively ONE draw | widest term; does NOT average away; sampled once per replicate |
| `R_repo` repository context/behavior | shared per repo | 2 repos; R_ctx = 1.25 within [0.5,2]; log mapping supported | sampled once per repo per replicate |
| `T_type` task-type | shared per type cluster | 2 types, same token regime (R2) | small; once per type per replicate |
| `S_size` item-size mapping | per item, deterministic in features | falsified-flat inside 2–4h; unknown above | inside support: ~1; outside support: benchmark envelope, wide |
| `ε_ia` idiosyncratic per-attempt | independent | measured: sd(ln) ≈ 0.12–0.33 (within-task token max/min 1.11–1.94) | the ONLY term allowed to shrink as √n |

This is the corpus's own shape: within-task ±13% (hours) to ±25% (tokens),
between-task ×/÷1.5, shared ×159. Today the shared factor's *distribution*
is unmeasured (one model, one harness — one draw), so its spread must be a
labeled benchmark with the honesty ledger saying so; its *existence* is the
best-measured fact in the whole program.

### 4.2 Rework, review, and the capacity loop

Each AI item passes review with probability q per round; each failed round
adds (a) a rework attempt at fraction f of a first attempt's tokens
(f, q unmeasured — labeled benchmarks until pilot data exists; the current
1.12/1.3 multipliers become the degenerate expectation of this loop), and
(b) another review service time. Review service time per item (benchmark:
`avgReviewHoursPerAiPacket` = 3; `reviewFraction` ~10% of effort) enters the
existing scheduler's review chains. Crucially, **agent utilization becomes an
output, not an input**: with review capacity binding at measured agent speed,
agents idle between review turnarounds, so `activeHoursPerDay: 8` is a
ceiling, never an achieved rate. The absorption ceiling
(`computeAbsorptionCeiling`) is promoted from a side report to the throughput
governor: items/week ≈ reviewer h/week ÷ review h/item bounds program
velocity, and therefore calendar.

### 4.3 Parallelism and calendar

Keep the pinned semantics exactly: parallel agents shorten elapsed where the
DAG and review capacity allow, and never change tokens (large-plan property
3; per-seed invariant in the MC). Calendar comes ONLY from running the
existing greedy DAG scheduler inside each replicate, fed with that
replicate's per-item active hours and review service times. The current
three-pass optimistic/expected/pessimistic scheduling is the
perfect-correlation special case; the MC replaces it with honest mixed
correlation. Elapsed for an AI item = tiny active time + review latency ×
rounds + dependency waits — dominated by the human terms, as it should be.

### 4.4 Scope change and integration

Scope change: a program-level multiplicative process on item count (or an
arrival rate of new items per week), sampled per replicate; unmeasured,
benchmark-labeled, and surfaced in the sensitivity report. Integration:
modeled as generated work items (per dependency-cluster verification items,
end-of-phase integration items) so it flows through the same attempt/review/
schedule machinery rather than as a naked multiplier — the same discipline
`ai-conditioning.ts` applies (argue direction from mechanism, don't fit to
the fixture author).

### 4.5 Mechanics

- Seeded PRNG (`packages/evals/src/rng.ts` pattern); byte-identical replay;
  golden-corpus determinism preserved.
- ~1,000–5,000 replicates; per replicate: draw shared factors → per-item
  attempt loops → one scheduler pass. The greedy pass is near-linear; the
  320-packet fixture at 1k replicates is tractable in evals. If needed:
  full scheduler on a stratified ~200 draws + surrogate for the rest.
- Outputs: marginal P50/P90 for tokens, cost, agent-hours, calendar weeks,
  and **delivered-scope fraction** (a first-class output — see the 0.8 runs),
  plus a variance decomposition: what share of the P90/P50 width comes from
  the shared factor, the repo/type factors, idiosyncratic noise, and each
  unmeasured benchmark term. That decomposition IS the honesty surface, in
  the same spirit as the driver provenance ledger.
- Compatibility degenerate case: correlations→1 and distributions collapsed
  to triplet endpoints must reproduce today's triplet arithmetic; run the
  large-plan invariant battery per-seed.

### 4.6 What survives of production, and what does not

Survives (and should be reused, not rebuilt): backlog decomposition +
policy/routing + `aiSuitability`/`addressableShare`; the DAG scheduler with
review lanes, the reviewerBound counterfactual, and the deadline bisection;
the absorption ceiling; the five-way token partition and cache-read dominance
(validated at 83–94% measured); the logarithmic repo-context mapping (H-map
supported); calendar↔consumption severance; the large-plan invariants;
provenance/evidence-tier discipline (`MIN_OBSERVATIONS_FOR_TIER = 3`,
recency weighting); `combineIndependentSpreads` as the ε-term special case.

Does not survive at long horizon: the time-anchored chain (effort-h × 2.0 ×
burn/h) as the measurement-bearing path — both anchors falsified in opposite
directions; endpoint-triplet propagation as the aggregation calculus (needs
the explicit correlation split above); `MIN_AGENT_HOURS_PER_AI_ITEM` as an
*hours* floor under any recalibrated anchor — the sandbox already showed a
small hours anchor forced through the 1h floor explodes tokens 42–245x; at
measured speeds the floor must be re-based to consumption per item (tokens),
with the schedule floor argued separately; `activeHoursPerDay = 8` as an
achieved utilization; the √n range-narrowing in `calibration-tiers.ts`
(0.75/√n) without a correlated-error floor — thirty observations that share
one model do not shrink the shared factor's uncertainty at all.

## 5. Extrapolation guardrails (enforceable as invariants/tests)

- **G1 Domain-of-validity gate.** Corpus-fitted distributions apply only to
  items inside the measured support (≤~4h human-equivalent, single-repo,
  pre-specified acceptance, AI-suitable, this model+harness). Items outside
  draw from labeled benchmark envelopes (`OPERATING_HOURS_PER_ITEM` style).
  Every forecast must report the share of program effort priced from
  measurement vs benchmark. A program with 5% measured coverage must say so.
- **G2 Calendar floor.** Project elapsed ≥ max(DAG critical path including
  review service times, total review hours ÷ declared reviewer capacity).
  Summed active-agent-hours is NEVER presented as, or allowed to imply, a
  duration. (The corpus contains zero calendar evidence; elapsed==active is
  the harness, not the world.)
- **G3 Correlation floor.** Program-level P90/P50 must never fall below the
  P90/P50 of the shared-factor distribution alone. Forbid √n narrowing of
  any component that shares a model/harness/repo across items. The 159x
  offset is one draw of that factor; the effective sample size for it is 1,
  not 14.
- **G4 Unmeasured ≠ zero.** Rework, review latency, integration,
  coordination, scope change enter as labeled wide benchmarks, never as
  zero, and never silently become "measured" (corpus note: the columns do
  not exist rather than being zero; `calibrateValue` tier rules already
  encode the discipline).
- **G5 Scope is an output.** Model delivered-scope fraction per item
  (task-correlated, per the 5/5 globtoregexp replication of 0.8); 200 items
  × 0.8 is 40 items of silent scope loss that "all acceptance passed" would
  have hidden.
- **G6 Anchor coupling.** Any recalibration of hours must move burn in the
  same change (they are one measurement seen twice); recalibrating either
  alone through the per-item floor is the known 20x–245x token-inflation
  trap (V1/ sandbox findings — do not re-learn).
- **G7 Evidence hygiene.** Only confirmatory-eligible observations feed fits
  (12 of 14; auth-5 exclusions honored); evaluator/harness usage never joins
  implementation numbers; corpus-v1 is immutable; holdouts stay group-aware.

## 6. Unmeasured components and minimum data needs

| Component | Corpus evidence | Status | Minimum data to first-measure |
|---|---|---|---|
| Per-attempt tokens/hours/cost (small items) | 14 runs, 2 repos, 4 groups | MEASURED (thin: 1 model, 1 harness) | 3rd repository (repo holdout unlock); more task groups |
| Within-task stochastic spread | 3–5 reps/group | MEASURED | — |
| Repo context scaling | R_ctx 1.25 ∈ [0.5,2], 2 repos | PARTIAL | 3rd repo at a different size class |
| Task-type effect | 2 types, same regime | WEAK | more types |
| Size scaling beyond 4h | flat 2h→4h; nothing above | UNMEASURED above support | 1h point (polarity) and a >4h multi-session task (H_sess) — both need owner grants; zero slots open |
| Shared-factor distribution | one (model,harness) draw | UNMEASURED (n=1) | second model and/or harness version under identical freeze |
| Review latency & rounds | none (no human review occurred) | UNMEASURED | pilot instrumentation: PR opened→first review, rounds/PR, review minutes; ≥3 projects / ~30 PRs for a tier |
| Rework tokens (post-review attempts) | none | UNMEASURED | session↔PR↔review-round linkage in the ledger |
| Integration/merge overhead | none (single-writer runs) | UNMEASURED | multi-item run with ≥2 dependent items landing on one trunk |
| Multi-agent interference | none (single agent) | UNMEASURED | 2-agent concurrent run on disjoint then overlapping surfaces |
| Scope change | none | UNMEASURED | backlog snapshots across a pilot program's weeks |
| Calendar-with-humans | none (elapsed==active artifact) | UNMEASURED | wall-clock first-session→merged per item in a real workflow |
| Human-owned work | out of corpus scope by design | N/A here | existing human model; separate evidence stream |

The cheapest high-value additions, in order: (1) review-round/latency
instrumentation on any real assisted repo — it prices the binding constraint
of every agent-heavy plan; (2) a third repository — it unlocks the
repository holdout and tightens R_repo; (3) the >4h multi-session task — it
is the only way to measure H_sess, which gates everything above the current
size support. All paid items require new owner grants; slots are 8/8
consumed and expansion is forbidden.

## 7. Honest summary

The corpus proves the inner loop is cheap, fast, and fairly repeatable — and
proves, via the 159x shared offset, that forecast error at project scale is
correlated, not diversifiable. A long-horizon forecast built by multiplying
the measured attempt by an item count is wrong by construction, in both
directions at once: it overstates nothing about compute (which really is
~$0.45/attempt here) and omits everything a quarter actually spends —
specification, review, rework, integration, waits, scope drift — all of
which are humans and calendar, none of which any current run measures. The
right architecture keeps production's backlog/DAG/review-capacity skeleton,
replaces the falsified time anchor with per-attempt distributions, adds an
explicit three-level correlation structure sampled by a seeded Monte Carlo
with the scheduler inside the loop, and guards the domain of validity so a
90-second express task can never silently price a Q4 program.
