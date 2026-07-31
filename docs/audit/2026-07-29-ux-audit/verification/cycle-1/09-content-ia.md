# Content & IA Review — Verification cycle 1 — ARCHITECT

**Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.**

Reviewer role: Content and information-architecture reviewer (key: `09-content-ia`).
Baseline: `docs/audit/2026-07-29-ux-audit/reviews/09-content-ia.md` (20 findings).
Apps: marketing (http://localhost:3001) anonymous; client (http://localhost:3000) as `manager@acme.test`, plus a reviewer pass as `reviewer@acme.test`.

---

## Method

- Playwright (headless Chromium, 1440×900, light), shared `audit-helper`; every route warmed up before the judged visit; console messages and failed requests captured on every run.
- **Marketing:** full text dumps of `/`, `/product`, `/request-demo`, `/safety`, `/legal`; the sample analysis run end-to-end (the run now starts on clicking PLAN THE QUARTER — captured at 8 timepoints), final state, all `<details>` expanded; clicked the home "VIEW METHODOLOGY" CTA to verify its new anchor target; 404 probe.
- **Client:** bad-password login; full 14-route sweep with `document.title` per route; goal-only submit and empty submit on `/planning/analyses/new`; deep dive of an Awaiting-review analysis (`cms5xewmh0023…`) and the reviewer's first queue item (`cms5y63be…`, no-viable-plan): assumptions, scenario cards + card HTML, sensitivity, recompute with −5 multiplier, export attempt as manager AND as reviewer; reviewer queue/decision panel/REASON CODE; invalid analysis id; nav active-state probe on `/planning/capacity`.
- Source consulted only to cite locations of strings already observed (file:line), plus two stale-pricing strings that the freshly-dated demo data makes unreachable (flagged below as source-verified).
- Screenshots: `evidence/after/09-content-ia--*.png` (22 files). Console: clean everywhere except one dev-only artifact (`Switched to client rendering … __webpack_modules__[moduleId] is not a function`, a Fast-Refresh/first-compile hiccup) and my intentional 404 probe.

---

## Rebuilt terminology inventory (key mandate checks)

| Check | Result |
|---|---|
| **Absorption-ceiling definition sentence** | **Byte-identical across apps**: "The absorption ceiling is the share of proposed AI output your review capacity can sustain." on marketing home, sample-analysis header, and client capacity board (`apps/marketing/src/lib/sample-analysis.ts:84`, `apps/client/src/app/planning/capacity/capacity-sections.tsx:282`). |
| **Ceiling framing** | One framing everywhere: "Review capacity supports NN% of proposed AI output — X review h/wk sustained vs Y needed." Home (57%/320/560), sample constraint card (same), client dashboard stat, capacity board (77%/3.2/4.15), analysis-detail overview. Home's "1.4x" now has a referent: "1.4x VS. CURRENT MERGED OUTPUT". |
| **O–E–P expansion** | Expanded at first use on every surface: sample methodology "Cost and duration ranges below are O–E–P: optimistic – expected – pessimistic."; client scenario section legend "Cost and duration ranges are O–E–P: optimistic – expected – pessimistic. The bold middle figure is expected; the outer figures bound the range."; context hub "Hourly rates are O–E–P: optimistic – expected – pessimistic." Cost-breakdown tables use full column headers Optimistic/Expected/Pessimistic. |
| **Scenario display names** | Canonical map now exists (`packages/contracts/src/scenario-names.ts:13-19`): AI-heavy, Balanced hybrid, Engineer-led, Intern pod, Contractor boost. Client cards show short name + descriptor subtitle; queue shows "Recommended: AI-heavy"; Reports shows names; raw ids (`engineer_only@1`) appear only inside Technical details as "Scenario identifier". Residual: the engineer family is "Engineer-only" on marketing home/sample cards, "Engineer-heavy" in /product copy and the sample flip line, "Engineer-led" in the client. |
| **Decision-surface naming** | Converged on one family: nav "Reviews" (reviewer role), H1 + tab title "Review queue", Settings "Review queue", dashboard stat "REVIEW QUEUE — Plans awaiting a reviewer decision", workflow step "Reviewer decision", row CTA "Review analysis", gate link "Open review queue". "Scenario Simulator" and "classic task recommendations / original review flow" are gone from the UI (grep: only a README retains "Scenario Simulator"). |
| **Confidence labels** | Two qualified measures with a stated relationship: "Overall confidence 0.76 (Moderate)" with "Blend: 40% × inputs completeness (1.00) + 60% × plan confidence of the recommended option (0.60)." and "Bands: Strong ≥ 0.85 · Moderate ≥ 0.70 · Low ≥ 0.50 · Insufficient below 0.50." Scenario cards say "Plan confidence 0.61 (Low)". No-viable-plan analyses say "Fixed low value — no viable plan to take confidence from." |
| **Stretched vs rejected** | Distinguished consistently. Sample card: "Reviewer-bound: stretches past the Dec 19 deadline. / Feb — stretched"; methodology: "Reviewer-bound plans still schedule; they stretch until a deadline or budget makes them infeasible."; capacity board: "Reviewer-bound plans stay schedulable — their timelines stretch to fit review capacity. Plans are rejected only when a deadline, budget, or policy makes that stretch infeasible." (stated once — the old duplication is gone). Client rejected cards use differentiated chips: "Outside target" vs "Needs adjustment — 3 constraints to resolve". |
| **AI packets** | Glossed at point of use on the capacity board: "AI packets are reviewable units of agent work; this is how many per week the review rotation can absorb." ("packets" still appears unglossed inside Technical-details engine strings — acceptable placement.) |
| **reviewer-bound** | "review-bound" is gone (grep of `apps/marketing/src`: zero hits); home row now reads "Rejected: misses deadline, reviewer-bound". |
| **Naive plan** | Glossed on home under the stat: ""Naive plan" — the AI-heavy plan as budgeted. With rework and review overtime counted it realistically costs $4.3M, about $412k more than the recommended hybrid's $3.9M." (`apps/marketing/src/app/page.tsx:139`), numerically consistent with the sample methodology. |
| **Dominated / Pareto** | "DOMINATED BY 1" replaced with "Bettered by <scenario> on cost, time, or risk" (`ScenarioCandidateCard.tsx:147-149`); "Pareto optimal" carries a tooltip and the section legend defines it ("marks a scenario no other scenario betters on cost, time, and risk at once"). |
| **Flip multiplier** | Sensitivity legend added: "Flip multiplier — how far a variable must move (×) before the recommended option changes." "N/A" replaced by "No flip within tested range", which the legend defines. |
| **Prohibited content** | Still none observed: no fake logos/testimonials/metrics, no intern-vs-AI or agency positioning, no mocked Slack, GitHub/AI-tool usage still labeled "Roadmap", illustrative labels intact ("ILLUSTRATIVE SAMPLE — FIXED DATA" twice per sample view; "Illustrative figures…" on home). |

## Key error messages re-transcribed

- **Goal-only submit** (`/planning/analyses/new`): inline under the highlighted backlog field: "Add at least one work item — paste a backlog, enter structured items, or pull from Jira." (`payload.ts:141`; `09-content-ia--client-newanalysis-goal-only.png`). What/why/what-next in one sentence; the "Unexpected AI response" banner no longer fires for this case.
- **Wrong password**: "Invalid email or password." — unchanged, correctly non-disclosing (`09-content-ia--client-bad-login.png`).
- **Export gate, manager**: "Export blocked pending review / A reviewer or admin must approve this analysis before the report can be exported. Your role cannot record that decision — the review queue shows what is awaiting them. / OPEN REVIEW QUEUE" → `/planning/reviews` (`09-content-ia--client-export-result.png`).
- **Export gate, reviewer**: "…A reviewer must approve this analysis before the report can be exported. You can record the decision in the Review panel below. / GO TO REVIEW" → `#review-panel`, and `document.getElementById('review-panel')` exists for that role (verified true; `ExportPanel.tsx:62-69`; `09-content-ia--client-reviewer-export-gate.png`). The "Conflict / …current state of the data" boilerplate no longer surfaces on this path.
- **AI failure** (`LLM_INVALID_OUTPUT`): not triggerable through the UI anymore (missing-input is pre-validated). Source copy remains "Unexpected AI response / The AI service returned an output that could not be used." (`banner.tsx:101-104`) — still no retry suggestion, but it is now reserved for genuine model failures, which was the substantive complaint.
- **Recompute −5**: inline at the field: "LABOR RATE MULTIPLIER / Number must be greater than 0" (`09-content-ia--client-recompute-neg.png`). The stacked three-line panel banner is gone.

## New-copy register and progressive disclosure (mandate checks)

Facts: new copy observed includes the Terms glossary ("Terms: retry factor — extra generation attempts priced in (1 ÷ model reliability). Model reliability — the assumed share of agent output usable without a retry. k — the coordination-cost constant applied per pair of collaborators. 30k / 15k — thousands of tokens."), the grouped assumption row ("AI cost for 8 work items: … (expand for per-item detail)"), "Recomputed version — derived from "…" with overrides: Reviewer capacity ×1.2.", capacity-board explainers ("No plan committed yet — utilization reflects assigned work…", "Dedicated review hours — a different quantity from the utilization table's total working hours."), and the pricing line "Pricing current / Model pricing was updated Jul 27, 2026."

Interpretation: register matches the established voice (compact, em-dash glosses, no hype). Disclosure levels are right: cost breakdowns ("Cost breakdown — what's in the $36,739?") and per-item assumptions are collapsed `<details>`; raw ids sit inside Technical details; the always-visible additions (O–E–P legend, confidence blend, Terms paragraph) are each one to two lines. I found no over-disclosure regression; the analysis-overview card is denser than before but every line earns its place. Methodology/assumption links now sit at the moment of need: home hero "VIEW METHODOLOGY" → `/sample-analysis#methodology` scrolls to the methodology block (verified: scrollY 1082, summary in view) and arriving via the anchor shows the completed result without requiring the animation.

---

## Disposition of prior findings

| ID | Prior severity | Disposition | Evidence |
|---|---|---|---|
| 01 export-block mis-framed, dead CTA | major | **resolved** | Role-aware banner with working targets, transcribed above for both roles; no "Conflict" wording. `ExportPanel.tsx:62-69`; screenshots `--client-export-result.png`, `--client-reviewer-export-gate.png`. |
| 02 goal-only submit → "Unexpected AI response" | major | **resolved** | Pre-validation message transcribed above, rendered inline at the field; wording matches the recommended fix. Residual (not blocking): the real AI-failure banner still lacks a retry hint (`banner.tsx:103`). |
| 03 six names for the decision surface | major | **resolved** | One name family observed across nav/H1/title/settings/dashboard/CTA/workflow (inventory row above). "Reviews" (nav, reviewer role) vs "Review queue" (H1) is a conventional short form; "Scenario Simulator"/"classic" vocabulary gone from the UI. |
| 04 raw ids at decision moments; Reports column of cuids | major | **resolved** | Queue: "Recommended: AI-heavy / Balanced hybrid / Engineer-led". Reports RECOMMENDATION column: display names (screenshot `--client-planning-reports.png`). REASON CODE is now a `<select>` with a defined vocabulary (Capacity confirmed, Costs outdated, Assumptions disputed, Deadline risk, Policy exception, Scope changed, Other) + helper "Category recorded with the decision for reporting and audit." Raw ids confined to Technical details ("Scenario identifier: engineer_only@1"). |
| 05 ceiling changes units; 1.4x referent missing | moderate | **resolved** | Byte-identical definition sentence on all three surfaces; %-plus-hours framing everywhere; "1.4x VS. CURRENT MERGED OUTPUT" names the referent (inventory rows above). |
| 06 unlabeled O-E-P triplets | moderate | **resolved** | Section legend + bold-middle convention explained; cost-breakdown tables label Optimistic/Expected/Pessimistic columns; O–E–P expanded at first use on sample and context hub. Slider endpoints still carry no per-value labels, but the one-time legend was the recommended fix. |
| 07 methodology hides Contractor boost + flip points | moderate | **resolved** | Final sample view shows a visible "Contractor boost — FEASIBLE" card and a top-level "WHEN DOES THE RECOMMENDATION FLIP?" block with both flips; deep math stays in the collapsed details (`09-content-ia--sample-final.png`). |
| 08 "Review required" beside "Approved" | moderate | **resolved** | STATUS column now lifecycle values ("Awaiting review" / "Approved" / "No viable plan"); detail header shows real status ("Created … · Awaiting review", "· Approved by Riley Reviewer on …", "· No viable plan"). Small residual drift logged as new finding N3. |
| 09 review-bound typo; marketing↔client scenario names | moderate | **improved** | Typo fixed (zero "review-bound" hits). Canonical names align AI-heavy/Balanced hybrid/Intern pod/Contractor boost across apps. Residual: engineer family still three variants — "Engineer-only" (`sample-analysis.ts:157`, home `page.tsx:29`), "Engineer-heavy" (`workflow-steps.tsx:12`, flip line `sample-analysis.ts:219`), "Engineer-led" (client, `scenario-names.ts:14`); see new finding N4. |
| 10 assumptions wall of 8 identical rows, undefined micro-jargon | moderate | **resolved** | Grouped row "AI cost for 8 work items: … (expand for per-item detail)" + Terms glossary defining retry factor, model reliability, k, 30k/15k (transcribed above; `[id]/page.tsx:353`). |
| 11 pricing staleness ×3, raw ISO, dead-end retry | moderate | **resolved** | Observed: a single "Pricing / Pricing current / Model pricing was updated Jul 27, 2026." line; no stacked banners, no ISO timestamp, no failing "Check for updates" (control absent when current). Stale path source-verified: stored raw-ISO warning is filtered because "the pricing banner is the single home for that fact" (`scenario-notices.ts:6-16`), dates humanized ("fetched Jul 10, 2026 — 19 days ago" formatter, `pricing-status-copy.ts:44-51`), honest check outcomes ("Checked — no newer pricing has completed. Estimates still use the … snapshot.", `pricing-status-copy.ts:32-37`). The stale/failed states could not be exercised in the running app (demo snapshot re-dated); confidence rests on the current-state observation plus these sources. |
| 12 undefined jargon: naive plan, dominated, AI packets, N/A | moderate | **resolved** | All four glossed at point of use (inventory rows above). |
| 13 "Review capacity" bare link reads as imperative | minor | **resolved** | All 11 capacity links on the detail page now read "Open capacity board"; dashboard uses the same label. |
| 14 two "confidence" values, unexplained | moderate | **resolved** | "Overall confidence" vs "Plan confidence", blend formula and band thresholds visible on the overview card (transcribed above; `badges.tsx:17`, `[id]/page.tsx:250-253`). |
| 15 recompute error doesn't name the field | minor | **resolved** | Inline "Number must be greater than 0" directly under LABOR RATE MULTIPLIER. |
| 16 hero CTA over-promise; VIEW METHODOLOGY mismatch | minor | **improved** | "VIEW METHODOLOGY" now targets `/sample-analysis#methodology`, which exists and scrolls to a block actually titled "Methodology, assumptions, and full scenario detail" (verified). Residual: primary CTA still says "SEE **YOUR** ABSORPTION CEILING" and lands on fixed sample data — softened by the definition sentence now sitting directly under the hero, but the personalized verb remains. |
| 17 tab titles all "ARCHITECT" | minor | **resolved** | Distinct titles on all 14 client routes ("Dashboard | ARCHITECT", "Capacity board | ARCHITECT", …); analysis detail titles by goal ("Deliver the client portal rebuild in 12 weeks | ARCHITECT"). |
| 18 indistinguishable queue rows | minor | **resolved** | Queue rows now carry CREATED timestamps and version chips ("RECOMPUTED / Reviewer capacity ×1.2" / "No overrides"). |
| 19 hyphens-as-dashes, "+/-", "under utilized", duplicated ceiling paragraph | minor | **improved** | Marketing fixed ("Every plan is kept — infeasible ones carry their exact reason.", "— past the Dec 19 deadline —", "Dec 12 (±9 days)"); "Underutilized" one word; capacity paragraph stated once. Client residuals: "…calibrates future effort and rework estimates - each analysis labels…" (Log actuals) and "The plan stays feasible - the schedule stretches to fit review capacity." (Technical details engine string) still use spaced hyphens. |
| 20 "(OPTIONAL)" tab, finance-role naming, duplicated not-found heading | minor | **resolved** | Tabs now "PASTE BACKLOG / STRUCTURED ITEMS / FROM JIRA"; role name canonicalized ("One display name per role across the app", `role-names.ts:1-11`; context hub reads "finance analyst or admin role" consistently); invalid-id page shows "Analysis not found" exactly once with "This analysis doesn't exist or was removed / It may have been deleted, or the link may be out of date. / BACK TO ANALYSES". |

**Counts: 17 resolved · 3 improved · 0 unchanged · 0 regressed.**

---

## New findings

### 09v-n1 — "Bettered by AI-heavy — 70% scope on cost, time, or risk" reads as self-reference
- **Severity:** minor · **Confidence:** high · **App:** client
- **Task:** Comparing scenario cards.
- **OBSERVED:** When the dominating scenario is a reduced-scope variant, the badge interpolates its full display name, producing e.g. on the *AI-heavy* card: "BETTERED BY AI-HEAVY — 70% SCOPE ON COST, TIME, OR RISK" (`ScenarioCandidateCard.tsx:147-149` + `scenarioDisplayName` "Engineer-led — 70% scope"; screenshot `--client-scenario-cards.png`).
- **INTERPRETATION:** The em dash inside the referenced name creates a garden-path parse — at first glance the AI-heavy card claims to be bettered by itself, and "— 70% scope on cost, time, or risk" reads as a clause, not a name. The replacement of "DOMINATED BY 1" is otherwise a clear win.
- **Recommendation:** Quote or restyle the name ("Bettered by "AI-heavy — 70% scope" on cost, time, or risk") or rephrase ("The 70%-scope variant beats this plan on cost, time, or risk").

### 09v-n2 — Capacity board has no nav presence and no active nav state
- **Severity:** minor · **Confidence:** high · **App:** client
- **Task:** Orienting after following any of the many "Open capacity board" links.
- **OBSERVED:** Top nav is Dashboard / Analyses / Reports / Settings. On `/planning/capacity`, no nav item has `aria-current` or an active style (probe: all `ariaCurrent: null`; on `/planning/analyses`, Analyses correctly has `aria-current="page"`). The page is reached via 11 "Open capacity board" links on one analysis detail, a dashboard stat link, and Settings > Workspace > Capacity.
- **INTERPRETATION:** A heavily-linked destination with no highlighted home in the nav leaves users unanchored — mildly at odds with the Settings hub's own claim that "The main navigation stays focused on the planning workflow" while Capacity (a planning surface) lives outside it.
- **Recommendation:** Mark Settings active for its hub children, or give Capacity a nav slot/breadcrumb.

### 09v-n3 — "Pending review" (queue/detail) vs "Awaiting review" (analyses list/dashboard) for the same state
- **Severity:** minor · **Confidence:** high · **App:** client
- **Task:** Carrying one status across lists.
- **OBSERVED:** Review queue STATUS cells and the detail Review panel say "Pending review"; the analyses list STATUS and dashboard history say "Awaiting review"; the dashboard hero says "AWAITING REVIEWER DECISION" — three renderings of one lifecycle state.
- **INTERPRETATION:** Far smaller than the old "Review required"-vs-"Approved" clash, and every variant is honest; but the vocabulary should be one word pair now that the lifecycle is otherwise clean.
- **Recommendation:** Pick "Awaiting review" (or "Pending review") everywhere.

### 09v-n4 — Sample flip point names "Engineer-heavy plan", a scenario that exists nowhere on the page
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Task:** Reading the newly-surfaced flip points on the sample analysis.
- **OBSERVED:** "Agent reliability … below 0.71: Engineer-heavy plan becomes the recommendation." (`sample-analysis.ts:219`) while the page's own card is "Engineer-only" (`sample-analysis.ts:157`) and the client calls the family "Engineer-led" (`scenario-names.ts:14`). `/product` also says "Engineer-heavy, AI-heavy, and hybrid mixes" (`workflow-steps.tsx:12`).
- **INTERPRETATION:** Newly visible because flip points were promoted out of the collapsed details (a fix I asked for). A reader scanning for the "Engineer-heavy" card finds none; the engineer family is the one scenario the canonical-name effort did not reach on marketing.
- **Recommendation:** Rename the marketing engineer scenario to the canonical "Engineer-led" (or align all three surfaces on one term).

### 09v-n5 — New page titles drift from their H1s on four routes
- **Severity:** minor · **Confidence:** high · **App:** client
- **Task:** Matching tabs/bookmarks to pages.
- **OBSERVED:** "Reports | ARCHITECT" vs H1 "Export history" (nav label "Reports"); "Jira integration | ARCHITECT" vs H1 "Integrations"; "AI usage & limits | ARCHITECT" vs H1 "Usage"; "Settings | ARCHITECT" vs H1 "Settings & advanced".
- **INTERPRETATION:** The per-route titles are a big net win (prior finding 17); these four pairs just weren't reconciled. Reports/Export history is the widest gap, though the subtitle bridges it.
- **Recommendation:** Make title = H1 (or H1 = nav label) per route.

### 09v-n6 — Dashboard workflow says "All steps completed / Completed: Reviewer decision" while the hero card above says the latest analysis is awaiting that decision
- **Severity:** minor · **Confidence:** medium · **App:** client
- **Task:** Reading planning progress on the dashboard.
- **OBSERVED:** Hero: "Your latest analysis is awaiting a reviewer or admin decision." + card "AWAITING REVIEWER DECISION". Directly below: "Your planning progress / All steps completed / Completed … Reviewer decision / Completed Export report."
- **INTERPRETATION:** The workflow presumably tracks "each step done at least once ever" while the hero tracks the latest analysis, but juxtaposed they read as a contradiction. Medium confidence on user impact; the strings are as quoted.
- **Recommendation:** Scope the workflow card's label ("Completed at least once") or drive it from the latest analysis.

---

## Journeys re-tested

1. Marketing cold read: home → product → sample-analysis (click-started staged run, 8 captures, final state, methodology expand) → request-demo → safety → legal → 404; home "VIEW METHODOLOGY" anchor click.
2. Client auth: bad password; login as manager. (Forgot-password flow not re-exercised this cycle — see limitations.)
3. Manager sweep: 14 routes, titles + headings + body dumps + screenshots.
4. Analysis deep dive (Awaiting-review `cms5xewmh0023…`): overview, assumptions, scenario cards + card HTML, sensitivity, recompute −5, export gate; disclosures (cost breakdown table, Technical details) on the reviewer's queue item.
5. New analysis: goal-only submit, empty submit.
6. Reviewer pass: nav, Review queue, decision panel (Approve/Reject/Override/Request more information), REASON CODE select, export gate + `#review-panel` anchor existence.
7. Invalid analysis id; capacity nav-state probe.

## Limitations

- Dev servers: one `__webpack_modules__` SSR-fallback pageerror and Fast-Refresh logs were attributed to the dev environment, not the product.
- The demo workspace has been heavily mutated by other audit sessions (14 queue items, 11 exports); I never saw the pristine "Load demo project" state or the new deadline-bound demo analysis in isolation.
- The stale/failed pricing states are unreachable with the freshly-dated demo snapshot; finding 11's stale-path wording is verified from source (`scenario-notices.ts`, `pricing-status-copy.ts`), not the running UI.
- The genuine `LLM_INVALID_OUTPUT` banner could not be triggered through the UI; its copy is cited from source only.
- Forgot-password was not re-transcribed (probe collided with the dev-prefilled login form); it was a strength, not a finding, in the baseline.
- I did not run an approval → export → report-content pass (other roles cover the exported artifact); light mode desktop only, wording findings are theme/viewport-independent.

## Facts vs interpretation

All quoted strings above were observed in the running apps on 2026-07-29 (or explicitly marked source-verified). Severity judgments, parse-ambiguity claims (n1, n4, n6), and the orientation claim in n2 are interpretation.
