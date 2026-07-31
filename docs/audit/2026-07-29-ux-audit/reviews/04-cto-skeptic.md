# CTO / Technical Skeptic Review — ARCHITECT

**Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.**

Role key: `04-cto-skeptic`. Persona: a skeptical CTO evaluating whether ARCHITECT is technically real — methodology, assumptions, integrations honesty, security posture, data provenance, determinism, explainability, feasibility.

---

## Method

- Playwright (headless Chromium, 1440x900, light mode) against the running dev servers: marketing http://localhost:3001, client http://localhost:3000. All routes warmed once before judging; console errors and failed network requests captured on every run.
- Marketing: visited `/`, `/product`, `/sample-analysis`, `/safety`, `/legal`, `/request-demo`; ran the interactive sample end-to-end and expanded "Methodology, assumptions, and full scenario detail"; cross-checked every arithmetic claim in the sample.
- Client: logged in as `manager@acme.test`, `admin@acme.test`, and `reviewer@acme.test`. Exercised: dashboard, context hub, capacity board, analyses list/detail, **recompute-with-no-overrides twice (determinism test)**, new analysis via "Fill with a sample project", new analysis via pasted backlog text, export on pending vs approved analyses (review-gate test), reviewer decision submission, audit log verification of my own actions, integrations, usage, team, account, forgot-password, and logged-out access to protected routes.
- Cross-checked UI claims against source: `packages/core/src/plan/*` (capacity, cost, scenario, sensitivity), `packages/api/src/planning.ts`, `packages/contracts/fixtures/context-complete.json`, `docs/cost-model.md`.
- Evidence: `docs/audit/2026-07-29-ux-audit/evidence/before/04-cto-skeptic--*.png` (38 screenshots).

## What I verified as REAL (the skeptic's scorecard)

These claims survived hostile inspection:

1. **Determinism — verified exactly.** I recomputed the demo analysis twice with all override fields blank. Each recompute produced a new analysis version (`cms5nx3y1…`, `cms5nx7ih…`) whose entire "Scenario routes" section was **byte-identical** to the original (all O/E/P costs, durations to 0.01w, risk, confidence). `packages/core/src` contains no `Math.random` or `Date.now` in the planning path. Evidence: `04-cto-skeptic--recompute-run1.png`, `--recompute-run2.png`.
2. **Sample math is internally consistent.** 320 sustained review h/wk ÷ 560 needed = 57.1% → "supports 57%" ✓. The 1.4x ceiling and 57% figures are mutually consistent (1.4 ÷ 0.57 ≈ 2.46x proposed output). Fixed data is labeled "ILLUSTRATIVE SAMPLE — FIXED DATA" at top AND bottom, plus "Fixed illustrative numbers, shaped like the product's real output." Evidence: `--sample-methodology.png`.
3. **Review gate on export is enforced.** Export on a pending-review analysis was blocked: "Human review is required and unresolved. Final report export is blocked." Export succeeded only on the approved analysis. Evidence: `--export-attempt-pending.png`, `--export-inline-report.png`.
4. **Audit log is real and captured my own actions.** My two recomputes and my reviewer decision each appeared as `plan.recomputed` / `review.decision` events with payload hashes within seconds. Events observed: `company.seeded`, `planning_analysis.created`, `plan.recomputed`, `report.exported`, `review.decision`, `outcome.logged`, `user.password_reset_requested`. Evidence: `--admin-audit-log.png`, `--audit-after-review.png`.
5. **Jira posture is honest.** Admin integrations page offers exactly one integration (Jira), via base URL + account email + **API token** ("Prefer a dedicated Jira service account with a scoped, expiring token"), read-only backlog pull, "Not connected" state shown truthfully. No OAuth claims, no GitHub/Slack/other integrations implied anywhere in the app. Marketing matches: Jira "Available today," GitHub/AI-tool usage explicitly "On the roadmap." Evidence: `--admin-integrations.png`, `--mkt-home.png`.
6. **No fake social proof.** No customer logos, testimonials, invented usage metrics, accuracy claims, intern-vs-AI or agency positioning found on any marketing page or in the app. The one illustrative scenario is labeled as such.
7. **Data staleness is surfaced, not hidden.** "Pricing update overdue… Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z)" shown on dashboard, analysis detail, and inside the exported report warnings. Refresh failure reported honestly ("Pricing could not be refreshed. Try again."). Evidence: `--pricing-check-updates.png`.
8. **Calibration honesty.** "Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes)" — and after an outcome was logged the counter visibly moved to "1 of 3". Assumptions carry provenance tags (HISTORICAL / CALCULATED / configured_assumption) into the exported report.
9. **No silent fabrication when the LLM fails.** Pasting a raw backlog with no working LLM produced "The AI service returned an output that could not be used" and refused to proceed — it did not invent work items. Structured/sample paths are fully deterministic and never call the LLM (`packages/api/src/planning.ts:120-152`).
10. **Baseline web security hygiene.** All protected routes redirect to `/login` when logged out; session cookie is `httpOnly`, `SameSite=Lax` (secure=false is expected on localhost); password change requires current password and 12+ chars; roles genuinely gate integrations/usage/audit-log/team pages; reviewer role sees the review form but no recompute form.

This is an unusually honest product skeleton. The findings below are where the trust story leaks.

---

## Findings

### 04-cto-skeptic-01 — Audit log cannot attribute actions to a person, and recorded rationale is never viewable
- **Severity:** major · **Confidence:** high · **App:** client
- **Affected user task:** Governance/audit: "who approved this plan, when, and why" — the product's stated reason to exist for reviewers.
- **OBSERVED:** The audit log table (`/audit-log`) renders Actor and Target as 8-character truncated IDs with no name, link, or tooltip (row HTML: `<td>cms5ilib</td>`, no `title` attr). Actions performed by two different users — Morgan Manager's exports/recomputes and my review decision submitted as Riley Reviewer — all display the identical actor `cms5ilib` (seeded users share a CUID prefix, and truncation collides them). The review form promises "Free-text explanation recorded in the audit log," but the log shows only event name + hash; the rationale and reason code are not viewable anywhere in the UI, nor does the approved analysis page show who decided, when, or why (it shows only "Current status: Approved"). Evidence: `04-cto-skeptic--audit-after-review.png`, `--admin-audit-log.png`, `--review-submitted.png`.
- **INTERPRETATION:** The append-only, hash-stamped log is real engineering, but as evidence it fails its one job: attribution. Marketing `/safety` says teams can "record rationale, inspect audit history" — you can record it, you cannot inspect it. A pilot security review would flag this in minutes.
- **Recommendation:** Show actor name/email (resolve the ID), full IDs on hover/expand, and make `review.decision` rows expandable to show decision, reason code, and rationale. Surface decision metadata (who/when/why) on the analysis page itself.

### 04-cto-skeptic-02 — The same analysis carries three different confidence numbers with no reconciliation
- **Severity:** major · **Confidence:** high · **App:** client
- **Affected user task:** Judging whether to trust a recommendation; defending the plan to finance.
- **OBSERVED:** Analyses list shows "Confidence 0.75 (Moderate)" for the demo analysis while every scenario card inside it shows Confidence 0.58–0.59 (Low). The exported report for the approved analysis states "Confidence: 0.727" in its header and "confidence 0.545" in its Explanation paragraph, four lines apart, with no explanation of the difference. Source: analysis confidence = 0.4 × context completeness + 0.6 × recommended-scenario confidence (`packages/api/src/planning.ts:585-587`); scenario confidence is spread-based (`packages/core/src/plan/scenario.ts:490-496`). Neither formula nor relationship appears anywhere in the UI or report. Evidence: `04-cto-skeptic--analysis-detail-full.png`, `--export-inline-report.png`.
- **INTERPRETATION:** The math is deterministic and defensible, but the presentation reads as self-contradiction — the headline number ("Moderate") is higher than every underlying scenario ("Low") because context completeness (100% in the demo) is blended in. For a product whose hero line is "math a CFO can sign," an unexplained 0.727-vs-0.545 in the same signed document is exactly what kills a pilot.
- **Recommendation:** Show one confidence with its two components ("0.73 = 40% context completeness × 1.00 + 60% scenario confidence × 0.55"), or label them distinctly ("analysis confidence" vs "estimate confidence") wherever both appear, including the export.

### 04-cto-skeptic-03 — The product's central number (review capacity 3.2 h/wk) has no visible derivation, and the same page shows 32.0 for the same person
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected user task:** Verifying the absorption ceiling — the product's core claim — against inputs.
- **OBSERVED:** Capacity board: "REVIEW HRS/WK AVAILABLE 3.2" drives the 77% absorption ceiling. The utilization table on the same page lists the same staff reviewer with "AVAILABLE HRS/WK 32.0". Nothing on the page (or the context hub, which lists profiles as label + headcount only) shows the inputs: `reviewHoursPerWeek: 4` × `availabilityPct: 0.8` = 3.2 (verified only in source/fixture: `packages/core/src/plan/capacity.ts:244-247`, `packages/contracts/fixtures/context-complete.json:175-188`). Stat tiles also round to "4.2 / +1.0" while the adjacent prose says "4.15 / 0.95". Evidence: `04-cto-skeptic--capacity-board.png`, `--context-hub.png`.
- **INTERPRETATION:** I could only trace the ceiling by reading the repo. A buyer cannot. The 32.0-vs-3.2 juxtaposition invites a 10x-error accusation even though both are correct (total hours vs dedicated review hours). This directly undercuts "every fact is versioned with provenance… every recommendation traces back to it."
- **Recommendation:** On the capacity board, show the derivation inline ("1 × 4 dedicated review h/wk × 80% availability = 3.2") and label the utilization column "total available hrs/wk" vs "review hrs/wk". Expose per-profile review/mentor hours in the context hub.

### 04-cto-skeptic-04 — "View methodology" leads to marketing prose; the real methodology doc is unreachable from either app
- **Severity:** moderate · **Confidence:** high · **App:** both
- **Affected user task:** A technical evaluator inspecting the planning math before trusting it.
- **OBSERVED:** The home hero's "VIEW METHODOLOGY" button links to `/product` (href verified), a marketing overview with no formulas. The repo contains a genuinely strong methodology document — `docs/cost-model.md`: per-bucket formulas, accounting principles (opportunity-cost labor, rework repriced at human rates, token-metered AI with retry factor), and an audited demo cost table — but no page in the marketing site or client app links to or reproduces it. In-app methodology exposure is limited to the assumptions list and sensitivity table. Evidence: `04-cto-skeptic--mkt-home.png`, `docs/cost-model.md:9-44`.
- **INTERPRETATION:** The product's best proof-of-seriousness artifact is invisible at the exact moment it's promised. A CTA labeled "methodology" that lands on marketing copy reads as bait-and-switch to this persona. (Side note: `docs/cost-model.md`'s "seeded demo, audited" table — $110,925/$21,322/$57,358 — no longer matches the running demo's $102,733/$23,046/$55,462, so publish a generated, versioned copy rather than the static doc.)
- **Recommendation:** Publish a methodology page (marketing or in-app) derived from `cost-model.md`, and point the hero CTA at it — or relabel the CTA.

### 04-cto-skeptic-05 — Assumption list is 33 near-identical rows that bury the load-bearing assumptions; "CALCULATED" mislabels configured constants
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected user task:** Auditing what the numbers rest on (analysis detail and exported report).
- **OBSERVED:** The demo analysis's Assumptions panel renders 32 identical lines "AI cost for DEMO-N: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9," each tagged CALCULATED, drowning the four distinct assumptions (uncalibrated efforts, rework 0.12 HISTORICAL, human-rate rework pricing, coordination k=0.05). The same wall is embedded in the exported report's JSON assumptions block. The "30k in / 15k out tokens per effort hour" figure is a configured heuristic constant (`docs/cost-model.md` bucket table), yet is tagged CALCULATED — the same tag used for genuinely derived values. Evidence: `04-cto-skeptic--analysis-detail-full.png`, `--export-inline-report.png`.
- **INTERPRETATION:** Deduplication is trivial ("AI cost for 32 items: …"). The provenance taxonomy matters more: labeling an uncalibrated throughput constant "calculated" overstates its rigor, and a skeptic who spots one over-claimed tag discounts every other tag. The honest tag exists in the system (`configured_assumption`) — it's just not applied here.
- **Recommendation:** Collapse identical per-item assumptions into one row with a count; tag configured constants `configured_assumption`/DEFAULT, reserving CALCULATED for values derived from tenant data.

### 04-cto-skeptic-06 — After "Generate scenarios," the user lands on a blank analysis page until they manually reload
- **Severity:** moderate · **Confidence:** medium · **App:** client
- **Affected user task:** First-run "aha" moment — creating an analysis.
- **OBSERVED:** Clicking GENERATE SCENARIOS (sample-filled form) navigated in 1.3s to `/planning/analyses/cms5o6oh7…`, which rendered only the header "PLANNING / Analysis" — no scenarios, no spinner, no progress text (body text length 1,057 chars; screenshot `04-cto-skeptic--new-analysis-result.png`). No console errors. A manual reload ~40s later showed the completed analysis. The route was warm (visited repeatedly beforehand).
- **INTERPRETATION:** The engine finished (audit log shows `planning_analysis.created` at click time); the page just doesn't poll or stream state. A first-time evaluator would read the blank page as a crash. Confidence is medium because dev-mode rendering may contribute, but the absence of any loading affordance is a product gap regardless.
- **Recommendation:** Show explicit computing/complete states (poll or server-push) on the analysis page; never render an empty shell for an in-flight analysis.

### 04-cto-skeptic-07 — Internal identifiers leak into decision surfaces: Reports' "Recommendation" column is raw CUIDs; scenario cards show `ai_heavy@0.7` and "DOMINATED BY 1"
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected user task:** Reading export history; presenting scenario comparisons to non-engineers.
- **OBSERVED:** `/planning/reports` RECOMMENDATION column displays `cms5lp9ym0003sfeo2bdlqs56` for every row (screenshot `04-cto-skeptic--reports-raw-ids.png`) — the recommendation record ID, not the recommended option. The exported report confirms the mapping ("Recommendation ID: cms5lp9ym… Recommended option: balanced_hybrid"). Scenario cards show machine slugs (`engineer_only@1`, `balanced_hybrid@0.7`) and the unexplained badge "DOMINATED BY 1". Audit log and reports share the truncated-ID pattern.
- **INTERPRETATION:** Debug-grade output in the exact artifacts meant for finance and governance. "Dominated by 1" is Pareto jargon pointing at an array index — even I had to infer the referent.
- **Recommendation:** Render option names ("Balanced hybrid, 70% scope") in Reports; either drop scenario slugs to a tooltip/tech-details or label them; replace "DOMINATED BY n" with "Bettered by <scenario name> on cost and time."

### 04-cto-skeptic-08 — Home-page "-$412k vs. naive plan" is contradicted by the numbers beside it until you find the fine print
- **Severity:** moderate · **Confidence:** medium · **App:** marketing
- **Affected user task:** First-touch credibility scan of the hero example.
- **OBSERVED:** The home "How it works" card shows "-$412k VS. NAIVE PLAN" directly above a table where the Recommended plan (Balanced hybrid, $3.9M) costs $500k MORE than the rejected AI-heavy plan ($3.4M). The reconciliation — the saving is versus AI-heavy's "realistic cost once rework and review overtime are counted" (≈$4.3M, its pessimistic bound) — appears only inside the sample walk-through's expandable detail on another page. Evidence: `04-cto-skeptic--mkt-home.png`, `--sample-methodology.png`.
- **INTERPRETATION:** The claim is defensible and, to this reviewer's credit, is exactly the product's thesis (naive plans understate true cost). But the surface reading is "your recommended plan is more expensive and you call it savings" — a skeptic's screenshot-tweet waiting to happen. The basis must travel with the number.
- **Recommendation:** Annotate the tile ("vs. AI-heavy's realistic cost incl. rework — see sample") or show the naive plan's realistic figure in the table row.

### 04-cto-skeptic-09 — LLM involvement is invisible: structuring provenance is stored but never shown, and AI-service failures dead-end
- **Severity:** moderate · **Confidence:** medium · **App:** client
- **Affected user task:** Knowing whether a language model touched this analysis (the vendor's own architectural claim: "Language models structure the work; deterministic services calculate the answer").
- **OBSERVED:** Admin Usage shows 0 successful / 2 failed AI calls, yet many analyses exist — because structured/sample paths never call the LLM (`packages/api/src/planning.ts:120-152` records `llmMeta.workItemSource`, stored in `llmMetaJson` but rendered nowhere). Pasting a raw backlog failed with "The AI service returned an output that could not be used." and left the user on the form with no pointer to the working Structured-items/sample path; the failure surfaces only as an anonymous counter on an admin page. Evidence: `04-cto-skeptic--paste-backlog-result.png`, `--admin-usage.png`.
- **INTERPRETATION:** Refusing to fabricate work items on LLM failure is the right call (and a trust positive worth preserving). But an analysis page that doesn't say "backlog: provided as structured items / normalized by <model> on <date>" leaves the marketing claim unverifiable from the UI, and the dead-end error will read as "product is broken" in a real pilot with a misconfigured key.
- **Recommendation:** Surface `workItemSource` on the analysis (chip: "Structured input — no LLM used" / "Normalized by LLM"); on LLM failure, offer the structured/sample path inline and log a visible event.

### 04-cto-skeptic-10 — Export block and other errors surface raw transport text ("Conflict") above the human explanation
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected user task:** Understanding why an export was refused.
- **OBSERVED:** Export on a pending analysis rendered: "Conflict / This change conflicts with the current state of the data." followed by the accurate "Human review is required and unresolved. Final report export is blocked. GO TO REVIEW." Evidence: `04-cto-skeptic--export-attempt-pending.png`.
- **INTERPRETATION:** The gate works and the second sentence is exemplary; the leading HTTP-409 boilerplate is noise that makes a correct governance behavior look like a bug.
- **Recommendation:** Suppress the generic conflict banner when a domain-specific explanation is available.

### 04-cto-skeptic-11 — Status vocabulary conflates lifecycle and review state: approved analyses still headed "Review required"
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected user task:** Scanning which plans are cleared to use.
- **OBSERVED:** The analyses list shows STATUS "Review required" and REVIEW "Approved" on the same row; the detail header of an approved, exportable analysis still reads "Created … · Review required". Evidence: `04-cto-skeptic--approved-analysis.png`.
- **INTERPRETATION:** "Review required" is being used as a lifecycle classification ("this analysis is of the review-gated kind"), but it reads as "not yet reviewed," directly contradicting the adjacent "Approved."
- **Recommendation:** Rename the lifecycle state ("Review-gated") or replace the header status with the current review state.

### 04-cto-skeptic-12 — Hero stat "1.4x absorption ceiling" has no referent on the page
- **Severity:** minor · **Confidence:** medium · **App:** marketing
- **Affected user task:** Understanding the flagship metric at first contact.
- **OBSERVED:** Home card: "Review capacity caps agent output at 1.4x — plan for the ceiling / 1.4x ABSORPTION CEILING." 1.4x of what is never stated on the page. Cross-multiplying sample figures (320/560 = 57% of a plan proposing ≈2.46x human output) shows the numbers are mutually consistent, but that derivation requires the sample's expandable detail on another page. Evidence: `04-cto-skeptic--mkt-home.png`.
- **INTERPRETATION:** Internally sound, externally naked. A multiplier without a denominator is the kind of stat this persona pattern-matches to vendor hand-waving.
- **Recommendation:** One clause fixes it: "…caps agent output at 1.4x your engineers' unaided output."

---

## Journeys tested

1. Marketing sweep: home → product → sample-analysis (full run + methodology expand) → safety → legal → request-demo.
2. Login (manager) → dashboard → context hub → capacity board → analyses list → demo analysis detail (assumptions, sensitivity, technical details).
3. Determinism: blank-override recompute × 2 → byte-compare scenario outputs → verify both `plan.recomputed` events in audit log.
4. Export gate: export attempt on pending analysis (blocked) → export on approved analysis (markdown + JSON, content inspected).
5. New analysis via "Fill with a sample project" → generate → (blank page) → reload → completed analysis.
6. New analysis via pasted backlog text → AI-service failure path.
7. Reviewer: decision queue → scenario simulator → submit Approve with reason code + rationale → verify status change and audit event.
8. Admin: integrations (Jira posture), usage/policy limits, audit log, team management.
9. Security posture: logged-out redirects on 4 protected routes, session cookie flags, forgot-password page, role gating across manager/reviewer/admin.
10. Pricing freshness: "Check for updates" refresh attempt (failed honestly).

## Limitations / uncertainty

- **Dev servers:** both apps run `next dev`. I warmed routes before judging, but the blank post-generate page (finding 06), one transient `/login` navigation timeout, and one dev-only `__webpack_modules__` hydration pageerror may be dev artifacts; I attributed accordingly. Recompute latency (1–19s observed) was not judged against the marketing word "instantly" for this reason.
- **Shared mutable environment:** other concurrent audit sessions were creating analyses/decisions during my runs (counts changed between visits). My determinism comparison was within-session on the same analysis lineage, so unaffected.
- **Single tenant seeded:** cross-tenant isolation ("per tenant" sync claim) could not be tested with one seeded company; untested, not disproven.
- **Claims verifiable only in code, not from the UI:** "append-only" audit storage, credential encryption at rest, and Jira credential handling were not independently verified beyond UI text and schema reading; secure-cookie flag is false on localhost as expected and says nothing about production.
- **The 2 pre-existing failed AI calls** predate my session; I attributed the cause (no working LLM locally) by code reading plus my own reproduced failure, not by logs.

## Disagreement-risk notes (where other reviewers may reasonably differ)

- **Severity of 01 (audit attribution):** the underlying data model likely stores full actor IDs and rationale; others may call this "moderate UI polish." I hold major: for a governance product the log's UI *is* the product.
- **Severity of 02 (confidence blending):** the formula is deterministic and arguably sensible; a data scientist reviewer might rate it minor labeling. I weight it by trust damage in the exported artifact.
- **Finding 08 (-$412k):** a marketing-focused reviewer may judge the current fine print sufficient, since the sample page does explain the basis; I think the home tile fails the 5-second skeptic test.
- **"Intern planning" features:** I considered whether intern capacity/mentor bottleneck features are a remnant of forbidden intern-vs-AI positioning and concluded they are not — they are neutral capacity math with no comparative framing. Others may read them more suspiciously.
- **Recompute latency vs "recomputes instantly":** I declined to file this due to dev-server confounds; a performance-focused reviewer on a production build might.
- **Marketing "GITHUB & AI-TOOL USAGE — Roadmap" card:** I read the explicit "Roadmap" label as honest disclosure, not an unsupported-integration claim; a stricter reader might want it further de-emphasized.
