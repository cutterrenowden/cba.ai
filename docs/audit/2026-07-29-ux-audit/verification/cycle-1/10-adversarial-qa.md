# ARCHITECT UX/UI Audit — Adversarial QA Re-review (Verification Cycle 1)

**Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.**

Role key: `10-adversarial-qa`. Stance: assume every "done" claim is false until observed true in the running apps. Baseline: `../../reviews/10-adversarial-qa.md`. Special grant: `../../synthesis/backlog.md` (implementers claim every cycle-1 item done except BL-35 and BL-51).

---

## Method

All against the running dev servers (marketing `:3001`, client `:3000`), fresh Playwright sessions, evidence in `../../evidence/after/` prefixed `10-adversarial-qa--v1-`:

- **Warmed every route** (curl) before judging; dev-only artifacts (Next dev-tools badge, `[Fast Refresh]` logs) attributed to the environment, not the product.
- **Marketing crawl** (6 routes + 404): consoles, failed requests, every href fetched for status, full text dumps for string-level acceptance checks.
- **Staged sample run instrumented**: per-120ms polling of row states/spinners, completion order, CLS via `PerformanceObserver('layout-shift')`, computed bar geometry/colors/gradients in light AND dark, Skip and reduced-motion bypasses, `#methodology` deep link.
- **Client crawls as manager, reviewer, and admin**: 14 routes with consoles/titles; deep text dumps of dashboard, capacity, analyses, reviews, reports, and two analysis details (baseline + recomputed).
- **Real flows driven, not inferred**: manager export on a pending analysis (gate), banner CTA navigation, keyboard recompute with a MutationObserver on live regions, blank recompute (determinism), reviewer approve with reason code + rationale, manager export of the approved analysis, Markdown download, byte-comparison against the Reports re-download, audit-log row expansion.
- **Hostile inputs**: goal-only submit, empty submit, `-5` recompute multiplier, wrong login password, wrong current password on /account, `<script>`/`<img onerror>`/3k-char strings on request-demo.
- **axe** (`wcag2a wcag2aa wcag21a wcag21aa wcag22aa`) on all 6 marketing routes and 17 client route/role combinations, **light and dark** (54 scans), plus a sanity scan proving axe detects violations, plus a targeted `page-has-heading-one` run.
- **Measured contrast ratios** from rendered `getComputedStyle` colors (alpha-composited against effective backgrounds) for every element BL-02 names.
- **Responsive**: 375×812 and 320×568 overflow + console sweeps on both apps; header geometry at 360/375/390; target-size measurements for BL-31's four named controls.
- **Auth/404 regression probe** logged out + bogus ids.

Concurrent audit agents were mutating the shared DB during my run (new analyses/exports appeared mid-session); noted where it matters.

---

## Headline

I re-attacked both apps with the specific goal of catching false "done" claims. **47 of 48 claimed-done backlog items verify clean against every acceptance criterion I could exercise; 1 item (BL-46) fails one of its criteria** (no `h1` on the restricted audit-log state). All seven of my first-pass findings are resolved except the dev-mode SSR page error (06), which I reproduced exactly once in a clean single session and still attribute to the dev server. Zero WCAG A/AA axe violations remain anywhere in either theme — down from serious violations on every light-mode route in the first pass. No prohibited content appeared; no engine number changed (byte-identical blank-recompute replay; bucket sums exact to the dollar).

---

## Disposition of prior findings

### 10-adversarial-qa-01 — Capacity board mixed precision / mixed scope — **RESOLVED**
- **Fresh evidence** (`10-adversarial-qa--v1-cli-capacity.png`, `-capacity-dark.png`, text dump): tiles now read **4.15** and **+0.95 hrs/wk** — same precision as the prose ("3.2 review h/wk sustained vs 4.15 needed"); no "4.2"/"+1.0" anywhere on the page. The reviewer panel is labeled "REQUIRED BY COMMITTED PLANS (HRS/WK) 0" with "Review hours demanded by AI packets in committed plans — 0 until a plan is committed. The ceiling card above shows hypothetical full-AI demand instead." The utilization table carries "No plan committed yet — utilization reflects assigned work, so every row reads 0% until a plan is committed." The two quantities I flagged as visually contradictory are now explicitly scoped.

### 10-adversarial-qa-02 — Ceiling as multiplier vs percentage — **RESOLVED**
- **Fresh evidence**: homepage stat "1.4x" is now labeled "**VS. CURRENT MERGED OUTPUT**" and sits directly under the canonical sentence "Review capacity supports 57% of proposed AI output — 320 review h/wk sustained vs 560 needed." The definition sentence "**The absorption ceiling is the share of proposed AI output your review capacity can sustain.**" appears **byte-identical** (verified by exact string match on rendered `innerText`) on home, /sample-analysis (visible pre-run, without expanding anything), and /planning/capacity. The client analysis detail now says "Absorption ceiling: review capacity supports 77% of proposed AI output — 3.2 review h/wk sustained vs 4.15 needed." No surface introduces a third unit framing.

### 10-adversarial-qa-03 — "Confidence" means two things — **RESOLVED**
- **Fresh evidence** (detail dump, queue dump, export file): queue/list/dashboard say "**Overall confidence** 0.76 (Moderate)"; cards say "**Plan confidence** 0.60 (Low)"; the detail page shows the decomposition "Blend: 40% × inputs completeness (1.00) + 60% × plan confidence of the recommended option (0.60)." and a band legend ("Strong ≥ 0.85 · Moderate ≥ 0.70 · Low ≥ 0.50 · Insufficient below 0.50"). The export carries both labels plus the relation sentence. Numeric values unchanged (0.76/0.73 blends; 0.55–0.61 per-scenario).

### 10-adversarial-qa-04 — "Check for updates" silent no-op — **RESOLVED**
- **Fresh evidence**: the demo seed's pricing snapshot is now fresh — every surface shows "**Pricing current** — Model pricing was updated Jul 27, 2026" (2 days old; humanized, no ISO). The overdue banner and its button no longer occur on a seeded workspace, so the silent-no-op state I reported is gone. The outcome messaging is implemented in source with tests (`apps/client/src/lib/pricing-status-copy.ts:27-37` `pricingCheckNoNewerMessage` — "Checked — no newer pricing has completed. Estimates still use the … snapshot."; `apps/client/src/components/pricing-status-notice.tsx:96`). I could not exercise the overdue→check path in the running app because the trigger state no longer exists; runtime verification of that specific click is inherited from source + unit tests, flagged in limitations.

### 10-adversarial-qa-05 — Manager shown review affordances it cannot complete — **RESOLVED**
- **Fresh evidence** (dashboard/queue/detail dumps, `-v1-cli-export-blocked2.png`): dashboard now says "AWAITING REVIEWER DECISION" / "Your latest analysis is awaiting a reviewer or admin decision"; "Choose a route" and "Needs your review" are absent. The queue tells the manager "Decisions here are recorded by reviewers and admins. Your role can browse the queue … but cannot approve, reject, or override." The detail review panel states "Only a reviewer or admin can approve, reject, or override this analysis." The export gate names the responsible role instead of implying the manager should decide.

### 10-adversarial-qa-06 — Transient SSR page error (`__webpack_modules__[moduleId] is not a function`) — **UNCHANGED** (minor, still dev-attributed)
- **Fresh evidence**: in a **single clean session** (no concurrent tabs of mine), the first keyboard recompute produced `[pageerror] Switched to client rendering because the server rendering errored: __webpack_modules__[moduleId] is not a function`; the page recovered via client rendering and the new version was created correctly. An immediate identical re-run completed cleanly (announcement sequence "Recomputing…" → "Analysis updated — recomputed version loaded.", focus on the new version's header, no error). 1-of-2 reproduction on first-navigation-to-a-freshly-created-route is consistent with dev-mode on-demand compilation of new routes (other verification agents were concurrently hitting the server). Not observed anywhere else in ~60 route visits. Keep at minor/dev-attributed; re-test on a production build before treating as real.

### 10-adversarial-qa-07 — "VIEW METHODOLOGY" lands on generic /product — **RESOLVED**
- **Fresh evidence** (`-v1-sample-hashlanding.png`): the hero CTA now links to `/sample-analysis#methodology`; landing renders the result state with the "Methodology, assumptions, and full scenario detail" disclosure **open and in the viewport** (rect top ≈ 96px), O–E–P tables reachable without running the animation.

**Disposition: 6 resolved · 0 improved · 1 unchanged · 0 regressed.**

---

## Backlog acceptance-criteria verification (all claimed-done cycle-1 items)

Verdicts are against the running apps. "PASS*" = passes with a noted caveat.

| Item | Verdict | Evidence highlights (measured, not assumed) |
|---|---|---|
| BL-01 export gate | **PASS** (4/4) | "Export blocked pending review / A reviewer or admin must approve this analysis before the report can be exported." No "Conflict" text. "OPEN REVIEW QUEUE" navigates to `/planning/reviews` (URL verified). Dashboard copy permission-aware. Reviewer approve flow works (used for BL-05/07). |
| BL-02 gold ink | **PASS** (4/4) | Light capacity headline `rgb(131,103,26)` = **5.36:1**; analyses links 5.36; "Illustrative sample — fixed data" 5.36; recommended row 4.96; nav 10.37. axe: **zero** violations, all routes, light AND dark. Dark gold 8.84:1. |
| BL-03 stage bars | **PASS** (5/5) | Track 6px computed, `rgba(10,10,10,0.9)` in BOTH themes, 1px hairline border; fill `linear-gradient(rgb(138,109,28)→rgb(212,175,55)→rgb(232,207,106))`. Timing: row-completion deltas ≈ 896–1010ms (STAGGER 950), hold ≈ 440ms (450), strict order 1→6, 3 rows running at t≈3s. (Absolute click→result 8.8s includes ~1s click/instrumentation overhead; relative deltas match constants exactly and source constants are untouched.) Skip → 81ms; reduced-motion → 107ms. Worst fill-stop vs track 3.25:1. |
| BL-04 override lineage | **PASS** (4/4) | "Recomputed version — derived from "…" with overrides: Reviewer capacity ×1.5." + working parent link. List/queue rows carry RECOMPUTED + override chips + created timestamps; baselines don't. Blank recompute: "with no overrides (identical-input replay)" and scenario section **byte-identical** to parent. |
| BL-05 decision brief | **PASS** (5/5) | Downloaded `decision-brief-2026-07-29.md`: goal title, "Approved by Riley Reviewer … reason code: capacity_confirmed" + rationale, 0 JSON fences, all currency `$36,215`-style (regex: no `\$\d{5,}`, no trailing cents), "Ranked options — Recommended option first; remaining ordered by expected cost" with rank criterion stated, rank 1 = recommended. |
| BL-06 reports history | **PASS** (3/3) | Row: MARKDOWN · date · goal · "Balanced hybrid" · "Morgan Manager" · Download .md. Re-download **byte-equal** to the original export. No CUID cells. |
| BL-07 one status | **PASS** (3/3) | After approval: list "Approved" alone; header "Approved by Riley Reviewer on Jul 29, 2026, 5:23 AM"; "Review required" appears nowhere; fresh reload consistent. |
| BL-08 canonical ceiling | **PASS** (4/4) | Definition sentence byte-identical ×3 surfaces; 1.4x has inline baseline; "absorption ceiling" on detail constraint; no third framing. |
| BL-09 identifiers | **PASS** (4/4) | Queue: "Recommended: AI-heavy / Balanced hybrid / Engineer-led" (zero snake_case). Slugs only inside "Technical details" disclosures. Dominated badge: "BETTERED BY AI-HEAVY — 70% SCOPE ON COST, TIME, OR RISK". "Balanced hybrid"/"AI-heavy" match marketing verbatim. |
| BL-10 audit log | **PASS*** (4/4) | Actors "Riley Reviewer (reviewer@acme.test)" etc.; "Review decision" rows expand to "Approved — reason code: capacity_confirmed" + rationale text; no ISO timestamps; targets are typed links ("Analysis: <goal>"). *Residue: the one "company — seeded" row's target is still a bare CUID (new finding v1-04).* |
| BL-11 confidence labels | **PASS** (4/4) | See finding 03 above; export labels both + relation sentence; values unchanged. |
| BL-12 validation/AI copy | **PASS** (3/3) | Goal-only: "Add at least one work item — paste a backlog, enter structured items, or pull from Jira." (exact backlog string); "Unexpected AI response" absent. Genuine LLM failure: "The AI service could not turn the pasted backlog into work items, **and nothing was fabricated in its place**. Try Structured items or "Fill with a sample project" — both compute without the AI service." Goal preserved. |
| BL-13 async feedback | **PASS** (4/4) | Keyboard recompute: announcements "Recomputing — creating a new analysis version…" then "Analysis updated — recomputed version loaded."; focus lands on `#recomputed` header of the new version (not `<body>`); route-level `loading.tsx` skeleton exists; static notes carry no live-region roles (source: `ScenarioCandidateCard.tsx:180` comment; only Spinner + real async regions remain). |
| BL-14 mobile nav | **PASS** (3/3) | 375: monogram + theme toggle + one-line REQUEST DEMO + "Open navigation menu" (`aria-expanded` false→true, reveals /product + /sample-analysis). No header overflow at 360/375/390 (gaps 40–70px). /legal footer links /product + /sample-analysis. |
| BL-15 login theme/errors | **PASS** (3/3) | Light /login worst text ratio **5.36:1** (was 2.03); wrong password → `role="alert"` "Invalid email or password." at 6.52:1, both fields `aria-invalid="true"` + `aria-describedby="login-error"` (resolves); axe zero both themes. |
| BL-16 bucket costs | **PASS** (3/3) | "Cost breakdown — what's in the $7,159?": 8 buckets, 0+86+0+5,152+0+0+66+1,855 = **$7,159 exact**; human labels ("Reviewer time", "AI usage (tokens)", "Security review"); table present in export. |
| BL-17 capacity coherence | **PASS** (4/4) | One precision per card; empty-state + committed-basis labels; "704 hrs (total across backlog)"; derivation "1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk"; AI-packets gloss; no "(na)"; "Underutilized" one word; ceiling paragraph printed once. |
| BL-19 pricing UX | **PASS*** (AC1/2/4 observed) | Single "Pricing current" rendering; humanized date; fresh seed (Jul 27, 2 days old) → no overdue alarm on first login. *AC3 (check-outcome message) verified in source+tests only — the overdue trigger state no longer exists to click (limitation).* |
| BL-20 O–E–P vocabulary | **PASS*** (4/4) | Legend adjacent to first card ("optimistic – expected – pessimistic", bold-middle explained); flip-multiplier definition on page; "No flip within tested range" replaces bare N/A; sample spells out O–E–P. *Durations use one precision rule (≤2dp) but two unit renderings ("11.9w" cards vs "12.55 weeks" constraint prose) — cosmetic, noted.* |
| BL-21 rate card/budget/deadline | **PASS** (3/3) | Context hub: per-profile O/E/P rates ("$95 / $110 / $130 per hour" …), "Portal v2 initiative — $250,000", "Fall conference GA — Oct 1, 2026" — cross-checkable against the `labor_rates` sensitivity row. |
| BL-22 methodology CTA | **PASS** (2/2) | See finding 07. |
| BL-23 one decision-surface name | **PASS** (2/2) | Nav "Reviews" (admin/reviewer), H1 "Review queue", Settings-hub "Review queue", dashboard step "Reviewer decision", CTA "Review analysis". "Scenario Simulator" / "classic task recommendations" / "original review flow": absent from rendered UI and source. |
| BL-24 reason select/override picker | **PASS** (3/3) | `reasonCode` select: 6 defined + "Other (describe below)"; override reveals "Selected option" select of scenario display names; decision recorded (verified in expanded audit row). |
| BL-25 latest decision/supersede | **PASS** (3/3) | "Approved by Riley Reviewer on Jul 29, 2026 — reason: capacity confirmed" above the form; default post-approval state is "RECORD A SUPERSEDING DECISION" (no enabled blank form); submit disables while in flight. |
| BL-26 ceiling at decisions | **PASS** (3/3) | Detail states % + hours; dashboard "ABSORPTION CEILING" card links "Open capacity board"; on /planning/capacity **no** nav item is highlighted (Settings not falsely active). |
| BL-27 −$412k basis | **PASS** (2/2) | ""Naive plan" — the AI-heavy plan as budgeted. With rework and review overtime counted it realistically costs $4.3M, about $412k more than the recommended hybrid's $3.9M." Derivable on-page. |
| BL-28 contractor claim | **PASS** (2/2) | /product: "Engineer-heavy, AI-heavy, and hybrid mixes are ranked…" (no contractor); Contractor boost only inside the labeled sample. |
| BL-29 link underlines | **PASS** | Footer/prose links `text-decoration: underline` at rest; axe dark link-in-text-block: zero. |
| BL-30 progressbar names | **PASS** | axe `aria-progressbar-name`: zero on capacity/context/detail. |
| BL-31 target sizes | **PASS** | Measured at 375: header account link 24px, history rows 24px, "Fill with a sample project" 24px, footer "TRUST CONTROLS" 24px (6px pads). |
| BL-32 page titles | **PASS** | 14 distinct `document.title`s (Dashboard, Capacity board, Review queue, goal-text on detail, …). |
| BL-33 form-error wiring | **PASS** (2/2) | Empty goal: focus lands on `#goal`, `aria-invalid` + `aria-describedby="goal-error"`. Recompute `-5`: field-adjacent "Number must be greater than 0" wired via describedby; no triple-restatement banner. |
| BL-34 hero motion | **PASS** (3/3)* | "Pause animation" control pauses the gradient animation (playState `paused`, button toggles to "Play animation"); reduced-motion: `document.getAnimations()` empty. *Canvas offscreen rAF gating not re-measured (08's remit); no regression signal.* |
| BL-36 autocomplete | **PASS** | login `email`/`current-password`; demo form `name`/`email`/`organization`; honeypot `off`. |
| BL-37 deadline-bound seed | **PASS** (2/2) | "Demo: ship the client portal rebuild in 16 weeks": deadline rejections present ("Expected duration is 15.95w… beyond the 16-week target" family) and expected durations 11.46w ↔ 15.95w = **39% spread** (>25%). "Demo:" prefix intact. |
| BL-38 sample alternatives | **PASS** (2/2) | Result lists 4 scenarios; "Contractor boost — FEASIBLE" visible; both flip sentences visible (incl. the one referencing Contractor boost). |
| BL-39/40/41/42/47 | **PASS** | Only "reviewer-bound"; success card links sample analysis; branded 404 with 3+ recovery links + "Page not found" title; zero link-arrow affordances without anchors; "recomputes in seconds". |
| BL-43 copy mechanics | **PASS*** | "Underutilized", "FROM JIRA" (no "(OPTIONAL)"), "Delivery target: 12-week target" (no doubled label), deduped "Analysis not found", Pareto + naive glosses present. *Residue: two " - " spaced hyphens in analysis-detail prose (outside the item's cited scope) — new finding v1-03.* |
| BL-44 password error | **PASS** | Wrong current password → exactly "Current password is incorrect."; no session banner. |
| BL-45 skip links | **PASS** | Both apps: first Tab reveals visible "Skip to content"; Enter moves focus to `main#main-content`. |
| BL-46 audit-log a11y | **FAIL (1 of 2 ACs)** | `th scope="col"` on all 5 headers ✔. But the manager-restricted /audit-log has **no `h1`** (no headings at all — "Access restricted" is plain text); targeted axe run: `page-has-heading-one` violation, 1 node. (WCAG-tag scans pass because this rule is best-practice.) |
| BL-48 CLS | **PASS** | Full staged run CLS **0.000129** (< 0.005); detail line height reserved in all row states. |
| BL-49 dormant component | **PASS** | `interactive-grid-pattern.tsx` deleted (no file matches). |
| BL-50 link label | **PASS** | 11 `/planning/capacity` links on detail all read "Open capacity board"; zero imperative "Review capacity" links. |

Roll-up checks from the backlog: (1) axe zero serious light+dark ✔; (2) full manager journey with retrievable byte-equal artifact ✔; (3) labeled+announced recompute ✔; (4) canonical ceiling ×4 surfaces ✔; (5) sample-run timing/overlap/order/CLS/restyle ✔; (6) no engine number changed (byte-identical replay; bucket sums exact) ✔.

---

## NEW findings

### 10-adversarial-qa-v1-01 — Restricted audit-log state has no heading (BL-46 acceptance criterion fails)
- **Severity:** minor · **Confidence:** high · **App:** client
- **OBSERVED:** As manager, /audit-log renders "Access restricted / Only reviewers and administrators can read the audit trail…" with **zero heading elements** (`document.querySelector("h1") === null`; `h1,h2,h3` list empty). Targeted axe run reports `page-has-heading-one` (1 node). BL-46 explicitly requires "Access restricted" to be an `h1` and that rule to clear. The full-page dark surface itself looks correct (no light-gray slab; `10-adversarial-qa--v1-cli-audit-restricted-dark.png`).
- **Note:** WCAG-tagged scans pass because `page-has-heading-one` is an axe best-practice rule — this is the only claimed-done acceptance criterion in cycle 1 that verifiably fails.

### 10-adversarial-qa-v1-02 — "Awaiting review" vs "Pending review" for the same state
- **Severity:** minor · **Confidence:** high · **App:** client
- **OBSERVED:** The same lifecycle state renders as "Awaiting review" (analyses list STATUS, detail header, dashboard chip) and "Pending review" (review-queue STATUS column, review-panel "Current status:" chip). BL-07 successfully removed the "Review required"/"Approved" contradiction, but this two-name residue is exactly the class of drift BL-07/BL-23 targeted. Cosmetic; no factual conflict.

### 10-adversarial-qa-v1-03 — Spaced-hyphen residues in analysis-detail prose
- **Severity:** minor · **Confidence:** high · **App:** client
- **OBSERVED:** Two rendered strings still use " - " where the app's convention is an em dash: "Agent-heavy plans remain schedulable - their timelines stretch to fit review capacity - and are only rejected when…" (detail-page ceiling paragraph) and "…calibrates future effort and rework estimates - each analysis labels which of its assumptions are calibrated versus defaults." (Log actuals). BL-43's acceptance text scoped the check to sample/capacity surfaces (which are clean), so this is a residue, not an AC failure.

### 10-adversarial-qa-v1-04 — Audit-log seed event target is a bare CUID
- **Severity:** minor · **Confidence:** medium · **App:** client
- **OBSERVED:** The "company — seeded" audit row's target cell renders `cms5tu2ac0000sfe03a19u8ja` — un-linked, un-labeled — while every other row's target is a typed, linked object ("Analysis: <goal>", "Exported report"). BL-10's "never a bare truncated ID" was applied to actors and analysis/report targets but not this event type.

Also noted (below finding threshold): duration unit mix "11.9w" (cards) vs "12.55 weeks" (constraint prose) on one page — one precision rule, two unit renderings; queue-status chip color relies on text (fine); the bottom-left dev-tools badge in screenshots is Next.js dev-mode UI, not product.

---

## What I re-attacked and could NOT break (verified working)

- **No dead links/404s**: every marketing href 200 (incl. `#main-content`, `/sample-analysis#methodology`); client crawl clean; branded 404s on both apps with recovery links.
- **Consoles clean**: zero console errors/warnings on all marketing routes and all client routes across manager/reviewer/admin, light+dark, 1440/375/320 — except the expected 404-resource error on not-found pages and the one dev SSR error in finding 06.
- **Auth boundary**: all protected routes + fabricated ids → `/login`, no content leak; bogus id logged-in → graceful "Analysis not found".
- **Hostile inputs**: no XSS reflection as DOM nodes anywhere; oversized/hostile demo-form input rejected server-side WITH visible feedback naming the field ("Check these fields and retry: name."); valid submit succeeds; role field is now a select.
- **No prohibited content**: no fake logos/testimonials/metrics; no intern-vs-AI or agency framing; contractor claim removed from /product; roadmap items still labeled "On the roadmap"; illustrative labels intact everywhere.
- **Data consistency**: dashboard card = capacity board = analysis detail = bottleneck message (77%, 3.2 vs 4.15); marketing 57% (320/560) internally consistent and correctly a different labeled dataset; export figures match on-screen figures; bucket sums exact.
- **Responsive/dark**: zero horizontal overflow at 375/320 on every route tested in both apps; dark theme correct on all new UI (banner, chips, bucket tables, restricted states, stage bars).

## Journeys re-tested

Marketing crawl + 404; staged sample run ×3 (timed, dark, reduced-motion) + Skip + deep link; demo-form hostile + valid; manager login → dashboard → capacity → analyses → detail → blocked export → banner CTA → recompute (keyboard) → blank recompute; reviewer login → override picker → approve (reason+rationale) → status checks; manager export → download → Reports re-download (byte-compare); admin audit-log expansion; goal-only/empty/LLM-path new-analysis submits; recompute `-5`; wrong login password; wrong current password; mobile sweeps ×2 viewports ×2 apps; axe ×54 scans; auth probe.

## Limitations

- **Concurrency**: other verification agents were mutating the same DB (analyses, exports, and review decisions appeared during my run — e.g. exports at 5:18–5:19 by other sessions). Where identity mattered I pinned exact analysis ids. Finding 06's single reproduction may interact with concurrent dev-server compiles.
- **BL-03 absolute timing** measured with ~1s click/poll overhead; verdict rests on measured inter-row deltas (≈950ms), hold (≈440ms), strict ordering, and untouched source constants rather than the raw 7,350±100ms figure.
- **BL-19.3** (check-outcome message) not exercisable at runtime — the overdue state no longer exists in the seeded workspace; verified in source + unit tests only.
- **BL-34 canvas** offscreen rAF gating not re-measured (performance reviewer's remit); pause control and reduced-motion verified.
- **Dev servers, not production**: finding 06 and all latency observations carry the usual dev-mode caveat.
- Mutating flows exercised once each (one approve, three exports, three recomputes) to limit demo-data pollution.
