# Planning-experience rescue — baseline evidence and root causes (2026-07-31)

All numbers measured against the live rendered app (Next dev server, seeded
Acme workspace, real Anthropic `claude-sonnet-4-5` calls) on branch
`rescue/planning-experience`, before any fix.

## Baseline measurements

| Scenario | Input | Wall clock | Status | Candidates | Questions |
|---|---|---|---|---|---|
| Customer Analytics Dashboard (regression) | 18-line pasted backlog, $90k, 10 wk | **341.6 s** | `failed` | 0 (6 rejected) | **210** |
| Vague backlog | 4 lines, no constraints | 73.5 s | review_required | 2 (2 rejected) | 62 |
| Small viable (structured) | 6 items w/ hours, $250k, 16 wk | 0.22 s | review_required | 4 | 0 |
| Over-budget (structured) | same, $30k, 4 wk | 0.18 s | `failed` | 0 (8 rejected) | 0 |
| Malformed paste | binary/JS garbage | 15.4 s | failed (no packets) | 0 | 5 |
| Empty backlog | `""` | 3.1 s | failed (no packets) | 0 | 2 |

LLM telemetry (metering table): profiler calls strictly sequential at
~10–15 s each; CAD normalizer call alone produced ~8k output tokens
non-streaming (multi-minute). 4–6 LLM calls/min sustained.

## Root causes, independently verified

RC1. **Budget/deadline are hard rejection gates in the engine**
(`packages/core/src/plan/policy.ts:177-191`): `BUDGET_EXCEEDED` /
`DEADLINE_EXCEEDED` reject a candidate exactly like a safety violation.
Zero surviving candidates → `status:"failed"`
(`packages/api/src/planning.ts:808`) → "No viable plan … no profitable
route" dead end (`analyses/[id]/page.tsx:504`). Evidence: over-budget
baseline had a plan **2.9% over budget** and another **under budget**
(rejected only for deadline); CAD failed on deadline alone with a $34.8k
plan against a $90k budget.

RC2. **Question generation is uncapped, unranked, undeduplicated, and
display-only.** Sources stack 1:1 into `clarifications`
(`planning.ts:142-151, 223-225, 562-576`; `packets.ts:44-49`): per-item
profiler `missingInformation` (uncapped array, no materiality bar in the
prompt — `packages/ai/src/prompts/planning.ts:98-100`), per-item
dependency hints, per-item missing-estimate questions, context facts.
CAD: 210 questions (176 profiler + 16 estimates + 10 deps + 8 normalizer),
including charting/technology-preference questions. The UI renders all of
them flat with raw `work.items.*` paths and offers no way to answer any
(`page.tsx:399-420`).

RC3. **The whole pipeline runs synchronously inside one POST with no
progress model** (`analyses/route.ts` → `createPlanningAnalysis`):
1 normalizer call + N sequential profiler calls (`planning.ts:545`,
confirmed no parallelism anywhere in the LLM path). The form promises
"Runs in seconds" (`NewAnalysisForm.tsx:437`) and shows one static line
for minutes; navigation away loses the run; duplicate submissions are
possible after refresh; no retry path.

RC4. **Ranking prefers scope-cut plans with no reason.** The balanced
selector optimizes cost/speed/risk only; delivering the requested scope
is worth nothing, and Pareto comparison mixes 70%-scope with full-scope
plans (`scenario.ts:636-688`). Evidence: the easily-viable baseline
($250k/16wk) *recommends* "Engineer-led — 70% scope"; the vague baseline
(no constraints at all) also recommends a 70%-scope plan.

RC5. **Failure/empty states render contradictory and irrelevant
sections.** On a zero-candidate analysis the page still shows "No
capacity wait time detected", Sensitivity ("No flip within tested
range"), Recompute multipliers, Review, Export, Outcomes; "Back to
backlog" is absent on the constraints branch, and it preserves only the
goal text anyway (`BackToBacklogButton.tsx:9-13`).

RC6. **Latency multipliers in the LLM layer**: non-streaming 32k-token
normalizer call; no retry/backoff on 429/529 (single transient error
kills the whole analysis); repair retry re-sends the full prompt;
`loadPricingTable()` does synchronous file I/O per cache-missed call;
org rate limit 30 calls/min caps any parallelization
(`usage.ts:26-35`).

RC7. **Trust/noise defects**: normalizer-expanded text triggers a
"protected-characteristic language detected (disability) — remove it
before analysis" warning the user never wrote (CAD baseline); ten
near-identical "Security sensitivity raised" warnings with no item
names; raw engine ids (`ai_heavy@0.7`), dotted fact paths, and
regex-parsed engine prose reach the customer surface; the list page
shows the uncalibrated confidence decimal the detail page deliberately
removed; empty `backlogText:""` passes validation and round-trips the
LLM.

## User-prompt hypotheses: confirmed / rejected

- Confirmed: slow (341 s), question overload (210), business tradeoffs as
  errors, internal detail exposure, contradictory sections, no clear next
  actions, duplicate submission possible, no progress feedback.
- Rejected/nuanced: "sometimes fails instead of helping" is *mostly* the
  business-tradeoff-as-failure path (RC1), not technical fragility — but
  RC6 means one transient 529 genuinely fails a run. AI-vs-human bias:
  cost accounting is symmetrical (review/rework priced on AI plans), but
  unprofiled work defaults to aiSuitability 0.6 (structured path), which
  routes unknown work AI-ward in ai_heavy plans without evidence; and
  reduced-scope bias (RC4) is real but orthogonal to AI-vs-human.
