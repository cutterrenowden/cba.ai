# ARCHITECT — Strategy: The Absorption-Ceiling Company

> **CURRENT STRATEGY — SOURCE OF TRUTH** (approved by the founders,
> 2026-07-28). Supersedes the pre-pivot agency GTM in
> [`docs/go-to-market/`](../go-to-market/) (kept there, banner-marked, as
> historical material). Repository facts cited in Phase 1 describe the
> repo **as of the strategy analysis** (commit `bd92f53`, 2026-07-28);
> the `reposition/hybrid-capacity-planning` branch has since implemented
> the reposition — see the execution record in the appendix.

## Context

The founders asked for an independent, evidence-based determination of the strongest future direction for this startup — with no obligation to preserve the current product, category, integrations, or human-in-the-loop posture. Three exploration agents mapped the full repository; market and technical research was conducted against July 2026 sources. This document is the deliverable: reconstruction, landscape, five directions, one decision, precise company definition, demo design, and execution plan.

**The decision in one sentence:** Reposition ARCHITECT as the **capacity-and-budget planning system for hybrid human+AI engineering organizations** — the product that tells a VP of Engineering how much AI-agent labor their org can actually absorb, and what mix of people and agents ships the roadmap for the least money, with auditable math — sold to product companies of 50–500 engineers, not agencies, with the existing deterministic engine as the core and a calibration loop (predicted vs. actual, fed by Jira + GitHub + AI-tool usage data) as the moat.

---

# Phase 1 — What this company actually is (repository evidence)

**Repo facts:** 2 contributors (chenfenlei: backend/GTM; Cutter Renowden: marketing site), 105 commits, 2026-06-29 → 2026-07-27, AI-assisted bursty velocity (47 commits on 07-11). Zero pilots, zero customers, zero revenue, nothing deployed (`README.md:282` — staging still "Planned"), no investor materials, and `docs/research/` is empty.

**Three conflicting product definitions coexist:**
1. **Blueprint** (`intern_ai_cost_benefit_blueprint/`, one commit 07-03, never revised; 17,680 lines of which **77% is auto-generated template padding**): "intern-vs-AI cost-benefit decision support" for six enterprise personas incl. HR/legal.
2. **The built product** (`README.md:3-5`): Jira backlog + hand-authored company context → ranked staffing scenarios (cheapest/fastest/balanced/AI-heavy/engineer-heavy/intern-friendly) with optimistic/expected/pessimistic cost & duration, policy gates, review-gated export, audit trails. Buyer: unspecified "engineering leaders."
3. **GTM docs** (07-19, `docs/go-to-market/positioning.md`): US software **agencies, 10–30 engineers**; buyer = owner; problem = fixed-bid pricing ("price and staff every project with math you can defend"); 32 named prospects; free 4-week pilot; 10 falsifiable hypotheses with kill criteria — good discipline, entirely unvalidated.
4. The **marketing site still sells the pre-pivot product** ("The Architecture of Efficiency"), including a **Slack integration that exists only as a mock** (`apps/marketing/src/app/page.tsx:65` vs `packages/integrations/src/providers.ts:95-98`) and a scenario taxonomy the real engine no longer produces.

**What is real and demo-ready today** (no API key needed, seeded demo tenant):
- Full planning workflow live against `/api/v1` (~20 endpoints): context import w/ completeness scoring, capacity view with mentor/reviewer bottlenecks, Plan Composer, Scenario Simulator (ranked O/E/P scenario cards, structured policy rejections, sensitivity flip table), review-gated export, usage metering, team invitations, append-only audit log.
- **The deterministic engine** (`packages/core/src/plan/`, ~1,530 LOC): a genuine greedy DAG scheduler with resource leveling run at 3 estimate levels (`timeline.ts:128-175`), Pareto-front annotation, a composite risk score, 9 structured policy-rejection codes with kept rejections (`policy.ts`), structural invariants that throw ("interns must have mentors", `types.ts:197-210`), and — the single most strategic artifact in the repo — a computed **"timeline is reviewer-bound, not effort-bound"** diagnostic (`timeline.ts:73-81`).
- **Enterprise-grade plumbing** rare at this stage: versioned contracts w/ 45 fixtures + 18-code error taxonomy (`packages/contracts`), LLM metering with quota/cache correctness (`packages/api/src/usage.ts`), prompt redaction that records included data categories (`packages/ai/src/llm/redact.ts`), append-only fact provenance (`ContextFactLog`), tenant isolation with tests, deterministic recompute with lineage (`PlanningAnalysis.parentId`).

**What is honestly weak:**
- **The "AI"**: exactly 2 single-shot LLM call sites, only on the pasted-backlog path (`packages/api/src/planning.ts:151-177`), mock by default. Notably, the task profiler already scores **`aiSuitability` — "how much of the work an AI coding agent could do with human review"** (`packages/ai/src/prompts/planning.ts`).
- **The math is honest but uncalibrated**: 5 hand-written scenario templates × 2 scope levels (≤10 candidates, no search/optimization — `scenario.ts:1-9` "No solver and no randomness"); triplet arithmetic with no correlation model (Monte Carlo explicitly deferred, `triplet.ts:1-9`); 5-probe one-at-a-time sensitivity; **every coefficient invented** (coordination k=0.05, 30k tokens/effort-hour, risk weights).
- **The learning loop is absent**: `history.*` fields are collected, weighted for completeness, and **never read by any engine module**; `OutcomeRecord` (actuals) is written by a form and **read by nothing**. The product never gets better.
- **The onboarding burden is the product's biggest risk**: GTM promises "one backlog export + 30 minutes" but reality is a hand-authored ~300-line JSON with per-role O/E/P hourly cost triplets, mentor/review hours per week, per-item blast radius and security sensitivity, historical velocity and cycle-time distributions — pasted into a textarea the team's own UX audit calls "developer-shaped" (`docs/ux-redesign/README.md:111`). Jira sync populates only `work.items` and cannot supply the fields the engine depends on most.
- **Overbuilt vs. maturity**: 28 DB models (25 in the first migration), 10 integration-provider enums with 1 implemented, two complete coexisting engines (the legacy one still powers the public marketing demo), full commercial metering with zero customers.

**What should not currently be promised:** Slack anything, HRIS/payroll/finance integrations, "reads your Jira and Slack activity," autonomous planning, delivery-date accuracy (uncalibrated), OAuth Jira, a deployed product.

---

# Phase 2 — Landscape (external research, July 2026)

*All items below are external research unless marked inference.*

### The macro moment
- **66% of public-company CEOs plan to freeze or cut hiring through 2026** while making major AI bets; 4 of 5 CFOs freezing/reducing capacity (Fortune, Mar 2026). Salesforce: $300M on Anthropic tokens + engineering hiring freeze, claiming 30%+ gains.
- **AI coding is now a volatile, usage-based budget line**: $200–$2,000/engineer/month; Copilot fully usage-based since June 2026; Uber exhausted its **annual** AI-tool budget in 4 months; 80% of companies exceed AI budgets; a 100-dev org spends $400–600k/yr.
- **The productivity paradox is now measured**: ~93% adoption but delivery gains plateau near ~10%; devs use AI in ~60% of work but fully delegate only 0–20%; "a 10–40% productivity gain does not justify a 20–40% headcount reduction."
- **The binding constraint has moved to review/verification**: CircleCI 2026 — feature-branch throughput +59% YoY while median-team **main-branch throughput fell**; LinearB — AI-authored PRs wait **4.6×** longer for first review, review time +91%; bugs per PR +54%. Senior engineers are the bottleneck; "the bottleneck has moved from writing code to deciding whether code is safe to merge."

### Competitive map
- **Engineering intelligence (measurement — crowded, backward-looking)**: Jellyfish ($500–800/dev/yr, $30k minimums; AI Impact dashboard + Capacity/Scenario Planner), Faros (AI ROI baselines), Waydev, Exceeds AI ("agent intelligence layer"), Allstacks, Swarmia, LinearB. **DX was acquired by Atlassian (Sept 2025)** — incumbents are consolidating measurement. All of them tell you what happened; none plans hybrid human+AI capacity forward with cost math.
- **Atlassian**: Rovo agents GA (assignable work in Jira), Rovo Studio GA, "Strategic Planning in Focus" EAP mid-2026, AI-credit governance. Owns the work surface, not the labor economics.
- **Workday Agent System of Record (GA)**: onboard/govern/cost-track AI agents like employees. Validates the "manage agents as workforce" category; HR-platform-centric, no delivery/engineering awareness.
- **Probabilistic delivery forecasting** (ActionableAgile, Nave): niche Jira plugins, throughput-only Monte Carlo, no cost/staffing/AI dimension.
- **Token FinOps** (Vantage, Amnic, TrueFoundry, Helicone): infra cost observability/gateways; no connection to delivery plans or staffing.
- **Hybrid human+AI *planning***: consultancies publish ratios ("1 human : 3–8 agents") and frameworks; Staffing Industry Analysts calls it a new era of workforce planning — **no software product found that owns it**. This is the whitespace.

### Technical frontier — what's real vs. theater
- **MCP is the dominant agent-tool protocol** (~97M downloads, all major vendors); A2A under Linux Foundation with joint interop spec expected Q3 2026. Exposing planning state via MCP is now table stakes-cheap and genuinely useful.
- **Long-horizon autonomous agents remain unreliable**: pass@1 falls ~76%→52% as horizon lengthens; models verbalize uncertainty but don't act on it; the credible pattern is **symbolic/deterministic verification with execution-time plan repair**. *(Inference: the repo's "LLM proposes, deterministic engine decides" invariant is the architecturally correct bet for 2026 — full autonomous planning agents would be investor theater.)*
- Calibration/UQ for agentic settings is an open research problem — a product that accumulates predicted-vs-actual delivery data has data nobody else has.

### Willingness-to-pay anchors
Engineering intelligence: $350–800/dev/yr established. AI coding spend itself: $2.4k–24k/engineer/yr. *(Inference: a planning layer that governs that spend and defends headcount plans supports $30–75k ACV at 100–300 engineers.)*

---

# Phase 3 — The opportunity space (5 directions)

| # | Direction | Buyer | Verdict |
|---|---|---|---|
| 1 | **Agency proposal-pricing copilot** (current GTM) | Agency owner, 10–30 eng | Sellable, not fundable |
| 2 | **Hybrid human+AI capacity planning** for product orgs | VP Eng/CTO, 50–500 eng | **Chosen** |
| 3 | **AI-labor FinOps** (spend governance only) | CFO/platform lead | Strong wedge, weak ceiling alone; folded into #2 |
| 4 | **Review-capacity operations** (route/staff verification of AI output) | Dir. Eng/Platform | Real pain, wrong assets; ops tool knife-fight |
| 5 | **Blueprint revival: enterprise work-routing** (any knowledge work: intern/contractor/AI) | COO/CHRO+CFO | Too broad, compliance-heavy, 2-person team can't sell it |

**1 — Agency proposal pricing.** Trigger: writing a fixed-bid proposal; wrong staffing guess comes out of margin. Workaround: spreadsheet + gut. Repo fit: excellent (this is what the GTM docs target). Value: ~$40–100k/yr per the team's own illustrative model; ACV realistically $5–15k. Why it fails as *the* company: ~5k–10k qualified US agencies, cost-sensitive, churny, and AI is actively compressing the agency business model itself; no prospect even confirmed to use Jira (`pilot-prospects.md:70`). Defensibility after 2 years: low (a spreadsheet template + GPT gets 80% there). Fundability: weak. **Keep as a beachhead option only if discovery says enterprise access is impossible.**

**2 — Hybrid human+AI engineering capacity planning.** Trigger: quarterly planning / budget cycle / a hiring req / an AI-budget blowout, under a "do more with less" board mandate. Painful decision: *"We're freezing hiring and doubling agent spend — will the roadmap still land, what will it cost, and can I defend this plan?"* Workaround today: Jellyfish-style backward dashboards + finance spreadsheet + gut; the two are never connected. Input: Jira/Linear backlog + GitHub PR history + AI-tool usage/spend + a 20-minute confirm-not-author context wizard. Output: ranked staffing scenarios (humans/agents/contractors) with O/E/P cost & date ranges, the org's **absorption ceiling** (review-capacity-bound agent throughput), policy violations, flip-point sensitivity, and a one-page defensible brief. Automates: scenario construction, weekly re-forecast against actuals, drift alerts. Value: measurable ($100k+ avoided misallocation per planning cycle; defended headcount; capped AI overage). WTP: $30–75k ACV. Difficulty: moderate (engine exists; needs context automation + GitHub + calibration). Pilot: 6–8 weeks. Competition: adjacent (Jellyfish/Faros could extend; Atlassian owns surface) but nobody owns forward planning; their DNA and revenue is analytics. Why win: only entrant with a deterministic, auditable planning engine + policy gates + provenance already built, and the reviewer-bound diagnostic matches the empirically binding constraint of 2026. Why fail: planning is episodic (shelfware risk) — mitigated by weekly re-forecast; or the "agents as labor" frame arrives slower than the hype. Defensibility at 2 years: calibration dataset (predicted vs. actual per org and cohort priors) + workflow lock-in on budget artifacts. Expansion: all knowledge-work capacity (the blueprint's original generality becomes the *later* story). Repo fit: highest of all five — it generalizes "interns" (cheap labor gated by mentor capacity) to "agents" (cheap labor gated by review capacity) with the same math.

**3 — AI-labor FinOps.** "Plan and govern the AI-agent budget": forecast usage-based spend, absorption-aware caps, marginal-value curves. Buyer: CFO/platform. Sharp why-now (Uber story) but as a standalone it collapses into token observability (Vantage et al.) or gets absorbed by vendors' own admin consoles. **Correct role: the wedge module and demo centerpiece inside #2.**

**4 — Review-capacity operations.** Route AI-generated PRs, forecast queue times, staff reviewer rotations. Real, acute pain — but it's an ops/workflow product where LinearB/gitStream, CodeRabbit, and GitHub itself already fight; the repo's cost/scenario/audit machinery is dead weight there; defensibility low. Pass — but **keep the reviewer-bound diagnostic as the emotional core of the demo.**

**5 — Enterprise work-routing (blueprint revival).** Intern vs. contractor vs. AI for any task, org-wide. Six personas, HR+legal in the loop, employment-law exposure the blueprint itself red-flagged (unmet legal-review gates, `19_acceptance_criteria.md:52`). Sales cycle and trust burden far beyond a 2-person pre-revenue team. Pass.

*(Also considered and rejected: selling the engine as an API to agent-orchestration platforms — no distribution, premature; and staying a "planning copilot for engineering leaders" without the AI-labor angle — undifferentiated against Jellyfish's Scenario Planner and Atlassian's Strategic Planning.)*

---

# Phase 4 — Decision

**Direction 2, with Direction 3 as the wedge.** The scoring that drives it:

- **Severity/frequency**: quarterly planning + monthly budget reviews + every hiring req + every AI-budget escalation — high-frequency, C-level-visible. Agencies (#1) have the frequency but not the budget; #5 has the budget but not the access.
- **Buyer urgency**: documented board-level mandate (66% hiring freezes, AI ROI demands). This is the rare planning product with a forcing function.
- **Differentiation**: everyone measures backward; nobody plans forward with defensible math. The repo's only unique computed insight (reviewer-bound timelines) is precisely the 2026 constraint.
- **Technical advantage**: deterministic, auditable engine + policy gates + provenance + metering already built; the missing pieces (context automation, GitHub, calibration) are tractable; competitors would have to *lower* their LLM-everywhere posture to match the auditability.
- **Demo-ability**: "your plan assumes 3× agent output; your review capacity caps you at 1.4× — here's the plan that actually lands, and it's $410k cheaper" is a memorable, checkable claim. No generic dashboard can say it.
- **Fundability**: AI-labor economics is *the* 2026 narrative; category-defining framing ("capacity planning for hybrid teams") with a boring-but-loved deterministic core and a proprietary calibration dataset.

---

# Phase 5 — The chosen company, precisely

1. **Exact buyer**: VP Engineering / CTO at product companies with 50–500 engineers (economic co-buyer: CFO for the AI line item). Sub-ICP for first pilots: 100–300-engineer scale-ups with active AI-tool rollouts and a hiring freeze or flat budget.
2. **Exact user**: the VP Eng themselves (50–200 eng) or Head of Engineering Operations / PMO (200+), plus the CFO's FP&A partner as report consumer.
3. **Exact problem**: they must commit a quarterly/annual plan mixing human headcount, contractors, and AI-agent spend, with no defensible way to know what the mix delivers, what it costs under usage-based pricing, or how much agent output the org can actually absorb through review.
4. **Exact moment**: quarterly planning and budget season; a hiring-req justification; an AI-budget overrun escalation; a board request for "the AI efficiency plan."
5. **Exact current workaround**: a finance headcount spreadsheet + a backward-looking metrics dashboard + gut; increasingly a ChatGPT-drafted narrative with invented numbers.
6. **Exact product trigger**: connect Jira/Linear + GitHub + AI-tool usage exports (read-only); confirm a wizard-drafted context (rate bands, policies); pick the roadmap scope; press "Plan the quarter."
7. **Exact data/context required**: backlog + historical cycle times (from tracker), PR/review load and queue times (from GitHub), AI spend/usage by team (from tool admin exports), role-level headcount and **rate bands** (defaults offered; sensitivity flags when precision matters), AI-usage policy (which work classes agents may touch).
8. **Exact output**: 3–7 ranked scenarios with O/E/P cost and delivery ranges; the absorption ceiling with its binding constraint named; policy-rejected plans with reasons; flip-point sensitivity ("this plan flips if agent reliability < 0.7"); a one-page audit-trailed brief; a weekly re-forecast with drift alerts.
9. **What happens automatically**: context drafting from connected sources; scenario generation; weekly re-forecast; drift/threshold alerts; calibration of effort and review coefficients from actuals.
10. **What requires confirmation**: context facts on first import (confirm-not-author); publishing/exporting a plan brief (existing review gate, kept — buyers of a budget-defense product *want* sign-off); any write-back to trackers (none in v1). Everything else runs without approval. *(Research verdict: full autonomy adds no value here — the output IS a human decision artifact; but blanket human review of every computation is unnecessary — the current review machinery should gate exports only.)*
11. **Minimum integrations**: Jira **or** Linear (read-only), GitHub (read-only), + CSV/API import of Copilot/Cursor/Claude Code usage. Explicitly not needed for v1: Slack, HRIS, payroll, finance, calendars.
12. **Minimum AI/agent architecture**: (a) existing single-shot normalizer/profiler; (b) one new **context-builder pipeline** that drafts the context JSON from connected sources for human confirmation; (c) the deterministic engine, upgraded with Monte Carlo over the existing Triplet interface (the codebase explicitly reserved this slot) and calibrated coefficients; (d) an MCP server exposing plan state read-only. **No multi-agent system** — research says long-horizon agent autonomy is the unreliable part and determinism is the trust story.
13. **Why possible now**: AI labor became a real, volatile budget line (usage-based pricing, 2025–26); review capacity became the measurable bottleneck; MCP standardized cheap read access; and CFO pressure created a buyer for *defensible* planning math — none of which was true in 2023.
14. **Why existing products can't easily do it**: measurement vendors' engines are BI pipelines over historical events — they have no forward scheduler, no policy gates, no cost model, no audit-grade provenance; ChatGPT-style planning has no deterministic math and no defensibility; Workday/Atlassian lack the delivery-economics engine and would cannibalize their own framings.
15. **Why an incumbent can't trivially copy**: the moat isn't the scheduler alone — it's the calibration dataset (predicted vs. actual per org), the policy/provenance surface CFOs sign off on, and a category position ("the hybrid plan of record") that analytics vendors would have to reposition their whole story to claim. Atlassian's DX acquisition points them at measurement, not planning economics.
16. **What compounds over time**: every re-forecast produces a predicted-vs-actual pair; coefficients (effort multipliers, review hours per AI-LOC, rework rates, absorption curves) move from invented to fitted, per-org and as cross-customer priors. Accuracy is the product; accuracy compounds.
17. **Proprietary data/workflow defensibility**: the calibration corpus + the plan-of-record workflow (briefs cited in board/budget meetings create switching costs no dashboard has).
18. **What customers pay for**: the defensible plan (headcount defended or reduced credibly), avoided AI overage, avoided misallocation, and the standing answer to "when will it land under plan X?" — $30–75k/yr ACV at the target size.
19. **Measurable pilot outcome** (6–8 weeks): (a) forecast accuracy — quarter-end delivery within the predicted O/E/P band while the customer's own plan missed; (b) one adopted reallocation decision worth ≥$100k annualized; (c) the brief used in an actual budget/board meeting; (d) weekly re-forecast viewed ≥3 of 4 weeks.
20. **Strongest failure reason**: planning cadence is episodic — if the weekly re-forecast doesn't earn habitual attention, this becomes beautifully-audited shelfware consulted four times a year at a price the market anchors to quarterly value. (Second: a measurement incumbent bolts on "good-enough" forward scenarios before we reach 20 reference customers.)

---

# Phase 6 — Integrations and agents: exact roles

Integrations are **data sources and calibration feeds, not the product and not execution surfaces**. The product writes to no external system in v1.

| Integration | Exact unique value (beyond "reading data") | Status in repo |
|---|---|---|
| **Jira / Linear** | Historical cycle-time distributions per work category → replaces the hand-entered `history.*` block with fitted O/E/P triplets; backlog becomes scenario input without retyping. Linear matters because AI-forward scale-ups (the ICP) skew Linear. | Jira sync real (`packages/api/src/jira-sync.ts`); Linear absent; `history` wiring absent — **the single highest-leverage engine change** |
| **GitHub (App, read-only)** | Empirical review capacity: PR queue/wait times, review load per senior, AI-authorship share → turns the reviewer-bound diagnostic and absorption ceiling from asserted coefficients into **measured facts per team**. This is what makes the headline demo claim checkable. | Absent (was dropped 07-16, `d948c4a`); must return |
| **AI-tool usage** (Copilot/Cursor/Claude Code admin exports/APIs) | Real $/team/week under usage-based pricing + task-mix → the cost side of every scenario and the spend-forecast module; joins token spend to delivery outcomes, which no FinOps or measurement tool does. | Absent; `packages/pricing` snapshot adapter is the natural home |
| **Slack, HRIS, payroll, finance, M365, Google** | None for the wedge. | Mocks — **delete, and remove the marketing claims (V1 vaporware)** |
| **MCP server (outbound)** | The plan becomes queryable by the customer's own copilots/agents ("what's the P80 date for initiative X under the current plan?") — distribution and stickiness, ~a week of work. | Absent; cheap |

**Agent architecture (minimum that produces advantage):**
- **Context-builder pipeline** (new; the onboarding fix): deterministic connectors fetch; a single-shot LLM pass drafts rate bands/policies/categorizations with provenance = `imported`/`inferred`; human confirms in a wizard. Verification: existing completeness scoring + fact log. Failure mode: bad drafts → visibly low confidence, sensitivity flags which facts matter. A simpler service? No — this is one extraction call per source, not an agent loop.
- **Existing normalizer/profiler**: keep as-is; `aiSuitability` becomes a first-class scenario input.
- **Deterministic core**: stays the "verifier" in the architecture — the component that makes every number defensible. Upgrades: Monte Carlo estimator behind the Triplet interface; wire `history` + `OutcomeRecord` into coefficients; make `maxConcurrency` real; make scope-cut drop lowest-priority items (currently fake — multiplies all effort by 0.7, `scenario.ts:181`).
- **Explicitly rejected**: multi-agent planning/negotiation, A2A choreography, autonomous re-planning. Research basis: long-horizon agent pass rates and uncalibrated uncertainty make them the untrustworthy part; determinism is the differentiation.

---

# Phase 7 — The flagship demonstration ("The Absorption Ceiling", <5 min)

*Setting: seeded realistic org — "Northslope", 140 engineers, 9 teams, Jira + GitHub + Cursor/Claude Code usage data preloaded. The CFO has mandated: flat headcount, AI budget doubled, same roadmap plus two new initiatives.*

1. **(0:00–0:45) The question everyone recognizes.** Open the plan composer on the Q4 roadmap (62 epics, imported — nothing typed). Enter the mandate as constraints: headcount flat, AI budget $1.6M, deadline Dec 19. Click **Plan the quarter**.
2. **(0:45–1:30) The naive plan fails in an interesting way.** The "AI-heavy" scenario the CFO imagines is on screen — and it's marked **rejected**, with a reason no other tool computes: *"REVIEWER_CAPACITY_EXCEEDED: plan requires 610 senior review-hours/week; org sustains 340. Timeline is reviewer-bound, not effort-bound: agent output beyond 1.4× current volume adds queue time, not throughput."* Beside it, the measured evidence: GitHub review-queue data for their own teams, AI-PR wait times, current absorption at 87% of ceiling.
3. **(1:30–2:45) The plan that actually lands.** The ranked feasible scenarios appear with O/E/P cost and date ranges. The recommended one is specific and surprising: shift 6 seniors to a formal review rotation (−8% feature capacity), cap agent usage on the two security-sensitive initiatives (policy gate cites their own AI-usage policy), move one initiative to a 70%-scope variant, add 2 contract reviewers for 8 weeks. Expected: Dec 12 ± 9 days, **$412k under** the naive plan, absorption at 96% with the constraint named. Click one sensitivity row: *"flips to engineer-heavy if agent reliability drops below 0.71 — currently measured at 0.79 on your repos."*
4. **(2:45–3:30) Live what-if, no LLM, instant.** "CFO says cut $200k more." Recompute with the override — scenarios re-rank deterministically in under a second, the new binding constraint appears (deadline slips past Dec 19 at P50; the flip point is shown). This speed is only possible because the math is an engine, not a model.
5. **(3:30–4:30) The artifact that survives the board meeting.** Export the one-page brief: scenario, ranges, binding constraints, policy attestations, every assumption with provenance (imported / measured / confirmed-by-CFO), reviewer sign-off, audit hash. Then the kicker — **last quarter's predicted band vs. actual** on screen: the org's own calibration curve improving week over week.
6. **(4:30–5:00) Why this matters.** "Every other tool tells you what your engineers did last quarter. This is the only one that tells you what your organization can absorb next quarter — and gives you numbers you can sign."

**Before/after**: 3 weeks of spreadsheet planning → 4 minutes; "we think we can 3× agent output" → "we can absorb 1.4×, here's the measured ceiling, here's the plan that ships anyway, $412k cheaper." Not a chatbot, not a dashboard, not task generation — a rejected plan with a computed reason, a recommendation with a flip point, and an auditable artifact.

---

# Phase 8 — Execution and funding

### Next 30 days — adjusted for founder constraints (part-time, ~2–3 hrs/day each + weekends; VC application deadlines)

*Founder-confirmed context (2026-07-28): venture-scale intent; full reposition approved; ~5 upmarket conversations reachable in 30 days; accelerated plan targeting discovery + a strong demo + 1–2 design partners + VC applications; full-time transition after validation/funding.*

With ~40–50 combined founder-hours/week, the plan is three workstreams and nothing else:

- **Workstream 1 — Discovery (chenfenlei + Cutter, ~1/3 of time)**: all **5 reachable VP Eng/CTO conversations** booked in week 1–2, plus **8–10 reachable adjacent interviews** (engineering managers at 100+-eng companies via school/work networks, agency owners from the existing `pilot-prospects.md` list as a control group — they're researched and reachable). Same script for all: Is the quarterly heads-vs-agents plan a top-3 pain? Who owns it? What did the last cycle get wrong? Would a defensible brief change a real meeting? Is read-only GitHub access realistic? What price kills it? **End every upmarket call asking for one intro** — the path from 5 to 15 conversations is through the first 5.
- **Workstream 2 — The demo (chenfenlei, ~1/2 of time)**: the Phase 7 "Absorption Ceiling" demo on synthetic-but-realistic data, cut to the minimum that produces the moment: GitHub review-capacity ingestion for one org (can be a public/OSS org or a friendly company's data), AI-usage CSV import, absorption-ceiling computation + REVIEWER_CAPACITY_EXCEEDED rejection, recompute what-if, one-page brief export. **Defer**: Monte Carlo, context wizard, Linear, MCP server — none are needed for the demo moment. Record a tight 3-minute video the day it works (it is also the VC application demo).
- **Workstream 3 — Reposition + VC applications (Cutter, ~1/2 of time)**: marketing site rewritten to the absorption-ceiling story (headline/pitch from the positioning kit above); delete Slack/blueprint-persona claims; demo-request form roles updated to the real ICP; VC/accelerator applications drafted from this document's pitch section + the demo video. Application one-liner: *"Engineering orgs froze hiring and doubled AI-agent budgets, but nobody can compute what they can actually absorb. ARCHITECT is the capacity-planning system for hybrid human+AI teams — deterministic, auditable math that gets more accurate every week from its own predictions."*
- **Repo hygiene (background, timeboxed to one weekend)**: remove legacy engine + `/tasks|/projects|/programs` routes, 9 mock providers, `/admin/integrations`, `/admin/prompts`; archive `intern_ai_cost_benefit_blueprint/` out of the repo. This is credibility work for technical due diligence, not product work.
- **Pilot recruitment**: convert the best 1–2 discovery conversations into design partners (DPA + read-only scopes). Given part-time capacity, **2 design partners is the cap** — a third dilutes attention below the line where partners feel served.
- **Success metrics (30 days)**: ≥8/13 interviews confirm top-3 pain; ≥3 second-degree upmarket intros earned; demo video shipped; ≥1 design partner signed (2 = win); ≥1 VC/accelerator application submitted with the demo.

### Next 90 days *(assumes the 30-day gate passes and at least a part-time→full-time transition begins; if still part-time, stretch to ~150 days and keep the same order)*
- **Production pilot** with 2 design partners: weekly re-forecast live; calibration loop v1 (predicted-vs-actual per category); Jira OAuth 3LO + GitHub App with least-privilege scopes; deploy the Railway staging that's been "planned" since day one.
- **Technical milestones**: Monte Carlo GA; fitted coefficients from ≥6 weeks of partner actuals; Linear connector; MCP read server; background jobs (sync + 35-pass sensitivity out of the request path).
- **Customer proof**: one pilot brief used in a real budget/board meeting; one quantified reallocation decision; accuracy-band report.
- **Security**: SOC 2 Type I engagement started (data is Jira+GitHub+spend — buyers will ask), pen test of the credential path (AES-GCM store already decent).
- **Fundraising milestone**: seed narrative ready when 2 design partners renew intent + calibration curve visibly improves — raise on evidence, not deck.

### Positioning kit
- **Category name**: **Hybrid capacity planning** (engineering's plan-of-record for humans + AI agents).
- **One-sentence description**: ARCHITECT tells engineering organizations how much AI-agent labor they can actually absorb and what mix of people and agents ships the roadmap for the least money — with math a CFO can sign.
- **Homepage headline**: *"Your AI writes code faster than your org can absorb it. Plan for the ceiling."* (CTA: "See your absorption ceiling.")
- **30-second pitch**: "Every engineering org is now a hybrid workforce — humans plus AI agents on usage-based billing. Boards froze hiring and doubled agent budgets, but nobody can answer the only question that matters: what can we actually absorb, and what does the plan cost? Dashboards measure last quarter. ARCHITECT plans next quarter: it computes your review-capacity ceiling from your own GitHub data, generates staffing scenarios with defensible cost ranges, and produces the one-page brief that survives the board meeting. It gets more accurate every week it runs, because it learns from its own predictions."
- **Two-minute investor pitch** adds: the 2026 evidence (66% freezes, Uber budget blowout, review-bottleneck data); why measurement incumbents can't pivot (BI DNA, no forward engine, DX/Atlassian pointed at metrics); the deterministic-core-plus-LLM-edges architecture as the trust wedge; calibration corpus as compounding moat; $30–75k ACV × every 50+-eng software org, expanding to all knowledge-work capacity planning as agents spread beyond code — the Workday of the hybrid workforce, entered through engineering because that's where agents arrived first.
- **Why-now**: usage-based AI labor pricing (2025–26) + measured review bottleneck + CFO mandate for defensible AI ROI + MCP-standardized read access.
- **Initial market → expansion**: US/EU product companies 50–500 eng → enterprise engineering (500+) → agencies/SIs (downmarket, the current GTM as a later segment) → non-engineering agent-heavy functions (support, finance ops) → the hybrid-workforce plan of record.
- **Technical moat**: deterministic auditable planning engine + policy/provenance surface. **Data moat**: predicted-vs-actual calibration corpus; cross-customer absorption priors.
- **Evidence investors will demand**: pilot accuracy bands vs. customer baseline; a brief used in a real board meeting; weekly-active re-forecast engagement; 2+ paying conversions; letter-of-intent pipeline.
- **Claims to avoid (would read as exaggerated)**: "AI plans your org," any accuracy claim before calibration, "reads your Slack" (deleted), agent-count ratios ("1:8") as fact, TAM slides without the ACV math.
- **Stop building immediately**: legacy engine/routes, mock integrations, prompt-version admin, further governance scaffolding (7-year retention, provider allowlists) until a customer demands it, docs-agents polish, marketing-site features on the old story.

---

# Founder questions — answered 2026-07-28 + remaining open

**Answered by founders:**
1. **Venture-scale or default-alive?** → **Venture-scale.** Direction 2 confirmed as the strategy.
2. **Access to 15 VP Eng/CTOs in 30 days?** → **Limited, ~5.** Plan adjusted: 5 upmarket + 8–10 adjacent/control interviews, with every upmarket call asked for one intro; demo video as the door-opener.
3. **Runway/commitment?** → **Part-time (2–3 hrs/day each + weekends), studying; VC application deadlines drive an accelerated 30-day push (discovery + demo + 1–2 design partners); full-time after validation/funding.** Plan cut to three workstreams; Monte Carlo/wizard/Linear/MCP deferred past the demo.
4. **Kill the old story?** → **Yes, full reposition.** Marketing rewrite, legacy/mock removal, blueprint archived.

**Still open (answer before design-partner DPAs, none block the 30-day plan):**
5. **Will a design partner grant read-only GitHub + AI-usage data within 60 days?** *Assumption*: yes for at least one. *If no*: run tracker-only absorption estimates first; GitHub becomes the paid-pilot unlock.
6. **Any employer/university IP constraints on this repo?** *Assumption*: none. Resolve before DPAs and before VC diligence.
7. **Who owns outbound?** *Assumption*: Cutter owns outreach ops + marketing surface; chenfenlei owns product + demo; both do discovery calls. Revisit at full-time transition — someone must sell full-time from day one of funding.
8. **Will you charge design partners (even $5k pilot fees) after validation?** *Assumption*: yes — apply `positioning.md`'s own kill criterion ("≤1 would pay anything" = kill) to this direction too.

---

## Verification of this strategy (how we'll know it's right)
- The 15-interview discovery script above is the test harness; hypotheses 1, 2, 4, 8 have explicit kill criteria mirroring `positioning.md:149-160`.
- The Phase 7 demo is buildable in ~2–3 weeks from existing code (engine + UI shell exist; GitHub ingestion and coefficient wiring are the only new engineering) — if it can't produce one surprising checkable claim on a design partner's real data, the direction fails fast and cheap.
- Kill criterion for the whole direction: if ≤2 of 15 interviewed leaders rank the heads-vs-agents plan as top-3 pain, revert to the agency GTM and run its existing playbook unchanged.

---

## Appendix reference: execution record (branch `reposition/hybrid-capacity-planning`)

Every commit kept typecheck/tests/builds green.

1. ✅ `93b9cdc` chore: remove the blueprint spec (git history is the archive)
2. ✅ `ebc346e` feat(marketing): reposition to hybrid human+AI capacity planning (Slack vaporware removed; honest static sample; new ICP roles; zero workspace deps)
3. ✅ `389e504` refactor: remove legacy option-level pipeline — **active `plan/*` engine preserved untouched**; legacy engine/routes/mock-agents/@cba/ui deleted; DB schema untouched (unused tables noted for a later migration)
4. ✅ `b211a2d` refactor: remove mock integrations + Slack plumbing (Jira client/mapper kept)
5. ✅ `883af07` feat(profiling): typed task profiling — reviewIntensity, evidence, provenance; profile flows deterministically into WorkPacket. LLM proposes; engine decides.
6. ✅ `35ca2a0` feat(absorption): deterministic absorption ceiling in `plan/capacity.ts`, surfaced on the capacity board and analyses; enriched `REVIEWER_CAPACITY_EXCEEDED`; contracts 1.3.0, fixtures regenerated
7. ✅ `f5bcdcb` feat(calibration): predicted-vs-actual path — labeled effort correction + rework from history/outcomes; "Log actuals" panel
8. ✅ `458e915` + `128f855` feat(demo): seeded reviewer-bound demo (ceiling 77%, AI-heavy ~5x cheaper but no faster)
9. ✅ `9ac193b` docs: README/docs reposition
10. ✅ Verification sweep: all package tests (Postgres), client+marketing tests and production builds, seeded end-to-end smoke
11. ✅ Credibility pass: `6ba6746` symmetric rework accounting (+`docs/cost-model.md`), `8e48862` buyer-friendly ceiling wording + stretched-vs-rejected distinction, historical GTM banners, this document

Invariant throughout: the LLM only produces structured inputs and explanations; costs, schedules, capacity, ceilings, rejections, and rankings are computed in `@cba/core` deterministic code.
