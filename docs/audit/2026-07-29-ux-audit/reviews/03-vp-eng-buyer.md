# VP Engineering Buyer Review — ARCHITECT (03-vp-eng-buyer)

**Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.**

Persona: VP Engineering of a ~60-person hybrid (human + AI-agent) org, planning next quarter under a hiring freeze with a growing AI budget. Evaluation questions: Can we absorb more agent output? What mix ships the roadmap? What do I tell finance? What breaks if reviewers are the constraint? Would I change a staffing decision based on this tool, and would I pilot it on our Jira?

---

## Method

- Playwright (headless Chromium) against the running dev servers: marketing http://localhost:3001, client http://localhost:3000.
- Desktop 1440x900 light mode for the main pass; one mobile pass at 390x844 (dashboard + analysis detail). Dark mode not systematically tested (noted in limitations).
- Marketing: cold visit to /, /product, /sample-analysis, /request-demo, /safety, /legal; clicked every hero CTA; ran the sample-analysis walkthrough to completion and expanded "Methodology, assumptions, and full scenario detail".
- Client: logged in as manager@acme.test (primary), toured /dashboard and all /planning routes plus /settings, /settings/team, /account, /audit-log. Opened the newest seeded demo analysis; attempted export (gated); recomputed with REVIEWER CAPACITY MULTIPLIER = 2; created a new analysis via the Plan Composer (sample backlog + 12-week deadline + $150k budget). Logged in as reviewer@acme.test to approve and export; logged in as admin@acme.test for /planning/usage, /planning/integrations, /audit-log.
- All routes warmed at least once before judging speed (Next.js dev on-demand compilation). A final timing pass used domcontentloaded on warm routes. Console messages and failed network requests captured on every script run.
- Evidence: PNGs prefixed `03-vp-eng-buyer--` in `docs/audit/2026-07-29-ux-audit/evidence/before/`. Source citations are supporting evidence only; every finding is anchored in the running UI.

Demo state caveat: the seeded workspace is shared and was concurrently mutated during the audit window (audit log shows recomputes/exports at times I did not act, e.g. plan.recomputed 05:47:02/05:47:07; dashboard counts grew from 4 to 9 pending reviews during my session). Counts and timings below carry that noise.

---

## Findings

### 03-vp-eng-buyer-01 — The exported "decision report" is a raw data dump, not a brief finance could sign
- Severity: **major** · Confidence: **high** · App: **client**
- Affected task: "What do I tell finance?" — producing the review-gated artifact the whole workflow funnels toward.
- OBSERVED: After reviewer approval, exporting Markdown succeeded and rendered inline (`03-vp-eng-buyer--client-export-success.png`). The report contains: `Recommendation ID: cms5o0r9r000rsfqg4nmqrtsg` (raw CUID), `Expected cost $42923.57` (no thousands formatting), and then **Assumptions, Sensitivity drivers, Ranked options, and Machine-readable summary all as raw JSON code fences** — including 32 near-identical per-ticket "AI cost for DEMO-N…" JSON objects. The report does not state the analysis goal/title, the approver, the approval reason ("recorded in the audit log" per the review form), the export date, or the recompute overrides that produced this version. Only two prose sections exist (Explanation, Warnings). Format choices are Markdown or JSON only (`ExportPanel.tsx:62-64`).
- INTERPRETATION: The marketing promise is "math a CFO can sign" and "export a review-gated, audit-trailed brief with every assumption and its flip point" (localhost:3001/product). What ships is a developer artifact: my finance partner would return this to me unread, and I would not forward it. The underlying data is all there — this is a presentation-layer failure at the single most valuable output of the product.
- RECOMMENDATION: Make the Markdown export a human-readable brief: goal, date, approver + reason, context/version lineage, formatted currency, a scenario comparison table, prose-rendered assumptions grouped with the per-ticket ones aggregated, and the flip points in a sentence each. Keep the JSON export for machines. Add PDF only when the brief itself is right.

### 03-vp-eng-buyer-02 — What-if recomputes create indistinguishable analysis versions with no visible override lineage
- Severity: **major** · Confidence: **high** · App: **client**
- Affected task: Defending a plan; trusting that the approved/exported plan is the baseline, not a hypothetical.
- OBSERVED: On analysis `cms5mi89l…` I set REVIEWER CAPACITY MULTIPLIER = 2 and clicked RECOMPUTE. ~4s later I landed on a **new** analysis (`cms5o0rcj…`) whose page shows the same title, same "Created … · Review required" header, and an Assumptions panel with **no mention of the 2x reviewer-capacity override** (`03-vp-eng-buyer--client-recompute-result-full.png`; text diff of both pages shows no "override"/"multiplier"/parent-version reference outside the blank recompute form). The analyses list then showed five rows titled "Demo: deliver the client portal program with the current team and coding agents", all "Confidence 0.75, Pending review", differing only by timestamp (`03-vp-eng-buyer--client-analyses-list-dups.png`). The audit log records `plan.recomputed` but with hash-only payloads and truncated IDs (`03-vp-eng-buyer--admin-audit-log.png`).
- INTERPRETATION: This breaks the product's own preserve-worthy values (auditability, methodology transparency) at the exact moment they matter. A reviewer opening the queue cannot tell the baseline from my "what if we doubled review capacity" hypothetical — durations differ 2x between two identically-titled pending rows. I approved and exported the *hypothetical* version during this audit and nothing on screen flagged it as derived. In a real org that is how a fantasy plan gets committed.
- RECOMMENDATION: Stamp recomputed versions visibly: "Recomputed from <parent> with reviewer capacity x2" in the header and in the Assumptions list (provenance: override), suffix the list title (e.g. "… — what-if v2"), and carry the override into the exported report.

### 03-vp-eng-buyer-03 — Exported reports cannot be reopened; Reports page shows raw IDs
- Severity: **major** · Confidence: **high** · App: **client**
- Affected task: Retrieving the approved artifact to send to finance/directors after the session.
- OBSERVED: /planning/reports lists FORMAT / EXPORTED / RECOMMENDATION / SOURCE ANALYSIS. The RECOMMENDATION column shows raw CUIDs (`cms5lp9ym0003sfeo2bdlqs56`); the only links are "View source analysis" (verified by enumerating all anchors — no view/download link for the report itself) (`03-vp-eng-buyer--client-reports.png`). The exported content is only visible inline on the analysis page immediately after clicking Export.
- INTERPRETATION: "Export history" that cannot produce the exported document is an audit index, not a reports library. Combined with finding 01, the finance journey dead-ends: I approved, I exported, and the next morning I cannot fetch what I exported. The CUID column also makes rows indistinguishable except by timestamp.
- RECOMMENDATION: Store and serve the artifact (view + download) from each row; show the analysis goal instead of the recommendation CUID.

### 03-vp-eng-buyer-04 — The primary demo persona hits a "review required" wall with a dead CTA and no path forward
- Severity: **major** · Confidence: **high** · App: **client**
- Affected task: Completing the workflow as manager@acme.test — the account the README/dev login page leads evaluators to.
- OBSERVED: As manager, clicking EXPORT REPORT produces a banner headed "**Conflict — This change conflicts with the current state of the data.** Human review is required and unresolved. Final report export is blocked. GO TO REVIEW" (`03-vp-eng-buyer--client-export-gated.png`). GO TO REVIEW sets `location.hash = #review-panel` but **no #review-panel element exists for managers** (element count 0; scrollY unchanged 5922→5922; `03-vp-eng-buyer--client-go-to-review-dead.png`). The page offers no "request review" or "notify a reviewer" affordance and never states that the manager role cannot review. Meanwhile the dashboard labels the same analysis "**Needs your review**" for this same manager (`apps/client/src/app/dashboard/page.tsx:276` renders it whenever an actionable analysis exists, permission-blind; `03-vp-eng-buyer--client-dashboard-initial.png`).
- INTERPRETATION: Review-gated export is a good governance design, but the primary evaluation persona experiences it as: "your dashboard says this needs YOUR review; the export error is HTTP-409-speak; the button to fix it does nothing." In a first buyer session this reads as broken, and there is no in-product way to move the plan forward.
- RECOMMENDATION: Suppress the "Conflict…" boilerplate (lead with the human sentence); when the viewer lacks review permission, replace GO TO REVIEW with "Awaiting review — reviewers: …" or a request-review action; make the dashboard label permission-aware ("Awaiting reviewer decision").

### 03-vp-eng-buyer-05 — Demo scenarios barely differentiate on timeline and all carry "Low" confidence, so the mix decision reads cost-only
- Severity: **major** · Confidence: **medium** · App: **client**
- Affected task: "What mix ships the roadmap?" — the core staffing decision.
- OBSERVED: On the seeded demo analysis, all six candidate mixes cluster at 32.5–34.0 expected weeks (engineer-only 32.73w, AI-heavy 33.98w, hybrid 32.73w; after my 2x-reviewer-capacity recompute: 16.49–17.93w), with O–E–P duration spreads of roughly ±65% (e.g. 20.19w–54.94w), every card tagged "Some of this timeline includes capacity wait time", every card "Confidence 0.58–0.61 (Low)", and cost as the only strongly differentiating axis ($23k vs $103k expected) (`03-vp-eng-buyer--client-analysis-detail-full.png`). The analyses list simultaneously labels the same analysis "Confidence 0.75 (Moderate)" (`03-vp-eng-buyer--client-planning-analyses.png`).
- INTERPRETATION: Two problems. (a) Demo data: a scenario set where staffing mix moves cost 4x but delivery not at all makes the flagship question ("what mix ships it?") answer "any mix, eventually" — I would not change a staffing decision on this screen, which is the bar the product sets for itself. The marketing sample (57% ceiling, Feb-vs-Dec dates) is far more decision-relevant than the in-product demo. (b) Presentation: "Confidence 0.75 (Moderate)" in the list vs "0.59 (Low)" on every card is the same word measuring two different things with no explanation; a director will ask which one we believe. Confidence "Low" on every option in the vendor's own demo also undermines the pitch, however honest it is.
- RECOMMENDATION: Reseed the demo so the constraint bites (a deadline that AI-heavy misses reviewer-bound, as the marketing sample does — my composer run with a 12-week deadline produced exactly that drama); label the two confidence numbers distinctly (e.g. "input completeness" vs "scenario confidence"); consider a headline sentence per analysis ("Hybrid ships Dec 12; AI-heavy stretches to Feb — reviewer-bound").

### 03-vp-eng-buyer-06 — The absorption ceiling never appears on the decision page
- Severity: **moderate** · Confidence: **high** · App: **client**
- Affected task: "Can we absorb more agent output?" — citing the ceiling while choosing a plan.
- OBSERVED: The ceiling ("Supports 77% of proposed AI output", review h/wk available vs demanded) renders only on /planning/capacity (`03-vp-eng-buyer--client-planning-capacity.png`). The analysis detail page — where scenarios are compared, reviewed, and exported — shows "Review capacity" as a two-word binding-constraint label on cards and a `reviewer_capacity` sensitivity row, but never states the ceiling number or the hours math (`03-vp-eng-buyer--client-analysis-detail-full.png`). The exported report's only ceiling trace is one warning sentence.
- INTERPRETATION: The differentiating concept — the number the company is named for on the homepage ("SEE YOUR ABSORPTION CEILING") — is a side page. After one session I can explain the ceiling to my directors only because I visited Capacity; anyone routed straight to an analysis (the dashboard's main CTA) never sees it quantified.
- RECOMMENDATION: Put a one-line ceiling statement with the hours math on the analysis overview ("Review capacity supports 77% of full-AI execution: 4.2 h/wk needed, 3.2 sustained") and in the export.

### 03-vp-eng-buyer-07 — Capacity board: all-zero utilization table, contradictory reviewer numbers, and "AI packets" jargon
- Severity: **moderate** · Confidence: **high** · App: **client**
- Affected task: Understanding current capacity and the reviewer constraint.
- OBSERVED (`03-vp-eng-buyer--client-planning-capacity.png`): (a) "Utilization by role" shows six rows, all 0.0 assigned hrs, 0%, flagged "under utilized". (b) The ceiling panel says "REVIEW HRS/WK DEMANDED (FULL AI) 4.2" and its own narrative sentence says "needs 4.15 review h/wk"; the adjacent "Reviewer capacity" panel says "REQUIRED HRS/WK 0.0". (c) "MAX AI PACKETS/WK 1" — "packets" is defined nowhere on the page. (d) Review capacity for the whole org is 3.2 h/wk although the team includes a dedicated staff reviewer and two seniors (32.0 available hrs/wk each in the same table).
- INTERPRETATION: (a) A table where every row is 0% and "under utilized" reads as broken rather than informative — utilization apparently only reflects committed plans, which the page never says. (b) Two adjacent panels using "demanded 4.2" and "required 0.0" for reviewer hours without defining the difference cannot be explained to a director. (c/d) Unit jargon and implausibly tiny numbers (3.2 review h/wk org-wide) make the core metric feel academic precisely where it should feel operational.
- RECOMMENDATION: Hide or annotate utilization until a plan is committed ("No committed plan — utilization reflects assigned work"); reconcile/label the two reviewer-hour figures; rename or tooltip "AI packets"; sanity-check the seeded review-capacity derivation.

### 03-vp-eng-buyer-08 — Marketing's flagship "1.4x absorption ceiling" has no stated baseline and doesn't match the product's framing
- Severity: **moderate** · Confidence: **high** · App: **marketing**
- Affected task: Cold visitor understanding the core concept well enough to repeat it internally.
- OBSERVED: Homepage hero example: "Review capacity caps agent output at 1.4x — plan for the ceiling / 1.4x ABSORPTION CEILING" with no baseline stated (`03-vp-eng-buyer--mkt-home.png`). Source defines it as `ceilingVsCurrentOutput: "1.4x"` (`apps/marketing/src/lib/sample-analysis.ts:71`) — vs *current* output, words that never appear on the page. The sample-analysis page frames the same concept as "Review capacity supports 57% of the proposed AI-heavy plan" and "320 review h/wk sustained vs 560 needed" (`03-vp-eng-buyer--mkt-sample-methodology.png`). The client app uses "Supports NN% of proposed AI output" and hours, never an "x of current output" multiple.
- INTERPRETATION: Three framings of the headline concept (1.4x-of-unstated-baseline, %-of-proposed-plan, hours) across homepage, sample, and product. I could explain the % and hours framings to my directors after one session; I could not explain "1.4x" because the page doesn't say 1.4x *of what*. The strongest number in the pitch is the least defined.
- RECOMMENDATION: Add the baseline on the homepage ("…caps agent output at 1.4x your current level") or standardize on the %-of-proposed framing the product actually uses.

### 03-vp-eng-buyer-09 — Review decision form requires a hand-typed "machine-readable" reason code
- Severity: **moderate** · Confidence: **high** · App: **client**
- Affected task: Reviewer approving a staffing-affecting plan (the governance moment).
- OBSERVED: The Review panel requires "REASON CODE — Machine-readable category, e.g. \"capacity_confirmed\", \"costs_outdated\"" as free text; submitting without it fails with the browser-native bubble "Please fill out this field." (`03-vp-eng-buyer--client-review-approved.png`, `03-vp-eng-buyer--client-review-form.png`). No list of valid codes is offered. After a successful submit, the panel still showed "Current status: Pending review" ~9s later (medium confidence — dev Fast Refresh was active); on a fresh load the panel showed "Approved" while the page header still read "Created … · **Review required**" (`03-vp-eng-buyer--client-review-approved2.png`, fresh-load text capture).
- INTERPRETATION: Asking humans to invent snake_case taxonomy at the sign-off moment guarantees inconsistent audit data and stalls the flow (it stalled mine). The header/panel status contradiction on a fresh server render makes the reviewer double-check whether their decision took.
- RECOMMENDATION: Reason code as a select (+ "other"); update the header status chip from the review state; refresh the panel optimistically after submit.

### 03-vp-eng-buyer-10 — Persistent "Pricing update overdue" warning with a failing retry colors every cost figure
- Severity: **moderate** · Confidence: **medium** · App: **client**
- Affected task: Trusting cost outputs during evaluation.
- OBSERVED: Dashboard and every analysis page carry "Pricing update overdue — The scheduled pricing update has not completed. Refresh before relying on final cost estimates." Clicking "Check for updates" yields "Pricing could not be refreshed. Try again." (`03-vp-eng-buyer--client-pricing-after-check.png`). A new analysis adds "Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z)" — 19 days old. Admin /planning/usage shows "SUCCESSFUL CALLS 0 / FAILED CALLS 2" (`03-vp-eng-buyer--admin-planning-usage.png`).
- INTERPRETATION: Surfacing staleness honestly is the right instinct and worth preserving. But in the first buyer session the *only* cost-freshness signal is a permanent warning plus a retry that fails without explanation — the takeaway becomes "the cost math is stale and the tool can't fix itself." Probably environmental (no upstream pricing source in this dev setup) — but a demo environment that permanently warns about its own numbers is a sales problem, and the failed retry gives no cause or next step.
- RECOMMENDATION: In demo/dev, either ship a fresh pricing snapshot or label the condition ("expected in local dev"); on retry failure, say why and what will happen ("upstream unreachable; last good snapshot Jul 10 still in use").

### 03-vp-eng-buyer-11 — Demo scale is a ~6-person team with toy numbers, far from the 120-engineer promise
- Severity: **moderate** · Confidence: **medium** · App: **both**
- Affected task: Buyer rehearsing their real decision ("can I see my 60-person org in this?").
- OBSERVED: Marketing's example: 120 engineers, 54 epics, $3.4M–$5.6M plans (`03-vp-eng-buyer--mkt-home.png`). The client demo workspace: 2 senior + 3 mid + 1 QA + 1 staff reviewer + 4 agents + 2 planned interns (`03-vp-eng-buyer--client-planning-context.png`), 3.2 review h/wk, plans costing $6.6k–$103k, 8–32 item backlogs; "Coordination overhead: k=0.05 across 2 people" on a "customer portal v2" analysis (`03-vp-eng-buyer--client-composer-result.png`). Two of four "Plans needing adjustment" slots are intern-pod plans failing on mentor capacity (`03-vp-eng-buyer--client-analysis-detail-full.png`).
- INTERPRETATION: The engine's behavior is consistent at both scales, but a VP evaluating for 60 people cannot pattern-match a 6-person, $7k-plan demo onto their org — the absorption story that sells the product (many agents vs scarce senior review) barely registers at 3.2 review h/wk. The intern-pod plans dominating the rejected list also read as residue of the earlier product direction rather than the hybrid-AI story now being sold (they are legitimate staffing options, not banned positioning — but they dilute the demo's focus).
- RECOMMENDATION: Seed the demo at the scale of the marketing story (or offer "small team / org-scale" demo datasets), with a deadline that makes the AI-heavy plan reviewer-bound; keep intern plans available but not as the demo's most prominent rejection content.

### 03-vp-eng-buyer-12 — Internal identifiers leak throughout decision surfaces, including an audit log where every actor looks identical
- Severity: **moderate** · Confidence: **high** · App: **client**
- Affected task: Reading outputs as a non-engineer stakeholder; auditing who did what.
- OBSERVED: Scenario cards title-line ids "engineer_only@1", "ai_heavy@0.7"; tag "DOMINATED BY 1"; decision queue "Recommended: balanced_hybrid" (`03-vp-eng-buyer--client-planning-reviews.png`); reports RECOMMENDATION column CUIDs (finding 03); audit log Actor/Target columns truncated to 8 chars, rendering `cms5ilib` for manager, reviewer, and admin actions alike (all seeded users share the CUID prefix), with no human names (`03-vp-eng-buyer--admin-audit-log.png`).
- INTERPRETATION: The scenario cards already have good prose labels — the internal ids add noise for my directors. The audit log is worse than noisy: an append-only trail where three different people display as the same 8 characters cannot answer "who approved this?", which is the one question an audit trail exists for.
- RECOMMENDATION: Hide plan ids behind a details toggle; translate "dominated" ("beaten by another plan on cost and time"); render actor name + role in the audit log (keep full IDs in the payload).

### 03-vp-eng-buyer-13 — "VIEW METHODOLOGY" leads to a marketing overview, not a methodology
- Severity: **minor** · Confidence: **high** · App: **marketing**
- Affected task: Skeptical buyer verifying the math before requesting a demo.
- OBSERVED: The hero CTA "VIEW METHODOLOGY" navigates to /product (`03-vp-eng-buyer--mkt-methodology.png`), a four-step overview with no formulas, model docs, or worked math. The genuinely substantive methodology content (320 vs 560 review h/wk, O–E–P ranges, flip points) sits behind a collapsed `<summary>` on /sample-analysis after the animation completes.
- INTERPRETATION: For a technical buyer, "methodology" is a specific promise; landing on marketing copy instead spends trust the product otherwise earns well. The best proof asset is the sample's expandable detail — the CTA should go there (or to a real methodology page).
- RECOMMENDATION: Point the CTA at the sample's methodology detail (expanded), or publish a short methodology page.

### 03-vp-eng-buyer-14 — Knife-edge rejections: plans rejected for missing a target by days while displaying ±6-week uncertainty
- Severity: **subjective** · Confidence: **medium** · App: **client**
- Affected task: Trusting feasibility verdicts.
- OBSERVED: In my composer run (12-week deadline), "Engineer-led delivery" is rejected: "Expected duration is 12.55 weeks, which is 0.55 weeks beyond the current 12-week target", while its own displayed range is 5.95w–18.16w (`03-vp-eng-buyer--client-composer-result.png`).
- INTERPRETATION: Deterministic policy on the expected value is defensible and consistent (and the "what could make this plan work" remediation is excellent), but rejecting at 12.55 vs 12 while showing ±50% uncertainty invites the CFO question "you're sure to the half-week but not to the quarter?" A near-miss band ("within tolerance — review") might match how executives actually decide. Reasonable people will disagree.
- RECOMMENDATION: Consider labeling near-threshold rejections distinctly (e.g. "misses target by <1w — inside estimate noise") rather than binary rejection copy.

---

## What works (worth preserving)

- **Honesty posture is real and consistent**: "ILLUSTRATIVE SAMPLE — FIXED DATA" labels, "Available today: Jira read-only" vs an explicit Roadmap card for GitHub/AI-spend, no fake logos, no testimonials, no invented usage metrics anywhere on the marketing site. The legal/trust pages are proportionate. This is rare and is the single biggest reason I would keep talking to this vendor.
- **The reviewer-capacity lever demonstrably works**: recompute with 2x reviewer capacity ran in ~4s, deterministically, and halved every expected duration (32.5w → 16.5w). That is a genuine, explainable answer to "what do I do if reviewers are the constraint" — the strongest operational moment in the product (undermined only by the lineage gap, finding 02).
- **Rejection UX**: "What prevents this plan / what could make it work" with exact numbers (interns 2 vs 1 supported; mentor 8 vs 6.4 h/wk) is exactly how a VP wants infeasibility explained.
- **Composer demo-to-value**: warm, the Plan Composer loads in <1s, "Fill with a sample project" plus constraints → ranked scenarios in ~2s. Login → first ranked scenario set is a 2–3 minute journey when the dev server is warm. With finding 05's demo-data fix this would be a strong first session.
- **Marketing sample-analysis page**: the expanded methodology (hours math, O–E–P, flip points "below 0.71 reliability → engineer-heavy") is the most convincing artifact in either app.

## Verdict on the buyer questions

- *Can we absorb more agent output?* Answerable, but only on the Capacity page, in demo-scale numbers (77% / 3.2 h/wk) — not on the decision surface (findings 06, 07, 11).
- *What mix ships the roadmap?* The demo's answer is cost-only; timelines don't differentiate (finding 05). My own composer run with a deadline was much closer to decision-grade.
- *What do I tell finance?* Blocked: manager can't progress review (04), the export artifact isn't finance-readable (01), and it can't be retrieved later (03).
- *Reviewers are the constraint — what do I do?* The best-answered question: sensitivity table + reviewer-capacity recompute genuinely simulate the intervention (modulo lineage, 02).
- *Would I pilot on our Jira?* The read-only, service-account, encrypted-credentials posture is credible and honestly scoped. Missing for a real pilot: project/JQL scoping in the connect form, a sync preview, and any story for measured review capacity (roadmap-honest, but it means capacity facts stay self-reported in the pilot).

## Journeys tested

1. Cold marketing visit: home → product → sample analysis (full walkthrough + methodology expand) → request-demo → safety → legal.
2. Manager login → dashboard → context → capacity → analyses → open seeded demo analysis → attempt export (gated) → GO TO REVIEW (dead) → recompute with 2x reviewer capacity.
3. Manager: Plan Composer → sample backlog + goal + $150k budget + 12-week deadline → generate → read scenarios/rejections/sensitivity.
4. Reviewer login → open recomputed analysis → approve (reason-code stumble, then success) → export Markdown → Reports page retrieval attempt.
5. Admin login → usage → integrations (Jira form) → audit log.
6. Mobile (390x844) spot check: dashboard + analysis detail (no horizontal overflow; stacked cards render well).
7. Permission-denial sweep as manager: integrations, usage, audit-log, settings/team, context import.

## Limitations / uncertainty

- Dev servers with on-demand compilation: cold loads of 20–120s+ were observed (including one 120s+ stall on /planning/analyses/new and networkidle timeouts on several routes) but warm domcontentloaded times were 0.5–5.8s; I rated flows on warm behavior and did not treat cold-compile stalls as product defects. Production performance is unverified.
- Shared mutable demo state: at least one other audit session was mutating the same workspace concurrently (extra analyses, reviews, exports appeared mid-session). Counts (pending reviews, report rows) and some list contents include others' actions.
- The post-submit stale "Pending review" (finding 09) coincided with dev Fast Refresh rebuilds; medium confidence it reproduces in production. The header-vs-panel contradiction on a fresh load is high confidence.
- Dark mode, reduced motion, accessibility (keyboard/screen reader), and the finance@acme.test persona were not systematically tested. /forgot-password untested. Jira connect not exercised against a real Jira.
- I did not read other reviewers' reports; overlap in findings is coincidental.

## Disagreement-risk notes (where other reviewers may reasonably differ)

- **Severity of the export artifact (01/03)**: a product-UX reviewer may call raw-JSON Markdown a minor formatting issue; from the buyer seat it is the deliverable, so I rated it major.
- **Review-gated export friction (04)**: a governance-focused reviewer may praise the hard gate as the product's spine (I agree) and weight the dead-anchor/wording as minor polish; I weight it major because the primary demo account cannot complete the flow at all.
- **Pricing warning (10)**: others may attribute this wholly to the dev environment and drop it; I kept it because the retry UX and unexplained failure are product surface regardless of cause.
- **Demo scale (11) and timeline non-differentiation (05)**: arguably "seed data" issues rather than UX; I treat demo data as part of the product for a buyer evaluation, since it is the only data a buyer sees.
- **Knife-edge rejection (14)**: defensible deterministic policy; flagged subjective deliberately.
- **Intern-pod prominence (11)**: I judged it strategy dilution, not a violation of the "no intern-vs-AI positioning" rule; a stricter reader may call it closer to the line.
