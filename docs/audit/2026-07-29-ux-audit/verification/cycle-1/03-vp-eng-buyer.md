# VP Engineering Buyer — Verification cycle 1 (03-vp-eng-buyer)

**Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.**

Persona and evaluation questions unchanged from the first pass: VP Engineering of a ~60-person hybrid org under a hiring freeze. Can we absorb more agent output? What mix ships the roadmap? What do I tell finance? What breaks if reviewers are the constraint? Would I pilot on our Jira?

---

## Method

- Playwright (headless Chromium) against the running dev servers: marketing http://localhost:3001, client http://localhost:3000. Desktop 1440x900 light; one mobile pass at 390x844 (dashboard + deadline analysis).
- All routes warmed once before judging speed (cold compiles of 24–85s observed and attributed to the dev server, not the product). A dedicated warm timing pass used domcontentloaded.
- Marketing: home, product, sample-analysis (including an actual click of the hero VIEW METHODOLOGY CTA), full-page screenshots and text dumps.
- Client re-run of the full buying journey: manager@acme.test login -> dashboard -> analyses -> the new deadline-bound demo analysis ("Demo: ship the client portal rebuild in 16 weeks", `cms5tx36x…`) -> export attempt while unreviewed (gate) -> recompute with REVIEWER CAPACITY MULTIPLIER = 2 (lineage) -> reviewer@acme.test approval of the baseline (reason-code UI, status propagation) -> manager export -> Reports retrieval and .md download decode -> admin@acme.test audit log, usage, integrations -> Plan Composer run (sample backlog, $150k budget, 12-week deadline) -> warm timing pass.
- Console messages and failed requests captured on every scripted run. Evidence PNGs prefixed `03-vp-eng-buyer--` in `docs/audit/2026-07-29-ux-audit/evidence/after/`. I did not read the implementers' notes or other reviewers' reports; source was consulted only to confirm observed behavior (cited file:line).

Shared-state caveat (same as first pass): the seeded workspace was concurrently mutated by other sessions during the window — seven near-identical "Deliver the client portal rebuild in 12 weeks" analyses (created 5:12–5:26 AM) and several review/export events are not mine. The dashboard "Load demo project" button did not render because the workspace already contained the demo analyses (conditional render, `apps/client/src/app/dashboard/page.tsx:372-381`); I evaluated the seeded demo analyses directly, including the new deadline-bound one.

---

## Disposition of prior findings

### 03-vp-eng-buyer-01 — Export report was a raw data dump → **RESOLVED**
- FRESH EVIDENCE: Exported the approved deadline demo as manager and decoded the downloaded artifact (scratchpad `03-vp-v10-export.md`; `03-vp-eng-buyer--client-reports.png`). The Markdown is now a genuine decision brief: title + "Decision Support Report"; metadata block with exporter ("Morgan Manager (manager@acme.test)"), decision ("Approved by Riley Reviewer … reason code: capacity_confirmed" plus the free-text rationale), version line ("original analysis (no recompute overrides)"), and overall confidence with its blend formula; a prose Recommendation with formatted currency ("Expected cost $26,683"); a Ranked options table with human plan names; a cost-breakdown table by bucket; sensitivity flip points as sentences plus a table; assumptions in prose with provenance tags; warnings; review decision history. No JSON code fences, no per-ticket dump, no bare CUID as the headline (the analysis id appears once as metadata in backticks — appropriate). On completion the UI says "Report exported. Download it below — it is also kept in Reports for later retrieval. DOWNLOAD .MD FILE" (`03-vp-eng-buyer--client-export-feedback.png`).
- Buyer judgment: I would forward this to finance. Residual polish (not blocking): durations are in weeks only — no calendar delivery date like the marketing sample's "Dec 12" (see new finding V1-N4).

### 03-vp-eng-buyer-02 — What-if versions indistinguishable, no override lineage → **RESOLVED**
- FRESH EVIDENCE: Recomputed the deadline demo with reviewer capacity ×2 (3.4s). The new version's header shows a banner: "Recomputed version — derived from \"Demo: ship the client portal rebuild in 16 weeks\" with overrides: Reviewer capacity ×2." with the parent as a working link (`03-vp-eng-buyer--client-recompute-result-full.png`; `apps/client/src/app/planning/analyses/[id]/page.tsx:226-241`). An arrival toast reads "Analysis updated — recomputed version loaded." The analyses list and the reviewer's queue both badge every derived row: "RECOMPUTED — Reviewer capacity ×2" vs "RECOMPUTED — No overrides" vs unbadged originals (`03-vp-eng-buyer--client-analyses-list.png`, `03-vp-eng-buyer--client-review-queue.png`). The export carries a Version line ("original analysis (no recompute overrides)" observed; the recomputed branch renders "recomputed from \"<parent goal>\" with overrides: …", `packages/api/src/report-brief.ts:228-238`). A reviewer can now tell my hypothetical from the baseline at every decision surface I touched.

### 03-vp-eng-buyer-03 — Exported reports not retrievable; Reports shows raw IDs → **RESOLVED**
- FRESH EVIDENCE: /planning/reports now lists FORMAT / EXPORTED / ANALYSIS (goal title + "View source analysis" link) / RECOMMENDATION (human label, e.g. "Engineer-led") / EXPORTED BY (person's name) / REPORT ("Download .md" per row) (`03-vp-eng-buyer--client-reports.png`). The download link reproduces the full brief (decoded and verified byte-for-byte readable — `03-vp-v10-export.md`). No CUIDs anywhere in the table. The morning-after finance journey now completes.

### 03-vp-eng-buyer-04 — Manager hits a "Conflict" wall with a dead CTA → **RESOLVED**
- FRESH EVIDENCE: As manager on the unreviewed deadline demo, EXPORT REPORT produces: "Export blocked pending review — A reviewer or admin must approve this analysis before the report can be exported. Your role cannot record that decision — the review queue shows what is awaiting them. OPEN REVIEW QUEUE" (`03-vp-eng-buyer--client-export-section-manager.png`). No HTTP-409 "Conflict" boilerplate. OPEN REVIEW QUEUE is a real link to /planning/reviews (verified href). The Review panel itself states "Only a reviewer or admin can approve, reject, or override this analysis. Your role cannot record the decision." The dashboard label for the same state is now "AWAITING REVIEWER DECISION" / "Awaiting review" — permission-aware, not "Needs your review" (`03-vp-eng-buyer--client-dashboard-initial.png`). The dead `#review-panel` anchor is gone.

### 03-vp-eng-buyer-05 — Demo scenarios didn't differentiate; two unexplained confidence numbers → **RESOLVED**
- FRESH EVIDENCE: (a) The new deadline-bound demo ("…in 16 weeks") shows real decision drama: feasible mixes differentiate on timeline (Engineer-led 11.58w, Balanced hybrid 15.52w, AI-heavy 70% 15.95w — no longer a 32.5–34.0w cluster), and AI-heavy full scope is rejected — "Expected duration is 16.3 weeks, which is 0.3 weeks beyond the current 16-week target" plus "Capacity wait time affects delivery" (`03-vp-eng-buyer--client-deadline-analysis-full.png`). Recomputing with reviewer capacity ×2 makes AI-heavy feasible at 8.74w — the reviewer constraint visibly bites and releasing it visibly changes the option space. (b) The confidence duality is now labeled and explained: list/queue show "Overall confidence 0.77 (Moderate)"; the analysis overview explains "Blend: 40% × inputs completeness (1.00) + 60% × plan confidence of the recommended option (0.61)" with band definitions; cards say "Plan confidence 0.61 (Low)". Two different names for two different numbers, with the math shown.
- Residuals moved to new findings: the demo's recommended option is the zero-AI plan at 70% scope (V1-N2), and the 0.3-week rejection margin keeps the knife-edge concern alive (F14, unchanged).

### 03-vp-eng-buyer-06 — Absorption ceiling never on the decision page → **RESOLVED**
- FRESH EVIDENCE: The analysis overview now carries "PLANNING CONSTRAINTS — Absorption ceiling: review capacity supports 77% of proposed AI output — 3.2 review h/wk sustained vs 4.15 needed. Open capacity board" on every analysis detail page I opened, and the dashboard has an ABSORPTION CEILING tile with the same numbers (`03-vp-eng-buyer--client-deadline-analysis-full.png`, `03-vp-eng-buyer--client-dashboard-initial.png`). The exported brief carries the reviewer-bound warning sentence. Anyone routed straight to an analysis now sees the ceiling quantified.

### 03-vp-eng-buyer-07 — Capacity board: zero-utilization table, contradictory reviewer numbers, "AI packets" jargon → **RESOLVED**
- FRESH EVIDENCE (`03-vp-eng-buyer--client-planning-capacity.png`): (a) The all-zero utilization table is annotated: "No plan committed yet — utilization reflects assigned work, so every row reads 0% until a plan is committed." (b) The two reviewer figures are reconciled and labeled: ceiling card "REVIEW HRS/WK DEMANDED (FULL AI) 4.15" (now matching the narrative 4.15, not 4.2) vs "REQUIRED BY COMMITTED PLANS (HRS/WK) 0" with the explanation "0 until a plan is committed. The ceiling card above shows hypothetical full-AI demand instead." (c) "MAX AI PACKETS/WK 1" is defined in place: "AI packets are reviewable units of agent work; this is how many per week the review rotation can absorb." (d) The 3.2 h/wk derivation is shown: "Staff engineer (review rotation): 1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk," and the available-hours panel distinguishes dedicated review hours from total working hours. The number is now explainable to a director; whether the seeded scale is persuasive remains F11.

### 03-vp-eng-buyer-08 — "1.4x absorption ceiling" with no stated baseline → **RESOLVED**
- FRESH EVIDENCE: The homepage hero panel now reads "1.4x VS. CURRENT MERGED OUTPUT", defines the concept in a sentence on the page ("The absorption ceiling is the share of proposed AI output your review capacity can sustain."), and shows the product's own framing alongside: "Review capacity supports 57% of proposed AI output — 320 review h/wk sustained vs 560 needed" (`03-vp-eng-buyer--mkt-home.png`). The homepage, sample page, and client app now share one vocabulary (%-of-proposed + hours), with 1.4x explicitly baselined. I could repeat this to my directors after one read.

### 03-vp-eng-buyer-09 — Hand-typed "machine-readable" reason code; contradictory status after submit → **RESOLVED**
- FRESH EVIDENCE: The review form's REASON CODE is now a select with seven human-readable options ("Capacity confirmed", "Costs outdated", "Assumptions disputed", "Deadline risk", "Policy exception", "Scope changed", "Other (describe below)") plus a required free-text REASON labeled as recorded in the audit log; a fourth decision option "Request more information" was added (`03-vp-eng-buyer--client-review-form.png`). During submit the button shows an in-flight spinner (`03-vp-eng-buyer--client-review-approved.png`). After approval, the page header itself reads "Created Jul 29, 2026, 4:34 AM · Approved by Riley Reviewer on Jul 29, 2026, 6:07 AM" — the header/panel contradiction is gone — and the panel shows the full decision record with name, date, reason code, and rationale, plus an explicit superseding-decision affordance (`03-vp-eng-buyer--client-review-approved-fresh.png`).

### 03-vp-eng-buyer-10 — Permanent "Pricing update overdue" + failing retry → **RESOLVED**
- FRESH EVIDENCE: Every surface that previously warned now shows "Pricing — Pricing current — Model pricing was updated Jul 27, 2026" (dashboard, analysis details; `03-vp-eng-buyer--client-review-approved-fresh.png` top panel). No stale-snapshot warning appeared on any analysis I created or opened; no failing "Check for updates" loop was encountered. Admin /planning/usage still records "SUCCESSFUL CALLS 0 / FAILED CALLS 4" as historical counters (`03-vp-eng-buyer--admin-planning-usage.png`) — a data point, not a warning banner; cost figures no longer carry a permanent caveat.

### 03-vp-eng-buyer-11 — Demo scale is a ~6-person team with toy numbers → **UNCHANGED**
- FRESH EVIDENCE: The deadline demo staffs 3 mid-level engineers + 1 staff reviewer + up to 4 coding agents; plans run $10,417–$35,810 expected; review capacity is still 3.2 h/wk against 4.15 demanded; intern-pod plans still occupy two of the three "Plans needing adjustment" slots (`03-vp-eng-buyer--client-deadline-analysis-full.png`, `03-vp-eng-buyer--client-planning-capacity.png`). Marketing still pitches 120 engineers / 54 epics / $3.4M–$5.6M (`03-vp-eng-buyer--mkt-home.png`). The engine's behavior is consistent and now well-explained at this scale, but a VP of a 60-person org still cannot pattern-match the demo onto their organization, and the absorption story still registers at ~1 AI packet/week. Severity moderate, confidence medium, as before — this is now the largest remaining gap in the buying evaluation.

### 03-vp-eng-buyer-12 — Internal identifiers leak; audit log actors identical → **RESOLVED**
- FRESH EVIDENCE: Scenario cards use human names ("Engineer-led — 70% scope"); "DOMINATED BY 1" is now "BETTERED BY ENGINEER-LED — 70% SCOPE ON COST, TIME, OR RISK"; the review queue shows "Recommended: Engineer-led" (human label); Reports shows no CUIDs. The audit log renders "Morgan Manager (manager@acme.test)", "Riley Reviewer (reviewer@acme.test)", "Ada Admin (admin@acme.test)" as actors with human-readable targets ("Analysis: Demo: ship the client portal rebuild in 16 weeks"), and review-decision rows expand to the recorded decision/reason (`03-vp-eng-buyer--admin-audit-log.png`). "Who approved this?" is now answerable at a glance. Minor residue (not re-filed): export events' target column reads generic "Exported report" rather than naming the analysis, and the initial seed row shows a raw company id.

### 03-vp-eng-buyer-13 — "VIEW METHODOLOGY" led to a marketing overview → **RESOLVED**
- FRESH EVIDENCE: The hero CTA now navigates to `/sample-analysis#methodology`; on arrival the `<details id="methodology">` element is auto-opened and scrolled into view (measured: scrollY 1082, anchor at 96px from top, `details.open === true`, heading "Methodology, assumptions, and full scenario detail" visible) (`03-vp-eng-buyer--mkt-methodology-anchor.png`). The CTA now lands on the strongest proof asset — the hours math, O–E–P ranges, and flip points — expanded.

### 03-vp-eng-buyer-14 — Knife-edge rejections vs ±50% displayed uncertainty → **UNCHANGED**
- FRESH EVIDENCE: Composer run (sample backlog, $150k budget, 12-week deadline): "Expected duration is 12.55 weeks, which is 0.55 weeks beyond the current 12-week target" — binary "Outside target" rejection, no near-miss framing, while the same card shows a multi-week O–E–P spread. The deadline demo rejects AI-heavy at 0.3 weeks past target the same way. Deterministic policy on the expected value, exactly as before; still flagged subjective — reasonable people will differ, and the "what could make this plan work" remediation remains excellent.

**Disposition summary: 12 resolved, 0 improved, 2 unchanged (11, 14), 0 regressed.**

---

## New findings

### 03-vp-eng-buyer-V1-N1 — Recomputed what-if pages show the un-overridden absorption ceiling next to the override banner
- Severity: **minor** · Confidence: **medium** · App: **client**
- Affected task: Defending a what-if ("we doubled review capacity — why does the page still say 77%/3.2?").
- OBSERVED: On the reviewer-capacity-×2 version, the header banner says "…with overrides: Reviewer capacity ×2", while the PLANNING CONSTRAINTS panel directly below still states "Absorption ceiling: review capacity supports 77% of proposed AI output — 3.2 review h/wk sustained vs 4.15 needed" — the workspace-level figures, unannotated (`03-vp-eng-buyer--client-recompute-result-full.png`).
- INTERPRETATION: Displaying actual org capacity is defensible, but on a page whose every duration reflects doubled review capacity, the one unadjusted number invites the question "which capacity did this analysis use?" A parenthetical ("workspace capacity; this version assumes ×2") would close it.

### 03-vp-eng-buyer-V1-N2 — The flagship deadline demo's recommendation is the zero-AI plan at 70% scope
- Severity: **subjective** · Confidence: **medium** · App: **client**
- Affected task: "What mix ships the roadmap?" — the story the vendor's own demo tells.
- OBSERVED: In "Demo: ship the client portal rebuild in 16 weeks", the RECOMMENDED option is "Engineer-led — 70% scope" (no coding agents; 30% of scope deferred); AI-heavy full scope is rejected and AI-heavy 70% carries "Plan confidence 0.48 (Insufficient)". Intern pods fill two of three rejection slots (F11).
- INTERPRETATION: Honest math, and the recompute story (×2 reviewer capacity makes AI-heavy feasible at 8.74w) partially redeems it. But a product sold as hybrid human+AI capacity planning demos as "drop the agents and cut scope" — a skeptical director will notice. The marketing sample recommends a *hybrid*; the in-product demo could be tuned so a hybrid wins while AI-heavy stays reviewer-bound. Deliberately flagged subjective: rewarding honest output over demo optics is also a defensible stance.

### 03-vp-eng-buyer-V1-N3 — Queue and Reports drop the "— 70% scope" qualifier from the recommended plan
- Severity: **minor** · Confidence: **high** · App: **client**
- Affected task: Skimming the queue/reports and repeating the recommendation internally.
- OBSERVED: Review queue rows and the Reports RECOMMENDATION column show "Engineer-led" for the deadline demo, while the detail page and the exported brief correctly say "Engineer-led — 70% scope" (`03-vp-eng-buyer--client-review-queue.png`, `03-vp-eng-buyer--client-reports.png` vs `03-vp-v10-export.md`).
- INTERPRETATION: A 30% scope cut is decision-relevant; a VP who forwards "the tool recommends engineer-led" from the queue is materially misinformed. Carry the full display name through summary surfaces.

### 03-vp-eng-buyer-V1-N4 — Exported brief gives durations in weeks only, no calendar delivery date
- Severity: **minor** · Confidence: **low** · App: **client**
- Affected task: Finance/exec reading of the brief.
- OBSERVED: The brief states "expected duration 11.46w (5.73w–17.19w)"; nowhere does it translate to a delivery date, unlike the marketing sample's "Dec 12 (±9 days)" framing (`03-vp-v10-export.md`).
- INTERPRETATION: Executives anchor on dates. Low confidence as a defect (weeks may be deliberate for a start-date-agnostic plan), but the marketing site sets a date-based expectation the artifact doesn't meet.

No prohibited content appeared: no fake logos/testimonials/metrics, no unsupported integration claims (Jira read-only remains the only "available today" integration; GitHub/AI-spend remain labeled Roadmap), no intern-vs-AI or agency positioning, no mocked Slack claims.

---

## Buyer questions re-answered (current state)

- *Can we absorb more agent output?* Yes, and now on every decision surface: dashboard tile, analysis overview constraint line (77%, 3.2 vs 4.15 h/wk), capacity board with the derivation. Fully explainable to directors — at demo scale.
- *What mix ships the roadmap?* The deadline demo now differentiates: engineer-led 11.5w vs hybrids ~15.5w vs AI-heavy rejected at 16.3w/16w; sensitivity says reviewer capacity ×0.50 flips the recommendation with up to 49% duration impact. Decision-grade mechanics; the awkward part is that the demo's answer is "no AI, 70% scope" (V1-N2).
- *What do I tell finance?* Fixed end-to-end: manager sees an honest gate with a working path; reviewer approves with a categorized, named, audited decision; manager exports a forwardable brief and can re-download it from Reports any time. **I would forward this artifact now.**
- *Reviewers are the constraint — what do I do?* The best-answered question, now with lineage: recompute ×2 in 3.4s, banner + badges mark the hypothetical everywhere, AI-heavy flips from rejected to 8.74w feasible, and the export records the override lineage.
- *Would I pilot on our Jira?* Governance, auditability, and the artifact are now pilot-worthy. Still needed before piloting with real data: (1) demo/seed data at organizational scale — or an org-scale dataset toggle — so the evaluation rehearses our actual decision (F11); (2) Jira project/JQL scoping and a sync preview in the connect flow (form still takes only site URL + service-account email + token, `03-vp-eng-buyer--admin-integrations.png`); (3) any path to *measured* review capacity — capacity facts remain self-reported (roadmap-honest on the marketing site, but it bounds pilot fidelity).

## Warm demo-to-value re-timing

Login -> dashboard 2.8s; dashboard -> deadline analysis 1.5s; capacity board 2.4s; composer 0.6s; GENERATE SCENARIOS -> ranked result 1.6s (all domcontentloaded, warm). Login to a ranked, constraint-explained scenario set remains a 2–3 minute journey and now lands on a differentiated, drama-bearing demo. Recompute 3.4s; export ~2s warm with explicit success + download.

## Journeys re-tested

1. Cold marketing visit: home -> product -> sample-analysis; clicked VIEW METHODOLOGY (anchor behavior measured); full-page captures of all three.
2. Manager: login -> dashboard -> analyses list -> deadline demo analysis -> export attempt (gated) -> recompute reviewer ×2 -> recomputed version inspection.
3. Reviewer: review queue -> baseline deadline analysis -> approve (select reason code "Capacity confirmed" + rationale) -> fresh-load status verification.
4. Manager: export approved analysis (twice; feedback timing) -> Reports -> Download .md -> full artifact decode and review.
5. Admin: audit log, usage, integrations.
6. Manager: Plan Composer with sample backlog, $150k budget, 12-week deadline -> ranked scenarios (knife-edge re-check).
7. Mobile 390x844: dashboard + deadline analysis (no horizontal overflow; clean console).
8. Warm timing pass across the journey.

## Limitations

- Shared mutable demo workspace: at least one concurrent session created seven "Deliver the client portal rebuild in 12 weeks" analyses and several reviews/exports during my window; counts (queue size 8, reports rows) include others' actions. My approve/export/recompute added state other reviewers will see.
- Dev servers: first-hit compiles of 24–85s per route and a transient SSR `__webpack_modules__ is not a function` pageerror occurred only during cold compilation (hydration recovered; warm loads clean). All judgments used warm behavior; production performance unverified.
- The "Load demo project" button could not be exercised (workspace pre-seeded, button conditionally hidden); demo content was evaluated via the seeded analyses it creates.
- The export of a *recomputed* version end-to-end (approve + export the ×2 what-if) was not performed to limit shared-state churn; the override-carrying Version line was verified in the rendered baseline export plus source (`packages/api/src/report-brief.ts:228-238`).
- First export invocation took >6s with only a button spinner (likely endpoint compile); subsequent exports ~2s with clear feedback. Dark mode, accessibility (keyboard/screen reader), finance@acme.test persona, /forgot-password, and real Jira connect not re-tested.
- I did not read the implementation notes, other reviewers' reports, or synthesis; overlap is coincidental.

## Verdict

Materially better — the buying evaluation now completes. 12 of my 14 findings are resolved with no regressions: the finance artifact is forwardable and retrievable, what-if lineage is visible at every surface, the manager's export wall is honest and navigable, the absorption ceiling sits on the decision page, and the audit log answers "who approved this." What still stands between a good evaluation and a pilot commitment: demo scale (F11 — the only data a buyer sees is a 6-person, $10k–$36k org), the demo recommending the zero-AI plan (V1-N2), the scope qualifier dropped on summary surfaces (V1-N3), and knife-edge rejection framing (F14). None of these is a workflow blocker; the first two shape whether the demo sells the product's own story.
