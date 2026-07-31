# ARCHITECT UX/UI Audit — CFO / Financial Buyer re-review (verification cycle 1)

**Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.**

Baseline: `docs/audit/2026-07-29-ux-audit/reviews/05-cfo-buyer.md` (14 findings). This pass re-inspects the running apps independently and re-verifies every prior finding with fresh evidence.

---

## Method

- Playwright (Chromium, headless), 1440x900, light mode, against http://localhost:3000 (client) and http://localhost:3001 (marketing). All routes warmed before judging; console errors and failed requests captured on every run (none observed beyond one dev-server ERR_CONNECTION_RESET on a first navigation, retried clean).
- The tenant was **reseeded** since my first pass (audit log starts "company — seeded" Jul 29 4:32 AM; all analysis IDs differ from baseline). Other audit sessions were actively mutating the tenant during my run (analyses/exports timestamped minutes apart under the same demo users).
- Logged in as manager@acme.test, reviewer@acme.test, finance@acme.test, admin@acme.test.
- **Reconciliation was re-run on a freshly created analysis, per mandate:** I created two new analyses as manager via /planning/analyses/new using the "Fill with a sample project" path (the pasted-backlog path honestly errors in this environment: "The AI service could not turn the pasted backlog into work items, and nothing was fabricated in its place") — one with a 10-week deadline (all 8 plans honestly rejected, "No viable plan", confidence pinned to "0.20 (Insufficient) — Fixed low value"), and one with a 16-week deadline + $120,000 budget (`cms5xgvg1002nsfuk9dpoasn4`, recommended AI-heavy — 70% scope).
- **Arithmetic checks:** parsed every displayed "Cost breakdown" table from three analyses (newest demo `cms5u4v2y007psfqgf7qlbb7g`, deadline demo `cms5tx36x0079sfqg5x1g2c8a`, fresh `cms5xgvg1002nsfuk9dpoasn4`) and summed the eight buckets in all three O/E/P columns; cross-checked against `/api/v1/analyses/[id]` at full precision; cross-checked `/api/v1/context` rate card against the Context hub; verified engine source unchanged (`packages/core/src/plan/cost.ts`).
- Full journey re-run: create → pending export attempt (gate) → reviewer approve (reason-code select) → markdown + JSON export via API → UI export → Reports history → re-download → audit log.
- Marketing: /, /product, /safety, /sample-analysis run to completion ("Plan the quarter"), /request-demo and /legal warmed.
- Evidence: PNGs `05-cfo-buyer--*.png` in `docs/audit/2026-07-29-ux-audit/evidence/after/`.

**Headline arithmetic result (mandate check):** all **17** rendered cost-breakdown tables (6 demo + 5 deadline-demo candidates + 6 fresh candidates) sum EXACTLY to the displayed total in every one of the three O/E/P columns using the displayed rounded numbers, and all totals match the API at full precision (e.g. fresh ai_heavy@0.7 expected: $0 + $60 + $0 + $5,152 + $0 + $0 + $66 + $1,298 = $6,576 displayed and 6,575.79 in the API). The export's bucket table also sums exactly ($30+$2,208+$33+$556 = $2,827 O; $60+$5,152+$66+$1,298 = $6,576 E; $90+$9,273+$100+$2,295 = $11,758 P).

---

## Disposition of prior findings

### 05-cfo-01 — Per-bucket cost breakdown missing everywhere → **RESOLVED**
- **Fresh evidence:** Every candidate card now carries an expandable "Cost breakdown — what's in the $X?" table with all eight buckets (Engineering labor, AI usage (tokens), Mentoring time, Reviewer time, QA time, Security review, Coordination overhead, Rework) × O/E/P plus a Total row and the note "The eight buckets sum to the plan total" (`05-cfo-buyer--cost-breakdown-table.png`). All 17 tables I parsed sum exactly in every column (see Method). The markdown export now includes the same bucket table for the recommended option, also summing exactly (`05cfo-v-export-fresh2.md` in scratchpad; downloaded copy verified from Reports).
- **Residual (minor):** the export carries the bucket table only for the recommended option, not for each ranked alternative.

### 05-cfo-02 — Rate card / budget / deadline invisible in the UI → **RESOLVED**
- **Fresh evidence:** Context hub → Team now renders "RESOURCE PROFILES AND RATE CARD — COMPANY PROVIDED" with per-role O/E/P bands ("Mid-level engineers — 3× engineer (mid) · $70 / $82 / $95 per hour", "Staff engineer (review rotation) — 1× reviewer (staff) · $120 / $140 / $165 per hour", agents "priced per token, not hourly") plus the legend "Hourly rates are O–E–P… These are the rate bands every analysis prices plans with." Organization section shows "BUDGETS — Portal v2 initiative — $250,000" and "DEADLINES — Fall conference GA — Oct 1, 2026" (`05-cfo-buyer--context-hub.png`). Matches `/api/v1/context` exactly.
- **Residual (minor):** budget headroom is still not referenced on scenario cards (my fresh $120k-budget analysis shows no headroom line), and the new-analysis deadline/budget inputs are echoed only via rejections, not on candidate cards (see 05-cfo-08).

### 05-cfo-03 — Reviewer cost does not scale with scope → **UNCHANGED** (major, high)
- **Fresh evidence:** Demo analysis: Reviewer time expected is **$11,984 in all six scenarios**, at scope 100% and 70% alike (optimistic $6,336 everywhere; pessimistic $23,727 engineer-only at both scopes). Fresh analysis: reviewer expected **$5,152 in all six scenarios** at both scopes. Engine unchanged: execution hours scale by `plan.scopePct` (`packages/core/src/plan/cost.ts:94`) while review-chain hours are priced unscaled (`cost.ts:144`).
- **Note:** the new breakdown tables make the invariance *visible* for the first time — a CFO can now see identical reviewer rows across scope-cut cards — but no card or note explains whether this is a fixed rotation by design. Review cost per delivered unit still rises ~43% at 70% scope with no explanation. The one contextual hint ("Staff engineer (review rotation)" naming, and the capacity board's derivation "1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk") is consistent with a fixed-allocation model but is never connected to the scope question.

### 05-cfo-04 — "across 4 people at avg $111/h" fails a 30-second check → **UNCHANGED** (moderate, high)
- **Fresh evidence:** The line "Coordination overhead: k=0.05 across 4 people at avg $111/h. — CALCULATED" appears verbatim on the demo, deadline-demo, and fresh analyses and inside the fresh markdown export ("across 2 people at avg $111/h" for the AI-heavy staffing). With the rate card now *visible in-product* (mid $82 E, staff reviewer $140 E), the head-weighted average of the named 4 people is (3×82+140)/4 = **$96.50**; $111 is the unweighted profile average (82+140)/2. Engine unchanged (`cost.ts:206-209` averages over rated profiles; `humanHeads` counts quantities). The new Terms glossary defines k, retry factor, and model reliability — but not the basis of the average, so the number is now *easier* to check and still fails the check.
- **Improvement noted:** the scenario-scoped assumption ambiguity from the baseline is fixed — the API and export scope the "2 people" variant to AI-heavy plans, and the analysis-level panel shows the recommended plan's variant.

### 05-cfo-05 — Unlabeled O/E/P ranges and undefined jargon → **RESOLVED**
- **Fresh evidence:** Scenario routes header now states: "Cost and duration ranges are O–E–P: optimistic – expected – pessimistic. The bold middle figure is expected; the outer figures bound the range." plus a definition of "Pareto optimal" (`05-cfo-buyer--scenario-card-closeup.png`). Breakdown tables carry explicit Optimistic/Expected/Pessimistic column headers. Sensitivity now defines the flip multiplier ("how far a variable must move (×) before the recommended option changes") and "No flip within tested range". The Context hub defines the same O–E–P convention for rates. Confidence bands are stated (see 05-cfo-07).
- **Residual (minor):** the statistical meaning of the outer bounds (percentile? absolute bound?) is still undefined; "bound the range" is a label, not a definition.

### 05-cfo-06 — Finance role cannot see Usage or the audit trail → **UNCHANGED** (major, high)
- **Fresh evidence:** As finance@acme.test: /planning/usage → "Access restricted. Only administrators can view usage and policy limits." (`05-cfo-buyer--fin-usage.png`); /audit-log → "Only reviewers and administrators can read the audit trail." (`05-cfo-buyer--fin-audit-log.png`). Context import is still finance/admin (manager-facing copy on the Context hub unchanged). Admin Usage works ($0.00 MTD, $50 allowance, $100 hard cap, **6 failed calls** with still no drill-down or explanation, `05-cfo-buyer--admin-usage.png`).

### 05-cfo-07 — Two unexplained confidence numbers → **RESOLVED**
- **Fresh evidence:** Analysis header now reads "Overall confidence 0.73 (Moderate)" followed by "Blend: 40% × inputs completeness (1.00) + 60% × plan confidence of the recommended option (0.55)." and "Bands: Strong ≥ 0.85 · Moderate ≥ 0.70 · Low ≥ 0.50 · Insufficient below 0.50." Cards are labeled "Plan confidence 0.58 (Low)" — the two quantities now carry distinct names, the formula, and bands on the same screen. The list/queue label the column "OVERALL CONFIDENCE"; the export prints the blend ("blends inputs completeness (1.00, weighted 40%) with the recommended option's plan confidence (0.60, weighted 60%)"). The no-viable-plan case explains itself: "Fixed low value — no viable plan to take confidence from."

### 05-cfo-08 — Deadline tail risk invisible on the recommended plan → **UNCHANGED** (moderate, high)
- **Fresh evidence (two analyses, one freshly created):** Deadline demo ("…in 16 weeks"): recommended Engineer-led — 70% scope shows duration 5.73 / 11.46 / **17.19w** with no marker, note, or aria text tying the range to the 16-week target; the only "16-week target" mentions on the page sit on the *rejected* AI-heavy card ("Expected duration is 16.3 weeks, which is 0.3 weeks beyond the current 16-week target"). My fresh analysis (deadline 16, budget $120k): recommended AI-heavy — 70% scope shows 5.89 / 11.78 / **17.98w** — pessimistic misses the deadline I set by ~2 weeks — with no flag on the card, and the export restates "expected duration 11.78w (5.89w–17.98w)" without noting the target. `ScenarioCandidateCard.tsx` contains no deadline/target reference. Rejection still tests expected duration only.
- **Improvement noted:** the dashboard's awaiting-review card now surfaces "Delivery target: 12-week target", and rejected-plan copy is excellent — the selective-honesty asymmetry is exactly as before.

### 05-cfo-09 — Capacity board self-contradictions → **RESOLVED**
- **Fresh evidence (`05-cfo-buyer--capacity-board.png`):** (a) tiles and prose now agree at the same precision (3.2 / 4.15 / +0.95). (b) Utilization all-zero is explained: "No plan committed yet — utilization reflects assigned work, so every row reads 0% until a plan is committed." (c) Reviewer capacity disambiguated: "Dedicated review hours — a different quantity from the utilization table's total working hours" and "Review hours demanded by AI packets in committed plans — 0 until a plan is committed. The ceiling card above shows hypothetical full-AI demand instead." (d) The intern figure is now "Intern-suitable work available: **704 hrs (total across backlog)**" — the unit error is gone. A visible derivation is added: "Staff engineer (review rotation): 1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk," and the stretch-vs-reject rule is stated on the board ("Reviewer-bound plans stay schedulable — their timelines stretch to fit review capacity…").

### 05-cfo-10 — Pricing warning permanent and dead-ended → **IMPROVED** (residual: moderate → minor/moderate)
- **Fresh evidence:** Pricing is now current in this environment — analysis pages show a quiet "Pricing — Pricing current — Model pricing was updated Jul 27, 2026" card; the dashboard shows nothing when healthy (correct). The permanently-failing warning I baselined is gone. The rebuilt notice component (`apps/client/src/components/pricing-status-notice.tsx`) distinguishes "checked, nothing newer" from "check failed", and the analysis page passes a materiality note for the stale state ("Estimated impact of stale pricing on this analysis's totals: …", `page.tsx:157`) — exactly what I asked for; I could not observe the stale path live because pricing is current, so that part is verified in source/tests only.
- **Residual:** the token prices actually used (models, $/1M in/out, fetched-at) are still not viewable anywhere in the UI (no matches for any price-table rendering in `apps/client/src`), and admin Usage's "FAILED CALLS 6" still has no drill-down.

### 05-cfo-11 — "-$412k vs. naive plan" unreconcilable; ceiling changes units → **RESOLVED**
- **Fresh evidence (`05-cfo-buyer--mkt-home.png`):** The tile now carries a definition: "'Naive plan' — the AI-heavy plan as budgeted. With rework and review overtime counted it realistically costs $4.3M, about $412k more than the recommended hybrid's $3.9M." The options list shows "AI-heavy $3.4M budgeted ($4.3M realistic)". The delta is now derivable from displayed figures within the stated rounding ($4.3M − $3.9M ≈ $412k, flagged "about"). The ceiling is now consistently a percentage: homepage "Review capacity supports 57% of proposed AI output — 320 review h/wk sustained vs 560 needed" (320/560 = 57.1% ✓) matching the sample walkthrough's 57%; the old ambiguous "1.4x ABSORPTION CEILING" tile is relabeled "1.4x VS. CURRENT MERGED OUTPUT" — a different, defined quantity. Sample internals also reconcile ("Contractor boost … for ~$610k more": $4.5M − $3.9M = $0.6M ✓).

### 05-cfo-12 — Export not boardroom-grade; Reports/audit keyed on raw IDs → **RESOLVED**
- **Fresh evidence (full journey on my fresh analysis):** The markdown export is now a human document: exporter identity ("Exported: Jul 29, 2026 by Morgan Manager (manager@acme.test)"), decision line with approver and reason code, version provenance ("original analysis (no recompute overrides)"), confidence with blend, a genuinely ranked options table with its criterion stated ("Recommended option first; remaining options ordered by expected cost…"), formatted currency ($6,576, $2,827–$11,758), the eight-bucket cost table (sums exactly), humanized sensitivity, provenance-suffixed assumptions, warnings, and review decision history. The UI export flow works: "Report exported. Download it below — it is also kept in Reports for later retrieval." Reports page now shows FORMAT | EXPORTED | ANALYSIS (goal + link) | RECOMMENDATION (human label) | EXPORTED BY (name) | working "Download .md/.json" (downloaded `decision-brief-2026-07-29.md`, content verified identical to the export). The audit log resolves actors ("Morgan Manager (manager@acme.test)") and targets ("Analysis: CFO verification: …") with payload hashes (`05-cfo-buyer--audit-log.png`).
- **Residuals (minor):** "Report exported" audit rows and the export target say only "Exported report" (no analysis name on the row); the JSON export's top-level `recommended_option` is the template id ("ai_heavy") while the precise plan id ("ai_heavy@0.7") lives in `json_summary.recommended_plan`; the one seeded audit row shows a raw tenant id.

### 05-cfo-13 — Small trust abrasions (5 items) → **RESOLVED**
- **Fresh evidence:** (a) The 32 duplicate AI-cost lines are collapsed to "AI cost for 32 work items: … (expand for per-item detail)" with an expander. (b) The pending-export attempt on my fresh analysis shows "Export blocked pending review — A reviewer or admin must approve this analysis before the report can be exported…" — no "Conflict / current state of the data" copy anywhere (`05-cfo-buyer--fresh2-export-pending.png`). (c) "DOMINATED BY 1" is now "BETTERED BY ENGINEER-LED — 70% SCOPE ON COST, TIME, OR RISK" — the dominating scenario is named. (d) The review queue shows "Recommended: AI-heavy / Balanced hybrid / Engineer-led" — human labels, plus recompute provenance chips ("RECOMPUTED — Reviewer capacity ×1.5"). (e) Reason code is now a select with seven categories ("Capacity confirmed … Other (describe below)") annotated "Category recorded with the decision for reporting and audit." — and my approval's code and rationale flowed into the export and audit trail.

### 05-cfo-14 — "Contractor mixes" promised, none in product → **RESOLVED**
- **Fresh evidence:** /product now reads "Engineer-heavy, AI-heavy, and hybrid mixes are ranked with optimistic / expected / pessimistic cost and duration." — "contractor" removed. See NEW-3 for the marketing sample's residual contractor scenario.

**Disposition summary: 9 resolved, 1 improved, 4 unchanged, 0 regressed.**

---

## New findings

### 05-cfo-v1-01 — Cross-scope "bettered by" / Pareto comparisons treat a 70%-scope plan as dominating a full-scope plan without acknowledging it delivers less
- **Severity:** minor | **Confidence:** medium | **App:** client
- **Affected task:** Comparing scenario routes; per-unit economics.
- **OBSERVED:** Full-scope cards carry "BETTERED BY <name> — 70% SCOPE ON COST, TIME, OR RISK" (e.g. AI-heavy@1 $19,122 "bettered by" AI-heavy — 70% scope $17,001), and "Pareto optimal" tags sit exclusively on @0.7 plans in the demo analysis. The Pareto definition given ("no other scenario betters on cost, time, and risk at once") excludes scope from the comparison set.
- **INTERPRETATION:** A plan that delivers ~30% less scope trivially "betters" its full-scope sibling on cost. The dominating scenario's name does disclose "— 70% SCOPE", which is why this is minor rather than moderate, but the framing invites reading a scope cut as a free win. (This is the presentation-layer cousin of unchanged 05-cfo-03.)

### 05-cfo-v1-02 — Queue and Reports "Recommendation" labels drop the scope qualifier
- **Severity:** minor | **Confidence:** high | **App:** client
- **Affected task:** Scanning the review queue / export history for what was actually recommended.
- **OBSERVED:** My fresh analysis's recommendation is "AI-heavy — 70% scope" (card, export title), but the review queue row says "Recommended: AI-heavy" and the Reports RECOMMENDATION column says "AI-heavy". The 30% scope cut — the recommendation's single largest caveat — is invisible at both summary surfaces.

### 05-cfo-v1-03 — Marketing sample ranks a "Contractor boost" scenario the product cannot generate
- **Severity:** minor | **Confidence:** medium | **App:** marketing
- **Affected task:** First-touch capability impressions.
- **OBSERVED:** The /sample-analysis run presents "Contractor boost — FEASIBLE — Buys back the scope cut with 2 contract reviewers for ~$610k more" as one of four ranked options, and a flip condition ("losing 1 reviewer: Contractor boost becomes the recommendation"). The product's scenario templates remain engineer_only / ai_heavy / balanced_hybrid / intern_friendly; contractors appear only in remediation prose. The sample is labeled "ILLUSTRATIVE SAMPLE — FIXED DATA" throughout, which mitigates; but /product just removed the "contractor mixes" claim, and the sample re-implies it.

*(Not filed as findings: the pasted-backlog AI-service failure is environmental and its error copy is exemplary — honest about fabricating nothing; the "BALANCED" tag still lands template-agnostically on whichever plan the engine picks (folded into 05-cfo-08's residual note in the baseline); admin Usage failed-calls opacity remains inside 05-cfo-10's residual.)*

---

## Journeys re-tested

1. Warmup of all 6 marketing and 13 client routes (clean console; no failed requests on warm loads).
2. Manager: dashboard → analyses list → newest demo analysis (assumptions, 6 candidate cards + breakdown tables, 2 rejected intern plans, sensitivity, recompute form, export panel).
3. Bucket-sum verification of all displayed breakdown tables on 3 analyses (17 tables × 3 columns — all exact) + full-precision API cross-check (all exact).
4. Deadline demo analysis: rejected-plan constraint copy, recommended plan's tail vs. the 16-week target.
5. Fresh analysis #1 (10-week deadline): all-plans-rejected "No viable plan" state, fixed-low confidence handling.
6. Fresh analysis #2 (16 weeks, $120k): creation (~1.2s), pending export gate, reviewer approval (reason-code select + rationale), markdown + JSON export (201), UI export, Reports listing, re-download, audit trail entries for every step.
7. Context hub (rate card / budget / deadline) as manager; capacity board coherence; `/api/v1/context` cross-check.
8. Role checks: finance (usage blocked, audit blocked), reviewer (queue, review panel, audit log), admin (usage).
9. Marketing: home (naive-plan tile, ceiling framing), /product (scenario families copy), /safety, /sample-analysis full staged run (57% ceiling, 4 options, flip conditions).

## Limitations / uncertainty

- Shared, actively mutated tenant: the database was reseeded since my baseline and other audit sessions created/approved/exported analyses during my run. Absolute figures differ from baseline (e.g. reviewer bucket $11,984 vs $14,381) — reseeded inputs, not engine changes; I verified engine source is unchanged where it matters to my findings.
- The pasted-backlog interpretation path could not be exercised end-to-end (AI service unavailable in this environment); fresh analyses used the deterministic sample-fill path.
- The stale-pricing path (materiality note, check-for-updates outcomes) could not be observed live because pricing is current; verified in component source and its tests instead.
- My fresh analyses, one approval, and three exports remain in the shared tenant's history/audit log.
- Marketing figures are explicitly illustrative; my checks there concern internal reconciliation only.

## Would I sign these numbers now?

The arithmetic, I would: every total decomposes on-screen into eight buckets that sum exactly, at all three range points, on seeded and freshly created analyses alike, and the exported brief now carries the same table plus who exported it and who approved it. What still stops an unqualified sign-off: (1) review cost that ignores scope with no stated rationale — now *visible* in the new tables and therefore more likely to be challenged (05-cfo-03); (2) the one printed input to the engine's own arithmetic, "avg $111/h", still failing the 30-second check against the now-visible rate card (05-cfo-04); (3) a recommended plan whose pessimistic duration misses the stated deadline with no flag, on both a demo and my own analysis (05-cfo-08); and (4) a finance role that can alter rate inputs but cannot monitor AI spend or read the audit trail (05-cfo-06).
