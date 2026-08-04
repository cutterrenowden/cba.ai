# Layer 1 accuracy pass — making the AI-consumption forecast checkable

Branch `accuracy/layer1-calibration`, cut from `b4e73b7` with a clean tree.
Local commits only: nothing pushed, merged, deployed, or rebased; no
production secrets touched; `apps/marketing` and every outreach file
untouched.

The one-sentence version: **the architecture and the validation coverage
improved materially, and predictive accuracy remains unproven until real
company outcomes are collected.** That is the honest verdict and this
report does not dress it up.

---

## 1. Branch and starting commit

| | |
|---|---|
| Branch | `accuracy/layer1-calibration` (already checked out, clean) |
| Starting HEAD | `b4e73b7` — confirmed by `git rev-parse`, not assumed |
| Engine version | `plan-engine-v11` → **`plan-engine-v12`** |
| Public schema | `1.10.0` → **`1.11.0`** (additive) |

Environment notes: `node_modules` and the Prisma client were absent and were
installed. Port 5432 was held by a container belonging to a different
checkout, so a **separate** Postgres was started on 5433 rather than sharing
that database.

## 2. Baseline — the three layers as they stood

Written before any code changed and committed separately
(`docs/review/2026-08-03-layer1-calibration/baseline.md`, commit `9e0b459`).

**Layer 1** (`inferAiWorkload`) took nine inputs — template, packets,
assignments, duration, agent count, model, benchmarks, calibration, and
Layer 3's revision knobs. It knew nothing about the repository, the
codebase, the company's tooling, the project's class, or any comparable
project. Every operating number was a labeled benchmark; provenance existed
as prose sentences, at plan level, with no ranges.

**Layer 2** (`calculateAiCost`) was and remains a pure multiplication with
an exactly reconciling five-category partition. It was not the problem.

**Layer 3** (`validateAiEstimate`) produced 20 failure codes and a 13-method
ledger in which `unavailable` was already a first-class outcome — a genuinely
good design that could not answer the one question that mattered.

## 3. Hypotheses — confirmed, refined, rejected

Each was tested against the committed engine rather than against the prior
report.

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | A 10× effort error passes the ratio checks | **Confirmed, and worse** |
| H2 | `tokens_per_work_item` is the check that catches it | **Rejected** |
| H3 | Repository scale unavailable; repo context a large share | **Confirmed, share measured** |
| H4 | Synthetic fixtures pass while materially wrong | **Confirmed; already measured** |
| H5 | ~690M tokens reconcile but cannot be justified | **Confirmed** |
| H6 | Layer 1 emits no per-phase driver ranges | **Confirmed** |
| H7 | Company AI environment unimplemented | **Confirmed, worse at the UI** |
| H8 | `scenario.ts` passes neither calibration nor evidence | **Rejected — stale doc** |
| H9 | The revision loop can rescale burn into a plausible number | **Rejected — already fixed** |
| H10 | No numeric confidence, no internal vocabulary | **Confirmed, two exceptions** |

The two refinements are the useful ones.

**H1 is worse than reported.** Running the spec's own anchor and varying
only per-item effort:

```
                agentHours   tokens     cost        validation   ledger
truth (50h)          800     530.8M   $1,036.72    passed        10 passed / 3 unavailable
10x inflated (500h) 8,000   5,307.9M  $10,367.23   passed        10 passed / 3 unavailable
10x deflated (5h)      80      53.1M     $103.67   passed        10 passed / 3 unavailable
```

A hundredfold span of forecast, and every one of the thirteen ledger rows
reported a **byte-identical status** in all three runs.

**H2 is rejected outright.** The module header named
`tokens_per_work_item` as the one bound that moves under an
order-of-magnitude effort error. It moves and it does not fire: its
envelope spans 100k to 1e9 tokens per item, so it was silent from 0.005× to
15×. Downward it can **never** fire, because `MIN_AGENT_HOURS_PER_AI_ITEM`
floors operating hours at one per item and pins tokens-per-item near 0.66M
whatever the effort estimate says. The guard against a collapsed workload
also blinded the only backlog-keyed check to every under-estimate. That
interaction was undocumented.

**H8 is rejected as stale documentation.** `scenario.ts:1088-1100` passes
both calibration and evidence, on two deliberately different routes. The
framework doc and `metrics.ts` both asserted the opposite. Corrected.

**H7 is worse than stated at the UI.** The estimate told the customer three
times to enter rates "in the AI cost profile" — a surface that did not
exist in the UI and was absent from the import template. The honesty ledger
asked them to record agent hours and token usage; the outcomes form had a
field for neither.

## 4. Layer 1 changes

`inferAiWorkload` now emits, alongside everything it emitted before:

- **`phases: AiPhaseWorkload[]`** — per phase: AI effort, item count,
  concurrency, complexity band, operating hours, loops, and tokens by
  category, over the **same** partition the customer's timeline is drawn
  from. `derivePhaseBands` was extracted from `phases.ts` so both callers
  use one function and the two surfaces cannot name different phases.
- **`driverSet: AiDriver[]`** — nineteen drivers, each carrying a range, an
  origin from a closed eight-value union, the source and its date, why this
  value for this project, whether it says anything about this company, and
  the single factor most likely to move it.
- **`driverProblems`** — structural defects, raised by Layer 3 as
  `DRIVER_INTEGRITY`. `companySpecific` is derived from `origin` rather than
  set by hand, so a benchmark cannot be labeled company history.
- **`repository`** — what the codebase reading was, or that there was none.

Two drivers are deliberately marked `unresolved` rather than invented.
**Reasoning tokens**: every model in this project's pricing snapshot bills
reasoning inside output, so it is not separable and a split would be a
number with no source. **Tool, tool-result and test-output volume**: the
standard lists these as three drivers; providers bill them on one line and
nothing this system records distinguishes them, so they are reported as one
measured-together category with that stated.

### The defect this work caught in itself

The first implementation computed each phase's loop rate from its own items
and made the plan total the sum of phases. Better modeling, and wrong: phase
bands come from the **schedule**, so a plan stretched by review waits
re-banded into a different complexity mix and the token forecast moved. That
is the calendar driving consumption — the defect v5 shipped, v7 half-fixed
in one direction, and v8 closed.

The pinned duration-independence test caught it, which is exactly what that
test is for. Phases now **decompose** the plan total rather than determining
it, with the residue landing on the last phase so the parts sum to the whole
exactly rather than to within a float. Per-phase complexity is still measured
and reported — it tells a reader which phase is demanding — but it does not
set that phase's rate, because nothing derived from the schedule may.

**Consequence: no pinned number moved.** Operating hours, loops, tokens and
cost are computed exactly as in v11, and the golden corpus is unchanged apart
from the additive fields.

## 5. Repository and codebase signals

`repo-signals.ts` sizes the per-loop codebase context from aggregate
metadata. The mapping is logarithmic in lines of code, anchored so the
pre-existing 50,000 constant is reproduced exactly at a mid-sized service,
bounded at 15k and 200k, with a saturating cross-package premium.

A **linear** mapping was rejected deliberately: it would have made a 5M-line
monorepo forecast 100× a 50k-line service for identical work, replacing one
indefensible constant with an indefensible slope. The logarithm is the claim
that the working set grows with the *neighbourhood* of a change, not with
the repository.

What is measured is the codebase **size**; what remains a benchmark is the
**mapping** from size to context. Both are labeled that way in the driver
that carries them.

`@cba/integrations/repository` walks a checkout locally and returns counts
only. The exclusions are the load-bearing part and are tested as such: the
fixture tree carries 74,000 lines of `node_modules`, `dist`, `coverage`,
lockfiles and minified bundles around 280 lines of real source, and the
extractor must return 280. Counting the noise would classify every small
service as a very large codebase.

The policy guarantee is tested the only way that means anything: the output
is serialised and searched for paths, filenames, dependency names and source
lines. None appear, and there is no field to put them in.

**Status: no live GitHub, GitLab or Bitbucket integration exists and this
pass does not add one.** What exists is the contract, the extractor
interface, the local filesystem implementation, a fixture provider, the
company-context field, the API path on create and recompute, and the Layer 1
and Layer 3 consumption. A hosted-provider extractor would implement the same
interface and nothing else would change. Also unimplemented:
`changedLinesLast90Days` (needs commit history) and `changeSurfaceFileCount`
(needs a backlog-to-code link) — declared and left undefined so they read as
"not known" rather than as zero.

## 6. Company AI environment

`CompanyAiEnvironmentSchema` covers approved tools and models, deployment
kind, per-model rates, commercial terms (discount, committed spend, reserved
capacity, internal inference), operating limits (concurrency, project and
team spend), handling policy (source-code boundary, restricted data classes,
required review, deployment restrictions) and telemetry sources. The project
answers one three-way question: use approved tools, restrict further, or no
AI.

`resolveAiPosture` maps that onto the four things the engine already
consumes, under one rule that is enforced rather than trusted: **a project
may only restrict.** Model lists are intersected with the approved set;
concurrency and spend take the minimum; source-code handling can only be
tightened and the type has no value that loosens it; when both the posture
and the legacy flag have an opinion, the stricter wins. A restriction that
leaves no usable model turns AI **off** and says so.

**Absent means unchanged.** A workspace that has configured none of this
resolves to exactly today's behaviour, which is what lets it ship before any
customer has filled it in.

**Status: contracts and resolution only.** No UI for editing the
environment, no enforcement of spend limits against live usage, no
per-provider routing of individual items.

## 7. Layer 2 regression verification

Layer 2 was not changed. Verified by:

- 374 → 414 core tests green, including the pre-existing partition,
  reconciliation and monotonicity suites untouched.
- The reconciliation fixture — the stored payload of a rendered analysis,
  690,027,520 tokens to $898.49344 — still reconciles exactly.
- No golden moved. The plan-level arithmetic is bit-identical to v11.
- The phase table sums to the plan headline **exactly**, per token category
  and per band, asserted with `toBe` rather than `toBeCloseTo`.

## 8. Layer 3 independent validation

`ai-topdown.ts` adds routes keyed on quantities the effort estimate cannot
move. There are exactly four such quantities in this system and it uses all
of them: the AI-assigned **item count**, the **profiled complexity** of that
work (review intensity, not effort), the **size of the codebase**, and this
company's own **measured consumption**.

| Route | Independent | Available today |
|---|---|---|
| `backlog_operating_hours` | yes | always |
| `repository_context` | yes | with a connected repository |
| `company_history_per_item` | yes | with ≥3 recorded outcomes carrying `aiItems` |
| `schedule_capacity` | yes | always (reported, never a rejection) |
| `comparable_completed_projects` | yes | never — no corpus exists |

`backlog_operating_hours` bounds agent operating hours per AI-assigned item
against a complexity envelope (simple 2–250, medium 3–500, complex 4–900).
The anchor at 100 hours/item passes; at 1,000 it fails.

It keys on item **size**, not project size, and there is a test for exactly
that: 500 ordinarily-sized items consuming 50,000 operating hours passes
cleanly, while the same total work in 25 epic-sized items does not.

The floors sit just above `MIN_AGENT_HOURS_PER_AI_ITEM`, deliberately: that
floor is what made the old backlog-keyed bound unable to fire downward at
all, so a floor of 3 catches an estimate collapsed onto it while staying
quiet on genuinely small work.

### Which failures carry a repair, and why almost none do

The rule: **repair only when the route measured the same quantity the repair
would change.**

`repository_context` qualifies — it measures the codebase context carried per
loop, which is exactly what a burn revision rescales.

`company_history_per_item` does **not**, despite being the better-evidenced
check. A forecast at a tenth of measured tokens-per-item could be an effort
error or a burn error and this route cannot tell which. Rescaling burn to
close the gap was implemented, tested, and removed: it reached the right
total with a per-loop context ten times too large — a correct headline
resting on a fabricated interior.

`backlog_operating_hours` does not either, on the rule
`TOKENS_PER_ITEM_OUT_OF_RANGE` already followed: it has measured nothing, it
has noticed that the effort estimate and the item count cannot both be right.
Capping hours to the nearest bound would publish a number chosen by a
benchmark to quiet a validator.

Both therefore end `unresolved`, with the range widened, the reason stated,
and the input that would settle it named.

`schedule_capacity` is reported and never rejects an estimate: v8's rule is
that elapsed calendar time does not change what agents consume, and letting a
schedule the work outgrows reject the forecast would be the same mistake
wearing a validator's hat.

### The honest gap, pinned rather than smoothed over

A 10× **under**-estimate is invisible from the backlog alone. Five items at
10 hours each is an ordinary small project; five at 104 is an ordinary larger
one, and nothing about an item count distinguishes them. Only a measured size
signal closes it, and there is a test showing the same defect caught the
moment this company's recorded tokens-per-item exists.

That asymmetry is the strongest argument for recording actuals, and it is
why the outcomes form gained token, agent-hour, `aiEffortHours` and `aiItems`
fields this pass.

## 9. Examples of validation failures and revision routing

| Injected defect | Detected | Layer | Reason | Repair | Terminates |
|---|---|---|---|---|---|
| 10× effort inflation | yes | 1 | 1,000 h/item vs 500 ceiling | none — reported | `unresolved`, 0 revisions |
| 10× effort deflation, no evidence | **no** | — | — | — | `passed` (honest gap) |
| 10× effort deflation, with history | yes | 1 | 0.1× measured tokens/item | none — reported | `unresolved` |
| Measured burn contradicting a 2.4M-line codebase | yes | 1 | context vs repository | `target_burn` | `revised`, bounded |
| Burn entered as 500 not 500k | yes | 1 | outside sustained band | `target_burn` | `revised` |
| Per-loop context ×10⁶ | yes | 1 | beyond any context window | none of its own | `revised` via burn |
| Retry ×1.0, review ×1.0 | yes | 1 | no rework modeled | `floor_iterations` | `revised` |
| Loops collapsed to one per task | yes | 1 | fewer loops than items | `floor_loops` | `revised` |
| Cache read priced above input | yes | **2** | never a premium | none | `unresolved` |
| Cache written more than read | yes | 1 | never amortizes | none | `unresolved` |
| Rates all zero, no internal compute | yes | 2 | prices real work at $0 | none | `unresolved` |
| Doubled retries | n/a | — | raises, never lowers | — | monotone |
| Expensive model mix | n/a | — | raises, never lowers | — | monotone |
| Schedule outgrown 3× | reported | — | staffing fact | never rejects | `passed` |

Every probe asserts the same five things: detected, right layer named,
structured reason, a specific revision **or** reporting as the correct
answer, and safe termination inside the bounded loop.

## 10. Accuracy dataset and metrics

The completed-project record now carries pre-execution context (with an
`unknownAtForecastTime` leakage guard), the company AI environment, backlog
characteristics, repository signals, and actuals by model and token type,
plus internal compute, duration, tool usage, review and rework hours, scope
changes and data provenance. Datasets are separated into
`synthetic_adversarial`, `benchmark_fixture`, `real_historical` and
`holdout_evaluation`, asserted rather than conventional.

Metrics added for positive, skewed usage: **MdAPE**, **WAPE**, **median
absolute log-ratio error** with its fold equivalent, **within 1.25× / 1.5× /
2×**, **median interval width**, and grouping by **token scale** alongside
the existing company / project type / strategy / model / provider /
familiarity.

Two findings the new metrics produced immediately:

- **WAPE 37.2% against MdAPE 24.3% on tokens** (+12.9 points), and 35.9%
  against 22.7% on agent-hours. Large projects *are* forecast worse, and a
  median alone was hiding it.
- **The forecast band is 3.1925× wide on all ten fixtures** — one distinct
  value across every company, type, strategy and size. Band width is a
  function of the benchmark triplets and carries no project information while
  looking exactly like project-specific uncertainty.

## 11. Synthetic versus historical evidence

Unchanged and non-negotiable: **every fixture is synthetic and hand-authored,
and this repository contains no company telemetry.** No headline accuracy
claim is emitted at any sample size while the corpus contains no recorded
outcome. The report's five readings — arithmetic correctness, structural
validation coverage, synthetic performance, historical backtest, unresolved
uncertainty — are rendered as separate sections that are never summed, and
reading 4 states that the historical backtest is *empty, not zero, not
passing, not pending*.

`scalePassedWhileForecastMateriallyWrong`, honestly, **before and after**:
corpus-level **3 of 10, unchanged** — the committed fixtures' forecasts are
bit-identical and no check fails on them. On the *injected* fixture it moved
**true → false**. The blindness narrowed; it did not close.

## 12. Calibration-loop changes

`calibration-tiers.ts` attaches a tier, a sample count, a recency window and
a width to every calibrated value. Tiers: `recent_measured`, `team`,
`company`, `project_type`, `global_benchmark`.

Three rules, each with a test that would catch its violation:

1. **A tier is earned, never asserted.** Below the floor the value falls
   through and says so, which makes "company history" impossible to claim on
   a workspace that has none.
2. **One project is an anecdote.** There is a test that a single completed
   project cannot move a benchmark — the most damaging overfit available
   here, because the first customer to record anything would otherwise
   reshape the model around themselves. Two do not move it either.
3. **Recent evidence outranks old evidence without erasing it.** Weighting is
   exponential in age rather than a cutoff; a fourteen-month-old project
   still counts at about a third of last month's weight. A hard window would
   throw away the only evidence most workspaces have.

Ranges widen as evidence thins — `value × (1 ± 0.75/√n)`, floored at 15% —
so width is a function of the evidence rather than a constant that looks like
precision. Medians throughout, weighted rather than averaged, so one export
mis-logged by a factor of a thousand cannot move the answer. No clock:
reading `Date.now()` would break the determinism the golden corpus depends
on.

## 13. Defects found and fixed in code this pass did not set out to touch

**The AI cost profile was dropped on every recompute.**
`recomputePlanningAnalysis` never restored `aiCostProfile`, so a customer who
entered negotiated rates lost them the moment they changed any input: v1
priced at their discount, v2 at the published one, with no warning and no
diff line. Found because an agent's fixture carried a 15% discount and the
create side read 105.7457664 against the replay's 124.406784 — exactly
1/0.85 apart. Fixed by reading from the pinned context snapshot, so it
replays rather than re-reads.

**`schedule_capacity` mis-declared its own independence.** It claimed
`independentOfEffortEstimate: false` and demonstrably moved under an
effort-only injection; the accuracy framework caught the contradiction
generically. The flag means "can this move", not "does it always", so it now
says true. Under-selling a working check makes the independent-route count
read lower than it is.

**Two driver ranges could invert** under adversarial benchmark overrides, and
were caught by the new `DRIVER_INTEGRITY` check on its first run.

## 14. Files changed

Engine: `core/src/plan/` — `ai-usage.ts`, `ai-topdown.ts` (new),
`ai-drivers.ts` (new), `repo-signals.ts` (new), `ai-environment.ts` (new),
`calibration-tiers.ts` (new), `phases.ts`, `scenario.ts`, `version.ts`, plus
six test files.
Contracts: `plan.ts`, `ai-environment.ts` (new), `context.ts`,
`ai-usage-actuals.ts`, `version.ts`, 49 fixture stamps, 3 regenerated
fixtures.
API: `planning.ts`, `planning-map.ts`.
Integrations: `repository/extract.ts` (new) + tests.
Evals: `ai-accuracy/` — `skew-metrics.ts` (new), `metrics.ts`, `report.ts`,
`fixtures.ts`, tests, regenerated artifact.
Client: covered in §15.
Docs: `baseline.md` (new), this report, `accuracy-framework.md` corrections.

## 15. Customer inputs and result usability

### Inputs — two dead ends closed

The estimate told the customer three times to enter rates "in the AI cost
profile". **That surface did not exist**: `aiCostProfile` appeared in zero
files under `apps/client/src` and was absent from the downloadable import
template. It now has a form on the company-context page, submitting through
the existing import path so there is one write path, one permission gate and
one audit event; the template carries a worked example; and unsupplied cache
rates render as `Derived — $0.30 per million (10% of your input rate)` so a
customer can see what they are overriding.

The honesty ledger asked the customer to "record the actual agent hours and
provider token usage against a completed analysis". **The outcomes form had a
field for neither.** It now has a closed-by-default section for total tokens,
active agent-hours, AI-assigned effort-hours, AI-assigned item count,
execution loops, retried loops, the usage period, and the token-type
breakdown. Every field optional, nothing defaulting to zero, validated
through the existing contract rather than a reimplementation.

`aiEffortHours` and `aiItems` were added to `AiUsageActualsSchema` to carry
them. Those two are why this matters: everything else there measures what
agents CONSUMED, and these measure what they were GIVEN to do. Their ratio is
`agentHoursPerEffortHour` — the benchmark the whole forecast is proportional
to with gain 1.0, which no surface has ever been able to record.

### Result — measured before and after

Measured with `apps/client/scripts/measure-result-page.mjs` on **one
identical analysis at both ends**, files restored to `HEAD` for the "before":

| | visible words, default view | visible H2/H3 |
|---|---|---|
| before | **2,662** | **8** |
| after | **2,201** | **6** |

−461 words and −2 sections, while roughly 120 words of newly required honest
content went IN — so about 580 words came out.

Rendered order: recommended approach (why this plan, start with, then, stays
human, not delivered) · phase-by-phase timeline with owners, AI's role and
per-phase cost · AI usage and cost · cost, completion, bottleneck and next
action with the six-field levers · compare plans · collapsed assumptions and
manage groups.

Two sentences are now in the default view because a reader cannot judge the
figure without them:

> No repository is connected and no codebase size was declared, so the
> largest single term here — the code context re-read every loop — is a flat
> benchmark that no attribute of this project varied.

> 2 methods that an error in the effort estimate could not move put this
> project between 200 million and 900 million tokens. The figure above sits
> inside that range.

Deleted outright: the "of N independent checks, M could not run" sentence —
most of that N are ratios that cannot disagree, so counting them implied a
scrutiny that never existed. Also duplicated per-phase risk chips, per-phase
owner lines naming the same people every time, and two card-level
explanations restating the label above them. Merged rather than deleted:
"What remains uncertain" into collapsed assumptions, "What could change this
recommendation?" into Compare plans.

`RecomputeForm` had seven `… multiplier` labels, including the `Effort
multiplier` the baseline flagged. All seven now say what they do.

## 18. Remaining limitations

Carried forward honestly. The first three are the ones that matter.

1. **Predictive accuracy is still unproven.** Every fixture in the corpus is
   synthetic and hand-authored, and this repository holds no company
   telemetry. The framework withholds every headline accuracy claim at every
   sample size while that is true, and the historical-backtest section reads
   EMPTY — not zero, not passing, not pending.

2. **A 10× UNDER-estimate is still undetectable on a workspace with no
   recorded outcomes.** Measured, not assumed: the framework injects it and
   reports that nothing catches it. `company_history_per_item` catches it the
   moment three outcomes carry a measured tokens-per-item. The gap is a
   missing input field, not a missing algorithm — Layer 3 already has the
   check and reports it `unavailable` for want of data.

3. **`agentHoursPerEffortHour = 2.0` is still an uncited benchmark** and the
   forecast is still directly proportional to it. The two fields that would
   let it be measured (`aiEffortHours`, `aiItems`) now exist on the contract
   and on the outcomes form; nothing has been recorded into them yet.

4. **The repository-to-context mapping is a benchmark.** The codebase SIZE is
   now measured; how that size maps to tokens per loop is a labeled
   assumption, logarithmic and bounded, calibrated against nothing.

5. **No live repository integration.** Contract, extractor interface, local
   filesystem implementation, fixture provider, company-context field, API
   path and engine consumption all exist. A hosted-provider extractor does
   not. `changedLinesLast90Days` and `changeSurfaceFileCount` are declared
   and left undefined rather than defaulted.

6. **The company AI environment has no editing UI.** Contracts and resolution
   only; spend limits are represented and not enforced against live usage;
   per-provider routing of individual work items is not implemented. The AI
   *cost profile* did get a UI this pass; the environment did not.

7. **The forecast band is 3.1925× wide on every fixture** — one value across
   every company, project type, strategy and size. It is a function of the
   benchmark triplets and carries no project information while looking
   exactly like project-specific uncertainty. Now measured and reported by
   the framework; not yet fixed.

8. **Large projects are forecast worse than small ones** (WAPE 37.2% against
   MdAPE 24.3% on tokens). Measured on synthetic data, so it describes the
   authoring — but the metric that reveals it now exists, which it did not
   before.

9. **A multi-model mix is still not expressible.** One pricing pair, one
   model-mix entry. Blended rates are the only available approximation.

10. **`independentBand` can be uninformative.** On a one-route workspace it
    spans 5 million to 2.3 billion tokens. That is what one backlog-keyed
    method honestly implies, and showing it is better than implying a
    precision that does not exist — but it is not yet useful.

## 19. Files changed

Engine (`packages/core/src/plan/`): `ai-usage.ts`, `ai-topdown.ts` **(new)**,
`ai-drivers.ts` **(new)**, `repo-signals.ts` **(new)**, `ai-environment.ts`
**(new)**, `calibration-tiers.ts` **(new)**, `phases.ts`, `scenario.ts`,
`version.ts`, plus `repo-signals.test.ts`, `ai-phase-drivers.test.ts`,
`ai-topdown.adversarial.test.ts`, `ai-environment.test.ts`,
`calibration-tiers.test.ts`, `scenario-ai-evidence.test.ts` **(all new)** and
edits to `ai-usage.adversarial.test.ts`, `ai-usage.matrix.test.ts`,
`ai-cost-reconciliation.test.ts`.

Contracts: `plan.ts`, `ai-environment.ts` **(new)**, `context.ts`,
`ai-usage-actuals.ts`, `version.ts`, 49 fixture stamps, 3 regenerated
fixtures, `context-import-template.json`.

API: `planning.ts`, `planning-map.ts`.

Integrations: `repository/extract.ts` **(new)** + tests, `index.ts`,
`package.json`.

Evals: `ai-accuracy/skew-metrics.ts` **(new)**, `metrics.ts`, `report.ts`,
`fixtures.ts`, `ai-accuracy.test.ts`, `scripts/ai-accuracy-report.ts`,
`tsconfig.json`, regenerated `results/ai-accuracy/`.

Client: `analyses/[id]/` — `AiOperatingPlan.tsx`, `OutcomeSummary.tsx`,
`page.tsx`, `PhaseTimeline.tsx`, `ScenarioCandidateCard.tsx`,
`WhatCouldChangeThis.tsx`, `ActualsPanel.tsx`, `outcome-form.ts`,
`RecomputeForm.tsx`, `result-page-vocabulary.test.tsx` **(new)** and tests;
`planning/context/` — `page.tsx`, `actions.ts`, `context-sections.tsx`,
`ai-cost-profile.ts` **(new)**, `ai-cost-profile-form.tsx` **(new)** and
tests; `e2e/structured-ai-evidence.spec.ts` **(new)**, `seed-e2e-user.ts`,
and four specs reconciled to the reordered page;
`scripts/measure-result-page.mjs`.

Root: `.gitignore`.

Docs: `2026-08-03-layer1-calibration/baseline.md` **(new)**, this report,
corrections to `2026-08-03-ai-cost-accuracy/accuracy-framework.md`.

**Untouched, deliberately:** `apps/marketing`, every outreach document,
prospect list and contact file. Verified with `git diff --name-only
b4e73b7..HEAD` and against the working tree.

## 17. Complete test results

All green.

| Suite | Before | After |
|---|---:|---:|
| core | 324 | **422** |
| contracts | 23 | **23** |
| api | 242 | **242** |
| evals | 239 | **282** |
| ai | 24 | **24** |
| pricing | 17 | **17** |
| db | 14 | **14** |
| integrations | 24 | **33** |
| client unit | 578 | **645** |
| marketing unit | 79 | **79** |
| **browser — structured** | 45 | **55** |
| **browser — LLM projects** | 8 | **8** |

TypeScript clean across every package and both apps. Production builds not
re-run this pass (no build configuration changed).

The browser suite exceeds the 10-minute foreground budget on this host, so
it was confirmed in two halves — 46 passing (`ai-availability`,
`ai-evidence`, `flows`, `pass2`, `pass2b`, `pass3`) and 10 passing
(`review-lever`) — plus 8 in the LLM projects. Recorded as two runs rather
than implied as one.

### New browser coverage

`structured-ai-evidence.spec.ts` (11 tests) asserts on the rendered page,
from the customer's own entry point: repository scale stated as unknown
without opening anything, the independent-check sentence, the low/expected/
high range, the pricing source, no numeric confidence, the disclosure
actually opening, no internal vocabulary, no raw method ids even inside
advanced evidence, readable durations, a phase timeline with windows and
costs, and input persistence across a recompute.

Of the scenarios the brief asked for, these are covered: repository metadata
unavailable, benchmark-only estimate, low/expected/high range, visible
pricing source, material uncertainty explanation, advanced evidence
expansion, readable phase timeline, customer input persistence, refresh and
recomputation, and project-level AI posture (the existing
`structured-ai-availability` spec). **Not covered in the browser:**
repository metadata *present* and measured usage *available* — both need a
workspace seeded with data no UI yet creates. The engine paths for both are
covered by `scenario-ai-evidence.test.ts`; company AI environment setup has
no UI to drive.

### Two harness defects, both of which looked like product regressions

`waitForURL` in the shared e2e helper waited for the `load` event, which a
Next dev page may never fire. The previous pass fixed exactly this in
`auth.setup.ts`; every spec routed through `createStructuredAnalysis` still
had it. And the 90-second test budget was not enough for a cold compile of
the restructured result route.

### Three tests that were wrong rather than out of date

The AI cost-line reconciliation scraped section prose with regexes. This
pass added a driver list containing the phrase "Expected rework", so the
regex matched the driver sentence and ran forward to the first dollar figure
after it. It reported $7,375 against a printed $8,143 while the product was
correct throughout ($432 + $3,263 + $3,248 + $1,200 = $8,143). It now reads
the table as term/definition pairs.

The uncertainty section's no-bare-decimal rule matched "any element whose
text starts with this heading", and once that panel moved inside the
assumptions group it swept up the advanced ledger and tripped on `0.15 human
hours per AI effort-hour` — a constant that legitimately lives there.

And "targets met, so the review-capacity lever is gone" was scoped to the
hero. After the levers moved sections, that locator would have found nothing
and **passed for the wrong reason**. Re-scoping exposed that the premise had
changed: buying review capacity buys reviewer hours, and meeting the
deadline on that plan costs $72 more than the budget allows, so a lever
board is still shown — correctly, now aimed at the budget.

## 16. Independent acceptance — both evaluators REJECTED

Two fresh evaluators who implemented none of this drove the rendered
application with authority to reject: a **VP of Engineering** and an
**AI-infrastructure / FinOps reviewer** with an adversarial brief. Both
rejected. The brief asked for six; the host had 4.7 GB free and the previous
round lost most of a panel to memory exhaustion, so two were run rather than
six. That is a shortfall, not a pass.

### What they could not break

Neither found an arithmetic error. Between them they re-derived, by hand,
from the rendered page: phase costs to the plan total ($5,106 + $10,024 +
$6,127 = $21,257, exact); AI cost lines to the AI total ($306 + $2,318 +
$4,144 + $1,248 = $8,016, exact); all six plans' cost buckets; the full
workload chain from effort-hours through agent-hours, loops and per-loop
benchmarks; every per-rate line to the cent ($519.9166848 against the stored
value's last digit); and both levers' promises, which came true on recompute
to the dollar.

The FinOps reviewer confirmed the token partition is genuinely disjoint
(`billedInputTokens = 87,965,696 = uncachedInput 32,987,136 + tool
54,978,560`), that cache reads price at 10% of input, and — running the
adversarial schedule test — that tokens and AI cost are **bit-identical**
across a deadline change of 14 to 30 to 4 weeks and a review-capacity change
of 3.2 to 40 h/week, while working days moved 48 to 19. Scope moved them
correctly. Their words: "Most vendors in this category fail every one of
those."

### What they rejected on, and what was done about it

| Finding | Status |
|---|---|
| The published range pins three drivers whose ranges the page displays — ~8x too narrow | **FIXED** |
| An unresolved estimate renders a raw enum and a doubled sentence | **FIXED** |
| "The widest supported range is shown" when nothing was widened | **FIXED** |
| A failed validation never reaches the recommendation summary | **OPEN** |
| A 10x under-estimate passes silently and the page never states the asymmetry | **OPEN** — engine-known, not yet said on the page |
| Review load "~2.6 of 3.2 available" beside "review capacity is the bottleneck" | **OPEN**, pre-existing |
| The independent method's own central estimate is computed and not rendered | **OPEN** |
| Rates 27.5% above the product's own pricing snapshot, labelled "discount" | **OPEN** |
| The recommended remedy — connect a repository — has no UI | **OPEN**, known and documented |
| Rendered rows do not re-add while asserting they do (broad rounding) | **OPEN** |

Three were fixed in this pass. **Seven are open and are not being written
down as minor.** Two of them — the un-rendered central estimate and the
un-diffed rates — are the same class of defect as the three that were fixed:
a sentence that is true reading as more than it says.

### The fix the panel forced

The FinOps reviewer's strongest finding is worth stating in full, because it
is the kind a test suite cannot produce. The page rendered:

> Expected AI consumption: 313 million tokens (range 179 million–572 million)

and, three inches below:

> 2 agent operating hours per human-equivalent effort-hour of AI work
> (range 1.2–4)

The band varied per-loop token sizes and the retry multiplier; it pinned the
1.2–4, the 6–10 loops per hour, and the backlog's own effort spread. Their
propagation gave about 69M–1.79B against a published 179M–572M.

The engine now propagates all three. On the reference anchor the band is
98M–3,396M rather than 166M–532M — **34.8x wide where it was 3.2x** — with
every expected value unchanged. The accuracy framework had already measured
the defect from the other side (`band width IDENTICAL on every fixture …
3.1925x across every company, project type, strategy and size`); that test
now asserts the opposite and records why it flipped.

### The 30-second test

The VP scored **3 of 10**. The result page is 7,845px tall at 1440x900, and
the expected total, the token range, the pricing source, per-phase costs, the
main uncertainty and the next action are all below the fold. Their verdict on
what *is* above it is worth keeping: the deferred-work callout is "the most
honest thing on the page and it leads" — but "a costing product where the
total cost is not on the first screen fails its own brief."

That is a real finding and it is **not fixed**. The deletion-first pass cut
2,662 words to 2,201 and 8 sections to 6, which is progress against volume
and not against ORDER. What the mandated information order did not account
for is that a section can be sixth in reading order and still be four
thousand pixels down.

### Would they use it

VP: "Partially, and not as it stands." They would use the plan comparison,
schedule and levers — verified to the dollar — and not the token forecast
beyond an order-of-magnitude check.

FinOps: "No. I would sign off on the decision it supports but not the
number." Their seven-item list of what they would demand first is a better
statement of the remaining limitations than one written from the inside:
real telemetry on at least three completed projects; a calibrated
`agentHoursPerEffortHour` with an empirical distribution; a band that
propagates every declared range (now done); codebase size as a first-class
input with a UI; the independent method's central estimate rendered beside
the forecast with the ratio; entered rates diffed against the pricing
snapshot with the delta and date shown; and cache-write volume derived from
content entering the prefix rather than pinned at 12% of reads.

## 20. Local commits

Seventeen, all local. Nothing pushed, merged, deployed, or rebased.

| Commit | Purpose |
|---|---|
| `9e0b459` | Baseline, written before any code changed |
| `a8b3a7b` | Phase-structured Layer 1, repository scale, the independent backlog route |
| `92fe05e` | Contracts 1.11.0, repository extractor, two agent-surfaced defects |
| `4c26ac8` | Company AI environment |
| `4ee239a` | Calibration tiers |
| `14b2e53` | Repository scale wired end to end |
| `0b56ee3` | `.next-*` gitignore hygiene |
| `7e10087` | Report sections 1–14 |
| `ee3cccd` | Ledger-vs-headline invariant |
| `62e8ff6` | Accuracy framework: skew metrics, dataset separation, harness fix |
| `1daa28b` | Client: what the forecast rests on, deletion-first review |
| `3c01112` | Lockfile; pricing-snapshot date reverted |
| `726b264` | Browser: new AI-evidence coverage, four specs reconciled, seed fix |
| `761c779` | Browser suite green, two harness defects fixed |
| `43df774` | **plan-engine-v13** — the band, and what an unresolved estimate says |
| + two | Report sections 15 and 17, and this section |

## Acceptance criteria, honestly assessed

| Criterion | Met? |
|---|---|
| Layer 1 emits structured phase-level workload drivers | **Yes** |
| Inferred values include provenance and ranges | **Yes** |
| Repository scale can influence the forecast, or is honestly marked unavailable | **Yes** — both |
| Layer 2 remains deterministic and fully reconcilable | **Yes** — verified by hand by two evaluators |
| Layer 3 uses an independent top-down method | **Yes** |
| A 10x perturbation cannot silently pass every check | **Over-estimate: yes. Under-estimate: NO** without measured history |
| Validation routes corrections to the right layer | **Yes** |
| The revision loop is bounded | **Yes** |
| Synthetic fixtures are not represented as proof of accuracy | **Yes** |
| The report distinguishes arithmetic from predictive performance | **Yes** |
| Customer inputs remain simple | **Yes** |
| The result communicates plan and AI-cost range in 30 seconds | **NO — 3/10** |
| Weird or unnecessary wording removed | **Mostly** |
| No prior rescue behaviour regresses | **Yes** — including calendar-independence, re-verified adversarially |
| All relevant suites pass | **Yes** |

**Two criteria are not met, and one of them is the headline.** The 30-second
test scored 3 of 10 on page position rather than on content, and the
under-estimate direction remains undetectable without data no workspace has
yet recorded.

The honest summary is the one the brief anticipated: the architecture and
validation coverage improved materially, and predictive accuracy remains
unproven until real company outcomes are collected. Two independent
evaluators reached that conclusion from the outside, and both rejected —
which is the correct outcome for a product whose forecast has never been
checked against a real bill.
