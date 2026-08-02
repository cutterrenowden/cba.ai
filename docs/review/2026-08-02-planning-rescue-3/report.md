# Planning rescue — pass 3 report (2026-08-01)

Scope: continuation of the 2026-07-31 / 2026-08-01 rescues on branch
`rescue/planning-experience`. Every reported behavior was reproduced in
the RENDERED app before any code change. Local commits only; nothing
pushed, merged, or deployed; no production secrets or marketing
animations touched.

## 1. Reproduced failures (rendered, before changes)

Measured on the completed real-model analysis `cms9qrthu…` (Customer
Analytics Dashboard) and structured fixture runs:

- Default result view: **4,654 visible words across 35 H2/H3 sections**.
  The recommendation was a stat block; no timeline; no "what happens
  first"; next actions buried below alternatives.
- **14 distinct decimal-week values** on primary surfaces ("3.82
  weeks", "14.34 weeks", …).
- AI-compute bucket **$0–$3 per plan** on every candidate, including
  multi-week AI-heavy plans — the ~$17-class failure (the exact figure
  scales with AI effort-hours; ~50 AI effort-hours ⇒ ~$17).
- Internal vocabulary on primary surfaces (plan shape, packet,
  absorption ceiling, evidence standing, recompute lineage, …).

## 2. Exact source of the ~$17 estimate (old formula, verbatim semantics)

`packages/core/src/plan/cost.ts` (now deleted):

```
aiTokensPerEffortHour = { input: 30_000, output: 15_000 }
packetAiCost = aiShareHours
  × ((30k × inputPer1M + 15k × outputPer1M) / 1M)
  × retryFactor (1 / reliability ≈ 1.11)
```

≈ **$0.35 per effort-hour** on claude-sonnet-4-5 pricing ⇒ ~$17 for a
~50-AI-effort-hour plan. Root cause: tokens were derived from
**human-equivalent effort-hours**, not agent operation. The formula had
no agentic loops, no repeated repo/context reads, no cache
read/write distinction, no tool tokens, no reasoning/output split, no
concurrency, no coupling to calendar duration, and retry only 1.11.
~45k tokens per effort-hour is 3–4 orders of magnitude below sustained
agent execution. This was an estimation-architecture failure, fixed at
the source — not a display patch, and no cost was hard-coded to "look
big"; the replacement is derived and independently validated.

## 3. Three-layer AI-usage architecture (implemented)

`packages/core/src/plan/ai-usage.ts` — single entry
`estimateAiUsage(inputs)`; pure and deterministic.

**Layer 1 — operating-workload inference (`inferAiWorkload`).** The
customer never estimates tokens. Strategy operating models: ai_heavy =
min(agents, 4) × 8 active agent-hours/working day × ceil(weeks × 5)
working days (sustained execution, per the definition in this pass);
balanced_hybrid scales agent-hours by the AI share of plan effort;
engineer_only meters no agent execution. Loops/hour by mean profiled
complexity (10/8/6); per-loop token triplets (low/expected/high) for
uncached input (4/6/10k), cached reads (30/50/80k), cache writes (12%
of reads), tool traffic (6/10/18k), output incl. billed reasoning
(1.5/2.5/4k); retry/debug multiplier 1.15/1.30/1.55; review-response
multiplier 1.05/1.12/1.25. Every assumption carries a source label
(benchmark / company_history / customer_input / derived); company
calibration (tokens per agent-hour) rescales context sizes when
present.

**Layer 2 — deterministic calculation (`calculateAiCost`).** Per
token type × per-type rates (`AiCostProfile`: input/output/cacheRead/
cacheWrite per 1M, defaults cacheRead = 0.1 × input, cacheWrite =
1.25 × input, labeled derived), enterprise discountPct, internal
compute (agent-hours × internal rate), subscription-seat allocation,
attributed vs incremental totals (committed spend ⇒ incremental ≤
attributed). All triplets; parts reconcile exactly to totals.

**Layer 3 — independent validation (`validateAiEstimate`).**
Re-derives independently: burn ∈ [50k, 5M] tokens/agent-hour; cost ∈
[$0.05, $50]/agent-hour absent custom rates; bottom-up vs top-down
(300k/500k/900k tokens/agent-hour) within a 5× band; one-call-per-task
detection (loops < items); monotonicity probes (more retries/agents/
duration/pricier mix ⇒ non-decreasing); finiteness (< 2^50).
Structured failures {layer, code, detail, revisionHint} route back to
the right layer; bounded ≤3 revisions; unresolved runs return the
widest supported range plus notes; the audit trail is persisted with
the analysis and shown only in advanced views. Scale anchor (tested):
ai_heavy 4 agents × 8h × 25 days ⇒ 800 agent-hours, 6,400 loops,
530.8M expected tokens, ≈$1,037 provider cost at standard rates; a
40-week program reaches ~10B tokens, finite and Number-safe. A
45k-token/effort-hour rig (the old formula's scale) fails BURN,
TOP_DOWN and SCALE checks and is revised upward with audit entries —
the $17 class cannot pass validation; nothing hard-codes "$17 is
invalid".

Cross-strategy invariant: expected tokens human-led ≤ hybrid ≤
AI-heavy for the same scope (warning surfaced when violated).

## 4. Execution phases with exact cost reconciliation (implemented)

`packages/core/src/plan/phases.ts` — `derivePlanPhases` bands the
schedule into 1–6 dependency-aware phases (typical 2–3; deep chains
cap at 6; flat backlogs honestly 1). Each phase: name, start/finish
week, items, depends-on links, human roles, AI-assisted note, review
note, cost, parallel-with-previous marker, risks. Overheads
(coordination, mentoring, subscriptions) are allocated
largest-remainder at cent granularity so **phase costs sum exactly to
the plan total** — verified across 75 plans × 3 cost bands with zero
cent mismatches, plus an evals `phase_reconciliation` invariant.

## 5. Readable working time (implemented)

`apps/client/src/app/planning/analyses/format.ts` — single rule
everywhere: days = round(weeks × 5); "3 weeks and 4 working days",
compact "3w 4d", ranges, deltas ("about 2 weeks and 1 working day
late"); `humanizeWeekMentions` rewrites decimal-week mentions inside
engine prose. Decimal weeks survive only inside collapsed advanced
evidence. 10 unit tests.

## 6. Result-page hierarchy and content reduction

Measured on the rendered fixture app, default (collapsed) view:
**4,654 → 1,627 visible words; 35 → 8 H2/H3 sections** (targets
<2,000 and ≤12). Zero decimal weeks and zero banned terms in the
default view (full innerText audit; re-runnable via
`apps/client/.eval2/s13-measure-pass3.mjs`).

Default section order: Recommended approach (hero) · Execution
timeline · AI operating plan · What remains uncertain (≤3 visible) ·
Planning questions · Compare plans · What could change this
recommendation? (≤2 sentences) · Edit inputs — with Other options
considered, "Assumptions and calculations" (renamed from Details and
evidence), and "Manage this analysis — review, export, outcomes,
delete" as collapsed groups.

**Hero** (rewritten OutcomeSummary): "Recommended approach: <derived
from strategy + rerouting>", then labeled sentences — Start with
(phase 1 + its top items), Then (later phases), Owners, AI's role
("implementation and tests for N items — every AI-written change is
reviewed by a person"), Stays human (rerouted titles + policy note),
Completion (working-day prose + unambiguous late wording), Total cost
(+ over-budget wording), Main bottleneck (reviewer-bound → "Staff-
engineer review capacity — AI output waits for human review"; else
critical-path phase; else unconfirmed dependency), Next action
(priority: unresolved AI validation → cheapest over-target lever with
numbers → unanswered estimate questions → approve in review queue).
Compact 6-cell stat strip + quick links below. The 13
comprehension-test answers are all present without opening anything.

**Execution timeline** (new PhaseTimeline): one row per phase — name,
"Weeks A–B" window on the working-day rule, owners, AI/review notes,
whole-dollar phase cost (largest-remainder re-allocation so displayed
rows re-add to the displayed total), risk chips, parallel marker,
expandable per-item list with "AI-assisted, human-reviewed" /
"Human-built" tags. Footer: "Phase costs sum to the plan total: $X
expected."

Deleted/combined: analysis-overview grid (completeness bar → one
"Inputs: grounded — context coverage NN%" line; capacity narration →
a capacity-board link; orphaned ceiling-what-if module removed), hero
"What to watch" list (bottleneck line replaces it), per-card "Still a
credible plan…" sentence, repeated range legends, delete-panel
role-availability intro; review/export/outcomes/delete merged into
one collapsed manage group. Jargon: plan shapes → plain rejection
reasons; evidence standing → "Inputs: grounded / needs confirmation";
"feasibility" → "whether a plan is possible"; packet labels →
`itemLabel()` titles; engine warning prose piped through
`humanizeEngineTerms()`.

## 7. AI operating plan presentation

New AiOperatingPlan section for the recommended plan (candidates get
a one-line summary): headline "Expected AI consumption: 828 million
tokens (range 474 million–1.5 billion). Expected AI-compute cost:
$1,100 (range $570–$2,300)." Tokens always render as millions/
billions (`formatTokenCount`, never raw digits); dollars round
broadly (`roundBroadUsd`: ≥$1k to $100, ≥$100 to $10, never cents) —
no false precision anywhere on the primary surface. Execution
assumptions render as bullets each with a source chip (Benchmark /
Company history / Your input / Derived / Pricing snapshot).
Separated cost lines — AI compute, subscriptions allocated, human
supervision, review and verification, expected rework — sum to
"Total AI-related delivery cost". Validation wording: passed is
silent; revised → "Initial estimate was revised upward by an
independent plausibility check."; unresolved → widest-range sentence
plus what to provide to tighten it. Tokens-by-type × cost table,
loop counts, and attributed-vs-incremental live in the collapsed
detail.

## 8. Company AI environments

Supported via `AiCostProfile` on company context (org.aiCostProfile →
ScenarioInputs): customer rates per token type, enterprise discount,
internal-model compute rate, subscription seats + attribution,
committed spend (attributed vs incremental).
<!-- TODO: note where editable in UI or explicitly deferred. -->

## 9. Scenario matrix (Part 14)

All 30 required scenarios are covered by explicit named tests: 19 new
in `packages/core/src/plan/ai-usage.matrix.test.ts` (with a full
scenario→test audit map in the file header) and 11 mapped to existing
ai-usage/scenario tests. Highlights: tiny 1-agent hybrid above the
plausibility floor; 2-week ai_heavy ≈100M tokens; the 530.8M-token
anchor (6,400 loops × 82,936 tokens/loop over 25 working days);
500-engineer 40-week program at 4.25B tokens, finite and Number-safe;
78-week run monotone vs 40 weeks with no overflow; high- vs low-cache
mixes (low-cache >1.5× cost per token); blended model rates bounded by
all-cheap/all-expensive; 40% enterprise discount pricing tokens at
exactly 0.6×; internal-model compute with zero provider rates;
subscription-seat allocation excluded from provider token cost;
runaway 8M-tokens/agent-hour calibration failing BURN_OUT_OF_RANGE and
revising down; the retired 45k-tokens/effort-hour rig failing
SCALE_IMPLAUSIBLY_SMALL and revising up (the $17 class cannot pass);
one-call-per-task floor; hybrid 25%-vs-75% share scaling (exact
7/19-working-day token ratio); range integrity low ≤ expected ≤ high
across 14 triplets per estimate; determinism; audit-trail structure.

**No engine bugs found** — all 30 pass against the engine as written;
no golden regeneration, engine stays plan-engine-v4. Suites: core 172,
evals 205, tsc clean.

API-shape notes: a true multi-model mix is not expressible (single
pricing pair; modelMix is a single-entry default) — tested via blended
rates; `discountPct` is a 0–1 fraction (clamped); complexity affects
loop RATE (10/8/6 per hour), not per-loop token size, and the matrix
asserts that actual contract.

## 10. Outcome tracking extension (Part 13)

Recorded AI actuals now flow into calibration through implemented
interfaces — with no live tracking implied anywhere:

- **Contracts** (additive, still 1.9.0): `AiUsageActualsSchema` on
  outcome recording — source (manual | provider_export_fixture only;
  no live-sounding value parses), optional period, total tokens,
  tokens by type, agent-hours, loops, observed retries, provider
  spend; strict validation rejects negative values, inverted periods,
  and breakdown-vs-total contradictions. Read view derives
  tokensPerAgentHour at read time. No per-person fields exist —
  workspace/analysis level only.
- **Feedback interface**: `packages/core/src/plan/ai-actuals.ts` —
  `deriveAiCalibrationFromOutcomes` aggregates by **median** (outlier
  damping; documented over winsorizing), gates each metric
  independently on **≥3 qualifying samples** ("Insufficient history
  (N of 3…)" below the gate), and refuses to calibrate on median burn
  outside the [50k, 5M]/agent-hour plausibility band (unit errors must
  not calibrate the engine). Output plugs directly into the
  `companyCalibration` input Layer 1 already labels company_history;
  Layer 3 still validates independently.
- **API**: outcomes persist actuals (new nullable JSONB via
  JSON_DB_NULL; migration `20260801101500_outcome_ai_usage_actuals`),
  audit logs record provenance only (never the numbers), calibration
  overview exposes an observed-only `aiCalibration` block.
- **Fixture provider-export**: `parseProviderUsageExport` + two
  clearly-synthetic Anthropic-shaped fixtures (12-day full export
  82.97M tokens/$127.00; partial export degrading honestly to
  lower-bound tokens with no invented spend). Attribution columns
  (workspace_id, api_key_name) are dropped — tests assert nothing
  key-shaped survives. Every fixture carries a mandatory fixtureNote
  declaring itself synthetic.
- **Doc**: `outcome-tracking-extension.md` — data model, feedback
  loop, privacy stance, failure cases, and the explicit
  implemented-vs-designed-only line: live provider ingestion stays
  designed-only (trust-workstream gate), as do four listed client
  wiring follow-ups (outcome-form section, actuals rendering,
  observed-calibration caption, estimate-vs-actual strip).

Suites: contracts 23, core 181, api 231, db 14 — green; evals
untouched (no engine-behavior change). Scope note: one nullable
column on OutcomeRecord required a packages/db schema migration —
outside the original directory list but unavoidable for persistence.

## 11. Browser regression suite

The pass-1/2 specs were reconciled to the rebuilt page — hero eyebrow
and "Recommended approach:" heading, "Details and evidence" renamed to
"Assumptions and calculations", review/export/outcomes/delete now
behind the collapsed "Manage this analysis" group, removed sentences,
demoted heading levels — and the overage-arithmetic assertions were
rewritten to PARSE the working-day prose and re-derive the arithmetic
rather than string-match the retired decimal wording.

New `structured-pass3.spec.ts` (6 tests, serial, one shared structured
analysis with a dependency chain and a security-labeled item):
execution-timeline phase rows with week windows and per-item execution
tags; phase-cost reconciliation scraped FROM THE RENDERED STRINGS
(each phase's dollars re-added against the footer total and the hero
total); AI operating plan (million/billion token wording, cost ranges,
sourced assumption chips, no cent-precision cost figures); the
no-decimal-weeks rule over the whole default view; hero completeness
(approach, order, owners, bottleneck, next action, human-owned work);
and the collapsed Manage group with delete-cascade disclosure.

Two assertions in the new spec were themselves wrong and were fixed
rather than accommodated by the app:
- `getByText(/^Total cost:/)` resolved to the bold label span, so the
  amount was never captured — now targets the sentence paragraph.
- The "no cents" rule was written as a blanket ban and caught the
  per-million token RATES ("$0.20/M cache read"), where cents are the
  only honest form. The rule now exempts by unit, not by value: cost
  figures may not carry cents, rates may.

## 11a. What the rendered arithmetic proves

On the shared pass-3 analysis the three rendered phase amounts
($8,134 + $2,112 + $1,267) re-add to exactly the rendered footer
total and the hero total ($11,513) — the reconciliation is verified
from customer-visible strings, not from engine internals.

## 12. Preservation of prior-pass fixes (Part 12 checklist)

Verified against a rendered post-overhaul page (structured 6-item
backlog with a security label, a dependency chain, budget and deadline)
plus the browser suite:

- Policy rerouting disclosed on candidate cards ("Kept human-owned per
  company policy: Auth hardening and pen-test fixes (ITEM-4) —
  security-sensitive work is not assigned to AI"). ✓
- No numeric confidence anywhere on customer surfaces. ✓
- "What remains uncertain" retained, with the rework provenance
  wording intact ("…from the rework setting in your workspace profile
  — a configured value, not yet validated against logged outcomes"). ✓
- "What could change this recommendation?" retained in plain
  sentences; raw sensitivity table stays in the collapsed advanced
  section. ✓
- Edit inputs still prefill actual values with source lines ("Source:
  your submission"; "Source: company profile (declared review hours ×
  availability)") and recompute into a linked version. ✓
- Deferral-basis honesty ("No priorities were set, so items were
  chosen among equals"), bettered-by wording with the scope caveat,
  and the unambiguous over-target wording all survive. ✓
- Timing copy remains environment-scoped, with no production claims. ✓
- Working-day prose everywhere on primary surfaces; no decimal weeks. ✓
- Answer chips, superseded banners, delete-cascade disclosure and the
  sensitivity evidence chain are covered by the browser suite
  (section 11).

**Gap found and fixed during this verification.** The hero named
human-owned work only when a *policy reroute* had taken it from AI.
On an AI-heavy recommendation the security item is human-owned on
suitability grounds instead (the engine records a reroute only where
AI would otherwise have executed the item — a deliberate honesty
rule), so the hero silently omitted it while the timeline disclosed
it. The hero now names human-owned work in both cases and states the
applicable reason: company policy, or a poor fit for AI generation.
The engine was not changed; the disclosure was.

## 13. Evaluation panel (7 roles, 30-second comprehension test)

<!-- TODO(panel): per-role scores, 13-question answerable counts,
verdicts incl. FinOps and adversarial skeptic, issues found → fixed. -->

## 14. Remaining limitations and founder follow-ups

- `apps/marketing/src/app/methodology/page.tsx` still publicly
  describes the retired 30k/15k-tokens-per-effort-hour formula.
  NOT edited (marketing constraint) — founder follow-up required.
- Engine benchmarks (loops/hour, per-loop context sizes) are labeled
  benchmark defaults, not measured telemetry; the outcome-tracking
  extension defines the path to company-history calibration.
- Live provider usage ingestion remains designed-only (trust
  workstream gate); fixtures/interfaces implemented.
<!-- TODO: add anything surfaced by agents/panel. -->
