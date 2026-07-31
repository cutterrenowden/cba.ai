# CTO / Technical Skeptic Re-review — ARCHITECT (verification cycle 1)

**Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.**

Role key: `04-cto-skeptic`. Baseline: `docs/audit/2026-07-29-ux-audit/reviews/04-cto-skeptic.md`. This pass judges the running apps on their current merits; I did not read the implementers' notes or other reviewers' verification reports.

---

## Method

- Playwright (headless Chromium, 1440x900, light mode) against the running dev servers: marketing http://localhost:3001, client http://localhost:3000. Routes warmed before judging; console messages and failed requests captured on every run (scripts `04-cto-v2-*.js` in the audit scratchpad).
- Marketing: full route sweep (`/`, `/product`, `/sample-analysis`, `/safety`, `/legal`, `/request-demo`, plus a `/methodology` probe → 404 as expected), home-page claim extraction, and the "VIEW METHODOLOGY" click-through journey.
- Client: logged in as manager, reviewer, and admin. Re-ran every journey behind my baseline findings: capacity board, context hub, analyses list, approved demo analysis detail (all expanders opened), **two blank-override recomputes from the same parent (determinism byte-compare)**, fresh analysis creation via "Fill with a sample project" (post-generate state watched without reload), export attempt on the pending fresh analysis, paste-backlog LLM-failure path, reviewer approval with reason code + rationale, audit-log inspection (row HTML captured), fresh-analysis export (markdown content decoded and inspected), reports page, admin integrations/usage, deadline-bound demo analysis.
- Source cross-checks (read-only): `packages/core/src/plan/scenario.ts` (Pareto/selection weights), `packages/db/prisma/seed.ts` (pricing snapshot re-dating), `apps/client/src/lib/pricing-status-copy.ts`, `tools/docs-agents/data/pricing-snapshot.json`.
- Evidence: `docs/audit/2026-07-29-ux-audit/evidence/after/04-cto-skeptic--v2-*.png` (25 screenshots) plus text/JSON dumps in the scratchpad.

Facts are labeled OBSERVED; my readings are labeled INTERPRETATION.

---

## Disposition of prior findings

### 04-cto-skeptic-01 — Audit log attribution / rationale — **RESOLVED**
- **OBSERVED (fresh):** `/audit-log` Actor column now renders "Riley Reviewer (reviewer@acme.test)" / "Morgan Manager (manager@acme.test)" / "Ada Admin (admin@acme.test)"; the full user ID + email are in a hover `title` attribute (`title="cms5tu2fq000asfe069p981ra · reviewer@acme.test"` — row HTML captured). Targets are human-readable and linked ("Analysis: Deliver the client portal rebuild in 12 weeks" → the analysis page). Review-decision rows are `<details>` expanders; expanding the row for the decision I submitted this session showed: "Approved — reason code: capacity_confirmed", my verbatim rationale ("Reviewer capacity is the binding constraint and the hybrid plan respects the ceiling. CTO verification cycle 1."), and "Decided by Riley Reviewer on Jul 29, 2026, 6:10 AM". Timestamps carry full ISO instants on hover. The analysis page itself now shows "Approved by Riley Reviewer on Jul 29, 2026 — reason: capacity_confirmed" with the rationale text, in the header and in the Review section; the exported brief carries the same decision + rationale. My live decision appeared in the log within seconds. Evidence: `04-cto-skeptic--v2-audit-log.png`, `--v2-audit-log-expanded.png`, `--v2-review-submitted.png`.
- **INTERPRETATION:** This is exactly what a pilot security review would ask for: who, when, why, at three surfaces (log, analysis page, export). The marketing `/safety` claim "record rationale, inspect audit history" is now true.

### 04-cto-skeptic-02 — Three unreconciled confidence numbers — **RESOLVED**
- **OBSERVED (fresh):** Analyses list column is labeled "OVERALL CONFIDENCE" ("Overall confidence 0.76 (Moderate)"). Analysis detail shows the decomposition inline: "Overall confidence 0.73 (Moderate) — Blend: 40% × inputs completeness (1.00) + 60% × plan confidence of the recommended option (0.55)" plus band definitions ("Strong ≥ 0.85 · Moderate ≥ 0.70 · Low ≥ 0.50 · Insufficient below 0.50"). Scenario cards are labeled "Plan confidence 0.55 (Low)" — a distinct term. The fresh export's header reads "Overall confidence: 0.76 (Moderate) — blends inputs completeness (1.00, weighted 40%) with the recommended option's plan confidence (0.60, weighted 60%)" and the recommendation paragraph says "Plan confidence 0.60 (Low)" — same numbers, named relationship. Arithmetic re-checked on three analyses: 0.4×1.00+0.6×0.55=0.73, +0.6×0.60=0.76, +0.6×0.61≈0.77 — all match the displayed values. Evidence: `--v2-analyses-list.png`, `--v2-analysis-detail-full.png`, decoded export `04-cto-v2-out-export-fresh.md`.
- **INTERPRETATION:** The number story is now coherent across list, cards, detail, and export. This was my recommendation verbatim; nothing left to ask for here.

### 04-cto-skeptic-03 — Review capacity 3.2 h/wk had no visible derivation; 32.0 vs 3.2 collision — **RESOLVED**
- **OBSERVED (fresh):** Capacity board footer now reads: "How the available hours are derived: Staff engineer (review rotation): 1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk". Utilization column relabeled "TOTAL AVAILABLE HRS/WK"; the reviewer-capacity tile adds "Dedicated review hours — a different quantity from the utilization table's total working hours." Stat tiles and prose now agree ("3.2 review h/wk sustained vs 4.15 needed", "DEMAND OVER CAPACITY +0.95 hrs/wk" — the baseline 4.2/+1.0 vs 4.15/0.95 rounding mismatch is gone). The context hub now surfaces the full rate card with O–E–P hourly bands per profile ("Staff engineer (review rotation) — 1× reviewer (staff) · $120 / $140 / $165 per hour"; "Coding agents — 4× ai agent · priced per token, not hourly"), the budget ("Portal v2 initiative — $250,000") and the deadline ("Fall conference GA — Oct 1, 2026"). Evidence: `--v2-capacity-board.png`, `--v2-context-hub.png`.
- **INTERPRETATION:** The product's central number is now traceable from the page itself; the 10x-error ambush is defused. Residual nit filed as new finding 04-cto-v2-N3 (mentor 6.4 h/wk lacks the same inline derivation).

### 04-cto-skeptic-04 — "View methodology" led to marketing prose — **IMPROVED**
- **OBSERVED (fresh):** The home hero's VIEW METHODOLOGY now links to `/sample-analysis#methodology`. Clicking it lands on the sample page scrolled to a "Methodology, assumptions, and full scenario detail" section whose `<details>` is auto-opened by the hash (verified: `detailsOpen: true`, anchor at viewport top, scrollY 1082). The section contains the absorption-ceiling logic (320 vs 560 h/wk), the O–E–P range convention, per-scenario rejection codes with reasons (REVIEWER_CAPACITY_EXCEEDED, DEADLINE_EXCEEDED), and the fixed-data disclosure. In-app, methodology exposure also grew: per-scenario "Cost breakdown — what's in the $X?" tables (eight buckets that sum to the total), a Terms glossary defining retry factor (1 ÷ model reliability), k, and token units, and the confidence blend decomposition. Evidence: `--v2-methodology-landing.png`, `--v2-methodology-content.png`, `--v2-analysis-detail-full.png`.
- **INTERPRETATION:** The bait-and-switch is gone — the CTA now lands on genuinely methodological content, and the in-app derivations cover most of what a technical evaluator needs. I stop short of "resolved" because the strongest artifact, `docs/cost-model.md` (per-bucket formulas, accounting principles), is still unpublished and unlinked from either app; the anchor section is a scenario walk-through, not the formula reference. Residual severity: minor.

### 04-cto-skeptic-05 — 33-row assumption wall; CALCULATED mislabels — **RESOLVED**
- **OBSERVED (fresh):** The demo analysis's per-item AI-cost lines are collapsed to "AI cost for 32 work items: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9. (expand for per-item detail)" with the 32 rows behind an expander; the fresh 8-item analysis says "AI cost for 8 work items…". Tags are now differentiated: rework probability → HISTORICAL, the token-throughput constant → ASSUMPTION (no longer CALCULATED), coordination overhead ("k=0.05 across 4 people at avg $111/h" — derived from tenant people count and rates) → CALCULATED. The export goes further and prints "— configured assumption" / "— historical measurement" / "— calculated" per line. A Terms glossary explains retry factor, model reliability, k, and 30k/15k. Evidence: `--v2-analysis-detail-full.png`, `04-cto-v2-out-export-fresh.md`.
- **INTERPRETATION:** Both the deduplication and the provenance-taxonomy fix landed as recommended. The distinct load-bearing assumptions are now legible in one screen.

### 04-cto-skeptic-06 — Blank analysis page after "Generate scenarios" — **RESOLVED**
- **OBSERVED (fresh):** Clicking GENERATE SCENARIOS on the sample-filled form landed on `/planning/analyses/cms5x7l0p…` with the full "Scenario routes" content rendered at my first poll, 2 seconds after the click (timeline instrumented; no reload, no blank shell, no console errors). Both determinism recomputes likewise rendered their result pages directly. The form itself now sets expectations: "Runs in seconds. You'll land on the ranked scenario comparison next." Evidence: `--v2-post-generate-final.png`, timeline in `04-cto-v2-out-new-analysis.json`.
- **INTERPRETATION:** The failure mode I hit at baseline (empty shell for 40+ s) did not reproduce in a single fresh-creation run plus two recompute runs. Dev-server variance means I cannot prove it can never recur, but the observed behavior is now correct. Confidence: medium.

### 04-cto-skeptic-07 — Raw CUIDs in Reports; `ai_heavy@0.7`; "DOMINATED BY 1" — **RESOLVED**
- **OBSERVED (fresh):** `/planning/reports` RECOMMENDATION column now shows option names ("Engineer-led", "Balanced hybrid", "AI-heavy") and adds an EXPORTED BY column with real names. Scenario cards are titled "Engineer-led", "Balanced hybrid — 70% scope", etc.; machine slugs (`engineer_only@1`, template, AI model `anthropic/claude-sonnet-5`) are demoted to a "Technical details" expander. "DOMINATED BY 1" is replaced by "BETTERED BY ENGINEER-LED — 70% SCOPE ON COST, TIME, OR RISK", and the section intro defines the term ("'Pareto optimal' marks a scenario no other scenario betters on cost, time, and risk at once"). New CHEAPEST/FASTEST/LOWEST RISK/BALANCED badges. Source check: labels match `annotatePareto`/`selectBalanced` semantics (`packages/core/src/plan/scenario.ts:502-549`). Evidence: reports text dump in `04-cto-v2-out-gate2.json`, `--v2-analysis-detail-full.png`.
- **INTERPRETATION:** Decision surfaces are no longer debug-grade. See new finding N2 for the one semantic wrinkle the relabeling exposes (scope-blind dominance).

### 04-cto-skeptic-08 — "-$412k vs. naive plan" contradicted by adjacent table — **RESOLVED**
- **OBSERVED (fresh):** The home tile now carries its basis inline, directly under the stat: "'Naive plan' — the AI-heavy plan as budgeted. With rework and review overtime counted it realistically costs $4.3M, about $412k more than the recommended hybrid's $3.9M." The table row itself now reads "AI-heavy $3.4M budgeted ($4.3M realistic) · Feb (stretched) · Rejected: misses deadline, reviewer-bound." The same reconciliation appears in the sample's methodology section ("$412k under the AI-heavy plan's realistic cost once rework and review overtime are counted"). Evidence: `--v2-mkt-home.png`.
- **INTERPRETATION:** The basis now travels with the number; the 5-second-skeptic screenshot test passes.

### 04-cto-skeptic-09 — LLM involvement invisible; AI-failure dead-end — **IMPROVED**
- **OBSERVED (fresh):** The paste-backlog failure is no longer a dead-end: "The AI service could not process the backlog — The AI service could not turn the pasted backlog into work items, and nothing was fabricated in its place. Try Structured items or 'Fill with a sample project' — both compute without the AI service." The alternative tabs (STRUCTURED ITEMS / FROM JIRA / sample fill) are on the same screen; the copy explicitly discloses which paths avoid the LLM. Admin usage shows the failures honestly (0 successful / 6 failed calls). Still absent: the analysis detail and export carry no statement of the backlog's work-item source (structured input vs LLM-normalized) — I checked the fresh analysis page and export text for source/structured/LLM mentions and found none beyond the recompute note ("The existing backlog interpretation will be reused…"). Evidence: `--v2-paste-backlog-result.png`, `--v2-admin-usage.png`, `04-cto-v2-out-fresh-analysis.txt`.
- **INTERPRETATION:** The trust-critical half (no fabrication, no dead-end, honest disclosure of non-AI paths) is fixed and well-worded. The provenance half — verifying the `/product` claim "Language models structure the work; deterministic services calculate the answer" from the analysis itself — remains open. Residual severity: minor-to-moderate; I rate the remaining gap **moderate/medium** on the original scale but note it is now a completeness gap, not a dead-end.

### 04-cto-skeptic-10 — "Conflict" transport text above the real explanation — **RESOLVED**
- **OBSERVED (fresh):** Export on the pending fresh analysis produced: "Export blocked pending review — A reviewer or admin must approve this analysis before the report can be exported. Your role cannot record that decision — the review queue shows what is awaiting them. OPEN REVIEW QUEUE." No "Conflict"/HTTP boilerplate anywhere on the page. The gate itself is still enforced: no report row for the pending analysis appeared in Export history, and export succeeded only after the reviewer approval. Evidence: `--v2-export-pending-blocked.png`, reports table in `04-cto-v2-out-gate2.json`.
- **INTERPRETATION:** The message is now role-aware (tells a manager they cannot self-approve) and actionable. Correct governance behavior no longer looks like a bug.

### 04-cto-skeptic-11 — "Review required" on approved analyses — **RESOLVED**
- **OBSERVED (fresh):** The analyses list STATUS column now reads "Awaiting review" / "Approved" (no lifecycle/review conflation). The detail header of an approved analysis reads "Created Jul 29, 2026, 4:34 AM · Approved by Riley Reviewer on Jul 29, 2026, 5:23 AM"; pending ones read "· Awaiting review". Evidence: `--v2-analyses-list.png`, `--v2-analysis-detail-full.png`.

### 04-cto-skeptic-12 — "1.4x absorption ceiling" without a referent — **RESOLVED**
- **OBSERVED (fresh):** The tile now reads "1.4x VS. CURRENT MERGED OUTPUT", with the definition line adjacent ("The absorption ceiling is the share of proposed AI output your review capacity can sustain") and the 57% / 320-vs-560 figures above it. Evidence: `--v2-mkt-home.png`.

**Disposition summary: 10 resolved, 2 improved, 0 unchanged, 0 regressed.**

---

## Re-verified invariants (skeptic's scorecard, cycle 1)

1. **Determinism — verified exactly, again.** Two blank-override recomputes from the same parent (`cms5tx2vf0071…`) produced new versions `cms5x6dta…` and `cms5x6mhr…` whose entire "Scenario routes" sections are **byte-identical** (9,104 chars each, string-equal). Evidence: `--v2-recompute-run1.png`, `--v2-recompute-run2.png`, `04-cto-v2-out-det-run{1,2}.txt`.
2. **Export gate enforced** on a freshly created analysis (blocked pending, allowed after approval; verified via Export history contents).
3. **Export brief is now forwardable.** The fresh analysis's markdown brief contains: exporter identity + email; analysis id and creation date; decision (who/when/reason code/rationale); **version lineage** ("Version: original analysis (no recompute overrides)"); the overall-confidence blend; ranked options by name with O–E–P ranges, risk, and plan confidence; the eight-bucket cost breakdown summing to the total; sensitivity flip points; deduplicated assumptions with honest provenance tags; warnings; review decision history. Analyses list also badges recompute lineage ("RECOMPUTED — No overrides" / "Reviewer capacity ×1.5").
4. **Jira posture unchanged and honest:** one integration, base URL + email + scoped API token, "Not connected" shown truthfully, credentials "validated against Jira, encrypted at rest, and never redisplayed"; marketing still labels GitHub/AI-tool usage as Roadmap. No Slack claims, no fake logos/testimonials/metrics, no intern-vs-AI or agency positioning anywhere I looked.
5. **New claims audited against the engine:** the export's "balanced pick across expected cost, duration, and risk on the Pareto front (weights follow the organization's risk tolerance)" matches `selectBalanced` (`scenario.ts:520-549`, risk-tolerance-dependent weights over the Pareto front). The capacity derivation line matches the fixture (1 × 4 h × 0.8). "Recompute what-ifs in seconds — no AI in the loop" matches observed behavior and the recompute copy ("existing backlog interpretation will be reused"). The deadline-bound demo shows the stretched-vs-rejected distinction with the exact overrun quantified ("Expected duration is 16.3 weeks, which is 0.3 weeks beyond the current 16-week target").
6. **Consoles clean** on all client journeys this cycle (no errors, no failed requests) except one dev-only artifact noted in limitations.

---

## New findings

### 04-cto-v2-N1 — "Pricing current — Model pricing was updated Jul 27, 2026" is a seed-re-dated timestamp, not a pricing run
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected user task:** Judging whether cost estimates rest on fresh model pricing.
- **OBSERVED:** Analysis pages now show "Pricing current — Model pricing was updated Jul 27, 2026" (baseline showed "Pricing update overdue… stale (fetched 2026-07-10)"). The pricing values are unchanged fixed demo data; the seed rewrites only the snapshot's `fetchedAt` to the most recent scheduled Monday 06:00 UTC at seed time (`packages/db/prisma/seed.ts:21-60`, openly commented as local-dev-only demo freshening; `tools/docs-agents/data/pricing-snapshot.json:2` now reads `"fetchedAt": "2026-07-27T06:00:00.000Z"`). No pricing fetch occurred. On the honest side, the new status copy is more truthful than baseline's fake "refresh" (`apps/client/src/lib/pricing-status-copy.ts` explicitly avoids claiming a forced refresh and reports "Checked — no newer pricing has completed…").
- **INTERPRETATION:** Within a seeded demo whose costs are illustrative, suppressing a perpetual false alarm is defensible, and the mechanism is dev-guarded and documented in code. But the UI now asserts a data event ("was updated Jul 27") that did not happen, and an evaluator who asks "where does this date come from?" finds the answer only in the seed script. A one-word hedge ("demo pricing snapshot dated Jul 27") or a demo-data badge on the pricing card would keep the factual-honesty invariant airtight.

### 04-cto-v2-N2 — "Bettered by X — 70% scope" compares plans that deliver different scope
- **Severity:** subjective · **Confidence:** medium · **App:** client
- **Affected user task:** Reading scenario comparisons correctly.
- **OBSERVED:** Every full-scope scenario card is badged "BETTERED BY <same scenario> — 70% SCOPE ON COST, TIME, OR RISK". The dominance test (`annotatePareto`, `scenario.ts:502-518`) compares expected cost, expected duration, and risk — scope is not a dimension, so a plan delivering 70% of the work "betters" the plan delivering 100%. Mitigations already present: the dominating scenario is named with its scope in the badge, cards show "Scope: 70%", and the Pareto definition is printed.
- **INTERPRETATION:** This is inherited engine semantics that the (much better) new labels now make visible. A skeptical reader may object that a cheaper-because-smaller plan doesn't "better" a bigger one. Cheap fix: "Bettered on cost, time, or risk by <X> (at 70% scope)" or exclude cross-scope pairs from dominance. Not a correctness bug; the numbers are right.

### 04-cto-v2-N3 — Mentor capacity 6.4 h/wk lacks the inline derivation the reviewer line received
- **Severity:** minor · **Confidence:** high · **App:** client
- **OBSERVED:** The capacity board's "How the available hours are derived" section lists only the reviewer line (1 × 4 × 80% = 3.2). "MENTOR HOURS/WK AVAILABLE 6.4" (which drives the intern recommendation and two rejection reasons: "needs 8 mentor h/wk but only 6.4 are available") has no visible derivation on the board or in the context hub.
- **INTERPRETATION:** Same class of gap as baseline finding 03, now the only remaining un-derived capacity number on the page. One more line in the derivation list closes it.

---

## Journeys re-tested

1. Marketing sweep (all six routes + 404 probe) with claim extraction on home; VIEW METHODOLOGY click-through to the auto-expanded anchor section.
2. Manager: dashboard → context hub → capacity board → analyses list → approved demo analysis (all expanders opened).
3. Determinism: blank-override recompute × 2 from the same parent → byte-compare of scenario routes (identical).
4. Fresh analysis via "Fill with a sample project": generate → landed on complete results at t≈2s without reload.
5. Export gate: export attempt on the pending fresh analysis (blocked with role-aware copy; no report created) → reviewer approval (reason code + rationale) → export succeeded; markdown brief decoded and audited line-by-line.
6. Paste-backlog → AI-service failure path (no fabrication; inline alternatives).
7. Admin: audit log (row HTML + expanded decision row), integrations, usage; deadline-bound demo analysis (stretched vs rejected).
8. Reports/export history: names, exported-by, download links (data: URIs verified to contain the full briefs).

## Limitations / uncertainty

- **Dev servers:** both apps run `next dev`. One dev-only artifact recurred (a `__webpack_modules__[moduleId] is not a function` pageerror with automatic client-render recovery, during the new-analysis run) and one first-hit route compile exceeded 30s (`/login`, ~39s cold; `/planning/analyses` timed out on its first hit only). I attribute these to the dev environment, as at baseline, and did not judge speed beyond warmed routes. A "[Fast Refresh] rebuilding" console line during one run indicates the dev server recompiled mid-session (shared environment); it did not affect captured results.
- **Shared mutable environment:** other sessions were exporting/recomputing during my runs (e.g., a 6:08 AM export I did not perform appears in Export history). My determinism comparison was within-session on one lineage and is unaffected.
- **Finding 06 (blank page)** was verified by absence across three creation/recompute renders this cycle; a race under slower conditions cannot be fully excluded.
- **JSON export format** was not separately decoded this cycle (markdown verified end-to-end; the format selector renders both options).
- **Jira connect flow** still cannot be exercised against a real Jira here; posture judged from UI text and unchanged claims.
- The pricing-snapshot observation (N1) relies on source reading plus the displayed date; I did not run the seed myself and made no state changes to the repo.
