# Cycle 1 — Implementation notes: client decision/trust surfaces (Agent A)

Agent A scope: BL-01, BL-04, BL-05, BL-06, BL-07, BL-10, BL-11, BL-16, BL-24, BL-25, BL-26, and the client halves of BL-08/BL-09. Presentation/labeling/IA only — no change to any computation in `packages/core` (verified: only `packages/contracts`, `packages/api` read/format layers, and `apps/client` touched; the planning.test.ts byte-identical-recompute determinism test still passes).

Commits: `492789a` (contracts 1.4.0), `5702795` (api decision brief + read-side attribution), `06c68ea` (api bucket allocation), `2f01933`, `3d6e78f`, `4f4579a`, `682277b`, `7ce1050` (client), plus this notes commit.

## Contract changes (packages/contracts, 1.3.0 → 1.4.0, additive/minor)

- `AnalysisResponse` + `parentId`, `overrides`, `latestReviewDecision` (all optional/nullable — pre-1.4.0 payloads stay valid).
- `PendingReview` + `parentAnalysisId`, `overrides`.
- `ReportExportResponse` + `goal`, `recommendedOption`, `exportedBy`.
- New `ReviewDecisionSummarySchema` (reviews.ts) and `scenario-names.ts` (canonical family display names: engineer_only→"Engineer-led", ai_heavy→"AI-heavy", balanced_hybrid→"Balanced hybrid", intern_friendly→"Intern pod", contractor_boost→"Contractor boost"; `scenarioDisplayName("x@0.7")` → "X — 70% scope").
- `RecomputeOverridesSchema` moved from api.ts to common.ts (avoids an api↔reviews import cycle; the barrel export is unchanged, no consumer edits needed). Not re-exported from api.ts — two `export *` sources for one name would make the barrel binding ambiguous.
- SCHEMA_VERSION bumped per the package's own semver doc ("minor: additive change"); all 46 fixtures re-versioned; `analysis-approved`, `reviews-pending`, `reports-list`, `report-export-markdown` enriched with the new fields.

## Per-item summary

### BL-01 — Manager review-gate dead-end (P0) — DONE
- `components/planning/ui/banner.tsx`: `ErrorBanner` accepts `title`/`description` overrides that replace the generic per-code copy AND the raw server message.
- `analyses/[id]/ExportPanel.tsx`: review-required CONFLICT renders "Export blocked pending review" + "A reviewer or admin must approve this analysis before the report can be exported." CTA is permission-aware: reviewers → `#review-panel` (their panel exists on-page); others → `/planning/reviews` ("Open review queue" — real navigation, verified URL change).
- `dashboard/page.tsx`: step 5 for non-reviewers is "Reviewer decision — a reviewer or admin approves the plan"; featured-card eyebrow "Awaiting reviewer decision" (never "Needs your review" for roles that can't review); CTA "Open analysis"; welcome copy names the reviewer/admin hand-off.
- `analyses/[id]/page.tsx`: non-reviewers get a Review panel showing the status chip, the latest decision (if any), and "Only a reviewer or admin can approve, reject, or override" + queue link. `reviews/page.tsx`: banner for non-reviewers naming who records decisions.
- Reviewer regression check: full approve flow ran unchanged (see verification).

### BL-04 — Recompute lineage + overrides — DONE
- API read side (`packages/api/planning.ts`): `parentId`/`overrides` now in every analysis response (persist return + `rowToResponse`); queue rows carry `parentAnalysisId`/`overrides` (`review-api.ts`). `describeOverrides()` (in `report-brief.ts`) is the one humanizer ("Reviewer capacity ×1.5", "Scope 70%", "Budget $250,000", …) reused by export, detail page, list, and queue.
- Detail page: lineage banner "Recomputed version — derived from "<parent goal>" (link) with overrides: … / with no overrides (identical-input replay)."
- Analyses list + decision queue: "Recomputed" chip + override summary; queue gains a Created column. Determinism untouched (planning.test.ts extended to assert lineage fields on the response; byte-identical recompute assertion unchanged and passing).

### BL-05 — Human-readable export brief — DONE
- New `packages/api/src/report-brief.ts` (pure renderer, 19 unit tests): goal as title; metadata block with export date + exporter, decision (approver, date, reason code, rationale, adopted option), version lineage + overrides, overall confidence with the 40/60 decomposition sentence; Recommendation paragraph; "Ranked options" table recommended-first with the criterion stated (balanced pick across cost/duration/risk on the Pareto front, risk-tolerance weighted; remaining rows by expected cost); per-bucket cost table (BL-16); sensitivity flip sentences + table ("No flip within tested range" instead of bare N/A); grouped assumptions as prose with provenance; warnings; full decision history. Zero fenced JSON; all currency `Intl` en-US whole dollars.
- `reports.ts` wires it for markdown when a planning analysis exists (legacy task-run recommendations keep the old minimal markdown — no analysis data exists to render from); JSON format unchanged apart from additive goal/lineage/reviewer-attribution fields.
- The stored `recommendation.explanation` is deliberately NOT included in the markdown brief: it contains unformatted `$36215.14`-style amounts baked in at analysis time, which would violate the formatted-currency acceptance. The brief restates the same facts from structured data. (JSON export still carries `explanation` verbatim.)
- `ExportPanel.tsx`: success now offers a `.md`/`.json` download (data URI) instead of dumping raw markdown into a `<pre>`.

### BL-06 — Reports history serves the artifact — DONE
- `reports-api.ts` `listReports`: joins the `report.exported` audit rows to resolve the exporter (name/email) — no DB schema change needed; adds analysis goal + recommended option.
- `reports-table.tsx`: columns Format / Exported / Analysis (goal + source link) / Recommendation (family display name) / Exported by / Report (Download `.md`/`.json` of the exact stored content). Bare-CUID column removed; verified downloaded row content byte-equals the export-time content.

### BL-07 — One user-facing status — DONE
- New `apps/client/src/lib/analysis-lifecycle.ts` (+7 unit tests): derives Awaiting review / Awaiting review — info requested / Approved / Rejected / Overridden / Complete / No viable plan from `status` × `reviewStatus`; `analysisLifecycleDetail` attributes decided states ("Approved by Riley Reviewer on Jul 29, 2026") using `latestReviewDecision`.
- Applied via new `AnalysisLifecycleChip` to the analyses list (the separate Status/Review columns are now ONE Status column), the detail header, and the dashboard featured card + history. "Review required" no longer appears anywhere beside "Approved" (the dead `formatAnalysisStatus` helper was removed).

### BL-08 (client half) — Canonical absorption ceiling — DONE
- Canonical definition sentence, word-for-word identical to the marketing agent's `ABSORPTION_CEILING_DEFINITION` (apps/marketing/src/lib/sample-analysis.ts): **"The absorption ceiling is the share of proposed AI output your review capacity can sustain."** Rendered on the capacity board's ceiling card; the client-side constant carries a must-match comment pointing at the marketing module. **Verifier: confirm the sentence still matches on home + /sample-analysis + /planning/capacity (it did at implementation time).**
- Ceiling card adds the hours ledger line ("3.2 review h/wk sustained vs 4.2 needed."); headline stays "Supports NN% of proposed AI output".
- Analysis detail: "Absorption ceiling: review capacity supports 77% of proposed AI output — 3.2 review h/wk sustained vs 4.2 needed." in the Planning-constraints cell (the term "absorption ceiling" now appears on the detail page, attached to the reviewer-capacity constraint). Values come from the live capacity report (labeled implicitly as the org's current ceiling — the per-analysis snapshot ceiling is not persisted; persisting it would be an engine/storage change, out of scope).

### BL-09 (client half) — Humanized identifiers / shared display names — DONE
- `@cba/contracts` `scenario-names.ts` is the single vocabulary (value-imported only in server components; "use client" components receive names as props per the app's bundle constraint).
- Scenario cards + rejected-plan cards lead with the family display name ("Balanced hybrid — 70% scope"); the engine's long label becomes the subtitle; slugs (`ai_heavy@0.7`) live only inside the Technical details disclosure (cards' disclosure also carries templateId and AI model id).
- Dominated badge: "Bettered by <display names> on cost, time, or risk" ("or" is the honest quantifier — domination = no worse on all three, strictly better on ≥1; the backlog's "and" wording would overclaim).
- Queue: "Recommended: Balanced hybrid" (family name); zero snake_case cells verified. Demo recommended family "AI-heavy"/"Balanced hybrid" match marketing terms verbatim.

### BL-10 — Audit log attribution + decision rationale — DONE
- `audit-log/page.tsx` rebuilt on the design system (also clears BL-46 incidentally: real `h1`, token surfaces, `th scope="col"`): actors resolve to "Name (email)" with full id + email on hover ("System" for actor-less rows, "Former member" for unresolvable ids); timestamps use the app's standard local format with ISO on hover; targets resolve to typed links ("Analysis: <goal>" → detail page; "Exported report" → /planning/reports); `review.decision`/`review.override` rows expand (native `<details>`) to decision, reason code, rationale, adopted option, decider, and date. Queries tenant-scoped.
- Latest decision also surfaced on the analysis page itself (ReviewPanel for reviewers; the read-only Review panel for other roles) — coordinates with BL-25.

### BL-11 — Confidence disambiguation (labeling only) — DONE
- `ConfidenceBadge` takes a `label`: analyses list, decision queue → "Overall confidence"; scenario cards → "Plan confidence".
- Detail overview gains an Overall-confidence cell: badge + "Blend: 40% × inputs completeness (1.00) + 60% × plan confidence of the recommended option (0.60)." + band legend ("Strong ≥ 0.85 · Moderate ≥ 0.70 · Low ≥ 0.50 · Insufficient below 0.50").
- Export labels both measures and states the relationship in one sentence. Numeric values unchanged (no engine change; formula untouched per BLR-03).

### BL-16 — Per-bucket cost breakdown — DONE
- Scenario cards: expandable "Cost breakdown — what's in the $X?" table, eight buckets × O/E/P + total, human labels ("Reviewer time", "AI usage (tokens)", "Security review" — never `securityReview`).
- Export: same table for the recommended option.
- Whole-dollar reconciliation: `allocateWholeDollars` (largest-remainder) makes displayed buckets sum EXACTLY to the displayed total in every column (raw values sum to the cent, but independent rounding drifted the visible sum by ~$1 — would have failed the verifier's to-the-dollar check). Each displayed bucket stays within $1 of its raw value. Presentation only.

### BL-24 — Reason-code select; override picker — DONE
- Reason code: `<select>` with six defined codes (capacity_confirmed, costs_outdated, assumptions_disputed, deadline_risk, policy_exception, scope_changed) + "Other (describe below)" revealing a required free-text field; the server action records the free text verbatim when Other is chosen. Codes chosen to include the two examples the old placeholder suggested.
- Override: `<select>` over this analysis's candidate scenarios by display name (value = plan id) — no hand-typed ids. Recorded decision verified via the audit log's expandable row and the export's decision block.

### BL-25 — Latest decision; explicit supersede — DONE
- ReviewPanel shows "Latest decision — Approved by Riley Reviewer on Jul 29, 2026 — reason: capacity confirmed" + rationale above any form. Once decided, the default state is a "Record a superseding decision" button (no enabled blank Approve form); opening it shows a gold "superseding — the previous decision stays in the audit history" note + Cancel. Submit uses the existing pending-disabled Button (blocks double submission).

### BL-26 — Ceiling where decisions happen; active-nav fix — DONE
- Analysis detail ceiling line + export (see BL-08); dashboard "Absorption ceiling" card (headline % + hours ledger + "Open capacity board" link).
- `app-shell.tsx`: `/planning/capacity` removed from the Settings nav match — capacity now renders with NO active primary-nav item (deliberate: it has no primary-nav home; documented in the code comment). Verifier: acceptance is "highlighted item is not Settings", which holds.
- BL-50 done incidentally (one line + tests): all remediation/capacity links now read "Open capacity board".

## Skipped / deferred within scope

- **Per-analysis ceiling snapshot in the export**: the exported brief carries the ceiling story via the analysis's stored warnings (the engine's own "Review capacity supports NN%… needs X h/wk, sustains Y" note appears in the Warnings section whenever the ceiling binds). Embedding the live capacity report into the export would mix current org state into a historical artifact — blocked-on-product-decision; noted for cycle 2.
- **BL-09 "Pareto optimal" gloss**: left to BL-43 (copy-mechanics pass) as the backlog assigns it.
- **BL-23 strings** ("Review in Scenario Simulator", "classic task recommendations…") deliberately untouched — another agent's item; my queue changes avoid those lines.
- Assumptions duplication/provenance visible in verification screenshots is BL-18 (not this scope).

## Tests

- `@cba/contracts`: 23 passed (incl. new scenario-names tests).
- `@cba/api`: 114 passed (incl. 19 new report-brief tests; planning.test.ts extended with lineage assertions; reports-api.test.ts strengthened for the brief + BL-06 metadata; determinism test unchanged and green).
- `@cba/client`: 215 passed (incl. new analysis-lifecycle tests; ReviewPanel tests rewritten for BL-24/25; ScenarioCandidateCard/plan-constraints tests updated for the intentional "Open capacity board" rename).
- `tsc --noEmit` clean for apps/client, packages/api, packages/contracts.
- No pre-existing failures encountered.

## Browser verification (Playwright, scripts `impla-*` in scratchpad; screenshots in `../evidence/after/impla--*.png`, not committed)

- Manager: dashboard has no "Choose a route"/"Needs your review", names reviewer/admin, shows the ceiling card; export attempt shows the new blocked banner (no "Conflict", approver roles named) and "Open review queue" navigates to /planning/reviews; /planning/capacity highlights no Settings nav item and carries the canonical sentence + hours ledger.
- Manager recompute ×1.5 → lineage banner with parent link + "Reviewer capacity ×1.5"; list + queue show the Recomputed marker and override summary; queue has zero snake_case cells and "Recommended: <display name>".
- Reviewer: reason-code select (7 options), approve → header "Approved by Riley Reviewer on …", no "Review required" anywhere on the page, latest-decision block + supersede gate verified (form hidden until "Record a superseding decision"); export produced the downloadable brief (goal title, approver + reason code, no JSON fences, formatted currency, recommended-first ranking, reconciling cost table, lineage line, both confidence labels).
- Reports history: goal, "AI-heavy"/display-name recommendation, exporter name, per-row download whose content byte-matches the export.
- Admin audit log: three distinct named actors, no truncated-id collisions, no raw ISO timestamps, expandable review-decision rows revealing decision/reason-code/rationale, target links reaching the analysis.
- Console: zero errors/pageerrors on every touched route across all runs.

## Risks / follow-ups for the verification pass

1. **BL-08 sentence identity** is duplicated by necessity (marketing must stay engine-independent): grep both apps for "The absorption ceiling is the share of proposed AI output your review capacity can sustain." — 2 sources (marketing lib + client capacity-sections) must stay byte-identical.
2. **Analyses list dashboard demo data**: the verification runs created one recomputed + approved analysis in the dev tenant (goal "Deliver the client portal rebuild in 12 weeks"). The seed agent may reseed; nothing depends on this row.
3. **Exporter attribution** relies on the `report.exported` audit row (targetId = report id). Reports exported before this cycle resolve normally (the audit rows exist); a hypothetical import path that skips `exportReport` would show "Not recorded" — honest fallback.
4. **PendingReview/AnalysisResponse optional fields**: the client renders "original" styling when `parentId` is absent — old cached responses degrade gracefully.
5. Cost-breakdown `<details>`/tables use hand-rolled `<table>` (DataTable's stacked-mobile variant doesn't fit a 4-column numeric matrix); horizontal scroll container provided — worth an eye at 375px.
6. The capacity page now has no active primary-nav item — if the product owner prefers an explicit home for it, promoting Capacity into primary nav remains the deferred IA decision (DIS in rejected-and-disagreements).
