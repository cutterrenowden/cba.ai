# ARCHITECT UX/UI Audit — Adversarial QA Review

**Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.**

Role key: `10-adversarial-qa`. Reviewer stance: try to break or disprove both apps — dead links, broken CTAs, contradictory numbers, stale/prohibited terminology, hostile form inputs, auth bypass, mobile/theme breakage, console errors. Assume nothing works until observed working.

---

## Method

What I did (all against the running dev servers, marketing `:3001` and client `:3000`):

- **Warmed every route once** (curl) before judging, to avoid attributing dev on-demand-compile latency as a defect.
- **BFS link crawlers** (Playwright) over both apps: marketing logged-out; client logged-in as `manager@acme.test`. Captured HTTP status, `<title>`, every distinct `href`, per-route console output, and failed requests.
- **Auth-boundary probe**: hit all 20 client routes + fabricated ids while **logged out**; then re-checked admin-only routes as `manager` (blocked) and `admin@acme.test` (allowed).
- **CTA verification**: enumerated every anchor/button on all 6 marketing pages with destinations; drove the sample-analysis animation to completion + methodology expand; clicked authenticated CTAs (Export, Recompute, Check-for-updates, review-queue link, new-analysis).
- **Hostile form inputs**: request-demo (empty submit, invalid email, `<script>`/`<img onerror>` + 2–5k-char strings), login (wrong password, XSS email, `' OR 1=1 --`), forgot-password (real + non-existent email), new-analysis (empty submit), account password-change (short + mismatched). Reported XSS-shaped rendering only; no exploitation beyond typing.
- **Data-consistency cross-check**: marketing hero vs sample-analysis vs product capacity board vs analysis-detail scenario cards; O/E/P ordering, percentages, cost/duration monotonicity. Corroborated suspicious numbers against source (`file:line`).
- **Responsive/theme sweep**: horizontal-overflow + console scan at **375×812** and **320×568** (isMobile) and **dark** (`prefers-color-scheme: dark`) across both apps; visual inspection of highest-risk screens.

Viewports: 1440×900 (primary), 375×812, 320×568. Modes: light + dark. Evidence PNGs in `docs/audit/2026-07-29-ux-audit/evidence/before/` prefixed `10-adversarial-qa--`.

**Headline result:** I tried hard to break these apps and mostly could not. Navigation, auth, forms, RBAC, responsive layout, dark theme, and the core Export/Recompute flows all held. Findings below are real but modest; the most substantive is a numeric-coherence issue on the capacity board. Several hypotheses I formed (confidence "contradiction", export "broken", recommended-plan "mismatch") were **disproved** by source inspection and are documented as such rather than reported as defects.

---

## Findings

### 10-adversarial-qa-01 — Capacity board shows differently-rounded and differently-scoped review-hour numbers on one screen
- **Severity:** moderate • **Confidence:** high • **App:** client
- **User task:** understanding the absorption ceiling / reviewer bottleneck on `/planning/capacity`.
- **OBSERVED:** On a single screen (`10-adversarial-qa--cli-320-planning_capacity.png`): the tile "REVIEW HRS/WK DEMANDED (FULL AI)" reads **4.2** and "DEMAND OVER CAPACITY" reads **+1.0 hrs/wk**, while the explanatory note directly below reads "full agent execution of this backlog needs **4.15** review h/wk … exceeds capacity by **0.95** h/wk." Separately, the bottom "Reviewer capacity" panel shows "REQUIRED HRS/WK **0.0**" and the "Utilization by role" table lists **every** role at "0% — under utilized," directly beneath the "demand exceeds capacity" warning. Source: `apps/client/src/app/planning/capacity/capacity-sections.tsx:214` and `:218` use `.toFixed(1)` (so 4.15→"4.2", 0.95→"+1.0"), while the note text prints the raw values; `:162` shows `reviewer.requiredHoursPerWeek` (committed-plan requirement = 0) — a different quantity from the full-AI demand.
- **INTERPRETATION:** No value is computationally wrong — the tiles round to 1 decimal and "required 0.0" is genuinely a different metric (currently-committed vs hypothetical full-AI). But presented side-by-side without signposting, a numerate buyer sees "4.2 vs 4.15", "+1.0 vs 0.95", and "0.0 required / everything under-utilized" next to "demand exceeds capacity," which invites exactly the "do these numbers add up?" doubt this product is trying to eliminate. The rounding of 0.95→"+1.0" is the worst offender because it visually inflates the gap to a full hour.
- **Recommendation:** Show consistent precision (either 4.15/0.95 everywhere or 4.2/1.0 everywhere) within a card; and label the zero-utilization/"required 0.0" state explicitly as "no plan committed yet" so it does not read as contradicting the full-AI demand figure.

### 10-adversarial-qa-02 — "Absorption ceiling" is a multiplier on marketing but a percentage in the product
- **Severity:** moderate • **Confidence:** medium • **App:** both
- **User task:** a buyer moving from the marketing promise to the actual product number.
- **OBSERVED:** Homepage "How it works" card: "Review capacity caps agent output at **1.4x** — plan for the ceiling" with the stat labeled "**1.4x** ABSORPTION CEILING" (`10-adversarial-qa--mkt-home.png`); the hero's primary CTA is "SEE YOUR ABSORPTION CEILING." The sample-analysis methodology expresses it as "Review capacity supports **57%** of the proposed AI-heavy plan" (`10-adversarial-qa--mkt-sample-methodology.png`), and the real product capacity board is headed "AI absorption ceiling — **Supports 77% of proposed AI output**" (`10-adversarial-qa--cli-320-planning_capacity.png`).
- **INTERPRETATION:** The single flagship concept the buyer is told to "see" is presented in two different units. "1.4x headroom" and "supports 57%/77% of a plan" are defensible as different measures, but the shared name "absorption ceiling" plus the multiplier-vs-percentage switch means the product does not visually deliver the "1.4x" the homepage primed. This is a coherence gap in the product's most important metric.
- **Recommendation:** Pick one canonical expression of the absorption ceiling (a percentage of proposed AI output is what the product actually computes) and use it consistently on the homepage stat, or explicitly show both units together with a one-line definition of each.

### 10-adversarial-qa-03 — "Confidence" means two different things between the decision queue and the scenario cards
- **Severity:** minor • **Confidence:** medium • **App:** client
- **User task:** judging how much to trust a recommendation before approving it.
- **OBSERVED:** The decision queue (`/planning/reviews`) shows a row "Recommended: ai_heavy … Confidence **0.76 (Moderate)**"; opening that same analysis, every scenario card (including the recommended one) shows "Confidence **0.60 (Low)**" (`10-adversarial-qa--client-analysis-queuelinked.png`). I verified this is **by design**: the queue value is a blended figure `0.4·contextCompleteness + 0.6·scenarioConfidence` (`packages/api/src/planning.ts:586-588`; with completeness 1.0 and scenario 0.60 → 0.76), while cards show the raw per-scenario confidence.
- **INTERPRETATION:** Not a data bug — but the same word "Confidence" and the same recommendation drop from "Moderate" to "Low" across one click. A reviewer approving on "Moderate" who then sees "Low" on the plan they are signing may reasonably distrust the tool.
- **Recommendation:** Disambiguate labels (e.g. queue = "Overall confidence", card = "Plan confidence") or show both on both surfaces so the qualitative band never appears to regress.

### 10-adversarial-qa-04 — "Check for updates" leaves the pricing banner unchanged with no confirmation
- **Severity:** minor • **Confidence:** medium • **App:** client
- **User task:** resolving the "Pricing update overdue — refresh before relying on final cost estimates" warning on the dashboard/analysis.
- **OBSERVED:** Clicking "Check for updates" issues a server action (POST to `/dashboard`, occasionally logged as `net::ERR_ABORTED` from the router refresh) and leaves the "Pricing update overdue" banner present, before and after, with no toast or "no newer pricing available" message (`10-adversarial-qa--client-dashboard-current.png`). Source confirms this is intentional: "There is no endpoint that triggers the weekly pricing agent, so the overdue action re-checks the authoritative response rather than claiming to force a refresh" (`apps/client/src/lib/pricing-status-copy.ts:8-10`).
- **INTERPRETATION:** The behavior is factually honest (the app does not fake a refresh it cannot do), which aligns with the product's values. But from the user's side, a button that shows "Checking…" and then changes nothing with zero feedback reads as broken. Honesty and legibility are both achievable here.
- **Recommendation:** After the re-check, surface a brief confirmation ("Checked — still using pricing from Jul 10; no newer update has completed") so the action visibly did something.

### 10-adversarial-qa-05 — Manager is shown review affordances the manager role cannot complete
- **Severity:** minor • **Confidence:** low • **App:** client
- **User task:** a manager acting on "plans ready for a decision."
- **OBSERVED:** As `manager@acme.test`, the dashboard shows "PENDING REVIEWS 4 — Plans ready for a decision" and a "NEEDS YOUR REVIEW" card (`10-adversarial-qa--cli-dark-dashboard.png`); `/planning/reviews` is reachable and offers "Review in Scenario Simulator" links (`10-adversarial-qa--client-reviews.png`). But the manager role lacks `reviewRecommendations` (that capability is reviewer/admin only — `packages/api/src/rbac.ts:23`), so the manager cannot actually approve/reject; the manager's top nav also omits "Reviews" (which admins get).
- **INTERPRETATION:** Mixed signal: the manager is invited toward a decision they are not authorized to make. "Continue analysis" (edit/recompute) is legitimately theirs, but "NEEDS YOUR REVIEW" / "ready for a decision" phrasing over-promises for this role.
- **Recommendation:** For non-reviewer roles, reframe as "Awaiting reviewer sign-off" and drop decision-implying labels, or hide the decision-queue count for roles that cannot decide.

### 10-adversarial-qa-06 — Transient SSR page error after Export (likely dev/concurrency artifact)
- **Severity:** minor • **Confidence:** low • **App:** client
- **User task:** exporting a report.
- **OBSERVED:** Clicking "Export report" once, on an analysis that was being recomputed by a concurrent session, produced `[pageerror] Switched to client rendering because the server rendering errored: __webpack_modules__[moduleId] is not a function` and no banner rendered (`10-adversarial-qa--client-export-gate.png`). On the **stable** dashboard analysis I then ran Export three times cleanly: each returned a real Markdown "Decision Support Report" with no console errors, and the exports appeared in `/planning/reports` (`10-adversarial-qa--client-reports-populated.png`).
- **INTERPRETATION:** The error did not reproduce on clean, single-session runs; `__webpack_modules__ is not a function` is a known Next.js **dev-mode** HMR/stale-module symptom, and multiple audit agents were mutating the same records concurrently. I attribute this to the dev server under concurrent recompiles, not a production defect — but flag it so another reviewer can confirm/deny.
- **Recommendation:** Re-check under a single session / production build before treating as real; if reproducible there, harden the export server action's error boundary.

### 10-adversarial-qa-07 — "VIEW METHODOLOGY" CTA lands on the general product page, not a methodology section
- **Severity:** subjective • **Confidence:** medium • **App:** marketing
- **User task:** a buyer clicking "VIEW METHODOLOGY" from the hero expecting method detail.
- **OBSERVED:** The homepage hero secondary CTA "VIEW METHODOLOGY" links to `/product` (top of page), which explains the workflow and a "Deterministic math" proof section but has no anchor/heading named "methodology" (CTA enumeration; `10-adversarial-qa--mkt-product.png`).
- **INTERPRETATION:** Minor label/destination mismatch; the content exists on `/product` but the buyer is dropped at the page top rather than the relevant section. Defensible, hence subjective.
- **Recommendation:** Deep-link to the proof/method section anchor, or relabel to "See the product."

---

## What I tried to break and could NOT (verified working)

These are reported as evidence of robustness, not as filler:

- **No dead links / 404s.** Both crawlers: every internal `href` resolves (marketing → 6 routes all 200; client logged-in → all 200). Every marketing CTA maps to a real route (no `#` placeholders, no external links). Unknown routes return a proper 404 page ("PAGE NOT FOUND" with working "Go to dashboard"/"View analyses").
- **Auth boundary solid.** All 12 protected client routes + fabricated ids redirect to `/login` when logged out with **no protected-content leak**; a bogus analysis id while logged in shows a graceful "Analysis not found" page, no crash (`10-adversarial-qa--client-bogus-analysis.png`).
- **RBAC enforced in the UI.** As manager, `/planning/integrations`, `/planning/usage`, `/audit-log`, `/settings/team` all show "Access restricted"; as admin they render real data (`10-adversarial-qa--admin-*.png`).
- **Forms hardened.** Request-demo has a hidden `website` honeypot + `recaptchaToken` field; invalid email blocks submit (HTML5); `<script>`/`<img onerror>` inputs are **not** reflected as DOM nodes; valid submit → "Request received." Login wrong-password → `?error=invalid` "Invalid," no XSS. Forgot-password returns an identical neutral message for real and non-existent emails (**no user enumeration**). Account password-change submit stays **disabled** until valid (≥12 chars + match). New-analysis empty submit shows inline required-field errors.
- **No prohibited content observed.** No intern-vs-AI positioning, no agency positioning, no Slack claims, no unsupported integrations (only Jira, correctly labeled "available today"; GitHub/AI-usage explicitly "on the roadmap"), no fake customers/logos/testimonials, no invented usage metrics (usage page shows real metered `$0.00` spend and real call counts; audit log is real with payload hashes). Interns appear only as a legitimate staffing **resource** in capacity planning, never as an anti-AI comparison.
- **Illustrative data clearly labeled** everywhere ("ILLUSTRATIVE SAMPLE — FIXED DATA", "Illustrative figures", "Fixed illustrative numbers, shaped like the product's real output").
- **Scenario math is internally consistent.** All scenario cards have optimistic < expected < pessimistic for both cost and duration; no percentages > 100; confidence/risk in [0,1]; no optimistic > pessimistic inversions. Marketing hero figures ($3.9M / $3.4M / $5.6M; −$412k; Dec 12 / Feb / Jan 30) match the sample-analysis detail; 320/560 = 57% checks out.
- **No layout breakage.** Zero horizontal page overflow at 375×812, 320×568, or dark on any route (both apps); wide tables (capacity, sensitivity) reflow to stacked cards on mobile. Dark theme has good contrast with a working theme toggle.
- **Core authenticated CTAs work.** Export produces a real report and persists to Reports history; Recompute runs without error; review-queue link navigates to the correct analysis.
- **Clean consoles.** No console errors/warnings on any marketing route or any logged-in client route (only the standard React DevTools info line and, off the 404 route, the expected 404 resource error).

---

## Journeys tested

- Marketing crawl (logged out): home → product → sample-analysis → request-demo → safety → legal, all links + CTAs.
- Sample-analysis interactive walkthrough end-to-end (Plan the quarter → staged compute → ranked plans → methodology expand).
- Request-demo submission: empty, hostile (XSS + long + invalid email), and valid.
- Client logged-out auth probe across all protected routes + fabricated analysis id.
- Client logged-in crawl (manager) of dashboard, analyses, analysis detail, capacity, context, reviews, reports, settings, settings/team, account, legal.
- Admin-only pages as admin (integrations, usage, audit-log, team, context import).
- Authenticated CTAs: Export (Markdown, 3×), Recompute, Check-for-updates, review-queue → simulator, new-analysis form.
- Login (wrong password, XSS/SQL-shaped), forgot-password (real + junk email), account password-change validation.
- Responsive 375×812 + 320×568 and dark-theme sweeps of both apps.

---

## Limitations & uncertainty

- **Concurrency.** Multiple audit agents were mutating the shared database during my run: new analyses appeared (e.g. `cms5m7rrm…`), the dashboard workflow advanced from "4 of 6 steps" to "All steps completed," and pending-review counts changed between visits. Some observed states are transient, and finding 06's page error is plausibly a side effect of this. Cross-analysis comparisons were avoided where ids differed.
- **Dev servers, not production.** `net::ERR_ABORTED` on server-action POSTs and the `__webpack_modules__` error are dev-mode-shaped; I attribute them accordingly but cannot confirm production behavior.
- **Mutating CTAs exercised lightly.** I clicked Recompute/Export (which create records) but did not stress them or exercise Log-actuals/Invite/Review submission to avoid polluting shared demo data further; those flows are inferred functional from the audit log (`plan.recomputed`, `outcome.logged` events) rather than fully driven.
- **No screen-reader / full a11y pass.** I checked the logo's accessible name (aria-label "ARCHITECT" — the "A" is a mask image, so innerText reads "RCHITECT" but the label is correct) and HTML5 validation, but did not run axe or keyboard-only traversal; that is another reviewer's remit.
- **Contrast judged visually, not by ratio measurement.**

---

## Disagreement-risk notes (where other reviewers may reasonably differ)

- **Finding 01 severity.** A reviewer may call the capacity-board rounding "minor polish" rather than moderate, since no number is technically wrong. I rate it moderate because this product's entire pitch is "math a CFO can sign," so visible incoherence disproportionately hurts trust.
- **Findings 03 & 04.** Both are *defensible-by-design* (verified in source). A reviewer optimizing for factual honesty may argue they should stay exactly as-is; I argue honesty and legibility are compatible and the current UX under-communicates.
- **Interns.** Another reviewer might flag intern/mentor content as "intern-vs-AI" residue. I deliberately do **not**: interns appear only as a staffing resource among engineers/contractors/agents, never as an anti-AI comparison, which is legitimate capacity planning under the stated product constraints. I would push back on any recommendation to remove interns as a resource.
- **57% vs 77% vs 1.4x.** Someone may report the sample's 57% and the product's 77% as a contradiction. They are **not** — different datasets (marketing: 120 eng / 54 epics; product demo: small seeded backlog), each clearly labeled. The genuine issue (finding 02) is the *unit* switch (multiplier vs percentage), not the values.
- **Finding 06.** A reviewer who reproduces the export page error in a single clean session would rightly escalate it above "minor / likely dev artifact"; I could not reproduce it that way.
