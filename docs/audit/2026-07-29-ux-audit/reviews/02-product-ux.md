# ARCHITECT client app — Product UX review (02-product-ux)

**Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.**

Reviewer role: Product UX reviewer. Scope: the complete authenticated app at http://localhost:3000, evaluated primarily as `manager@acme.test`, with cross-checks as `reviewer@acme.test`, `finance@acme.test`, and `admin@acme.test`.

---

## Method

- Playwright (headless Chromium) against the running dev servers. All routes warmed once before judging anything speed-related; dev-only artifacts (on-demand compilation, Next.js dev overlay button, one `__webpack_modules__` hydration pageerror during warm-up) are attributed as dev-server noise, not product defects.
- Viewports: 1440x900 (primary), 768x1024 and 375x812 spot checks with programmatic horizontal-overflow detection. Light mode primary; dark mode spot-checked via `prefers-color-scheme` and the in-app theme switch.
- Stations walked end-to-end as manager: login (including a wrong-password attempt), first-run dashboard, "Load demo project", all `/planning` routes, context, capacity/absorption ceiling, new analysis (empty submit, pasted backlog, sample fill, structured/Jira tabs), analysis detail (scenario cards, technical details disclosure, sensitivity, recompute — run twice with overrides 1.5x reviewer capacity and 1.2x effort, plus an out-of-range scope probe), export (before and after approval), log actuals (invalid then valid), reviews queue, reports, integrations, usage, settings, settings/team, account (wrong current-password probe), audit log, legal, sign-out, forgot-password.
- Cross-role: reviewer (review panel; actually recorded an Approve decision with reason; audit log), finance (context import form), admin (integrations, usage, team management).
- Console errors and failed network requests captured on every script run (essentially clean apart from the dev-only items above; admin usage page shows the 2 failed AI calls I caused — see finding 04).
- Evidence: `docs/audit/2026-07-29-ux-audit/evidence/before/02-product-ux--*.png`. Source cited as supporting evidence only (`file:line`).

---

## Summary verdict

The planning engine underneath is genuinely honest and deterministic — overrides change results in explainable ways, infeasible plans say exactly why, calibration state is labeled, and there is no fake data anywhere. But a new manager cannot get from login to a defensible, exported staffing decision without outside help: the guided workflow drives them to a "Choose a route" step they lack permission to perform, never tells them that, and blocks export behind it with a misleading "Conflict" error. Around that dead-end, status labels contradict each other after approval, recomputed what-ifs pile up as indistinguishable duplicate analyses, and the one deliverable the product promises ("the document you show a client") is a wall of raw markdown that cannot be reopened later.

---

## Findings

### 02-product-ux-01 — Manager's guided workflow dead-ends: "Choose a route" and "Export report" both require a role the manager does not have, and the UI never says so
- **Severity:** blocker · **Confidence:** high · **App:** client
- **Affected task:** Core journey — login → staffing decision → exported report (workflow steps 5 and 6).
- **OBSERVED:** The manager dashboard states "Current: Choose a route. Pick the plan your team can defend." and links step 5 to `/planning/reviews` (`apps/client/src/app/dashboard/page.tsx:218-221`). Each queue row's only action, "Review in Scenario Simulator", links back to `/planning/analyses/[id]` (`02-product-ux--reviews-queue.png`). On that page as manager, the interactive controls are Recompute, Export report, Log outcome, Check for updates — there is no approve/reject/choose control; the ReviewPanel renders only with the `reviewRecommendations` permission, granted to reviewer and admin only (`apps/client/src/app/planning/analyses/[id]/page.tsx:98,264-266`; `packages/api/src/rbac.ts:23`). Clicking Export report as manager returns: "Conflict — This change conflicts with the current state of the data. Human review is required and unresolved. Final report export is blocked. GO TO REVIEW" (`02-product-ux--export-after.png`) — and "Go to review" loops back into the same circle. No page in the manager's path states that a reviewer or admin must decide, or offers a "request review" action. After I approved as `reviewer@acme.test`, the manager's workflow chip flipped to Completed and export succeeded (`02-product-ux--dashboard-post-approval.png`, `02-product-ux--export-success.png`).
- **INTERPRETATION:** Requiring an independent reviewer is a defensible governance design and consistent with the product's auditability values; the defect is that the workflow narrates the decision step as the manager's own task, then fails silently. A new manager stalls at step 5 with a queue of "Pending review" rows they cannot act on and an export error framed as a data conflict. Nothing in the product answers "who unblocks me?"
- **Recommendation:** On the analysis page and reviews queue, when the viewer lacks `reviewRecommendations`, show who can decide (list workspace reviewers/admins) and provide a "request review" action; rewrite the manager's step-5 copy ("Send to review" rather than "Choose a route"); replace the "Conflict" error with plain language ("A reviewer must approve this analysis before export — pending with Riley Reviewer").

### 02-product-ux-02 — After approval, status labels contradict each other on the same screen
- **Severity:** major · **Confidence:** high · **App:** client
- **Affected task:** Trusting the decision state; knowing what has been decided.
- **OBSERVED:** After the reviewer recorded Approve, the analyses list shows, in the same row, STATUS "Review required" and REVIEW "Approved" (`02-product-ux--analyses-list-post-approval.png`). The analysis detail header still reads "Created Jul 29, 2026, 12:44 AM · Review required" for both manager and reviewer, while the review panel on the same page reads "Current status: Approved" (`02-product-ux--detail-after-approval-header.png`, `02-product-ux--review-approved-final.png`).
- **INTERPRETATION:** For a product whose stated values are auditability and factual honesty, adjacent contradictory status labels are trust-destroying. The header/STATUS value appears to be a static analysis property that is never reconciled with review state.
- **Recommendation:** Derive one user-facing status; after a decision, header and list should read "Approved" (with decider and date).

### 02-product-ux-03 — What-if recomputes pile up as indistinguishable duplicate analyses with no version or override provenance
- **Severity:** major · **Confidence:** high · **App:** client
- **Affected task:** What-if exploration; comparing versions; approving the right plan.
- **OBSERVED:** Each "Recompute with overrides" creates a new top-level analysis. After two recomputes the list showed three rows all titled "Demo: deliver the client portal program with the current team and coding agents", distinguishable only by timestamp and a small confidence delta (`02-product-ux--analyses-list-after-recompute.png`). The recomputed analysis's own page nowhere displays the overrides that produced it (searched the full page text: the 1.5x reviewer-capacity override I applied appears nowhere; no "version", "parent", or "derived from" text). The reviews queue accumulates one "Pending review" entry per version with identical titles (`02-product-ux--reviews-queue.png`). The recompute itself is deterministic and legible — with reviewer capacity x1.5 the absorption-ceiling warning correctly disappeared from the new version (`02-product-ux--recompute-new-version-top.png`).
- **INTERPRETATION:** The engine's determinism is undermined by the presentation: an approver cannot tell baseline from variant, and the audit story loses the very thing that matters (which assumptions changed). A reviewer could plausibly approve the wrong version.
- **Recommendation:** Record and display applied overrides on the recomputed analysis ("v2 of <goal> — reviewer capacity x1.5"), link versions to their parent, and collapse versions under one analysis in list and queue.

### 02-product-ux-04 — The promoted "paste a backlog" path fails with "Unexpected AI response" in this environment
- **Severity:** major · **Confidence:** medium (in-environment observation is high; production attribution is uncertain) · **App:** client
- **Affected task:** First analysis from a real backlog — the product's headline promise ("Your first analysis takes about two minutes. Paste a backlog and get a ranked answer.").
- **OBSERVED:** `/planning/analyses/new`, goal filled, five realistic tickets pasted, Generate scenarios → red banner "Unexpected AI response — The AI service returned an output that could not be used. The AI model returned output that failed validation." (`02-product-ux--new-analysis-result-top.png`). Form input was preserved (good). No retry/alternative guidance is offered. The same submit via "Fill with a sample project" (which populates structured items, bypassing free-text interpretation) succeeded and redirected to results in ~1.1s. Admin usage page shows "FAILED CALLS 2" from my attempts (`02-product-ux--admin-usage.png`). Source: without an Anthropic key the LLM provider defaults to a mock (`packages/ai/src/llm/deployment.ts:75`); the error string maps LlmValidationError (`apps/client/src/app/api/v1/_lib/handler.ts:192`).
- **INTERPRETATION:** Likely an environment artifact (mock LLM) rather than a production defect — but this is the seeded demo environment the product ships for evaluation, and its golden path fails hard. The error copy is honest but terminal: it doesn't suggest the structured-items path or the sample, both of which work.
- **Recommendation:** Make the mock provider return a valid canned interpretation in dev/demo, or have the error suggest the working alternatives ("Try structured items, or load the sample project").

### 02-product-ux-05 — Export renders raw markdown inline and the exported report can never be reopened
- **Severity:** major · **Confidence:** high · **App:** client
- **Affected task:** Producing "the document you show a client" (workflow step 6).
- **OBSERVED:** After approval, Export report (Markdown) triggers no file download; the report is dumped as raw markdown text (`# Decision Support Report`, `> Decision support only...`, `## Explanation`) into the page below the form (`02-product-ux--export-success.png`). The Reports page then lists the export, but the row's only action is "View source analysis" — there is no link to view or re-download the exported document itself (`02-product-ux--reports-final.png`; row actions verified in DOM: the single anchor points to the analysis). Navigating away discards the rendered content.
- **INTERPRETATION:** The end deliverable of the whole funnel is a copy-paste wall of markup, and the "Export history" cannot produce the artifact it catalogs. For finance/exec consumption this falls short of the product's own framing.
- **Recommendation:** Download the file (and/or render it), and make each Reports row open its stored report content.

### 02-product-ux-06 — First-run experience opens on an unresolvable warning; the pricing alert repeats three times per analysis
- **Severity:** moderate · **Confidence:** medium (retry failure is likely environmental) · **App:** client
- **Affected task:** First impressions; trusting cost estimates.
- **OBSERVED:** Immediately after first login on a fresh workspace, the dashboard shows "Needs attention — Pricing update overdue... Refresh before relying on final cost estimates" (`02-product-ux--post-login-dashboard.png`). "Check for updates" fails: "Pricing could not be refreshed. Try again." (`02-product-ux--pricing-check-updates.png`); pricing refresh depends on an external pricing source (`packages/pricing/src/adapter.test.ts:18` references openrouter.ai), so the retry may fail only offline. On each analysis page the same condition appears three times: the "Data freshness" overview card, the "Needs attention" banner, and a red warning line exposing a raw ISO timestamp — "Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z)" (`02-product-ux--analysis-detail-top.png`).
- **INTERPRETATION:** Freshness honesty is a strength of this product; tripling the same alarm and shipping the demo seed pre-stale turns it into wallpaper, and the raw ISO string reads as a debug leak.
- **Recommendation:** Seed demo data with current pricing; show the alert once per page; format the timestamp ("fetched Jul 10, 2026"); if refresh cannot succeed in an environment, say why.

### 02-product-ux-07 — Capacity board contradicts itself: "Reviewer capacity required 0.0 h/wk" beside "demand 4.2 h/wk", and every row is 0% utilized
- **Severity:** moderate · **Confidence:** high (observed; interpretation medium) · **App:** client
- **Affected task:** Understanding the absorption ceiling — the product's flagship concept.
- **OBSERVED:** On `/planning/capacity` with the demo analysis loaded (`02-product-ux--planning-capacity.png`): the ceiling hero says "REVIEW HRS/WK DEMANDED (FULL AI) 4.2 / AVAILABLE 3.2 / +1.0 over"; the "Reviewer capacity" card at the bottom of the same page says "AVAILABLE HRS/WK 3.2, REQUIRED HRS/WK 0.0, MAX AI PACKETS/WK 1". The utilization table shows every role at 0.0 assigned hrs and 0% with an "under utilized" flag, with no explanation that assignment only exists after a route is chosen. Other rough edges on the same page: "RECOMMENDED INTERN RANGE 1" (a "range" that is one number), "Intern-suitable work available: 704.0 hrs/wk", and raw resource enums "ai agent (na)", "engineer (mid)".
- **INTERPRETATION:** "Required 0.0" (current assignments) and "demanded 4.2" (hypothetical full-AI load) are different quantities, but nothing on the page says so — a manager sees the flagship number contradicted a screen below it. An all-zero utilization table on a freshly loaded demo reads as broken rather than "no route chosen yet".
- **Recommendation:** Label the reviewer-capacity card's basis ("required by current committed plans: 0.0"), add an empty-state note to the utilization table ("no plan adopted yet — utilization appears after a route is chosen"), humanize resource labels, drop "(na)".

### 02-product-ux-08 — Internal identifiers and planner jargon leak throughout the decision surface
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected task:** Reading scenarios and recording a defensible decision.
- **OBSERVED:** Scenario cards carry machine IDs as subtitles ("engineer_only@1", "balanced_hybrid@0.7") and the badge "DOMINATED BY 1" with no explanation (`02-product-ux--scenario-cards.png`). The reviews queue shows "Recommended: balanced_hybrid" / "Recommended: ai_heavy" instead of the scenario's human name, plus legacy-flavored copy: "classic task recommendations open in the original review flow" (`02-product-ux--reviews-queue.png`). The sensitivity table's first column is snake_case ("effort_estimates", "reviewer_capacity") with an unexplained "FLIP MULTIPLIER" column (`02-product-ux--recompute-form.png`). In the review panel, "Override with a different option" reveals a free-text "SELECTED OPTION (PLAN OR TEMPLATE ID)" field requiring the reviewer to type an internal id, and REASON CODE asks a human to invent a "machine-readable category" freehand (`02-product-ux--review-override-selected.png`).
- **INTERPRETATION:** The methodology transparency is real, but the vocabulary is the engine's, not the buyer's. The override-by-typed-id pattern is error-prone precisely where errors are most costly (a recorded governance decision).
- **Recommendation:** Use scenario display names everywhere; tooltip/define "dominated" and "flip multiplier"; make override a picker over this analysis's scenarios; make reason code a select with an "other" escape; delete "classic/original flow" copy.

### 02-product-ux-09 — Scenario cost/duration triplets are unlabeled
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected task:** Choosing a number to budget and commit to.
- **OBSERVED:** Every scenario card shows three cost figures ("$45,187 · $85,611 · $166,780") and three durations ("16.83w · 27.27w · 45.79w") on a range bar with the middle value bold — with no labels stating what the three points are (`02-product-ux--scenario-cards.png`). The exported report does label them ("Expected cost $36215.14 (range $19195.13-$73280.26)"), and durations render inconsistently ("37w" vs "27.12w").
- **INTERPRETATION:** A manager defending a plan needs to know whether $85,611 is a median, a mean, or a P50-of-what; the card, the primary decision surface, never says. The export proves the semantics exist.
- **Recommendation:** Label the triplet on the cards (e.g. "optimistic / expected / pessimistic" or explicit percentiles) and normalize duration precision.

### 02-product-ux-10 — Assumptions section is a wall of 32 identical rows
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected task:** Reviewing what the analysis assumed (methodology transparency).
- **OBSERVED:** The Assumptions list renders "AI cost for DEMO-N: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9. — CALCULATED" thirty-two times, one per work item, burying the three genuinely distinct assumptions (rework probability, human-rate rework pricing, coordination overhead) below the fold (`02-product-ux--analysis-detail-full.png`, `02-product-ux--scenario-cards.png` top).
- **INTERPRETATION:** Transparency without aggregation becomes opacity; nobody will read row 19 of 32 identical lines, and real per-item differences would be invisible if they existed.
- **Recommendation:** Group identical assumptions ("32 work items: 30k in / 15k out tokens per effort hour...") and expand on demand.

### 02-product-ux-11 — Audit log identifies actors and targets by truncated internal IDs
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected task:** Auditing who did what — a stated core value.
- **OBSERVED:** `/audit-log` (as reviewer) lists events with Actor "cms5ilib" for actions performed by two different users (Morgan's password reset and Riley's review decision both display the same truncated 8-char prefix), Target as opaque ids ("cms5mchk" for a review decision — not the analysis id), and raw UTC ISO timestamps ("2026-07-29T05:03:00.611Z") while the rest of the app formats local time (`02-product-ux--audit-log-after-approve.png`).
- **INTERPRETATION:** An append-only log with payload hashes is the right instinct, but a reader cannot distinguish actors whose truncated ids collide, cannot follow a target to the thing it names, and gets no human time. As an audit surface it currently fails its reader.
- **Recommendation:** Show actor name/email, link targets to their objects with a type label, format timestamps consistently (keep ISO on hover/export).

### 02-product-ux-12 — Review panel accepts duplicate decisions and never shows the existing decision's substance
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected task:** Reviewer governance flow.
- **OBSERVED:** After the analysis was already "Current status: Approved", the full decision form remained enabled; I submitted a second Approve and the audit log recorded two `review.decision` events (05:02:06 and 05:03:00) (`02-product-ux--review-approved-final.png`, `02-product-ux--audit-log-after-approve.png`). The panel never displays who decided, when, or the recorded reason — only the bare status word. Submission feedback is a small button spinner; the first submission took several seconds with no other indication, which is how I came to double-submit.
- **INTERPRETATION:** Appending superseding decisions may be intentional, but the UI should present it as such ("Approved by Riley on Jul 29 — reason: ... / Record a superseding decision"), not as a fresh blank form implying nothing has happened.
- **Recommendation:** Show the latest decision (actor, date, reason) above the form; make a second submission an explicit "supersede" path.

### 02-product-ux-13 — Capacity and context are filed under "Settings"; primary nav hides the product's centerpiece
- **Severity:** moderate · **Confidence:** medium · **App:** client
- **Affected task:** Returning to the absorption ceiling / capacity board.
- **OBSERVED:** Primary nav for a manager is Dashboard / Analyses / Reports / Settings. `/planning/capacity` and `/planning/context` are reachable only via dashboard workflow chips or the Settings hub, and viewing the capacity board highlights "Settings" as the active nav item (`02-product-ux--dark-capacity.png`; mapping in `apps/client/src/components/app-shell.tsx:46-58`; the Settings hub labels capacity under "Workspace"). This is documented as deliberate ("The main navigation stays focused on the planning workflow; everything else lives here" — `/settings` page copy).
- **INTERPRETATION:** Defensible minimalism, but the absorption ceiling is the product's differentiating diagnostic and the thing a manager will want to re-check when arguing a plan; filing it under Settings signals "configuration", and the Settings highlight while reading a capacity analysis is disorienting.
- **Recommendation:** Consider promoting Capacity into primary nav (or a "Planning" group); at minimum, fix the active-nav mapping so capacity doesn't read as a settings page.

### 02-product-ux-14 — Password-change failure shows a contradictory double error
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected task:** Account maintenance.
- **OBSERVED:** On `/account`, submitting a wrong current password renders two stacked messages: "Sign-in required — Your session may have expired. Sign in again to continue." and "Current password is incorrect." The session was in fact valid (`02-product-ux--account-wrong-password.png`).
- **INTERPRETATION:** The generic UNAUTHORIZED banner fires alongside the specific field error; the first message is false and alarming.
- **Recommendation:** Suppress the session banner when the failure is a field-level validation.

### 02-product-ux-15 — Assorted microcopy and feedback polish
- **Severity:** minor · **Confidence:** high · **App:** client
- **OBSERVED:** (a) Dashboard review card: "Delivery target: Target not specified" — doubled label (`02-product-ux--dashboard-after-demo.png`). (b) "Load demo project" gives only a subtle button-state change for ~5s before the page content swaps; no narration of what was loaded (`02-product-ux--load-demo-immediate.png`). (c) On a fresh workspace the workflow chips already show "Company context — Completed" and "Capacity — Completed" from seed data before the user has seen either. (d) Reviews queue header copy "classic task recommendations open in the original review flow" references product history a new user cannot have. (e) Export report content shows analysis confidence 0.727 at top and scenario confidence 0.545 in the explanation without distinguishing them.
- **Recommendation:** Copy pass; add a brief "Demo project loaded" confirmation; consider "Prefilled from your company profile" labeling on pre-completed steps.

### Positives worth preserving (explicitly)
- Honest, deterministic engine behavior: overrides produce explainable changes (reviewer capacity x1.5 removed the absorption warning); infeasible plans get "what prevents this / what could make it work" with numbers; calibration state is labeled and updates (0 of 3 → 1 of 3 after logging an outcome, with "Outcome logged..." confirmation).
- Clean error handling at the edges: wrong password ("Invalid email or password."), empty new-analysis submit ("Goal is required."), native min/max validation on recompute scope and outcome cost, forgot-password anti-enumeration copy with expiry.
- Empty states are real sentences, access-restricted states name the role that can help, demo data is clearly labeled "Demo:", the legal disclaimer is persistent, and I found no fake customers, testimonials, invented metrics, or unsupported integrations anywhere in the client app.
- Responsive behavior is solid: no horizontal overflow at 768 or 375; tables restack into labeled cards on mobile (`02-product-ux--375-capacity-full.png`); dark mode works from both OS preference and the toggle.

---

## Journeys tested

1. Login: wrong password → error; correct login → first-run dashboard (manager).
2. First-run dashboard → "Load demo project" → populated workspace.
3. Navigation/IA across all `/planning` routes + settings/account/audit-log/legal as manager.
4. Context hub review (manager) and context import surface (finance).
5. Capacity board / absorption ceiling reading at 1440, 768, 375, dark.
6. New analysis: empty submit → validation; pasted backlog → AI failure; sample fill (structured items) → success ~1.1s; structured and Jira tabs inspected.
7. Analysis detail: scenario cards, technical-details disclosure, sensitivity table.
8. What-if recompute: invalid scope (blocked), reviewer capacity x1.5 and effort x1.2 (new versions, redirect observed), version pileup in list/queue.
9. Export before approval (blocked with "Conflict") and after approval (inline markdown; Reports history row).
10. Log actuals: negative cost (blocked), valid outcome (confirmation; calibration count advanced on next analysis).
11. Reviews: manager dead-end; reviewer approve with reason code (validation probe first), duplicate-decision probe, post-approval state as manager.
12. Audit log as manager (denied) and reviewer (event list).
13. Admin: integrations (Jira form), usage (spend vs caps), team management/invite form. Finance: dashboard/nav.
14. Sign out, forgot-password request.

## Limitations / uncertainty

- Dev servers: first-visit compile latency and the Next.js dev overlay were excluded from judgment; one hydration pageerror during warm-up is likely dev-only. Real-world latency of recompute/review actions couldn't be judged fairly.
- The LLM is the mock provider (no API key in this environment): finding 04's production behavior is unverified, and the pricing-refresh failure (finding 06) may be an offline artifact. Both are still the shipped demo experience.
- I could not test the email-dependent flows end-to-end (reset link, invitation accept) — no mailbox.
- No systematic accessibility audit (keyboard-only, screen reader, contrast measurement) — out of my scope; I noted only visible focus rings and role attributes in passing.
- Videos were not recorded (screenshots only).
- My double-approve (finding 12) began as my own automation navigating away mid-flight; I re-verified with patient waits before reporting.

## Disagreement-risk notes

- **01 severity:** Others may rate this major, arguing separation-of-duties is intentional and a manager "shouldn't" self-approve. I kept blocker because the UI actively narrates the step as the manager's task and provides no path, explanation, or requester action — the primary persona's journey fails without out-of-band knowledge.
- **04 attribution:** With a real Anthropic key the pasted-backlog path may work; a reviewer testing only the sample path may not see this at all.
- **05:** Some may consider inline markdown acceptable for an MVP whose consumers copy into their own docs; I judged it against the product's own "document you show a client" framing.
- **13 (IA):** The Settings-hub consolidation is documented as a deliberate design position; reasonable reviewers may defend it.
- **09:** The range-bar visualization may be judged sufficient without labels by reviewers who assume min/expected/max is obvious.
- The stale "Review required" header (02) could be argued to mean "this analysis type always requires review"; I judged it a contradiction because it sits beside "Approved" in the same table row and the same page.
