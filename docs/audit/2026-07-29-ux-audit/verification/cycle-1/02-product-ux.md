# ARCHITECT client app — Product UX re-review (verification cycle 1, 02-product-ux)

**Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.**

Reviewer role: Product UX reviewer. Scope: the authenticated app at http://localhost:3000, walked end-to-end as `manager@acme.test` with cross-checks as `reviewer@acme.test` and `finance@acme.test`. Baseline: `docs/audit/2026-07-29-ux-audit/reviews/02-product-ux.md`.

---

## Method

- Playwright (headless Chromium, 1440x900, light mode) against the running dev servers; every route warmed once before judging anything; console messages and failed requests captured on every script run. Dev-only artifacts (on-demand compile, Fast Refresh logs, one `__webpack_modules__` hydration pageerror identical to the one seen in the first pass) are attributed as dev-server noise.
- Full manager journey re-walked: login → dashboard → context → capacity → analyses (including the deadline-bound demo analysis `Demo: ship the client portal rebuild in 16 weeks`) → new analysis (empty submit, goal-only submit, pasted-backlog submit, sample/structured create) → analysis detail → recompute with reviewer-capacity ×1.5 override (feedback, focus, lineage) → export gate pre-approval → reviewer approve with reason code (plus override-picker and supersede probes) → status reconciliation on list/header/panel/queue/dashboard → export, download, Reports history re-download → audit log → account error probe → finance role view.
- **Workspace state caveat:** the demo project was already loaded (analyses seeded 4:32–4:41 AM by earlier runs), so the "Load demo project" button and the fresh-workspace first-run could not be re-tested. **Concurrency caveat:** at ~5:15–5:19 AM a concurrent audit agent was mutating the same workspace with the same seeded accounts (extra analyses, a second Riley approval, a Riley export). I verified attribution of every unexpected object in the audit log before judging anything; none of that traffic is treated as an app defect.
- Evidence: `docs/audit/2026-07-29-ux-audit/evidence/after/02-product-ux--*.png`. Source cited as supporting evidence only (`file:line`). Screenshots only; no videos.

---

## Summary verdict

The implementation pass addressed this review's core complaint almost completely. The manager's journey no longer dead-ends: the workflow names the reviewer step as someone else's decision, the export gate says exactly why it is blocked and who unblocks it, the review panel records and displays decisions with human reason codes, statuses reconcile everywhere after approval, the export is a real downloadable decision brief that Reports can re-serve later, and the audit log now names actors and targets. Of my 15 prior findings, 11 are resolved and 4 improved; none are unchanged or regressed. What remains is second-order: the pasted-backlog path still fails in this demo environment (now with honest, actionable recovery copy), recomputed versions still pile up as separate same-titled rows (now at least badged with their overrides), and a recomputed what-if version displays the un-overridden workspace absorption ceiling without noting the mismatch. A new manager can now get from login to a defensible exported decision without outside help.

---

## Disposition of prior findings

### 02-product-ux-01 — Manager's guided workflow dead-ends at "Choose a route" / export "Conflict" → **RESOLVED**
- **Fresh evidence:** Dashboard step 5 is now "Reviewer decision" with copy "A reviewer or admin approves the plan; the queue shows what is waiting" (`02-product-ux--dashboard-top.png`). The analysis page's Review section as manager reads "Only a reviewer or admin can approve, reject, or override this analysis. Your role cannot record the decision. Open review queue". The reviews queue as manager explains "Decisions here are recorded by reviewers and admins. Your role can browse the queue and open each analysis, but cannot approve, reject, or override" (`02-product-ux--reviews-queue-manager.png`). Clicking Export report pre-approval now yields "Export blocked pending review — A reviewer or admin must approve this analysis before the report can be exported. Your role cannot record that decision — the review queue shows what is awaiting them. OPEN REVIEW QUEUE" (`02-product-ux--export-gate-manager-msg.png`); the CTA goes to `/planning/reviews`, which is a real, explained page. The misleading "Conflict" framing is gone. After reviewer approval, export succeeded (below).
- **Residual (new finding V1-03):** there is still no in-app "request review"/notify action and reviewers are not named; the manager coordinates out-of-band. Minor, not the original blocker.

### 02-product-ux-02 — Contradictory status labels after approval → **RESOLVED**
- **Fresh evidence:** After Riley approved the ×1.5 version: analyses list row shows STATUS "Approved" (`02-product-ux--analyses-list-post-approval.png`); the detail header reads "Created Jul 29, 2026, 5:13 AM · Approved by Riley Reviewer on Jul 29, 2026, 5:16 AM"; the review panel reads "Current status: Approved" on the same page (`02-product-ux--review-after-approve.png`); the approved analysis left the reviews queue (`02-product-ux--reviews-queue-post-approval.png`); the dashboard Analysis history chip reads "Approved" (`02-product-ux--dashboard-post-approval.png`). Pending analyses consistently read "Awaiting review" (list/dashboard) and "Pending review" (queue/panel) — different words, same meaning, no contradiction on any shared surface.

### 02-product-ux-03 — Recomputes pile up as indistinguishable duplicates with no override provenance → **IMPROVED**
- **Fresh evidence (better):** The analyses list and reviews queue now badge each recomputed row "RECOMPUTED — Reviewer capacity ×1.5" (or "RECOMPUTED — No overrides") (`02-product-ux--analyses-list-post-approval.png`, `02-product-ux--reviews-queue-post-approval.png`). The recomputed analysis itself opens with a focused lineage banner: "Recomputed version — derived from "Deliver the client portal rebuild in 12 weeks" (link to parent) with overrides: Reviewer capacity ×1.5." — measured: after recompute the browser focus is on that banner (`div#recomputed`), scrollY 0 (`02-product-ux--recomputed-version-top.png`; `apps/client/src/app/planning/analyses/[id]/page.tsx:226-241`). The exported brief records "Version: recomputed from … with overrides: Reviewer capacity ×1.5". The recompute submit shows a polite live region "Recomputing — creating a new analysis version…" and lands with "Analysis updated — recomputed version loaded."
- **Residual:** versions are still separate top-level rows with identical titles distinguishable only by badge + timestamp; two rows with the *same* badge (e.g. the two "RECOMPUTED — Reviewer capacity ×1.5" demo rows at 4:37/4:41) remain mutually indistinguishable; no version numbers, no collapsing under a parent. Reduced from major to moderate/minor; an approver can now at least tell baseline from variant.

### 02-product-ux-04 — Promoted "paste a backlog" path fails with "Unexpected AI response" → **IMPROVED**
- **Fresh evidence:** Same five-ticket paste as the first pass. During the ~31s run the button area narrates "Generating scenarios — computing ranked staffing plans…". It still fails in this environment, but the error is now: "The AI service could not process the backlog — The AI service could not turn the pasted backlog into work items, and nothing was fabricated in its place. Try Structured items or "Fill with a sample project" — both compute without the AI service." (`02-product-ux--new-pasted-backlog-result.png`). Form input preserved. The sample/structured path created a full analysis in ~0.8s (`02-product-ux--created-analysis-top.png`).
- **Residual:** the golden "paste a backlog" path still hard-fails in the shipped demo environment (mock LLM, no API key — environment attribution unchanged from first pass), and the failure takes ~31 seconds to arrive. The recovery copy is now honest and actionable, and explicitly rules out fabrication — a real improvement in factual-honesty terms. Severity in current state: moderate.

### 02-product-ux-05 — Export renders raw markdown inline; report can never be reopened → **RESOLVED**
- **Fresh evidence:** Post-approval export shows "Report exported. Download it below — it is also kept in Reports for later retrieval. DOWNLOAD .MD FILE" (`02-product-ux--export-success.png`); the button downloads `decision-brief-2026-07-29.md` — a structured brief with exporter identity, decision trail ("Approved by Riley Reviewer … reason code: capacity_confirmed" plus rationale), version lineage with overrides, ranked-options table, cost-bucket breakdown, sensitivity, assumptions. No raw markdown is dumped into the page. Reports history now has per-row "Download .md" plus FORMAT/EXPORTED/ANALYSIS/RECOMMENDATION/EXPORTED BY columns; the history download served byte-identical content (4,528 bytes both, saved and compared) (`02-product-ux--reports-history.png`).

### 02-product-ux-06 — First-run opens on an unresolvable pricing warning; alert tripled; raw ISO timestamp → **RESOLVED**
- **Fresh evidence:** Dashboard shows no pricing alarm; analysis pages show a single pricing element: "Pricing — Pricing current — Model pricing was updated Jul 27, 2026" (`02-product-ux--deadline-analysis-top.png`, `02-product-ux--created-analysis-top.png`). One home per page (the previous freshness card is gone — source comment "one home for the staleness fact per page", `apps/client/src/app/planning/analyses/[id]/page.tsx:278-279`), and the date is human-formatted, no raw ISO. Source additionally shows a materiality note when pricing is stale (`page.tsx:155-162`).
- **Caveat:** the stale/refresh-failure path itself could not be re-triggered in this environment (seeded pricing is current); the resolution is judged on the shipped demo experience, which was the substance of the finding.

### 02-product-ux-07 — Capacity board contradicts itself (0.0 required vs 4.2 demanded; all-zero utilization) → **RESOLVED**
- **Fresh evidence (`02-product-ux--capacity-full.png`):** The reviewer-capacity card now reads "REQUIRED BY COMMITTED PLANS (HRS/WK) 0 — Review hours demanded by AI packets in committed plans — 0 until a plan is committed. The ceiling card above shows hypothetical full-AI demand instead." The utilization table carries the empty-state sentence "No plan committed yet — utilization reflects assigned work, so every row reads 0% until a plan is committed." Resource labels are humanized ("Engineer (Mid)", "AI agent", "Reviewer (Staff)" — no "(na)"). "Intern-suitable work available: 704 hrs (total across backlog)" replaces the absurd "704.0 hrs/wk". Available review hours show their derivation ("1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk"); "MAX AI PACKETS/WK" is defined. The ceiling itself is now framed as "Supports 77% of proposed AI output" with the stretch-vs-reject explanation.
- **Trivial residual:** "RECOMMENDED INTERN RANGE 1" still labels a single number a "range", though the two supporting figures (mentor capacity 1, work volume 6) now explain it.

### 02-product-ux-08 — Internal identifiers and planner jargon leak throughout → **RESOLVED**
- **Fresh evidence:** Scenario cards use display names ("Engineer-led", "AI-heavy — 70% scope"); machine ids (`ai_heavy@1`) moved into the "Technical details" disclosure where they belong (`02-product-ux--created-analysis-top.png`, tech-details dump). "DOMINATED BY 1" is now "BETTERED BY ENGINEER-LED — 70% SCOPE ON COST, TIME, OR RISK". The reviews queue shows "Recommended: AI-heavy / Balanced hybrid / Engineer-led" and the "classic task recommendations / original review flow" copy is gone (`02-product-ux--reviews-queue-post-approval.png`). The sensitivity table gained a plain-language Description column and a definition of "flip multiplier". In the review panel, REASON CODE is a select with human labels (Capacity confirmed, Costs outdated, …, Other (describe below)) and "Override with a different option" reveals a scenario *picker* by display name ("Choose a scenario… | Engineer-led | AI-heavy | …") instead of a free-text id field (`02-product-ux--review-override-picker.png`).
- **Trivial residual:** the sensitivity VARIABLE column on the page still shows snake_case ids (`effort_estimates`); the export humanizes them ("effort estimates").

### 02-product-ux-09 — Scenario cost/duration triplets unlabeled → **RESOLVED**
- **Fresh evidence:** The Scenario routes section opens with "Cost and duration ranges are O–E–P: optimistic – expected – pessimistic. The bold middle figure is expected; the outer figures bound the range." and defines "Pareto optimal" (`02-product-ux--deadline-analysis-full.png`). Each card offers "Cost breakdown — what's in the $7,159?", disclosing an eight-bucket O/E/P table that sums to the card total (`02-product-ux--cost-breakdown-open.png`). Context page labels rate bands "O–E–P" too. The export labels ranges explicitly ("Expected cost $6,555 (optimistic $2,817 – pessimistic $11,726)").
- **Trivial residual:** duration precision is still mixed ("8w" beside "8.15w" in the export table; "7.7w" on cards).

### 02-product-ux-10 — Assumptions wall of 32 identical rows → **RESOLVED**
- **Fresh evidence:** On the 32-item demo analysis the per-item wall is now one grouped row: "AI cost for 32 work items: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9. (expand for per-item detail)", with the genuinely distinct assumptions (rework probability, human-rate rework pricing, coordination overhead) visible beside it, plus a Terms glossary defining retry factor, model reliability, k, and "30k/15k" (`02-product-ux--demo-analysis-assumptions.png`).

### 02-product-ux-11 — Audit log identifies actors/targets by truncated internal IDs → **RESOLVED**
- **Fresh evidence (`02-product-ux--audit-log.png`):** Rows now read e.g. "Jul 29, 2026, 5:18 AM | Review decision | Riley Reviewer (reviewer@acme.test) | Analysis: Deliver the client portal rebuild in 12 weeks | ceab20563b7e". Actors are named with emails, targets are typed and titled, timestamps are local-formatted like the rest of the app, and review decisions expand to show decision, reason code, and rationale. The log correctly attributed every event of my session and the concurrent agent's traffic — it now functions as the audit surface the product promises.
- **Trivial residual:** the initial "company — seeded" event still shows a raw target id (`cms5tu2ac0000sfe03a19u8ja`).

### 02-product-ux-12 — Review panel accepts duplicate decisions; never shows existing decision → **RESOLVED**
- **Fresh evidence:** After approving, the panel shows "LATEST DECISION — Approved by Riley Reviewer on Jul 29, 2026 — reason: capacity confirmed" with the full rationale text, plus "This analysis already has a recorded decision. A new decision supersedes it and is appended to the audit log." The blank form is replaced by an explicit "RECORD A SUPERSEDING DECISION" action (`02-product-ux--review-after-approve.png`). During submission the submit button is disabled (measured disabled at 0.5–3.0s post-click), preventing the accidental double-submit I fell into last time.

### 02-product-ux-13 — Capacity/context filed under Settings; wrong active-nav highlight → **IMPROVED**
- **Fresh evidence:** Viewing `/planning/capacity` no longer highlights "Settings" — no primary-nav item is active there, a deliberate change documented in code ("highlighting Settings while reading capacity data misplaces the user", `apps/client/src/components/app-shell.tsx:50-54`). Context still highlights Settings (it remains a Settings-hub surface). Capacity is still not in primary nav; it is reachable from the dashboard's absorption-ceiling module ("Open capacity board") and from every analysis's constraints panel, which in practice keeps it one click from the surfaces that cite it. Reviewers/admins gained a "Reviews" primary-nav item. The disorientation half of the finding is fixed; the IA position is a documented design choice I no longer contest at moderate severity.

### 02-product-ux-14 — Password-change failure shows contradictory double error → **RESOLVED**
- **Fresh evidence:** Submitting a wrong current password on `/account` now renders exactly one message: "Current password is incorrect." — no false "Sign-in required" banner (`02-product-ux--account-wrong-password.png`; message list captured programmatically contained only the field error).

### 02-product-ux-15 — Assorted microcopy and feedback polish → **IMPROVED**
- (a) **Fixed:** "Delivery target: Not specified" (doubled label gone); with the sample analysis it shows a real value, "Delivery target: 12-week target" (`02-product-ux--dashboard-post-approval.png`).
- (d) **Fixed:** "classic task recommendations / original review flow" copy is gone from the queue.
- (e) **Fixed:** overall vs plan confidence are now distinct, labeled, and explained ("Blend: 40% × inputs completeness (1.00) + 60% × plan confidence of the recommended option (0.60)", bands legend; export carries the same).
- (b) **Not retestable:** "Load demo project" no longer appears (workspace already populated). Source shows an error path ("Demo project could not be loaded: …", `apps/client/src/app/dashboard/page.tsx:287`) but no success confirmation message; on success the dashboard simply re-renders populated.
- (c) **Not retestable:** pre-completed workflow chips on a fresh workspace could not be re-observed for the same reason.

---

## New findings

### 02-product-ux-V1-01 — Recomputed what-if versions display the un-overridden workspace absorption ceiling with no reconciliation note
- **Severity:** moderate · **Confidence:** high (fact; impact interpretation medium) · **App:** client
- **Affected task:** Reviewing/approving a what-if version — the exact flow the product's governance centers on.
- **OBSERVED:** The "Reviewer capacity ×1.5" recomputed version's Planning constraints panel reads "Capacity wait time detected — Absorption ceiling: review capacity supports 77% of proposed AI output — 3.2 review h/wk sustained vs 4.15 needed", identical to its parent (`02-product-ux--recomputed-version-top.png`). The ceiling line is computed from the live workspace capacity report, not the analysis's overrides (`apps/client/src/app/planning/analyses/[id]/page.tsx:177,52-59`). Under this version's own assumption (reviewer capacity ×1.5 → 4.8 h/wk available vs 4.15 demanded) the ceiling would clear.
- **INTERPRETATION:** The version's premise ("what if we had 1.5x review capacity?") and its constraints panel contradict each other one screen apart. Riley approved this version with the rationale "ceiling holds" while the page said capacity supports only 77%. For a product whose flagship concept is the absorption ceiling, the what-if surface should either recompute the ceiling under the version's overrides or label the figure "current workspace capacity, not this version's override".

### 02-product-ux-V1-02 — Dashboard workflow progress is workspace-lifetime, so it disagrees with the "latest analysis" hero once several analyses exist
- **Severity:** minor · **Confidence:** medium · **App:** client
- **Affected task:** Reading "where am I?" on the dashboard.
- **OBSERVED:** As manager post-approval, the hero card says "AWAITING REVIEWER DECISION" (latest analysis, pending) while the workflow strip directly below says "Reviewer decision — Completed. Current: Export report." As finance, the strip reads "All steps completed" while the hero still shows an analysis awaiting review (`02-product-ux--dashboard-post-approval.png`; finance dashboard text captured). The strip evidently marks a step completed if *any* analysis ever passed it.
- **INTERPRETATION:** With one analysis (the intended first-run) the strip is coherent; with several in flight it stops answering "what should I do next?" and mildly contradicts the hero. Caveat: my session's multi-analysis state was partly created by concurrent audit traffic, but multiple analyses per workspace is the product's normal steady state.
- **Recommendation:** Scope the workflow strip to the featured/latest analysis, or label it "workspace setup" once complete.

### 02-product-ux-V1-03 — Still no in-app way to request or route a review; reviewers are never named
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected task:** Manager hand-off to the reviewer (formerly the blocker's residue).
- **OBSERVED:** Every gate now correctly says "a reviewer or admin must approve", but no surface names the workspace's reviewers (Riley/Ada) or offers a notify/request action; the queue is passive.
- **INTERPRETATION:** The dead-end is cured by explanation, not by a hand-off mechanism; in a real team the manager still pings the reviewer in some other tool. Acceptable for now; worth a "Request review" action eventually.

*(Residuals folded into dispositions above rather than double-reported: version pileup without collapsing (03), ~31s paste-backlog failure in demo env (04), snake_case sensitivity ids on-page (08), mixed duration precision (09), "intern range" label (07), seed audit event raw id (11).)*

---

## Journeys re-tested

1. Login (manager) → dashboard; route warm-up sweep of all 13 client routes — console/network clean.
2. Dashboard reading: hero, workflow strip, ceiling module, history (demo pre-loaded; Load demo not retestable).
3. Context hub (manager) and context import surface (finance) — import gate names the roles that can act.
4. Capacity board: ceiling framing, utilization empty state, reviewer-capacity card, intern planning, derivations.
5. Analyses list: badges, labeled confidence, statuses; deadline-bound demo analysis opened and read in full (deadline constraint narrative: "16.3 weeks … 0.3 weeks beyond the current 16-week target").
6. New analysis: empty submit → "Goal is required." + "Add at least one work item…"; goal-only submit → work-item validation (no AI error); pasted backlog → honest AI-failure with working alternatives (~31s); sample/structured → analysis in ~0.8s.
7. Analysis detail: confidence blend + bands, O–E–P legend, cost-breakdown disclosure (buckets sum to total), technical details (ids relocated), assumptions grouping, sensitivity descriptions.
8. Recompute: out-of-range scope blocked (native message, focus retained on field); reviewer-capacity ×1.5 → live-region narration, redirect, focused lineage banner naming parent + overrides.
9. Export gate pre-approval (manager): honest block message, working CTA to the queue.
10. Reviewer: review panel, reason-code select, override scenario picker, approve → disabled-button submission feedback, latest-decision display, supersede framing.
11. Status reconciliation post-approval: header, panel, list, queue, dashboard history — consistent.
12. Export (manager): download `decision-brief-2026-07-29.md`; Reports history re-download (byte-identical); exporter attribution in history.
13. Audit log (reviewer): named actors/targets, local timestamps, expandable decisions; used to attribute concurrent traffic.
14. Account: wrong current-password → single correct field error. Finance role: dashboard modules, context import.

## Limitations / uncertainty

- The workspace was pre-populated and concurrently mutated by another audit agent (same seeded accounts); I verified attribution via the audit log, but "Load demo project" first-run behavior, fresh-workspace workflow chips, and demo-load narration (prior 15b/15c) could not be re-tested.
- The LLM remains the mock provider: finding 04's production behavior is still unverified; the pricing stale/refresh-failure path could not be re-triggered because seeded pricing is now current.
- Dev servers: latency judgments (route timings, 31s failure) include dev overhead; the one hydration pageerror matches the first pass's dev-only artifact.
- Email flows (reset link, invite accept) untested — no mailbox. No systematic accessibility pass (separate reviewer). Screenshots only, no videos.
- Marketing app not re-inspected — out of this role's scope; all findings here concern the client app.

## Facts vs interpretation

All OBSERVED statements above are directly captured in the referenced screenshots, page-text dumps, or cited source lines from this session. INTERPRETATION paragraphs and severity judgments are my persona-based assessment. No quotes or emotions are invented; no real users were involved.
