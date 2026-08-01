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
- PLAN_ENGINE_VERSION → plan-engine-v4; goldens regenerate; new evals
  invariants: token/cost reconciliation, monotonicity, scale bounds,
  cross-strategy ordering.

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
