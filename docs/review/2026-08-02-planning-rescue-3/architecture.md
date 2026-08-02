# Pass 3 — three-layer AI-usage architecture + execution-plan UX (design)

## Reproduced baseline (rendered, real model, analysis cms9qrthu…)

- 4,654 visible words, 35 H2/H3 sections; recommendation is a stat block,
  no timeline, no "what happens first"; 14 distinct decimal-week values.
- AI bucket $0–$3 per plan. OLD FORMULA (cost.ts):
  `aiCost = aiEffortHours × (30k in + 15k out tokens per EFFORT-HOUR)
   × pricePerM × (1/reliability ≈ 1.11)` ⇒ $0.35/effort-hour on
  claude-sonnet-4-5 ⇒ ~$17 for ~50 AI effort-hours. Tokens derive from
  HUMAN-EQUIVALENT effort, not agent operation: no loops, no repeated
  repo context, no cache/tool/reasoning tokens, no concurrency, no
  duration coupling, retry 1.11 only. ~45k tokens/effort-hour is 3–4
  orders below sustained agent execution.

## New module: packages/core/src/plan/ai-usage.ts (pure, deterministic)

### Layer 1 — operating-workload inference (`inferAiWorkload`)

Inputs: plan assignments/packets (AI share, profiled complexity,
category), plan duration (weeks), agent resource (headcount, model id),
strategy (templateId), benchmarks (all labeled), optional company
calibration (historical burn/agent-hour) and cost profile.

Per strategy operating model:
- ai_heavy: agents = min(agent headcount, 4); activeHoursPerDay = 8;
  workingDays = ceil(durationWeeks × 5); sustained execution.
- balanced_hybrid: same agents but agent-hours scaled by the AI share of
  plan effort (aiEffortShare × ai_heavy hours, min 1 day).
- engineer_only: no agent execution (assistive AI-seat use is out of
  scope of agent metering; presented honestly).

CORRECTED in plan-engine-v5 — see "Work-bound operating hours" below:
the per-strategy calendar haircut above is replaced by a single rule
(agent-hours = min(calendar capacity, work-driven need)) for every
strategy, and workingDays is the plan's full elapsed calendar
everywhere.

Per-loop token model (benchmarks, each with low/expected/high):
loopsPerHour by mean profiled complexity (simple 10 / medium 8 /
complex 6); per loop: uncachedInput 4k/6k/10k; cachedRead 30k/50k/80k
(repo+history context re-read); cacheWrite = 12% of cachedRead;
toolTokens 6k/10k/18k (defs+results, billed as input); output
1.5k/2.5k/4k (incl. billed reasoning). Multipliers: retry/debug 1.15/
1.30/1.55; review-response iterations 1.05/1.12/1.25.

Output `AiWorkload`: {agents, activeHoursPerDay, workingDays,
agentHours, loopsPerHour, loops, perLoop tokens by type, multipliers,
tokensByType (low/expected/high), totalTokens triplet, perPhase share,
modelMix ([{modelId, share}] — single-model default), assumptions[]
(text + source: benchmark|company_history|customer_input|derived),
drivers[]}.

Calibration: when company history provides tokensPerAgentHour, scale
per-loop context sizes to match (labeled company_history).

### Layer 2 — deterministic cost (`calculateAiCost`)

Inputs: AiWorkload + AiCostProfile. Compute per token type × rate:
uncached in × inputRate; cachedRead × cacheReadRate; cacheWrite ×
cacheWriteRate; tool × inputRate; output × outputRate. Apply
discountPct. Add internalComputeUsd (agentHours × internalRatePerHour
when profile says internal), subscriptionAllocationUsd (monthly seats ×
months × attribution share). Distinguish attributed vs incremental
(committed spend ⇒ incremental may be lower; default equal). All
triplets; totals reconcile exactly (sum of parts).

`AiCostProfile` (contracts): {source: "pricing_snapshot_default"|
"customer_input"|..., rates: {inputPer1M, outputPer1M, cacheReadPer1M,
cacheWritePer1M} (defaults derived: cacheRead=0.1×input, cacheWrite=
1.25×input, labeled derived), discountPct=0, internalComputePerAgentHourUsd?,
subscriptionMonthlyUsd?, subscriptionAttributionPct?, committedSpend?:
boolean}. Optional override via company context org.aiCostProfile.

### Layer 3 — independent validation (`validateAiEstimate`) + bounded revision

Validators re-derive independently (no shared intermediate reuse):
- unit/scale: tokens per agent-hour ∈ [50k, 5M]; cost per agent-hour
  ∈ [$0.05, $50] absent custom rates; tokens fit Number safely
  (< 2^50); currency non-negative.
- bottom-up vs top-down: recompute total via agentHours ×
  benchmarkBurnPerAgentHour (independent constant 300k/500k/900k);
  expected within 5× band.
- monotonicity probes: +retry ⇒ cost non-decreasing; +agentHours ⇒
  tokens non-decreasing; +concurrency same scope ⇒ total tokens
  non-decreasing; pricier mix ⇒ provider cost non-decreasing.
- reasonableness: multi-week sustained plan with < $50 expected provider
  cost fails SCALE_IMPLAUSIBLY_SMALL unless profile discounts/internal
  rates justify; one-call-per-task detection (loops < items).
Failure: {layer: 1|2, code, detail, revisionHint}. `estimateAiUsage`
runs infer→calc→validate; on layer-1 failure applies hint (e.g. raise
burn to benchmark floor), max 3 revisions, then returns best range +
`unresolved` notes + audit trail [{step, failures, change}]. Audit
persisted in normalizedInputs (not primary UI).

Cross-strategy check in generateScenarios: humanled ≤ hybrid ≤ ai_heavy
expected tokens for same scope (warning with explanation when violated).

### Integration

- evaluatePlan: after timeline, `estimateAiUsage` per plan with an AI
  resource; `cost.ai` bucket := attributed AI compute expected triplet
  (provider + internal + subscription allocation). EvaluatedPlan.aiUsage.
- Public: AiUsageEstimateSchema (workload summary, tokensByType,
  totalTokens, cost breakdown, assumptions w/ sources, validation
  {status, revisions, unresolved[]}); plan.aiUsage optional.
- PLAN_ENGINE_VERSION → plan-engine-v4 (→ plan-engine-v5 with the
  work-bound correction below); goldens regenerate; new evals
  invariants: token/cost reconciliation, monotonicity, scale bounds,
  cross-strategy ordering, and (v5) agent-hours ≤ calendar capacity plus
  agent-hours proportionate to the AI-assigned effort.

### Work-bound operating hours (plan-engine-v5 correction)

Defect (FinOps reviewer + adversarial reviewer, independently): AI token
volume and AI compute cost were a function of the plan's CALENDAR
duration, not of the work delivered. Layer 1 set `workingDays =
ceil(durationWeeks × 5)` and `agentHours = agents × 8 × workingDays`, but
plan duration is routinely stretched by human review-capacity waits and
human-owned items, during which agents are not executing. Identical scope
with identical agents therefore billed proportionally more AI tokens at
98 working days than at 41 — and the rendered case ran 1,312 "active
agent-hours" against ~235 human-equivalent effort-hours of AI-assigned
work (5.6 operating hours per effort-hour of scope).

Corrected model (one rule, all strategies):

```
agentHours        = min(calendarCapacity, workDrivenNeed)
calendarCapacity  = agents × activeHoursPerDay × workingDays      // ceiling
workDrivenNeed    = max(aiEffortHours × agentHoursPerEffortHour,
                        aiAssignedItems × 1h)                     // driver
aiEffortHours     = Σ packet.effortHours.expected × share over ai_generation
executionDays     = agentHours / (agents × activeHoursPerDay)
```

The calendar term is a ceiling only — agents cannot run more hours than
the plan's elapsed working days allow. The work term normally binds, so
review waits and human-owned stretch no longer bill AI tokens. The
hybrid "scale working days by the AI share" haircut is REMOVED: it was a
crude stand-in for "there is less AI work here", which the work term now
expresses directly; keeping both would double-discount the same fact.
`workingDays` stays the plan's elapsed calendar (it is the right basis
for seat/subscription allocation, which is a calendar cost by nature);
`executionDays` reports the agent-busy equivalent.

New benchmark `agentHoursPerEffortHour = 1.2 / 2.0 / 4.0` (labeled,
overridable). Reasoning: a packet's effortHours is the human-equivalent
effort to deliver it; agent operating hours are summed across
concurrently running agents and cover more than the delivered change —
exploration and context re-establishment a human carries in their head,
test/verify cycles, failure diagnosis, discarded attempts, parallel
agents on one item, and review-response rework. Sustained agentic
delivery therefore spends MORE than one operating hour per delivered
human-equivalent hour: 1.2 for a disciplined single-agent-per-item setup
with high first-pass success, 4.0 for heavy parallel exploration on
complex work, 2.0 expected. It is an OPERATING-TIME benchmark, never a
token benchmark — it sets how long agents run; tokens remain loops ×
per-loop context, so burn stays in the validated 300k–900k tokens per
agent-hour band (~1.3M tokens per AI effort-hour at defaults, ~30× the
retired 45k/effort-hour formula that Layer 3 still rejects). The point
estimate uses the expected value (agent-hours is a scalar operating
quantity here, like activeHoursPerDay and loopsPerHour; token
uncertainty is carried by perLoopTokens); low/high document the spread
for overrides and sensitivity.

New Layer-3 validator `AGENT_HOURS_DISPROPORTIONATE` (layer 1): fires
when `agentHours > aiEffortHours × 5`, an INDEPENDENT ceiling (above the
benchmark's pessimistic 4.0, and deliberately not read from the
benchmarks so a bad override cannot silence its own validator).
Revision hint `cap_agent_hours` caps Layer 1 at `aiEffortHours × 5`.
`SCALE_IMPLAUSIBLY_SMALL` now gates on `executionDays ≥ 10` instead of
elapsed `workingDays ≥ 10`: a work-bound plan can legitimately span many
calendar weeks while running a few days of agent time, and that small
total is correct rather than implausible.

Effect on the reported plan (4 agents, 235 AI effort-hours, default
benchmarks, in=$3/out=$15 per 1M): 41 working days 1,312 → 470
agent-hours, 871M → 312M tokens, $1,700 → $609; 98 working days 3,136 →
470 agent-hours, 2,079M → 312M tokens, $4,062 → $609 (identical to the
41-day plan — duration independence). Anchors are untouched because they
are capacity-bound, not work-bound: the ai_heavy anchor (800 AI
effort-hours vs 800 agent-hours of capacity) and the 500-engineer
program (16,000 effort-hours needing 32,000 agent-hours against 6,400 of
capacity) both still run their agents flat out.

Scale sanity (expected defaults, ai_heavy 4 agents × 8h × 25 days):
800 agent-hours, 6.4k loops, ~68.5k tokens/loop ⇒ ~440M tokens;
cost ≈ 6.4k × (6k×$3 + 50k×$0.30 + 10k×$3 + 2.5k×$15 + write)/1M ×
multipliers ≈ $900–1,600 — hundreds of millions of tokens, hundreds to
low thousands of dollars. Billions handled (500-engineer scenario) via
plain Number (≪ 2^53).

## Phases (packages/core/src/plan/phases.ts)

`derivePlanPhases(plan, schedule, cost.packetCosts)`: order packets by
schedule start; split into 3–6 contiguous bands at dependency-depth
boundaries (band break when start ≥ previous band's max finish − ε, or
depth increases); name = dominant categories/titles ("Foundation" for
depth-0 band, else top category + leading item title). Each phase:
{name, startWeek, finishWeek, packetIds, humanRoles, aiAssisted:
boolean+note, reviewNote, costTriplet, risks[]}. Phase costs = sum of
per-packet costs + overhead buckets (coordination, mentor,
subscription) allocated largest-remainder so phases sum EXACTLY to
plan total. cost.ts gains `packetCosts: Record<packetId, Triplet>`
(labor+ai+review+qa+security+rework per packet).

### Flat-backlog phase split (plan-engine-v5 correction)

Defect (first-time-customer evaluator + FinOps reviewer, independently):
the execution timeline rendered ONE phase for the whole plan ("1.
Foundation, Weeks 1–9, $11,310" / "1. Foundation, Weeks 1–33"), so
"what happens next" had no answer — no second step, no milestone, no
handoff. Cause: depth banding splits only where the dependency graph
deepens, and a backlog of largely independent items never deepens, so
it produced one band however long or large the plan was. 25 of 75
evaluated dev-case plans banded to a single phase, including
`wide_contention` plans spanning 30–40 weeks.

Fix (`splitFlatBand`): when banding yields exactly ONE band and the
plan is materially long or large, re-cut that band using the schedule
that already exists.

- Gates (a genuinely small plan stays one phase): ≥ 2 items AND
  (span ≥ 6 weeks OR (≥ 8 items AND span ≥ 3 weeks)). One item cannot
  have a sequence; a sub-6-week single band is an honest description of
  one short push. Both reported cases (9 and 33 weeks) clear the gate.
- Sequencing key: COMPLETION order (finishWeek, then startWeek, then
  id). Depth banding asks "what unblocks what" and a flat backlog
  answers "nothing"; the customer's question — what happens next, what
  hands off when — is answered by the order work completes, which
  resource leveling has already decided. Ordering by finish also keeps
  dependencies flowing forward (a dependency finishes no later than its
  dependent starts), so phase ordering and `dependsOnPhaseIndexes` stay
  truthful and phase finish weeks are monotonic.
- Phase count: `min(6, 1 + ⌊span / 6 weeks⌋, max(2, ⌊items / 2⌋))` —
  roughly 6-week phases, never more than one phase per two items.
- Cut placement: ideal boundaries evenly spaced by item count (no stub
  phases), each SNAPPED to the largest real completion gap within
  ±⌊n/2k⌋ positions. A gap must exceed 0.25 weeks (~one working day) to
  count; boundaries with no real gap are not taken, and a band with no
  qualifying gap at all is left unsplit — a genuinely concurrent block
  is never sliced by the calendar.
- Repeated names are numbered "(part 2)", "(part 3)" … instead of being
  disambiguated by packet id: consecutive waves of one body of work.

Windows, dependencies, costs, names and risks are all recomputed from
the resulting bands, so the exact cent-level cost reconciliation and the
≤ 6-phase cap hold unchanged. Effect on the dev cases: 25 single-phase
plans → 6 (all of which are single-item plans or 3-item plans under 6
weeks); `wide_contention/engineer_only@1` goes from one "Weeks 1–40"
phase to six sequential phases (weeks 0–8.8, 6.3–15, 12.5–21.3,
18.8–27.5, 25–33.8, 31.3–40). New eval invariants: `phase_dependency_order`
(a phase never depends on a later phase; phase finishes are monotonic)
and `phase_single_long` (a ≥ 2-item plan spanning ≥ 6 weeks with real
completion gaps may not render as one phase).

Phases carry no cost or schedule numerics of their own — phase cost is
an allocation of an unchanged plan total — so this fix alone would not
require a PLAN_ENGINE_VERSION bump; it ships inside plan-engine-v5,
which the AI-usage correction already required, and the goldens pin
`phaseCount` so the movement is reviewable.

## Readable time (client format.ts)

`formatWorkingDuration(weeks)`: days = round(weeks×5); weeks' =
floor(days/5), rem = days%5; "Xw Yd" prose: "3 weeks and 4 working
days" / "4 working days" / "3 weeks". Ranges: "about 3 weeks … to 5
weeks…". Deltas: "about 2 weeks and 1 working day late". Decimals only
inside collapsed advanced evidence. Single rule everywhere.

## Result hierarchy (deletion-first target ≤ 12 sections)

1 Recommended action (approach, why, first/next, owners, AI role,
human-owned, readable duration, total cost, bottleneck, next action)
2 Execution timeline (phases, expandable items) 3 Staffing & AI
operating plan (incl. AI consumption summary w/ ranges + editable
assumptions) 4 Cost by phase + total/budget 5 Completion vs deadline
6 What to change/approve 7 Questions (trimmed) 8 Compact alternatives
9 Other options considered 10 Collapsed assumptions/advanced (all
evidence, raw sensitivity, audit trails, decimals). Target < 2,000
visible words default view.
