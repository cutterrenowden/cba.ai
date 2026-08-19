# Planning rescue — pass 3 report (2026-08-01)

Branch `rescue/planning-experience`, local commits only. Nothing pushed,
merged, or deployed; no production secrets touched; no marketing
animations or visual identity changed; no pricing claim made that the
engine cannot show its work for. Every reported behavior was reproduced
in the RENDERED app before any code change.

Commits in this pass: `98fd3b9` (readable time) · `1163a1e` (three-layer
AI-usage engine) · `6c9d19c` (phases) · `b5a2952` (scenario matrix) ·
`12fa251` (outcome actuals) · `d65aa3f` (result page) · `4b9353c` (E2E +
hero fix) · `9cdb00b`, `303778b` (scratch hygiene).

---

## 1. Reproduced failures

Measured on the completed real-model analysis `cms9qrthu…` (Customer
Analytics Dashboard) plus structured fixture runs:

- Default result view: **4,654 visible words across 35 H2/H3 sections**.
  The recommendation was a stat block — no timeline, no "what happens
  first", next actions below the alternatives.
- **14 distinct decimal-week values** on primary surfaces ("3.82 weeks",
  "14.34 weeks").
- AI-compute bucket **$0–$3 per plan** on every candidate, including
  multi-week AI-heavy plans — the ~$17 class.
- Internal vocabulary on primary surfaces (plan shape, packet,
  absorption ceiling, evidence standing, recompute lineage).

## 2. Exact source of the ~$17 estimate

`packages/core/src/plan/cost.ts`, now deleted:

```
aiTokensPerEffortHour = { input: 30_000, output: 15_000 }
packetAiCost = aiShareHours
  × ((30k × inputPer1M + 15k × outputPer1M) / 1M)
  × retryFactor (1 / reliability ≈ 1.11)
```

≈ **$0.35 per effort-hour**; ~50 AI effort-hours ⇒ ~$17. The defect is
conceptual, not arithmetic: tokens were derived from **human-equivalent
effort-hours**, so the model had no agentic loops, no repeated repository
context, no cache read/write distinction, no tool or reasoning tokens, no
concurrency, and no coupling to calendar duration. ~45k tokens per
effort-hour is three to four orders of magnitude below sustained agent
execution. Fixed at the source. No cost was hard-coded to look larger,
and no implausibly small cost was preserved because the old formula
produced it — the replacement is derived and independently validated.

## 3. Layer 1 — operating-workload inference

`inferAiWorkload` in `packages/core/src/plan/ai-usage.ts`. The customer
never estimates tokens; the engine infers the operating workload from the
plan. Strategy models: **ai_heavy** = min(agents, 4) × 8 active
agent-hours per working day × ceil(weeks × 5) working days — sustained
execution, not one call per task; **balanced_hybrid** scales agent-hours
by the AI share of plan effort; **engineer_only** meters no agent
execution and says so. Loops per active hour by mean profiled complexity
(10 simple / 8 medium / 6 complex). Per-loop token triplets
(low/expected/high): uncached input 4/6/10k, cached reads 30/50/80k,
cache writes 12% of reads, tool traffic 6/10/18k, output including
billed reasoning 1.5/2.5/4k. Multipliers: retry and debugging
1.15/1.30/1.55; review-response iterations 1.05/1.12/1.25. Every
assumption carries a source label — benchmark, company history, customer
input, or derived. Company calibration (measured tokens per agent-hour)
rescales the context sizes when it exists.

## 4. Layer 2 — deterministic calculation

`calculateAiCost` prices each token type against company-specific rates
(`AiCostProfile`: input, output, cache-read and cache-write per million;
defaults derive cache-read at 0.1× input and cache-write at 1.25× input
and are labeled derived), then applies enterprise discounts, internal
compute (agent-hours × internal rate), and subscription-seat allocation.
Attributed and incremental totals are tracked separately, so committed
spend can show a lower incremental cost without double-counting. All
values are triplets and the parts reconcile exactly to the totals.

## 5. Layer 3 — independent validation and bounded revision

`validateAiEstimate` re-derives everything independently rather than
reusing Layer 1's intermediates: burn must fall in [50k, 5M] tokens per
agent-hour; cost in [$0.05, $50] per agent-hour absent custom rates; a
top-down estimate (300k/500k/900k tokens per agent-hour) must agree
within 5×; loops below the item count flags one-call-per-task modeling;
monotonicity probes assert that more retries, agents, duration, or
pricier models never lower the result; totals must stay finite and below
2^50. Failures are structured `{layer, code, detail, revisionHint}` and
route back to the layer that can fix them, with at most three revisions.
Unresolved runs return the widest supported range plus notes naming what
would tighten it. The audit trail persists with the analysis and appears
only in advanced views.

Cross-strategy invariant: expected tokens human-led ≤ hybrid ≤ AI-heavy
for the same scope.

## 6. Old versus corrected results

| | Old formula | Three-layer engine |
|---|---|---|
| Basis | human-equivalent effort-hours | agent operating hours × loops |
| Token types | input, output | uncached, cached read, cache write, tool, output |
| Multi-week AI-heavy plan | ~$17 | hundreds to low thousands of dollars |
| Tokens | ~45k per effort-hour | 300k–900k per agent-hour (validated band) |
| Validation | none | independent bottom-up, top-down, scale, monotonicity |

Tested anchor: ai_heavy, 4 agents × 8h × 25 working days ⇒ 800
agent-hours, 6,400 loops, 530.8M expected tokens, ≈$1,037 provider cost
at standard rates. A 40-week 500-engineer program reaches 4.25B tokens,
finite and Number-safe. A rig calibrated to the retired ~45k
tokens-per-effort-hour scale **fails** the burn, top-down, and scale
checks and is revised upward with audit entries — the $17 class cannot
pass validation, and nothing hard-codes "$17 is invalid".

## 7. The recommendation as an execution plan

The hero states, in plain sentences and without opening anything:
recommended approach (derived from the strategy and any human-owned
routing), **Start with** (first phase and its top items), **Then**
(later phases), **Owners**, **AI's role** ("implementation and tests for
N items — every AI-written change is reviewed by a person"), **Stays
human** (named items with the reason), **Completion** (readable duration
against the deadline), **Total cost** (against the budget), **Main
bottleneck**, and a single **Next action**. The next action follows a
priority order: unresolved AI validation, then the cheapest lever for an
over-target plan with numbers attached, then unanswered estimate
questions, then the review decision.

## 8. Execution timeline

`derivePlanPhases` bands the schedule into 1–6 dependency-aware phases
(typically 2–3; deep chains cap at 6; a flat backlog honestly yields
one). Each phase carries a name, week window, items, depends-on links,
human roles, AI-assist and review notes, cost, a parallel-with-previous
marker, and risks. Overheads are allocated largest-remainder at cent
granularity so **phase costs sum exactly to the plan total** — proved
across 75 plans × 3 cost bands with zero cent mismatches, plus a
`phase_reconciliation` evals invariant and a browser test that re-adds
the rendered dollar strings.

**Correction after the panel.** Banding originally split only at
dependency-depth increases, so a backlog of largely independent items
became a single phase however long it ran — 25 of 75 evaluated plans,
including 30–40 week plans rendered as "1. Foundation, Weeks 1–33".
Two evaluators marked "what happens next" unanswerable because of it.
`splitFlatBand` now fires only when banding produced exactly one band
and the plan is materially long or large (≥2 items and either ≥6 weeks
or ≥8 items over ≥3 weeks), sequencing by completion order — which is
what "what hands off when" means for independent work, and which
guarantees a dependency can never land in a later phase than its
dependent. Cuts are placed at evenly spaced ideal boundaries snapped to
the largest *real* completion gap nearby, and a boundary with no
genuine gap is skipped: a truly concurrent block is never sliced by the
calendar. A representative 40-week, 12-item plan went from 1 phase to 6
(two items each, costs summing exactly to the plan total).
Corpus-wide, single-phase plans fell from 43 to 26 and every remaining
long single-phase plan is a one-item plan. Two new evals invariants
guard it: `phase_dependency_order` (no phase depends on a later phase;
phase finishes stay monotonic) and `phase_single_long` (a multi-item
plan spanning ≥6 weeks with real completion gaps may not render as one
phase).

## 9. Readable working time

One rule everywhere: days = round(weeks × 5), rendered as "3 weeks and
4 working days", compact "3w 4d", with ranges and deltas ("about 2 weeks
and 1 working day late"). `humanizeWeekMentions` rewrites decimal-week
mentions inside engine prose. Decimals survive only inside collapsed
advanced evidence, enforced by a browser test that sweeps the entire
default view.

## 10. AI operating plan presentation

For the recommended plan: "Expected AI consumption: 870 million tokens
(range 498 million–1.6 billion). Expected AI-compute cost: $1,100 (range
$600–$2,400)." Tokens always render as millions or billions, never raw
digits. Dollars round broadly (≥$1k to the nearest $100, ≥$100 to the
nearest $10) and **never carry cents** — the assumptions are far too
broad for that precision. Per-million token *rates* are the one place
cents appear, because "$0.20/M cache read" has no coarser honest form.

Execution assumptions render as bullets with source chips, e.g. "4
concurrent agents × 8 active hours × 41 working days = 1,312 active
agent-hours (sustained execution across the plan)" [Benchmark] and "8
execution loops per active hour, ~83k tokens per loop across context
re-reads, tool traffic, and output" [Benchmark]. Cost lines separate AI
compute, subscriptions allocated, human supervision, review and
verification, and expected rework, then sum to a stated total, with the
caveat that all of it is already inside the plan total. Validation
wording: silent when passed; "revised upward by an independent
plausibility check" when revised; the widest-range sentence plus what to
provide when unresolved.

## 11. Company AI environments

`AiCostProfile` on company context supports customer rates per token
type, enterprise discounts, internal-model compute rates, subscription
seats with an attribution share, and committed spend (attributed versus
incremental). The AI section links to company context to provide
measured burn or contract rates. Editing these through the UI is
partially covered — see section 21.

## 12. Hierarchy and content reduction

Measured on the rendered fixture app, default collapsed view:
**4,654 → 1,627 visible words; 35 → 8 H2/H3 sections** (targets were
<2,000 and ≤12). Re-runnable via
`apps/client/scripts/measure-result-page.mjs`.

Order: Recommended approach · Execution timeline · AI operating plan ·
What remains uncertain (≤3 visible) · Planning questions · Compare plans
· What could change this recommendation? (≤2 sentences) · Edit inputs —
with Other options considered, "Assumptions and calculations", and
"Manage this analysis" as collapsed groups.

Deleted or merged: the analysis-overview grid (completeness bar became
one inputs line; capacity narration became a link), the hero "What to
watch" list (the bottleneck sentence replaces it), the per-card "Still a
credible plan…" sentence, repeated range legends, the delete-panel role
notice, and an orphaned what-if module. Review, export, outcomes, and
delete collapsed into one manage group.

## 13. Jargon removal

| Old | New |
|---|---|
| "These plan shapes were evaluated and set aside…" | "Set aside because a company policy or a capacity limit prevents them…" |
| Evidence standing: Provisional / Grounded inputs | "Inputs: needs confirmation / grounded" |
| "feasibility" (as an impact word) | "whether a plan is possible" |
| `ITEM-2 · backend` packet labels | item titles |
| "packets" / "work packets" in engine prose | "items" / "work items" |

"Sensitivity", "flip multiplier", and raw snake_case survive only inside
collapsed advanced sections, where the audience is a reviewer checking
the math.

**Correction after the panel: the pages a customer sees first.** Pass 3
audited the result page and never audited the dashboard or the capacity
board, where four evaluators found the worst of it — the dashboard's
only quantitative card was headed "ABSORPTION CEILING", and the
capacity board carried "MAX AI PACKETS/WK" and "AI packets are
reviewable units of agent work". Twenty-one replacements shipped
across both pages, for example:

| Before | After |
|---|---|
| ABSORPTION CEILING | REVIEW CAPACITY |
| "Review capacity supports 77% of proposed AI output" | "Your reviewers can keep up with about 77% of the AI output your synced work would produce." |
| "The absorption ceiling is the share of proposed AI output your review capacity can sustain." | (deleted) "To raise that share, add dedicated review hours to the rotation or send less of the work to AI." |
| MAX AI PACKETS/WK | MAX AI WORK ITEMS/WK |
| "AI packets are reviewable units of agent work" | "The most AI-built work items your review rotation can accept in a week. Anything past that waits for review." |
| "AI effort-hours are not employee hours" | "Hours of AI-assigned work are not employee hours — agents work in parallel, but everything they produce still needs a person to review and supervise it." |
| PROPOSED AI EFFORT (HRS, TOTAL) | SIZE OF THE AI-ASSIGNED WORK (HRS, HUMAN-EQUIVALENT) |
| "makes that stretch infeasible" | "leaves no room for that delay" |

Verified as zero hits on all three views (dashboard, bare capacity
board, projected capacity board), checked twice — once against visible
text and once against raw rendered HTML so `title` and `aria-label`
attributes could not hide a term. Every quantity survived the rewrite
(77%, 3.2, 4.15, +0.95), as did the pass-2 capacity work (13/13 checks:
three distinct quantities, both scope labels, the inline derivations,
both intern bounds, the binding-constraint statement). A mechanical
`expectNoInternalVocabulary()` test now asserts twelve banned phrases
against the rendered DOM, so reintroducing them fails the suite.

The unit contradiction was closed from both sides without either
surface asserting a ratio, so both stay true if the engine's numbers
move: the capacity board says "Hours here measure how big the work is,
not how long agents run: the analysis page reports the time agents
spend running, which is a different measure and will not match this
number", and the result page labels its figure agent operating time.
AI resources also now appear in the roster under "AI RESOURCES — NOT
HEADCOUNT" ("Coding agents — 4 agents, priced per token, not paid by
the hour"), with no hours or salary column, so the pass-2 "160
available hrs/wk" error cannot return.

## 14. Preservation of prior-pass fixes

Verified against a rendered post-overhaul page and the browser suite:
policy-rerouting disclosure on cards ✓ · no numeric confidence anywhere
✓ · "What remains uncertain" with the rework-provenance wording intact
✓ · "What could change this recommendation?" in plain sentences with the
raw table collapsed ✓ · edit-inputs prefill with source lines and
diff-based lineage ✓ · deferral-basis honesty and bettered-by scope
caveat ✓ · unambiguous over-target wording ✓ · environment-scoped timing
copy with no production claims ✓ · answer chips, superseded banners,
delete-cascade disclosure, and the sensitivity evidence chain, all
covered by the suite ✓.

**Gap found during verification and fixed.** The hero named human-owned
work only when a *policy reroute* had taken it from AI. The engine
records a reroute only where AI would otherwise have executed the item —
a deliberate honesty rule — so on an AI-heavy recommendation a security
item that is human-owned on suitability grounds was disclosed by the
timeline but silently omitted from the hero. The hero now names
human-owned work in both cases and states which reason applies. The
engine was not changed; the disclosure was.

## 15. Scenario matrix (30 scenarios)

All 30 required scenarios exist as named tests: 19 new in
`ai-usage.matrix.test.ts` (with a scenario→test audit map in the file
header) and 11 mapped to existing tests. Coverage includes tiny 1-agent
hybrid; 2-week ai_heavy ≈100M tokens; the 530.8M anchor; a 500-engineer
40-week program at 4.25B tokens; a 78-week run monotone against 40
weeks; high- versus low-cache mixes (low-cache >1.5× cost per token);
blended model rates bounded by all-cheap and all-expensive; a 40%
discount pricing at exactly 0.6×; internal-model compute with zero
provider rates; subscription seats excluded from provider token cost;
committed spend with incremental ≤ attributed; a runaway 8M-tokens-per-
agent-hour calibration failing the scale bound; the retired 45k rig
failing and revising upward; one-call-per-task detection; hybrid
25%-versus-75% share scaling; range integrity across 14 triplets per
estimate; determinism; and audit-trail structure. **The matrix itself
found no engine bugs** — every scenario passed against the engine as
written, so no golden regeneration followed from it. (The engine was
later changed anyway, by the panel finding in section 18; see
section 15a.)

API-shape notes: a true multi-model mix is not expressible today (single
pricing pair, single-entry model mix), so it is tested via blended
rates; `discountPct` is a 0–1 fraction; complexity drives loop *rate*,
not per-loop token size, and the tests assert that actual contract.

## 15a. Correction after the panel: AI cost no longer bills idle calendar time

The panel's central finding (section 18) was a genuine Layer 1 modeling
flaw: agent-hours were `agents × 8 × ceil(weeks × 5)`, so a plan
stretched by human review waits billed agents for time they were not
executing. Agent-hours are now bounded by the work as well as the
calendar:

```
agentHours       = min(calendarCapacity, workDrivenNeed)
calendarCapacity = agents × activeHoursPerDay × workingDays   // ceiling
workDrivenNeed   = max(aiEffortHours × agentHoursPerEffortHour,
                       aiAssignedItems × 1h)
```

`agentHoursPerEffortHour` is a new labeled benchmark (1.2 / 2.0 / 4.0
operating hours per human-equivalent effort-hour of AI-assigned scope),
covering exploration, test-and-verify cycles, failure diagnosis,
discarded attempts, parallel agents on one item, and review-response
rework. It is an operating-TIME benchmark, never a token benchmark:
tokens still come from loops × per-loop context, so burn stays at ~663k
tokens per agent-hour inside the validated 300k–900k band, and ~1.3M
tokens per AI effort-hour — roughly 30× the retired 45k/effort-hour
rig, which Layer 3 still rejects. The hybrid "scale working days by the
AI share" haircut was removed as redundant once the work term exists.

Representative plan (4 agents, 235 AI effort-hours):

| | agent-hours | tokens | provider cost |
|---|---|---|---|
| 41 working days, before | 1,312 | 870.5M | $1,700 |
| 41 working days, after | 470 | 311.8M | $609 |
| 98 working days, before | 3,136 | 2,080.7M | $4,064 |
| 98 working days, after | **470 (identical)** | **311.8M** | **$609** |

Duration independence is now a pinned test, as are work sensitivity,
non-strict monotonicity, and a guard that the correction never exceeds
~3× on a representative plan. A new Layer 3 validator,
`AGENT_HOURS_DISPROPORTIONATE`, fires when agent-hours exceed AI
effort-hours by more than 5× — an independent constant, deliberately
not read from the benchmark so a bad override cannot silence its own
validator — with a `cap_agent_hours` revision hint and an audit entry.

Engine version → **plan-engine-v5**; goldens regenerated and reviewed:
9 of 12 files moved, with no change to any recommendation, feasibility
verdict, warning, rejection code, or validation status. AI-heavy plans
fell 2.2–2.6× (schedule stretch no longer billed); hybrids rose
1.3–1.9× (the removed haircut had been under-counting); cross-strategy
ordering held everywhere. One outlier, `security_heavy` ai_heavy@1,
fell 20.5× (1,635M → 80M tokens) — the reported defect in extreme form,
where policy rerouting left ~60 AI effort-hours across a 15-week
schedule and the old model billed 41 operating hours per effort-hour.
That case would now trip the new validator. Two new evals invariants
re-derive the calendar ceiling and the work bound from each plan's own
packets and assignments, and an end-to-end property asserts that
halving reviewer capacity stretches the schedule while leaving a
work-bound plan's agent-hours, tokens, and AI cost unchanged.

## 16. Outcome tracking and calibration extension

Implemented as interfaces and fixtures — nothing implies live tracking.
`AiUsageActualsSchema` records workspace-level actuals (source is
manual or provider-export *fixture* only; no per-person fields exist),
with strict validation against negative values, inverted periods, and
breakdown-versus-total contradictions.
`deriveAiCalibrationFromOutcomes` aggregates by median, gates each
metric independently on ≥3 qualifying samples, and refuses to calibrate
when median burn falls outside the [50k, 5M] plausibility band, so a
unit error cannot poison the engine. Its output feeds the
`companyCalibration` input that Layer 1 labels company_history, and
Layer 3 still validates independently. `parseProviderUsageExport` reads
two clearly synthetic Anthropic-shaped fixtures (a 12-day export at
82.97M tokens / $127.00, and a partial export that degrades to
lower-bound tokens and invents no spend), dropping attribution columns —
tests assert nothing key-shaped survives. Persistence uses a new
nullable JSONB column with `JSON_DB_NULL`; audit logs record provenance,
never the numbers. Live provider ingestion and four named client wiring
follow-ups remain designed-only, documented in
`outcome-tracking-extension.md`.

## 17. Browser regression suite

Pass-1/2 specs were reconciled to the rebuilt page (hero eyebrow and
heading, "Assumptions and calculations", the collapsed manage group,
removed sentences, demoted heading levels), and the overage assertions
now parse working-day prose and re-derive the arithmetic instead of
pinning the retired decimal wording. New `structured-pass3.spec.ts`
covers timeline rows and per-item execution tags, phase-cost
reconciliation scraped from rendered strings, AI operating-plan wording,
the no-decimal-weeks sweep, hero completeness, and the manage group with
delete-cascade disclosure.

Two assertions in the new spec were themselves wrong and were fixed
rather than accommodated by the app: one resolved to the bold label span
instead of the sentence; the other banned cents outright and caught the
per-million rates, and now exempts by unit rather than by value.

**Suites after the panel fixes (all green):** Playwright 32 · client 421
(49 files) · core 194 · api 231 · evals 206 · ai 24 · contracts 23 ·
pricing 17 · db 14; client `tsc --noEmit` clean. On the shared pass-3
analysis the rendered phase amounts $8,134 + $2,112 + $1,267 re-add to
exactly the rendered footer total and hero total of $11,513.

The shared hero anchor in the E2E helpers moved from the
basis-dependent eyebrow to the stable "Recommended approach:" heading
(the eyebrow differs across within-targets, reduced-scope and
over-target recommendations), with the eyebrow asserted explicitly in
the pass-3 spec so that coverage was not silently dropped.

## 18. Evaluation panel and 30-second comprehension test

Seven fresh evaluators (VP of Engineering, Engineering Manager, FinOps
/ AI-infrastructure reviewer, senior product designer, first-time
non-technical budget owner, planning-engine reviewer, adversarial
skeptic) drove the rendered app with browser automation. Each ran a
strict 30-second comprehension test: capture only what is visible
without opening anything, read it once, then answer the 13 customer
questions.

**Environment failure, and my error.** Six browser-driving evaluators
plus two dev servers on a 16 GB host exhausted memory (489–988 MB
free). Both dev servers wedged: the result route returned HTTP 500
("Jest worker encountered 2 child process exceptions") and eventually
stopped answering entirely, while the processes stayed alive and
listening at 0% CPU. Four evaluators (VP, EM, designer, planning-engine
reviewer) were blocked and could not see the pass-3 deliverable at all.
This was an orchestration mistake on my part, not a product defect, and
it cost most of a panel.

**The adversarial reviewer refuted it as a product defect** by
re-running the blocked evaluators' exact analysis ids against the
identical build and database on a healthy port: HTTP 200 with a full
hero and a 3-phase timeline in 11.7s and 7.4s, and a bogus id
returning a proper product 404 ("Analysis not found … It may have been
deleted, or the link may be out of date"). The blocking P0 is
environmental. It is recorded here rather than quietly dropped because
four evaluator reports rest on it.

**Results from the three evaluators who had a working server:**

| Role | 30-second score | Verdict |
|---|---|---|
| FinOps / AI-infrastructure | 12/13 | reject (on P1s below) |
| First-time budget owner | 11/13 | reject (on P1s below) |
| Adversarial skeptic | 11/13 | reject (on P1s below) |

What they confirmed, in their words: the FinOps reviewer reproduced
the engine by hand end to end — "4 agents × 8h × 162 working days =
5,184 agent-hours, × 8 loops × 83k tokens = 3.44B, and the token-type
table prices to $4,485 against the $4,500 displayed" — and recorded
that "the old failure mode is genuinely fixed: … never tens of
dollars, never cent precision, with execution assumptions printed
un-collapsed and each line source-labelled". The first-time budget
owner went "from sample project to a defensible decision in about a
minute", found "phase and bucket costs that reconcile to the cent when
I added them up by hand", and singled out "an AI-cost section I could
actually audit".

**Defects they found (all real, all being fixed this pass):**

- *AI cost scales with calendar time, not work.* Identical scope and
  agents, a plan stretched by human review waits bills proportionally
  more tokens — the engine bills agents for idle calendar time.
  Reported independently by FinOps and the skeptic. This is the most
  consequential finding of the panel and it is a genuine modeling flaw
  in Layer 1.
- *Two surfaces state AI work in hours and disagree ~5.6×* — "active
  agent-hours" (operating time) on the analysis page versus
  "AI effort-hours" (human-equivalent) on the capacity board, with no
  statement that they are different quantities.
- *The execution timeline degenerates to one phase* ("1. Foundation,
  Weeks 1–33") on real backlogs, so "what happens next" was
  unanswerable for two evaluators — the single most-missed
  comprehension question.
- *The next action tells a manager to approve their own analysis*,
  which their role forbids — admitted only inside a collapsed panel.
- *Internal vocabulary survives outside the result page*: the
  dashboard's only quantitative card is headed "ABSORPTION CEILING";
  the capacity board shows "MAX AI PACKETS/WK" and "AI packets are
  reviewable units of agent work". Pass 3 audited the result page and
  never audited the pages a customer sees first.
- *The hero never says why this approach* over the alternatives.
- *Deferred security work vanishes from the hero* on reduced-scope
  recommendations, so "what stays human-owned" was unanswerable.
- *Stale review-capacity figure* after a reviewer-capacity override.
- *Placeholder-derived costs* (a hidden ~32-hour-per-item default)
  presented with no provisional marker.
- *An error-status analysis renders the no-plan message*, blaming the
  customer's constraints for a technical failure.
- *All-human plans* print "AI's role: none" and then a bottleneck
  sentence about AI output waiting for human review.
- *An over-target plan already cut to 70% scope* is told to reduce
  scope.

## 18a. Re-run of the four blocked evaluators, against the fixed build

The VP, Engineering Manager, designer, and planning-engine reviewer
were re-run two at a time on a healthy server. All four completed every
flow, and all four rated the product usable without developer help.

| Role | 30-second score | Scenarios passed | Avg rubric | Verdict |
|---|---|---|---|---|
| VP of Engineering | **13/13** | 2/6 | 3.33 | reject |
| Engineering Manager | **13/13** | 4/5 | 3.64 | reject |
| Planning-engine reviewer | 12/13 | 5/6 | 3.75 | reject |
| Senior product designer | 11/13 | 5/8 | 3.49 | reject |

The pass-3 deliverables held up under hand-verification. The VP
re-derived every identity on the page and found them exact: phase costs
"11,507 + 4,580 + 1,221 = 17,308 exactly equals the stated total";
"4 agents × 8 h × 60 working days = 1,920 exactly"; "284 human-
equivalent AI hours × 2 = 568 agent hours exactly"; "568 × 8 loops ×
83k = 377M tokens exactly"; and — the correction from section 15a
confirmed from the outside — "the 70%-scope AI variants scale 0.859×
with AI WORK (244/284), not with calendar". The default view measured
1,921 words across 9 sections. The timeline fix was confirmed too:
"the single-phase collapse is genuinely fixed … three real phases with
distinct windows", with hand-checked sums on three separate plans.

The rejects were unanimous on a different problem, and it is the same
one four times over.

**The review-capacity story is incoherent.** The page names staff
review capacity as the main bottleneck and offers "add review capacity"
as the remedy — and adding review capacity does nothing. The VP raised
it from 3.2 to 8 h/week and got a byte-identical plan back, still being
told to add review capacity, in a sentence that contradicts itself
("this plan's review demand is ~2.9 h/week against 8 h/week declared,
and its schedule queues for it"). The EM raised it to 40 h/week with
the same result. The designer watched the hero keep asserting the
bottleneck while the stat tile beneath it showed the raised capacity.
The root cause candidates — an override that never reaches the
scheduler, or bottleneck detection matching any warning whose prose
mentions "review capacity" — are being separated by investigation
before anything is changed.

Related, and reported by three of the four: the product describes a
queueing model it does not implement. The capacity board says "Plans
held back by review capacity stretch to fit it; they are rejected only
when a deadline, budget, or policy leaves no room for that delay", but
at 1.6 h/week declared capacity all eight plans were hard-rejected as
"infeasible at current review capacity" despite 45 weeks of deadline
headroom and $250k of budget headroom.

Also found: the capacity board contradicts the plan it explains (a
reviewer who is staffed, paid $4,984, and named as the constraint is
filed under "available, not assigned by this plan"; the board reports
"0 — No items required policy rerouting" for a plan whose timeline
carries a security-sensitive human-owned badge; review load reads 2.46
h/wk on the board and ~3 h/wk on the hero); phase parallelism flags
contradict the stated sequence ("Then: … then … then …" against four
phases each labeled "Runs in parallel with the previous phase"); the AI
cost lines' relationship to the plan total is misstated on small plans;
and a version note omits an inherited override, so a reader cannot tell
the version runs on overridden capacity.

## 18b. The review-capacity defect, and what it actually was

The investigation the panel forced turned up something worse than
either hypothesis: **the declared review-capacity override never
reached the scheduler.** It reached the policy gate and stopped there.

```
#edit-review-capacity → RecomputeOverrides.reviewCapacityHoursPerWeek
  → applyOverrides: policy.reviewerHoursPerWeekAvailable = <value>
                    policy.reviewCapacityDeclared = true
  → generateScenarios → evaluatePlan → computeTimeline(plan)
      ← never receives inputs.policy; its review rate comes from
        resources[].profile.reviewHoursPerWeek × availability
```

So raising the number changed nothing (the gate was already satisfied),
and lowering it hard-rejected every plan by testing the new number
against a schedule that had never stretched to fit it. Both reported
symptoms were the same bug. The repository contained its own proof:
`applyMultiplier(inputs, "reviewer_capacity", k)` in the sensitivity
engine scales the policy figure *and* every profile's review hours —
which is why the "more reviewer capacity never slower" eval passed
while the product's own override was inert. Two code paths, one of
them right.

Fixed by distributing the declared aggregate across the profiles that
actually review, proportionally to the review budget they already
carry, so the profile-derived aggregate equals the declared number.
A latent sibling bug went with it: a team-level capacity with no
per-profile hours previously reached neither the gate nor the
scheduler, so "declared, but zero available" rejected everything.

Rendered before → after on the VP's exact case (override to 8 h/week):

| | before | after |
|---|---|---|
| Completion | about 8 weeks and 4 working days — 1 week 4 days late (26% beyond) | about 4 weeks and 2 working days — within the 7-week deadline |
| Phases | Weeks 1–6 / 5–8 / 8–9 | Weeks 1–3 / 3–4 / 4–5 |

The designer's case (override to 40 h/week) went from 40 weeks and 1
working day to 7 weeks and 3 working days.

**The loose bottleneck detection is gone.** The regex that matched any
warning whose prose mentioned "review capacity" was replaced by a typed
`capacityWait` the engine emits (wait weeks, review-wait weeks, waiting
item counts, a reviewer-bound flag), exposed on the public plan and
read by the hero, the bottleneck sentence, and the queue notice alike.
Absence of the field means "not known to queue" — never "assume it
does". The lever now names real numbers ("add review capacity beyond
the 3.1 h/week declared — 2 items sit finished and waiting for a
reviewer, about 4 weeks of waiting between them") and disappears
entirely on plans that do not queue.

**The queueing model now matches the promise.** The copy was right and
the engine was wrong: plans stretch to fit any positive review
capacity, and `REVIEWER_CAPACITY_EXCEEDED` is hard only at *zero*
declared capacity on a plan that needs review — a schedule can absorb
any positive rate by taking longer, but it cannot absorb zero. The
eight-plan wipeout at 1.6 h/week now returns "about 28 weeks and 3
working days — within the 60-week deadline, $18,407 — within the
$400,000 budget", while an override to zero still refuses honestly
("The team declares no weekly review time, and every plan needs
review").

**Phase parallelism stopped lying.** `parallelWithPrevious` now
requires genuine overlap *and* not being transitively
dependency-downstream: across the dev corpus 97 of 133 non-first phases
were flagged parallel before, 26 after — 71 flips, every one from true
to false, every one dependency-downstream. The hero's "Then:" sentence
and the timeline rows now derive from one shared function, so they
cannot disagree.

Engine → **plan-engine-v6**. Numerics did not move; engine *output* for
identical inputs did (candidate membership under the new gate, the
parallel flag, the new field), which is what the version contract says
to bump for. The golden diff is purely additive — three new pinned
fields, no cost, duration, risk, rejection code, feasibility, or
recommendation changed. Two new invariants pin capacity-wait
consistency and phase-parallel honesty, and the existing
`policy_reviewer_capacity` invariant was re-derived to the new rule
rather than left encoding the old one.

## 18c. The remaining panel findings

**The capacity board contradicted the plan it exists to explain.**
`projectPlanHours()` iterated `plan.assignments` only, and reviewers
never appear there — they live in `plan.reviewChains`. So a staff
engineer carrying 35.6 review hours across six items projected to zero
and was filed under "available, not assigned by this plan", on a plan
that paid $4,984 for their time and named their capacity the
constraint. The projection now folds review-chain hours in on the same
denominator, and the table separates building from reviewing. It also
shows the figure that actually explains the constraint: 3 review hours
a week is 9% of a working week but **94% of a 3.2 h/week review
rotation**.

**The board no longer denies routing the plan asserts.** It reported
"HUMAN-OWNED PER POLICY: 0 — No items required policy rerouting" beside
a timeline badge reading "SECURITY-SENSITIVE WORK — HUMAN-OWNED". Both
statements were literally true under the engine's deliberate semantics
(a reroute is recorded only where AI would otherwise have executed the
item; this item had AI-suitability 0.3, so it was human-owned by poor
fit), but together they read as a flat contradiction. The board now
reports both quantities — "work items people build: 1 of 6" and "of
those, taken from AI by policy: 0 of 1" — and explains the difference
in plain words, naming the item and noting that security-sensitive work
stays with engineers and needs staff review either way.

**Review load now reads the same on both surfaces.** The board summed
review chains for AI-executed items only (2.46 h/wk) while the hero
summed all chains (3.0 h/wk), at different precisions. Both now use one
shared function at one precision, with the AI-only figure retained and
labeled as the slice it is.

**A part was larger than the whole.** On a two-item plan the AI section
printed cost lines summing to $1,956 under the claim that all lines sit
inside the plan total — which was $1,911. The supervision figure was
two display-rounded numbers multiplied: the engine writes "~8h at avg
$111/h" for a true 7.5 hours, and 8 × 111 exceeded the plan's entire
$832.50 labor bucket. It is now derived from the plan's own AI effort
hours, clamped to the labor bucket, and the copy states a relationship
that is checked against the total ("part of the plan's $1,911 expected
total — about 99% of it. The remaining $10 sits in the plan's other
cost lines"). If the lines ever exceed the total, the copy names each
figure instead of claiming inclusion.

**Version notes disclose inherited settings.** A recompute starts from
its parent's stored inputs, so an ancestor's override stayed in force
invisibly — v6 ran on a 6 h/week review capacity inherited from v4
while its note listed only that version's answers. The note now
separates "changed in this version" from "inherited from an earlier
version and still in force (from v4)".

## 18d. Confirmation round

Two fresh evaluators (VP of Engineering, planning-engine reviewer) were
given the seven claimed fixes and asked to break them. Both answered
**13 of 13** comprehension questions from a single read of the default
view, and both rated the product usable without developer help. Their
verdicts agree line by line: five fixes confirmed, two not.

**Confirmed.** The override reaches the scheduler in both directions
(3.2 → 12 h/week moved a plan from 8 weeks 3 days / $17,624 to 3 weeks
2 days / $17,453; 3.2 → 40 turned a 70%-scope 12-week plan into a
full-scope 5-week 2-day plan; 3.2 → 1 stretched rather than rejected).
Plans stretch to fit any positive capacity — 1 h/week gives 32 weeks,
0.1 h/week gives 284 weeks, and only exactly zero refuses, with a named
cause and a one-edit recovery. Parallel-phase labels produced no false
positives across eight versions and always matched the hero's "Then:"
sentence. The AI cost lines reconcile in every version checked
($7,100 of a $20,973 total; $7,020 of $17,624), and both evaluators
re-derived the identities by hand — phase costs summing exactly, cost
buckets summing exactly, token tables summing to the stated total,
"128.4 × 2 = 256.8 agent hours", "2 × 8 × 43 = 688". Inherited
overrides are disclosed verbatim.

**Not confirmed, and being fixed.** The bottleneck attribution runs
opposite to reality at both extremes: at 200 h/week declared with 9.4
used (4.7% utilisation) the hero still names staff review capacity as
the main bottleneck, while at 1 h/week — the single input that
stretched the same plan from 8 weeks to 19 weeks — it names a phase and
never mentions review capacity at all. A true positive exists in the
middle (3.1 of 3.2 h/week correctly names review capacity, with a lever
that counts the waiting items), so the signal works in the ordinary
case and fails at the edges. Separately, the capacity board still
measures against the company profile rather than the version's declared
capacity, so a customer who raises their own capacity to 12 h/week is
told they are at "232% — over the declared review budget", and the
board still describes the workspace where it should describe the
projected plan (AI-share counts that ignore deferred items, staffed
engineers listed as unassigned, workspace agent counts instead of the
plan's).

## 18e. What the inverted bottleneck actually was

Neither hypothesis was right, and the truth is more interesting than
either. `reviewerBound` was a **wait ratio** — review wait against
total wait — and wait bookkeeping cannot see either failing case.

*The false positive was a lane-ordering artifact.* The greedy
scheduler commits reviews to a reviewer in topological packet order and
its `reviewFreeAt` pointer only moves forward, so it is not
work-conserving. On the fixture backlog the security item (human, 32h
at 16 h/week) finished executing at week 2.0, pushing the reviewer's
pointer to 2.016 — even though that reviewer sat idle from week 0.27.
Every packet sequenced behind it then booked the *entire gap* as
waiting for a reviewer: 2.97 review-wait weeks inside a 2.6-week plan.
The wait was manufactured by an **engineer's** execution time, and it
survives at any review capacity, which is exactly why 200 h/week still
read as reviewer-bound.

*The false negative is that review can consume the critical path
without ever queueing.* On a dependency chain each review begins the
instant its item finishes, so `reviewStart == finish` and nothing is
recorded as waiting. At 1 h/week a four-hour review simply *takes four
weeks*, on the critical path. Wait totals near zero, so a plan that
review scarcity had stretched 2.5× to 22× reported "not reviewer-
bound".

The fix is to compute the phrase's actual meaning: re-run the expected
pass at 4× review capacity and call the plan reviewer-bound when that
saves **≥15% and ≥0.5 weeks**. The separation is clean and monotone —
0.1 h/week saves 74%, 1 → 70%, 3.2 → 53%, 8 → 37%, 20 → 21%, 40 → 12%,
200 → 2.8% — and it costs one extra scheduling pass per plan, far less
than the sensitivity engine's five full pipeline runs. Recorded waits
now charge only against a resource's real occupancy, which changes no
duration and makes every wait figure a surface quotes defensible. The
phase badge reads the per-item form of the same verdict ("Limited by
review capacity — more review time would finish this sooner"), the
execution-contention case keeps its own honest name, and the hero
distinguishes queueing ("AI output waits for human review") from
review-on-the-critical-path ("reviewing the AI output, not building it,
sets this schedule").

Verified in the browser on one backlog at four declared capacities:

| declared | bottleneck before | after | phase badges | board |
|---|---|---|---|---|
| 1 h/wk | "The 'Foundation' phase" | **review capacity** (24w) | none → 3 | 97% |
| 3.2 | review capacity | review capacity (8w) | 3 | 90% |
| 40 | "review capacity" | **"The 'Foundation' phase"** (2w3d) | 2 → none | 211% over → **23%** |
| 200 | "review capacity" | **"The 'Foundation' phase"** (2w1d) | 2 → none | 232% over → **5%** |

**The evals invariant had been asserting the broken definition** and
passed on both inversions; it was rewritten. The golden diff moved
`reviewerBound` false→true on 23 plans and true→false on none — the
corpus had been under-detecting all along — with no cost, duration,
risk, phase count, recommendation, overage, or warning changing
anywhere. Engine → plan-engine-v7, and two counterfactual figures are
now pinned so future drift shows up as a number rather than a flipped
flag.

## 18f. Final check, and what a fix cost elsewhere

A skeptical evaluator re-tested only the two claims that had failed,
plus a regression sweep. **Both are confirmed fixed.** The bottleneck
attribution now tracks what actually moves the plan across six
declared capacities on one backlog: 0.2 h/week gives 122 weeks and
names review capacity with a lever citing "4 items sit finished and
waiting for a reviewer"; 3.2 gives 10 weeks 2 days and still names it
at 97% utilisation; 40 gives 2 weeks and names the critical-path phase
instead, with no review badge and no lever; 200 likewise. The decisive
negative test — 200 h/week with a one-week deadline, so the plan is
over target but review is at 8% utilisation — offers only "extend the
deadline by about 3 working days" and never mentions review capacity.
The board's denominator fix is confirmed at every capacity, with its
percentages matching the plan page's review-load tile, and all three
sub-checks (deferred-scope disclosure, staffed people never listed as
unassigned, plan agent staffing) confirmed.

**But the board fix broke two things elsewhere, and the same evaluator
caught them.** Pushing the declared aggregate into the per-person
derivation made that derivation physically impossible: at 200 h/week
the page reads "1 × 250 dedicated review h/wk × 80% availability = 200
h/wk", and "total for planned work 32 h/wk · of which formal review
budget 200 h/wk" — a subset larger than its set — while printing two
different utilisations for the same reviewer (49% and 8%). The cause is
back-deriving inputs the customer never gave, instead of stating a
declared figure as declared. Separately, the headroom card had its
denominator switched to the version's declared capacity while its
numerator stayed the workspace-wide full-AI hypothetical, so for one
12 h/week version the plan page says review capacity is the bottleneck
while its own board says "Your reviewers can keep up with all of that
AI output" and drops review capacity from the bottleneck list — two
surfaces reaching opposite conclusions about the headline constraint.
Both are in the final fix round, along with a leaked raw enum
("Binding constraint: ai suitable work volume") and a singular/plural
error.

This is the honest shape of the pass: three rounds of evaluator-driven
fixes, and the third round's fix introduced defects the fourth had to
clean up. Each round's findings were smaller and more localized than
the last — engine modeling errors, then cross-surface contradictions,
then derivation and wording — but the lesson stands that a fix to a
shared quantity needs the same cross-surface check the original defect
did.

## 18g. Closing the last round

The four defects the final check found are fixed. Derivations are once
again computed from real workspace profiles, so a declared aggregate is
presented as a declaration ("This analysis declares 12 h/wk … for the
whole rotation") with the profile derivation still shown and labelled
overridden — no more 250-hour review weeks and no review budget larger
than the working week. The two utilisation figures are separated by
denominator ("Projected share of their working week" versus "% of that
budget") with a sentence reconciling them. The headroom card now leads
with a plan-scoped verdict that consumes the engine's own
`capacityWait` and `moreReviewCapacity`, so at 12 h/week the board says
"Review capacity is what limits this plan — the same constraint the
plan summary names as its main bottleneck", and at 40 and 200 h/week
both surfaces agree it does not. The workspace-wide hypothetical keeps
its own scope label and its own denominator.

The new browser assertions pin the *class* rather than the instance:
the board's verdict must equal the plan's bottleneck line, and every
printed per-person "× N dedicated review h/wk" must be at most 40.

## 19. Acceptance criteria

**Met.** AI cost is derived from an operating model and independently
validated, with the $17 class provably rejected and the estimate now
bounded by work rather than calendar time — a property an evaluator
confirmed from the outside (70%-scope variants scaling 0.859× with AI
work, not duration). Phase costs reconcile exactly to the plan total,
verified from rendered strings by three separate evaluators adding them
by hand. Customer surfaces carry no decimal weeks, no cent-precision AI
costs, and no internal vocabulary — on the result page, the dashboard,
and the capacity board, with mechanical tests guarding all three. The
default view is 8–9 sections and about 1,900 words, down from 35
sections and 4,654. The execution timeline conveys sequence. The
recommendation reads as an execution plan: what to do, why, what
happens first and next, who owns it, where AI is used, what stays
human, what was deferred, how long in working days, what it costs, the
bottleneck, and one next action the reader's role can actually take.
Comprehension in the final rounds ran 13/13, 13/13, 12/13 and 11/13,
and every evaluator who reached a working server rated the product
usable without developer help. All suites are green: client 492 · core
219 · api 233 · evals 206 · contracts 23 · ai 24 · pricing 17 · db 14 ·
browser 34.

**Not met, and honestly so.** No evaluator has yet returned an
`accept` verdict. The last full round's rejects rested on the
review-capacity incoherence and the board contradictions, all of which
are now fixed and independently re-verified — but "the defects that
caused the rejection are fixed" is not the same claim as "a fresh
evaluator would now accept", and this pass ends without that
evidence. A further confirmation round is the obvious next step and is
not something to infer from the fix log.

## 20. What a customer sees now, end to end

A completed analysis opens with what to do and why, what happens first
and next, who owns it, where AI is used and what stays human, how long
in working days, what it costs against the budget, the bottleneck, and
one next action — then the phase timeline with per-phase costs that
re-add to the total, then the AI operating plan with volumes and costs
as ranges over stated, sourced assumptions. Everything else — the
alternatives, the assumptions, the raw sensitivity table, the audit
trail, the management actions — is one click away rather than in the
reader's path.

## 20a. What this pass taught, beyond the fixes

Three patterns recurred and are worth carrying into the next pass.

**A number that is never wrong can still never be right.** The retired
AI-cost formula, the inert review-capacity override, and the inverted
bottleneck signal all passed their tests. The override even had a
passing eval — because `applyMultiplier` scaled both the policy figure
and the profiles, exercising a path the customer never used. The
bottleneck invariant asserted the broken definition and passed on both
inversions. Tests that re-derive the customer-visible claim, from the
customer's entry point, are the only ones that would have caught these.

**Two surfaces stating the same quantity will drift unless they share
a source.** Agent operating hours versus human-equivalent effort;
review load at 2.46 versus 3.0; the board's "0 items required policy
rerouting" beside a security badge; the board's verdict versus the
plan's bottleneck. Each was fixed by making one function the source and
labelling the other quantity precisely, not by adjusting copy.

**Fixing a shared quantity needs the same cross-surface check the
original defect did.** The board denominator fix produced a 250-hour
review week; the AI-cost fix left a rendered identity that no longer
multiplied out. Both were caught by evaluators re-deriving arithmetic
by hand, which is exactly what a customer with a calculator does.

## 21. Remaining limitations

- **Founder follow-ups on the marketing site** (deliberately not edited
  under the marketing constraint, both now contradicting the product):
  `apps/marketing/src/app/methodology/page.tsx` still publicly
  describes the **retired** 30k/15k-tokens-per-effort-hour formula —
  which this pass replaced and which Layer 3 now actively rejects as
  implausible; and `ABSORPTION_CEILING_DEFINITION` is still defined and
  rendered on the marketing home page, after "absorption ceiling" was
  removed from the product as internal jargon. The marketing test is
  self-contained (it asserts its own constant against a literal), so
  nothing breaks — the public site simply now teaches vocabulary and
  arithmetic the app no longer uses.
- Engine benchmarks (loops per hour, per-loop context sizes) are labeled
  benchmark defaults, not measured telemetry. The calibration path
  exists but no company history has been recorded yet.
- Live provider usage ingestion is designed-only; the client wiring for
  recording actuals is listed but not built.
- A true multi-provider model mix is not yet expressible in the public
  inputs (single rate pair per plan).
- Editing the company AI cost profile end-to-end through the UI is not
  fully verified; the AI section links to company context.
- Prior-pass residuals still open: analyses list and review queue lack
  search, filter, and pagination; free-text answers remain
  recorded-only; production latency remains unmeasured and unclaimed.

## 22. Files changed

Engine: `packages/core/src/plan/ai-usage.ts` (+ matrix tests),
`phases.ts`, `ai-actuals.ts`, `cost.ts`, `scenario.ts`, `version.ts`.
Contracts: `plan.ts` (AiUsageEstimate, PlanPhase), `ai-usage-actuals.ts`,
`outcomes.ts`, provider-export fixtures. API: `planning.ts`,
`planning-map.ts`, `calibration.ts`, `ai-usage-actuals.ts`, plus a
nullable JSONB migration. Client — result page: `OutcomeSummary.tsx`
(hero), `PhaseTimeline.tsx`, `AiOperatingPlan.tsx`, `page.tsx`,
`format.ts`, `ScenarioCandidateCard.tsx`, `WhatRemainsUncertain.tsx`,
`WhatCouldChangeThis.tsx`, `OtherOptionsConsidered.tsx`,
`item-names.ts`, and the post-panel additions `error-state.ts`,
`security-items.ts`, `error.tsx` boundaries at three route levels.
Client — other surfaces: `dashboard/page.tsx`,
`dashboard/review-capacity-card.tsx`, `planning/capacity/*`,
`planning/loading.tsx`, `planning/page.tsx`, plus
`scripts/measure-result-page.mjs`. Evals: invariants and regenerated
goldens, refreshed benchmark baseline. Docs: `architecture.md`
(authoritative spec), this report, `outcome-tracking-extension.md`.

Commits: `98fd3b9` readable time · `1163a1e` three-layer engine ·
`6c9d19c` phases · `b5a2952` scenario matrix · `12fa251` outcome
actuals · `d65aa3f` result page · `4b9353c` E2E + hero human-owned fix
· `9cdb00b`, `303778b`, `d1f93f1` scratch hygiene · `bf25a7c` AI-cost
calendar fix + timeline sequencing · `42b46bf` baseline refresh ·
`0f7c74a` dashboard/capacity plain language · `f1ddd41` result-page
panel fixes.
