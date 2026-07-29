# ARCHITECT UX/UI Audit — Implementation Backlog (Synthesis)

Synthesis agent output, 2026-07-29. Inputs: all 10 reviewer reports (`../reviews/*.md`), research pack (`../research/recommendations.md`, `sources.md`), first-pass summaries, and direct source verification (`packages/core`, `packages/api`, `apps/client`, `apps/marketing`). Companion documents: `rejected-and-disagreements.md` (rejections, preserved disagreements, deferred items) and `business-logic-register.md` (engine/product-decision items — **no backlog item below changes a core product calculation**).

Reviewer keys: 01 marketing-ux · 02 product-ux · 03 vp-eng-buyer · 04 cto-skeptic · 05 cfo-buyer · 06 vc-category · 07 accessibility · 08 performance-motion · 09 content-ia · 10 adversarial-qa.

## Priority definitions

- **P0** — high-confidence blockers (core journey fails or a standards failure spans the whole product).
- **P1** — high-confidence majors.
- **P2** — moderates supported by 2+ independent reviewers OR by authoritative standards/research (citation given per item).
- **P3** — low-risk, clearly beneficial minors.
- Everything else: see `rejected-and-disagreements.md`.

## Counts

| Priority | Count |
|---|---|
| P0 | 2 |
| P1 | 14 (incl. 1 stakeholder-mandated item) |
| P2 | 22 |
| P3 | 13 |

## Cycle-1 scope

**In scope:** all P0 + P1 + P2 (BL-01 … BL-38), plus P3 items BL-39 … BL-50 (each is a trivially safe copy/CSS/attribute change).
**Out of cycle 1:** BL-51 (P3, small logic addition — cycle 2), everything in the deferred list of `rejected-and-disagreements.md`, and every item in `business-logic-register.md` pending product-owner decision.

**Explicitly OUT of scope for cycle 1** (see companion docs for reasons):
- Any change to engine calculations (reviewer-cost scope scaling, coordination averaging, confidence formula, rejection thresholds) — register items.
- Any RBAC/permission change (finance access to Usage/audit log; manager review rights; "request review" notification workflow) — register items.
- Marketing hero replacement/redesign; customer logos/testimonials/trust band; published pricing; self-serve trial CTA.
- Demo reseed at 120-engineer scale; second demo dataset; contractor scenario template in the engine.
- Shortening the sample-analysis staged run or altering its timing/overlap logic (conflicts with the BL-03 stakeholder mandate).
- PDF export; capacity promotion into primary nav; mobile static hero diagram; mock-LLM canned-response tooling; production performance optimization (verify on a production build first).

## Cross-app items (must be decided once and applied everywhere)

- **BL-08 — canonical absorption-ceiling presentation** (marketing home, /sample-analysis, client capacity board, analysis detail, export). One canonical form; see item.
- **BL-02 — light-theme gold ink token** (identical token change in `apps/marketing/src/app/globals.css` and `apps/client/src/app/globals.css`).
- **BL-09 — scenario family display names** shared marketing ↔ product ("AI-heavy", "Balanced hybrid", "Engineer-led", …), long descriptors as subtitles.
- **BL-29 (link underlines), BL-31 (target sizes), BL-36 (autocomplete), BL-45 (skip links)** — same pattern in both apps.
- **BL-20** — O–E–P convention must be expanded at first use on the marketing sample page AND labeled on client scenario cards with identical vocabulary ("optimistic / expected / pessimistic").

---

# P0

## BL-01 — Manager review-gate dead-end: honest export-block message, live CTA, permission-aware workflow copy
- **Priority:** P0 · **Apps:** client
- **Sources:** 02-product-ux-01 (blocker), 03-vp-eng-buyer-04 (major), 09-content-ia-01 (major), 04-cto-skeptic-10 (minor), 05-cfo-13b (minor), 10-adversarial-qa-05 (minor) — 6 independent reviewers.
- **User task:** manager completes login → staffing decision → exported report (the primary demo persona's core journey).
- **Constraint note:** the review gate itself (separation of duties) is intentional and preserved. Fix is presentation/copy only. Granting manager review rights or adding a "request review" notification feature are register items.
- **Direction:**
  - `apps/client/src/components/planning/ui/banner.tsx` (~line 67): when a domain-specific message exists (from `packages/core/src/safety.ts:184`), suppress the generic "Conflict — This change conflicts with the current state of the data." headline/description. Lead with: "Export blocked pending review — a reviewer must approve this analysis first."
  - `apps/client/src/app/planning/analyses/[id]/ExportPanel.tsx:45-46`: `actionHref="#review-panel"` is dead for managers (`ReviewPanel.tsx:41` renders only with `reviewRecommendations`; `packages/api/src/rbac.ts:23`). When the viewer lacks the permission, point the CTA at `/planning/reviews` or replace it with static text naming who can decide ("Awaiting review by a reviewer or admin").
  - `apps/client/src/app/dashboard/page.tsx` (~218-221, ~276): make workflow step 5 and the "NEEDS YOUR REVIEW" card permission-aware — for non-reviewer roles render "Send to review / Awaiting reviewer decision", not "Choose a route" / "Needs your review".
  - On the analysis page and reviews queue, when the viewer lacks `reviewRecommendations`, state which roles can decide.
- **Acceptance criteria (verifier checks in running app as manager@acme.test):**
  1. Clicking EXPORT REPORT on a pending-review analysis: the strings "Conflict" and "conflicts with the current state of the data" are ABSENT; a sentence stating a reviewer/admin must approve is PRESENT.
  2. The banner's action either navigates (URL changes to `/planning/reviews`) or is not a link; no click leaves scroll position and URL unchanged.
  3. Manager dashboard contains neither "Choose a route" nor "Needs your review" for review-gated analyses; it contains copy naming the reviewer/admin role.
  4. As reviewer@acme.test, the review panel and existing approve flow are unchanged (regression check).

## BL-02 — Light-theme gold ink fails WCAG contrast product-wide (2.10:1) — introduce a light-theme text-gold token
- **Priority:** P0 · **Apps:** both
- **Sources:** 07-accessibility-01 (major; axe: serious `color-contrast` on 6/6 marketing + 17/17 client routes in light mode), 01-marketing-ux-02 (major). Standards: WCAG 2.2 SC 1.4.3 (research B1, sources S1/S3).
- **User task:** reading the absorption-ceiling result, honesty labels ("ILLUSTRATIVE SAMPLE — FIXED DATA"), nav, and table links in the default light theme.
- **Direction:** both apps share `--color-gold: 212 175 55` for light and dark (`apps/marketing/src/app/globals.css:7,23`; `apps/client/src/app/globals.css:7,20`). Add a light-theme gold **text** token (darkened gold/bronze in the ~#8a6d1c region, ≥4.5:1 on white and on `--color-surface-container-low` 246 246 246) used wherever gold renders text in `:root` (light); keep `212 175 55` for dark-mode text and for non-text fills/borders/buttons in both themes (black-on-gold buttons already pass). Preferred mechanism: split `--color-gold` into `--color-gold` (accent/fills) and `--color-gold-ink` (text), mapping `text-gold` utilities to the ink token; do not fix per-screen.
- **Acceptance criteria:**
  1. Measured contrast of the light-mode capacity headline ("Supports NN% of proposed AI output"), the "ILLUSTRATIVE SAMPLE — FIXED DATA" label, active-nav item, and analyses-table links ≥ 4.5:1 (computed from rendered `getComputedStyle` colors).
  2. axe (`wcag2aa`) reports **zero** `color-contrast` violations on all 6 marketing routes and 17 client routes in light mode.
  3. Dark-mode gold text still measures ≥ 4.5:1 (was 9.99:1 — must not regress).
  4. The "Balanced hybrid" recommended row on marketing home (light) ≥ 4.5:1 on its `#f6f6f6` background.

---

# P1

## BL-03 — MANDATED (stakeholder requirement): sample-analysis loading-stage progress bars restyle
- **Priority:** P1 (stakeholder mandate — included regardless of reviewer findings) · **Apps:** marketing
- **Sources:** stakeholder requirement (this synthesis's brief). Related reviewer context: 01/07/08 all praise the staged run; 08-performance-motion-03 separately notes row bounce (see BL-48).
- **User task:** watching the six-stage sample-analysis run on /sample-analysis.
- **Direction:** `apps/marketing/src/components/sample-demo.tsx`, `StageRow` (lines ~122-133):
  - Make each bar slightly thicker: track `h-1` → `h-1.5` (or `h-2` if `h-1.5` reads under 2px with the border).
  - Darker near-black track: replace the transparent/bordered track with a near-black fill (e.g. `bg-neutral-950/90` dark-and-light-safe, or a dedicated token); keep a hairline border so the track remains visible against the black background in dark mode.
  - Richer metallic-gold fill: replace flat `bg-gold` with a restrained metallic gradient (e.g. `bg-gradient-to-r from-[#8a6d1c] via-[#d4af37] to-[#e8cf6a]`); keep the done-state dimming (`/60` equivalent) so completed bars stay quieter than the running bar.
  - **Do NOT touch** `STAGGER_MS`, `STAGE_MS`, `STAGE_HOLD_MS`, `PROGRESS_TICK_MS`, `rowProgress()`, or the run/hold/skip/reduced-motion logic — overlapping asynchronous starts and strictly ordered completion must be preserved exactly.
  - Keep the effect restrained and readable in light AND dark modes (verify both).
- **Acceptance criteria:**
  1. Rendered track height > previous 4px box (border+h-1) — computed height ≥ 6px; track background luminance reads near-black in BOTH themes (measured background-color is within the near-black range, not white/transparent, in light mode).
  2. Fill is a gradient (computed `background-image` contains `linear-gradient`) containing gold-family stops; no flat single-color fill while running.
  3. Timing unchanged: total run duration still `STAGGER_MS * 5 + STAGE_MS` (= 7,350ms) ±100ms measured click→result; rows still overlap (at t≈3s, ≥2 rows simultaneously in "running") and complete strictly in order 1→6.
  4. Skip and reduced-motion bypass still work (Skip → result < 500ms; `prefers-reduced-motion: reduce` + click → result immediately).
  5. In light mode, running-bar fill vs track contrast ≥ 3:1 (WCAG 1.4.11 non-text).

## BL-04 — Recomputed what-if versions must display their overrides and parent lineage
- **Priority:** P1 · **Apps:** client
- **Sources:** 02-product-ux-03 (major), 03-vp-eng-buyer-02 (major), 06-vc-category-03 (moderate), 09-content-ia-18 (minor) — 4 reviewers.
- **User task:** what-if exploration; reviewer approving the right version; audit story ("which assumptions changed").
- **Direction:** the data already exists server-side — `runEnginesAndPersist` receives `parentId` and `overrides` (`packages/api/src/planning.ts:560-572`); this is presentation + persistence surfacing, not engine change. Render on the recomputed analysis header: "Recomputed from [parent link] with reviewer capacity ×1.5" (list every non-empty override); add an override chip/line to the analyses list row and decision-queue row (plus created timestamp in the queue — 09-content-ia-18); include the override set in the exported report (coordinates with BL-05).
- **Acceptance criteria:**
  1. Recompute the demo analysis with REVIEWER CAPACITY MULTIPLIER = 1.5: the resulting analysis page contains the text "1.5" adjacent to a reviewer-capacity label, and a working link to the parent analysis (URL of the source analysis).
  2. `/planning/analyses` shows the derived row visually distinguished from the baseline (version/override chip present on the derived row, absent on the baseline).
  3. `/planning/reviews` queue rows show a created timestamp and the same version/override marker; two versions of the same goal are no longer textually identical rows.
  4. A blank-override recompute is labeled as a recompute (parent link) with "no overrides" — determinism unaffected (byte-identical scenario section, per 04's test).

## BL-05 — Export: produce a human-readable decision brief (keep JSON export separate)
- **Priority:** P1 · **Apps:** client
- **Sources:** 03-vp-eng-buyer-01 (major), 02-product-ux-05 (major), 05-cfo-12 (moderate), 06-vc-category-05 (partial) — 4 reviewers.
- **User task:** "the document you show a client" / "math a CFO can sign" — the funnel's end deliverable.
- **Direction:** rework the Markdown export renderer (server side of `ExportPanel.tsx` / export route): title = analysis goal; metadata block = export date, exporter, approver + decision date + reason (from review decision), version lineage + overrides (BL-04); formatted currency ("$36,215", not "$36215.14"); "Ranked options" actually ordered by rank with the recommended option first and rank criterion stated; assumptions rendered as grouped prose (dedupe per BL-18), not raw JSON fences; sensitivity as a table with the flip-point sentence; include per-bucket cost table (BL-16); scenario display names not CUIDs. Render the markdown (or trigger a file download) instead of dumping raw source inline; keep a separate JSON format option unchanged for machines.
- **Acceptance criteria:**
  1. Exported Markdown for an approved analysis contains: the analysis goal text, the approver's display name, an approval date, and the reason code — all ABSENT today.
  2. Zero fenced raw-JSON blocks in the Markdown export (JSON stays available via the JSON format option).
  3. All dollar amounts in the export match `Intl.NumberFormat` en-US formatting (regex `\$\d{1,3}(,\d{3})*` and no `\$\d{5,}` or trailing `.\d{2}` unformatted forms).
  4. "Ranked options" lists the recommended option first; the section states the ranking criterion.
  5. The export is presented rendered or as a downloaded `.md` file — not raw `#`/`>` markup pasted inline as plain text.

## BL-06 — Reports history must serve the exported artifact and show human-readable columns
- **Priority:** P1 · **Apps:** client
- **Sources:** 03-vp-eng-buyer-03 (major), 02-product-ux-05 (major), 05-cfo-12, 06-vc-category-04, 04-cto-skeptic-07 — 5 reviewers.
- **User task:** retrieving the approved artifact after the session; auditing export history.
- **Direction:** store the exported content (or regenerate deterministically from the stored analysis + format) and add a "View / Download" action per `/planning/reports` row. Replace the RECOMMENDATION column's CUID with the recommended option's display name; show the analysis goal and exporter identity.
- **Acceptance criteria:**
  1. After exporting, navigating away, and returning to `/planning/reports`, the row for that export opens/downloads the exported document (content matches what was rendered at export time).
  2. No cell in the Reports table displays a bare CUID (regex `^c[a-z0-9]{20,}$` matches zero visible cells).
  3. Each row shows: format, exported date, analysis goal, recommended-option display name, exporter name.

## BL-07 — One user-facing status: reconcile "Review required" vs "Approved"
- **Priority:** P1 · **Apps:** client
- **Sources:** 02-product-ux-02 (major), 09-content-ia-08 (moderate), 04-cto-skeptic-11 (minor), 03-vp-eng-buyer-09 (partial) — 4 reviewers.
- **User task:** scanning which plans are cleared to use; trusting the decision state.
- **Direction:** derive one displayed lifecycle status from analysis state + latest review decision: Draft / Awaiting review / Approved (by X on date) / Rejected / Overridden. Apply to the analyses list STATUS column, the analysis detail header ("Created … · Review required" must reflect review state), and the dashboard chips. Keep "review-gated" as a *gate description* in explanatory copy only, never as a status value beside "Approved".
- **Acceptance criteria:**
  1. After a reviewer approves: the analyses list row shows a single non-contradictory status ("Approved"); the strings "Review required" and "Approved" never appear in the same row.
  2. The analysis detail header of an approved analysis contains "Approved" and does NOT contain "Review required".
  3. The header updates on the reviewer's own page after submit (fresh load shows consistent header + panel state).

## BL-08 — Canonical absorption-ceiling presentation (cross-app decision)
- **Priority:** P1 · **Apps:** both
- **Sources:** 06-vc-category-01 (major), 01-marketing-ux-05, 03-vp-eng-buyer-08, 04-cto-skeptic-12, 05-cfo-11 (partial), 09-content-ia-05, 10-adversarial-qa-02 — **7 reviewers, the most-repeated finding in the audit.**
- **User task:** understanding and repeating the product's flagship concept across homepage → sample → product.
- **Canonical form (proposed):** **"Review capacity supports N% of proposed AI output — X review h/wk sustained vs Y needed."** (percentage-of-proposed-AI-demand + the hours ledger.)
  **Justification:** (1) it is what the engine computes and already says (`packages/core/src/plan/capacity.ts` `maxAiThroughputMultiplier`, bottleneck message "Review capacity supports NN% of the review load full agent execution … would create"); (2) both denominators are visible and auditable (the hours); (3) the sample already uses it (57%, 320/560); (4) the homepage's "1.4x" has a different, invisible denominator (*current merged output*, `apps/marketing/src/lib/sample-analysis.ts:71` `ceilingVsCurrentOutput`) that appears nowhere else and cannot be derived from anything on the page.
- **Direction:**
  - Marketing home (`apps/marketing/src/app/page.tsx:102-110`): either restate the stat in the canonical % + hours form, or keep the multiplier WITH its baseline inline in the same line ("1.4x current merged output — capped by 320 senior review h/wk") AND add the canonical sentence. Never a bare multiplier.
  - /sample-analysis: surface the two-sentence ceiling definition (currently buried in the collapsed methodology) above or at the result; use the identical definition sentence as home.
  - Client capacity board and analysis detail: keep "Supports NN% of proposed AI output" and attach the same definitional clause at first use; use the term "absorption ceiling" in the analysis-detail constraint callout so the marketing term maps (06-vc-category-06 partial).
  - Values 57% (marketing fixed sample) and 77% (demo tenant) are different datasets — NOT to be "fixed"; only the framing/units unify (per 06 and 10's explicit disagreement notes).
- **Acceptance criteria:**
  1. On marketing home, the first occurrence of "1.4x" (if retained) is immediately followed in the same sentence/stat by its baseline ("current merged output" or equivalent); grep of rendered page shows no bare "1.4x ABSORPTION CEILING" without a stated denominator.
  2. One identical definition sentence (word-for-word) appears on: home, /sample-analysis (visible without expanding the methodology), and /planning/capacity.
  3. The phrase "absorption ceiling" appears on the client analysis detail page attached to the reviewer-capacity constraint.
  4. No surface introduces a third unit framing; every ceiling number is adjacent to either "% of proposed AI output" or an explicit multiplier baseline.

## BL-09 — Humanize identifiers on decision surfaces; shared scenario display names (cross-app)
- **Priority:** P1 · **Apps:** both (mostly client)
- **Sources:** 09-content-ia-04 (major), 02-product-ux-08, 03-vp-eng-buyer-12, 04-cto-skeptic-07, 05-cfo-13, 06-vc-category-04, 09-content-ia-09 — 6 reviewers.
- **User task:** choosing between scenarios; reading export history; presenting to non-engineers.
- **Direction:**
  - Decision queue (`review-queue-table.tsx`): "Recommended: balanced_hybrid" → the scenario's display name.
  - Scenario cards: move slugs (`ai_heavy@0.7`) into the "Technical details" disclosure; keep display name + scope subtitle ("Balanced hybrid — 70% scope").
  - "DOMINATED BY 1" → "Bettered by <scenario display name> on cost and time" (badge or tooltip); keep "PARETO OPTIMAL" but add a one-line gloss (BL-43 handles glosses).
  - Establish stable scenario *family* display names shared with marketing ("AI-heavy", "Balanced hybrid", "Engineer-led", "Intern pod", future "Contractor boost"); long descriptors ("Split execution: AI-suitable share to agents…") become subtitles (09-content-ia-09).
  - Reports column: covered by BL-06. Audit log: covered by BL-10.
- **Acceptance criteria:**
  1. `/planning/reviews` queue rows contain no snake_case tokens (regex `[a-z]+_[a-z]+` matches zero visible queue cells).
  2. Scenario cards show no `@`-suffixed slug outside an expanded Technical details disclosure.
  3. Every "dominated" badge names the dominating scenario by display name (no bare array index).
  4. At least the recommended scenario's display-name family term on a client demo analysis matches a marketing scenario family term verbatim.

## BL-10 — Audit log attribution and review-decision visibility
- **Priority:** P1 · **Apps:** client
- **Sources:** 04-cto-skeptic-01 (major), 02-product-ux-11 (moderate), 03-vp-eng-buyer-12, 05-cfo-12, 06-vc-category-04 — 5 reviewers.
- **User task:** "who approved this plan, when, and why" — the product's stated governance purpose.
- **Direction:** `/audit-log` table: resolve actor ID → display name + email (full ID on hover/expand); resolve target → linked object with a type label (never a bare truncated ID — the 8-char truncation currently collides all seeded users to `cms5ilib`); format timestamps in local time consistent with the rest of the app (ISO retained on hover/export). Make `review.decision` rows expandable to show decision, reason code, and rationale (they are recorded but never viewable — /safety promises "record rationale, inspect audit history"). Surface the latest decision (actor, date, reason) on the analysis page itself (coordinates with BL-25).
- **Acceptance criteria:**
  1. Two different seeded users' actions display two different actor strings (names/emails), not an identical truncated ID.
  2. A `review.decision` row can be expanded to reveal the decision value, reason code, and rationale text entered at approval.
  3. No visible timestamp in the audit table is a raw ISO-8601 string with milliseconds+Z (format matches the app's standard local format).
  4. Target cells link to (or name) the object; clicking a review-decision target reaches the relevant analysis.

## BL-11 — Confidence disambiguation: label analysis vs scenario confidence everywhere both appear
- **Priority:** P1 · **Apps:** client
- **Sources:** 04-cto-skeptic-02 (major), 05-cfo-07, 06-vc-category-05, 09-content-ia-14, 10-adversarial-qa-03, 03-vp-eng-buyer-05 (partial), 02-product-ux-15e — 7 reviewers.
- **Constraint note:** the blend (0.4 × context completeness + 0.6 × scenario confidence, `packages/api/src/planning.ts:584-588`) is deterministic and verified working-as-designed — see register item BLR-03. **Do not change the formula.** This item is labeling only.
- **Direction:** wherever the analysis-level number renders (analyses list, dashboard, decision queue, export header) label it "Overall confidence" with an info-tip/decomposition ("40% inputs completeness × 1.00 + 60% plan confidence × 0.55"); label card-level values "Plan confidence". In the export, the two numbers (e.g. 0.727 header vs 0.545 explanation) must carry their distinct labels; define the Low/Moderate bands once (info-tip or legend).
- **Acceptance criteria:**
  1. The decision queue and scenario cards no longer show the bare word "Confidence" for two different measures: queue/list say "Overall confidence", cards say "Plan confidence" (or equivalent distinct pair).
  2. The exported report labels both values distinctly and includes one sentence stating the relationship.
  3. An info-tip or adjacent text defines the 0–1 scale bands (thresholds for Low/Moderate/High) on at least the analysis detail page.
  4. The numeric values are unchanged (no engine change).

## BL-12 — New-analysis validation and honest AI-failure copy
- **Priority:** P1 · **Apps:** client
- **Sources:** 09-content-ia-02 (major — goal-only submit yields "Unexpected AI response"), 02-product-ux-04 (major, env-attributed), 04-cto-skeptic-09 (moderate) — 3 reviewers.
- **Dev-environment classification (per brief):** "make the mock LLM work" is NOT a backlog item (see register BLR-13). The *error copy* and the *missing validation* are real product defects regardless of environment: a missing-input condition is reported as an AI malfunction.
- **Direction:**
  - Pre-validate before invoking the LLM path: goal present but zero work items → field-level message "Add at least one work item — paste a backlog, enter structured items, or pull from Jira." (validation layer, e.g. `payload.ts` alongside the existing "Goal is required.").
  - Genuine LLM failure (`apps/client/src/app/api/v1/_lib/handler.ts:192` LlmValidationError mapping): keep the honest no-fabrication behavior (preserve!), but the banner must offer next steps: "Try structured items or the sample project — both compute without the AI service", plus a retry.
  - Optionally surface `llmMeta.workItemSource` as a chip on the analysis ("Structured input — no LLM used" / "Normalized by <model>") — 04-cto-skeptic-09; low-risk, data already stored.
- **Acceptance criteria:**
  1. Submitting goal-only (no work items): the response is a validation message naming work items; the strings "Unexpected AI response" and "AI model" are ABSENT.
  2. A genuine/mocked LLM failure banner names both working alternatives (structured items, sample project) and preserves form input.
  3. No path fabricates work items on LLM failure (regression: behavior 04 verified must remain).

## BL-13 — Async feedback for generate/recompute: visible computing state, kept focus, live-region announcements
- **Priority:** P1 · **Apps:** client
- **Sources:** 07-accessibility-03 (major; WCAG 4.1.3, 2.4.3), 04-cto-skeptic-06 (moderate — blank analysis page after generate), 07-accessibility-14 (minor — inverted live-region strategy) — standards-backed (S1; research C3/E1).
- **User task:** the product's central loop — generate scenarios and recompute what-ifs — for keyboard/screen-reader and all users.
- **Direction:**
  - Recompute: after submit, do not reset scroll to top or drop focus to `<body>`; keep/restore focus on the button or move it to the new version's heading; announce "Recomputing…" then "Analysis updated (version N)" via a polite live region.
  - Generate scenarios: the analysis route must never render an empty shell for an in-flight analysis — show an explicit computing state (skeleton matching the final layout per NN/g S19, or stage-labeled progress) and poll/stream to completion; announce start and completion.
  - Remove `role="status"`/`aria-live` from the static timeline notes and pricing banner (07-accessibility-14) so real announcements aren't diluted.
- **Acceptance criteria:**
  1. Keyboard-only recompute: after completion `document.activeElement` is not `<body>`, and `scrollY` is within the recompute/result region (not 0 on a long page).
  2. A MutationObserver on live regions records ≥1 announcement during recompute and ≥1 at completion (was zero).
  3. Navigating to an in-flight analysis shows a visible loading/computing indicator (no blank page with only the header); the completed content appears without a manual reload.
  4. The four static "capacity wait time" notes no longer carry live-region roles.

## BL-14 — Marketing mobile navigation and header
- **Priority:** P1 · **Apps:** marketing
- **Sources:** 01-marketing-ux-01 (major) + 01-marketing-ux-03 (moderate), 07-accessibility-09 (moderate) — 2 reviewers; research F1 (NN/g S15/S16).
- **User task:** navigating to /product and /sample-analysis on a phone; using the header CTA at 360–390px.
- **Direction:** `apps/marketing/src/components/site-header.tsx:60-63` — nav is `hidden … md:flex` with no mobile alternative. Either show the two links at small widths (07 notes they fit) or add a disclosure menu button with `aria-expanded`. Fix the 375px header: shrink/monogram the wordmark, give the toggle breathing room (currently 0px gap), and let REQUEST DEMO compress so its right edge stays on-screen (currently 380px on a 375px viewport, clipped by `overflow-x: hidden`). Add Product / Sample Analysis links to the footer as a fallback path from every page.
- **Acceptance criteria:**
  1. At 375×812, working links/menu reaching /product and /sample-analysis exist in the header (visible or behind a button with `aria-expanded` toggling).
  2. At 360, 375, and 390px: every header element's bounding box right edge ≤ viewport width; gap between wordmark and theme toggle ≥ 8px; the header CTA label does not wrap to two lines.
  3. From /legal on mobile, /product is reachable without using browser back (header or footer path exists).

## BL-15 — Client login/forgot-password theme integrity and error accessibility
- **Priority:** P1 · **Apps:** client
- **Sources:** 07-accessibility-02 (major — 2.03:1 mixed-theme login), 07-accessibility-08 (moderate — 3.77:1 error, no association) — standards-backed (WCAG 1.4.3, 3.3.1).
- **Direction:** `apps/client/src/app/login/page.tsx:17,45,69` hardcodes `bg-black` on the page and inputs while text tokens follow the OS theme. Either replace hardcoded blacks with surface tokens (page follows theme) or pin the whole page to dark *including* its text tokens — pairs must never split. Same for /forgot-password. Login error: raise the rose ink to ≥4.5:1 on its background; add `role="alert"` and `aria-invalid`/`aria-describedby` on the fields. Also add `autocomplete="email"` / `"current-password"` here (overlaps BL-36).
- **Acceptance criteria:**
  1. With `prefers-color-scheme: light`: every text node on /login and /forgot-password measures ≥ 4.5:1 against its rendered background (tagline and legal disclaimer included — currently 2.03:1).
  2. Wrong-password error text measures ≥ 4.5:1 and carries `role="alert"`; both inputs have `aria-invalid="true"` and `aria-describedby` pointing at the error.
  3. axe reports zero serious violations on /login in both themes.

## BL-16 — Per-bucket cost breakdown on scenario cards and in the export
- **Priority:** P1 · **Apps:** client
- **Sources:** 05-cfo-01 (major, high confidence; data verified present in `/api/v1/analyses/[id]` — labor, ai, mentor, reviewer, qa, securityReview, coordination, rework as O/E/P). Research D3/D6 (PAIR S26; NN/g S14) support basis-disclosure.
- **User task:** "what's in the number?" — defending a plan cost in a budget meeting. The hidden composition (e.g. 70% of the AI-heavy plan's cost is human review) is the product's best financial story.
- **Direction:** presentation-only — render the existing bucket data as an expandable table or stacked bar per scenario card (or one compare view per analysis); include the bucket table in the Markdown export (coordinates with BL-05). No engine change.
- **Acceptance criteria:**
  1. From a scenario card, a user can reach a per-bucket cost table whose eight buckets sum to the displayed expected total (verifier: sum equals card total to the dollar).
  2. The exported Markdown contains a per-bucket cost table for at least the recommended option.
  3. Bucket labels are human terms ("Reviewer time", "AI tokens", "Rework", …), not raw keys (`securityReview`).

---

# P2

## BL-17 — Capacity board coherence bundle
- **Priority:** P2 · **Apps:** client
- **Sources:** 02-product-ux-07, 03-vp-eng-buyer-07, 05-cfo-09, 10-adversarial-qa-01, 04-cto-skeptic-03 — 5 reviewers (moderates). Register cross-refs: BLR-04/05/06/07 (all verified display/labeling, not engine defects).
- **Direction:** `apps/client/src/app/planning/capacity/capacity-sections.tsx`:
  - Consistent precision within a card: tiles use `.toFixed(1)` (4.2 / +1.0) while prose prints raw (4.15 / 0.95) — print the same precision in both (lines ~205-220).
  - Label the "Reviewer capacity" panel's REQUIRED HRS/WK as "required by committed plans" (it is a different metric from full-AI demand — `capacity.ts:269-291`), and add an empty-state note to the utilization table: "No plan committed yet — utilization reflects assigned work" (all-0% reads as broken).
  - Fix the unit-label bug (register BLR-06): "Intern-suitable work available: 704.0 hrs/wk" (line ~135) — the engine value is TOTAL hours (`capacity.ts:211-213`); label it "hrs (total across backlog)".
  - Show the review-capacity derivation inline: "1 × 4 dedicated review h/wk × 80% availability = 3.2" and label the utilization column "Total available hrs/wk" vs review hours (04-cto-skeptic-03; `capacity.ts:244-247`).
  - Gloss "MAX AI PACKETS/WK" ("reviewable units of agent work per week") and humanize resource labels ("ai agent (na)" → "AI agent"); drop "(na)".
  - De-duplicate the twice-printed ceiling explanation paragraph (09-content-ia-19); "RECOMMENDED INTERN RANGE 1" → render range or single value gracefully.
- **Acceptance criteria:**
  1. No card shows the same quantity at two precisions (e.g. "4.2" tile with "4.15" prose in one card).
  2. The utilization table (no committed plan) carries the explanatory empty-state sentence; the reviewer-capacity panel names its basis ("committed plans").
  3. The intern-suitable figure's unit label no longer says "hrs/wk" for a total-hours value.
  4. The 3.2 figure has its derivation visible on the page; "AI packets" has an adjacent gloss; no raw "(na)" enum text renders.

## BL-18 — Assumptions: group identical rows; correct provenance tags
- **Priority:** P2 · **Apps:** client
- **Sources:** 02-product-ux-10, 04-cto-skeptic-05, 05-cfo-13a, 06-vc-category-09, 09-content-ia-10 — 5 reviewers. Register cross-ref: BLR-08.
- **Direction:** collapse identical per-item assumption lines ("AI cost for 32 work items: 30k in / 15k out tokens per effort hour, retry factor 1.11 …") with expandable per-item detail — in the UI and in the export (BL-05). Provenance: `packages/api/src/planning.ts:592` blanket-maps every engine cost assumption to `"calculated"`; tag configured heuristics (token-per-effort-hour constants) `configured_assumption` instead. **Metadata/labeling only — no computed value changes.** Add one-line glosses for "retry factor", "model reliability", "k" (09-content-ia-10).
- **Acceptance criteria:**
  1. The demo analysis's Assumptions panel shows the AI-cost assumption once with a count ("32 work items"), expandable; total visible rows ≤ 8 by default.
  2. The token-throughput assumption is tagged as a configured assumption/default, not CALCULATED; genuinely derived values keep CALCULATED.
  3. Export mirrors the grouping (no 32 duplicate lines).
  4. All numeric outputs identical before/after (no engine change).

## BL-19 — Pricing staleness UX: one banner, humanized date, honest retry outcome, fresh demo seed date
- **Priority:** P2 · **Apps:** client
- **Sources:** 02-product-ux-06, 03-vp-eng-buyer-10, 05-cfo-10, 06-vc-category-08, 09-content-ia-11, 10-adversarial-qa-04 — 6 reviewers.
- **Dev-env note:** the refresh failure itself may be offline-only; the *UX of the warning and retry* is product surface regardless (per 03's disagreement note). "Make the pricing service reachable" is not in scope.
- **Direction:** consolidate the three per-page renderings into one freshness banner; humanize the timestamp ("fetched Jul 10, 2026 — 19 days ago", raw ISO removed); after "Check for updates", always confirm the outcome ("Checked — no newer pricing has completed; estimates still use the Jul 10 snapshot" — honest per `pricing-status-copy.ts` intent) instead of silent no-op or bare "Try again"; add the materiality note 05 suggested ("estimated impact of stale pricing on totals: <1%" — from the existing sensitivity data, ai_model_price max impact); seed the demo pricing snapshot with a date relative to seed time (≤7 days) so the demo doesn't open permanently alarmed.
- **Acceptance criteria:**
  1. An analysis detail page renders the staleness fact exactly once (one banner region), not three times.
  2. No raw ISO-8601-with-milliseconds timestamp is visible; date shows a humanized form with relative age.
  3. Clicking "Check for updates" always yields visible outcome text (success, no-newer, or failure with cause); the button never completes with zero UI change.
  4. A freshly seeded demo workspace does not show "Pricing update overdue" on first login.

## BL-20 — Label the O–E–P triplets; define range semantics at first use (cross-app vocabulary)
- **Priority:** P2 · **Apps:** both
- **Sources:** 02-product-ux-09, 05-cfo-05, 09-content-ia-06 — 3 reviewers; research D3 (PAIR S26 — ranges over bare numbers, with meaning stated).
- **Direction:** scenario cards: label the three cost and duration figures ("optimistic / expected / pessimistic" — small-caps legend above the first card is acceptable); one-line range definition near the first card or Sensitivity table; define "FLIP MULTIPLIER" and explain "N/A" cells ("no flip within tested range"); normalize duration precision ("27.12w" vs "37w" in export — one rule). Marketing sample page: expand "Cost (O–E–P)" at first use ("optimistic – expected – pessimistic") in `sample-demo.tsx` methodology section.
- **Acceptance criteria:**
  1. On a client analysis, the words "optimistic", "expected", "pessimistic" (or a legend mapping them) are visible without opening dev tools, adjacent to the first scenario card's triplets.
  2. The sensitivity table defines "flip multiplier" on-page and its "N/A" cells have a tooltip/gloss.
  3. /sample-analysis spells out O–E–P at its first occurrence.
  4. All durations on one surface use one precision rule.

## BL-21 — Surface the rate card, budget, and deadline the engine already uses
- **Priority:** P2 · **Apps:** client
- **Sources:** 05-cfo-02 (major, single reviewer — conservatively scoped to P2); research A8/D3 (methodology/data transparency, S22/S26).
- **Direction:** the context API already returns per-role O/E/P rate bands, the $250k budget, and the 2026-10-01 deadline to the viewing roles; render them: rate card (with provenance) in the Context hub Team section; budgets/deadlines in the Organization section. Optional (cycle 2): budget headroom on scenario cards. No permission change — render only what the current role's API responses already include.
- **Acceptance criteria:**
  1. The Context hub displays hourly rate bands per resource profile for a role that can already fetch them via `/api/v1/context`.
  2. The org budget ($ amount + name) and deadline (date + name) are visible in the Context hub.
  3. The sensitivity table's `labor_rates` row can be cross-checked against on-screen rates without API access.

## BL-22 — "VIEW METHODOLOGY" must reach methodology
- **Priority:** P2 · **Apps:** marketing
- **Sources:** 01-marketing-ux-04, 03-vp-eng-buyer-13, 04-cto-skeptic-04, 06-vc-category-07, 09-content-ia-16, 10-adversarial-qa-07 — 6 reviewers; research A8 (docs/methodology-forward trust, S22/S26).
- **Direction:** shortest safe fix: point the hero CTA at /sample-analysis with a fragment that opens the "Methodology, assumptions, and full scenario detail" `<details>` (auto-expand on hash), or add a genuine "Methodology" section/anchor on /product and deep-link to it. Cycle 2 (deferred): publish a standalone methodology page generated from `docs/cost-model.md` (04 notes the static doc's numbers already drifted from the demo — generate, don't paste).
- **Acceptance criteria:**
  1. Clicking "VIEW METHODOLOGY" lands the user on visible content whose heading contains "Methodology" (no scrolling/interaction needed to see it).
  2. The O–E–P/hours-math content is reachable from that landing without running the full animation (reduced-motion/skip path acceptable).

## BL-23 — One name for the decision surface
- **Priority:** P2 · **Apps:** client
- **Sources:** 09-content-ia-03 (major, single reviewer, in-domain; corroborating observations from 02-product-ux-01/15d and 10-adversarial-qa-05).
- **Direction:** pick one name and apply it: nav "Reviews", H1 "Review queue" (or "Decisions" everywhere); dashboard stat and Settings label match; row CTA "Review analysis" (delete "Review in Scenario Simulator" — a name no destination displays, `review-queue-table.tsx:40`); delete/rewrite "classic task recommendations open in the original review flow" (`reviews/page.tsx:34`) in end-user terms; workflow step 5 wording covered by BL-01.
- **Acceptance criteria:**
  1. The queue page H1, its nav label, its Settings-hub label, and the dashboard stat use at most two related forms of one name (e.g. "Reviews" / "Review queue").
  2. The strings "Scenario Simulator", "classic task recommendations", and "original review flow" appear nowhere in the rendered client UI.

## BL-24 — Reason code as a select with defined vocabulary
- **Priority:** P2 · **Apps:** client
- **Sources:** 02-product-ux-08, 03-vp-eng-buyer-09, 05-cfo-13e, 09-content-ia-04 — 4 reviewers.
- **Direction:** replace the free-text "REASON CODE — Machine-readable category…" field in the review panel with a select of defined codes (+ "Other" escape with free text). Same for the override path: replace "SELECTED OPTION (PLAN OR TEMPLATE ID)" free text with a picker over this analysis's scenarios (02-product-ux-08).
- **Acceptance criteria:**
  1. The review form's reason code is a `<select>` (or listbox) with ≥4 defined options plus Other; free typing of arbitrary snake_case is no longer required.
  2. The override control lists the analysis's scenarios by display name; no internal ID must be typed by hand.
  3. Recorded decisions store the selected code (verify via BL-10's expandable audit row).

## BL-25 — Review panel: show the latest decision; make re-decisions explicit supersedes
- **Priority:** P2 · **Apps:** client
- **Sources:** 02-product-ux-12 (moderate), 04-cto-skeptic-01 (partial), 03-vp-eng-buyer-09 (partial) — 3 reviewers.
- **Direction:** above the decision form, render the current decision ("Approved by Riley Reviewer on Jul 29 — reason: capacity_confirmed"); once decided, the fresh blank form becomes an explicit "Record a superseding decision" action; strengthen in-flight feedback so slow submits don't invite double-submission (02's own double-approve). Appending superseding decisions to the audit log remains as designed.
- **Acceptance criteria:**
  1. On an approved analysis, the review panel displays decider name, date, and reason before any form.
  2. Submitting a second decision requires an explicit supersede affordance (the default state after approval is not an enabled blank Approve form).
  3. During submit, a visible in-progress state blocks duplicate submission of the same form.

## BL-26 — Surface the ceiling where decisions happen; fix capacity active-nav mapping
- **Priority:** P2 · **Apps:** client
- **Sources:** 03-vp-eng-buyer-06 (moderate, high), 06-vc-category-06 (moderate), 02-product-ux-13 (moderate) — 3 reviewers.
- **Direction:** add a one-line ceiling statement with the hours math to the analysis overview ("Review capacity supports 77% of full-AI execution: 4.2 h/wk needed, 3.2 sustained" — canonical form per BL-08) and to the exported report; add a dashboard card showing the current ceiling linking to /planning/capacity; fix `apps/client/src/components/app-shell.tsx:46-58` so viewing /planning/capacity does not highlight "Settings" as the active nav item. Full promotion of Capacity into primary nav is deferred (documented deliberate IA — see disagreements).
- **Acceptance criteria:**
  1. The analysis detail page states the ceiling percentage + hours without leaving the page.
  2. The dashboard shows a ceiling card whose link opens /planning/capacity.
  3. On /planning/capacity, the highlighted nav item is not "Settings".

## BL-27 — Give "-$412k VS. NAIVE PLAN" its basis on the same surface
- **Priority:** P2 · **Apps:** marketing
- **Sources:** 04-cto-skeptic-08 (moderate), 05-cfo-11 (moderate), 09-content-ia-12 (partial) — 3 reviewers.
- **Direction:** `apps/marketing/src/app/page.tsx:106-121` — the tile sits above a table where the recommended plan costs $500k MORE than the rejected AI-heavy plan; the reconciliation (vs AI-heavy's realistic cost ≈$4.3M once rework/review overtime counted) lives on another page. Annotate the tile ("vs. AI-heavy's realistic cost incl. rework — see sample") or add the naive plan's realistic figure to its table row so the delta is derivable from displayed numbers. Define "naive plan" at first use (09-content-ia-12).
- **Acceptance criteria:**
  1. The -$412k figure is accompanied on the homepage by its comparison basis; a reader can derive ~$412k from two numbers visible on the same page.
  2. "Naive plan" is glossed at first use on the homepage.

## BL-28 — Remove the "contractor mixes" claim from /product until the product generates one
- **Priority:** P2 · **Apps:** marketing
- **Sources:** 05-cfo-14 (minor/medium), 06-vc-category-02 (major, partial) — 2 reviewers; directly enforces the product constraint "never claim unsupported capabilities".
- **Direction:** /product says "Engineer-heavy, AI-heavy, hybrid, and contractor mixes are ranked…" — no analysis observed generates a contractor scenario. Drop "contractor" from the sentence (the marketing *sample's* "Contractor boost" is fixed illustrative data and may stay, labeled as-is). Shipping a real contractor template is a register item (BLR-11).
- **Acceptance criteria:**
  1. /product no longer lists contractor mixes among ranked scenario families (until the template ships).
  2. The sample page's Contractor boost content remains inside the illustrative-labeled sample only.

## BL-29 — Underline inline/footer links at rest
- **Priority:** P2 · **Apps:** both
- **Sources:** 07-accessibility-06 (moderate) — standards-backed WCAG 1.4.1 Use of Color (S1); axe `link-in-text-block` serious on 6 marketing + 15 client routes (dark).
- **Direction:** footer "Legal notice", sample page "Request a demo", and any link inside prose: underline at rest (gold-vs-gray is 1.34:1, imperceptible to low-vision users). One CSS change clears the entire dark-mode axe sheet except progressbars/landmarks.
- **Acceptance criteria:** axe dark-mode scan reports zero `link-in-text-block` violations on all routes of both apps; footer links show `text-decoration: underline` at rest.

## BL-30 — Name the progress bars
- **Priority:** P2 · **Apps:** client
- **Sources:** 07-accessibility-07 (moderate) — standards-backed WCAG 4.1.2/1.1.1; axe `aria-progressbar-name` serious (capacity ×6, context ×1, analysis detail ×1).
- **Direction:** add `aria-label` (e.g. "Coding agents utilization") or `aria-labelledby` to the row-header cell for each `role="progressbar"` in the capacity utilization column, context completeness, and analysis completeness bars.
- **Acceptance criteria:** axe reports zero `aria-progressbar-name` violations on /planning/capacity, /planning/context, and an analysis detail page.

## BL-31 — Bring interactive targets to ≥24×24 CSS px
- **Priority:** P2 · **Apps:** both
- **Sources:** 07-accessibility-10 (minor, measured), 01-marketing-ux-11 (minor) — 2 reviewers; standards-backed WCAG 2.5.8 (S2; research E4).
- **Direction:** add vertical padding: marketing footer "TRUST CONTROLS" (127×12), client header account link (51×20), "Fill with a sample project" (164×21), dashboard analysis-history rows (283×21, stacked).
- **Acceptance criteria:** at 375×812, each listed control's hit box measures ≥24px in height (bounding-box measurement), or qualifies for the spacing exception with ≥24px combined pitch.

## BL-32 — Per-route page titles in the client app
- **Priority:** P2 · **Apps:** client
- **Sources:** 07-accessibility-05 (moderate; WCAG 2.4.2), 09-content-ia-17 (minor) — 2 reviewers + standard.
- **Direction:** `apps/client/src/app/layout.tsx:8` sets the only title. Add `metadata.title` per route with template "X | ARCHITECT" (pattern already exists on /settings/team and /forgot-password); analysis detail uses the goal text.
- **Acceptance criteria:** `document.title` differs across /dashboard, /planning/capacity, /planning/analyses, /planning/reviews, /planning/reports, /settings, /audit-log, and an analysis detail (≥8 distinct titles); Next's route announcer announces distinct titles on navigation.

## BL-33 — Wire form errors for assistive tech; name the failing field
- **Priority:** P2 · **Apps:** client
- **Sources:** 07-accessibility-04 (moderate; WCAG 3.3.1/4.1.3), 09-content-ia-15 (minor) — 2 reviewers; standards + GOV.UK pattern (research E1, S24).
- **Direction:** new-analysis validation ("Goal is required.", and BL-12's work-items message): set `aria-invalid="true"` + `aria-describedby` to the error id, move focus to the first invalid field, mirror in `role="alert"`. Recompute validation: inline the error at the offending field ("Labor rate multiplier must be greater than 0") instead of a panel-level triple restatement that never names the field.
- **Acceptance criteria:**
  1. Empty-goal submit: focus lands on the goal field; the field has `aria-invalid="true"` and `aria-describedby` resolving to the visible error.
  2. Entering −5 in one of ten recompute fields produces an error adjacent to that field naming it; the generic three-line banner alone no longer appears.

## BL-34 — Hero motion: pause control and reduced-motion for the gradient headline
- **Priority:** P2 · **Apps:** marketing
- **Sources:** 07-accessibility-13 (minor; WCAG 2.2.2 Pause, Stop, Hide — Level A applies to auto-playing motion >5s regardless of OS preference), 08-performance-motion-07 (minor) — 2 reviewers + standard (research C1, S1/S5/S9).
- **Direction:** add a small pause control to the hero canvas loop (or stop after a few cycles); give the "absorb" gradient-text animation (`animated-gradient-text.tsx:29`, `globals.css` ~87-91) the same treatment the canvas already has: pause offscreen (`animation-play-state` via IntersectionObserver) and honor `prefers-reduced-motion`. Preserve the canvas's existing exemplary gating (08's do-not-regress note).
- **Acceptance criteria:**
  1. A visible control can stop the hero motion, or the loop self-stops ≤5s after load; state persists while the page is open.
  2. Under `prefers-reduced-motion: reduce`, `document.getAnimations()` reports the headline gradient not running (currently it runs).
  3. Canvas behavior unchanged: 0 rAF calls/sec offscreen and on hidden tabs (regression).

## BL-35 — Privacy notice for the demo-request form
- **Priority:** P2 · **Apps:** marketing
- **Sources:** 01-marketing-ux-06 (moderate, single reviewer) — supported by NN/g credibility research (S22: upfront disclosure of policies is a core trust factor) and the form's actual PII collection (name, work email, company, role, notes).
- **Direction:** add a short privacy notice page; link it in the footer and adjacent to the form's submit button. **Copy must come from the product owner/legal — the implementer adds the page + links, not invented legal text.** No fabricated compliance claims.
- **Acceptance criteria:**
  1. A privacy page exists and is linked from the footer of every marketing route and from /request-demo near the submit button.
  2. The page states, at minimum, what the submitted form data is used for and a contact for removal (owner-approved text).

## BL-36 — Standard autocomplete tokens on identity fields
- **Priority:** P2 · **Apps:** both
- **Sources:** 07-accessibility-12 (minor) — standards-backed WCAG 1.3.5 Identify Input Purpose (AA).
- **Direction:** login `#email`/`#password` → `autocomplete="email"` / `"current-password"`; request-demo name/email/company → `name`/`email`/`organization`. Honeypot stays `off`.
- **Acceptance criteria:** the listed fields expose the standard tokens in the DOM; password managers fill the login form.

## BL-37 — Demo seed: one deadline-bound analysis where the constraint bites
- **Priority:** P2 · **Apps:** client (seed data)
- **Sources:** 03-vp-eng-buyer-05 (major, medium confidence), 06-vc-category-02 (partial), 05-cfo-08 (context) — 3 reviewers. Seed content only — no engine change. Product owner sign-off on the seed narrative.
- **Direction:** the seeded flagship demo differentiates on cost only (all mixes 32.5–34.0 weeks); 03's own composer run with a 12-week deadline produced the decision-relevant drama the marketing sample sells. Add (or convert the flagship demo analysis to) a deadline-bound scenario set in the seed where the AI-heavy plan is reviewer-bound and the timeline differences are material — mirroring the marketing sample's story shape. Scale-up to a 120-engineer org and contractor templates remain register/deferred items (BLR-11/12).
- **Acceptance criteria:**
  1. On a freshly seeded workspace, the first demo analysis a manager opens shows ≥1 scenario rejected or stretched for a deadline/reviewer-capacity reason AND expected durations that differ by >25% across mixes.
  2. All seed figures remain clearly labeled demo data ("Demo:" prefix preserved).

## BL-38 — Sample page: surface the feasible alternative and the flip points
- **Priority:** P2 · **Apps:** marketing
- **Sources:** 09-content-ia-07 (moderate, single reviewer) — supported by NN/g progressive-disclosure research (S11: disclosure levels must not hide load-bearing content; information scent).
- **Direction:** in `sample-demo.tsx`'s result state, show "Contractor boost — FEASIBLE" as a fourth visible-title card (body may stay collapsed) and pull the two "WHEN DOES THE RECOMMENDATION FLIP?" sentences out of the `<details>` into the visible result; keep the deep math (O–E–P tables, token math) collapsed as-is.
- **Acceptance criteria:**
  1. Without expanding anything, the result view lists four scenarios including Contractor boost with its FEASIBLE status.
  2. The two flip-point sentences are visible in the result state; the flip referencing Contractor boost no longer points at invisible content.

---

# P3 (cycle 1 where marked; all are low-risk)

## BL-39 — "review-bound" → "reviewer-bound" (cycle 1)
- **Apps:** marketing · **Sources:** 09-content-ia-09. `apps/marketing/src/app/page.tsx:17` — the only "review-bound" in either app; everywhere else says "reviewer-bound".
- **Acceptance:** grep of both apps' rendered pages finds only "reviewer-bound".

## BL-40 — Demo-form success card links the sample analysis (cycle 1)
- **Apps:** marketing · **Sources:** 01-marketing-ux-08. `demo-request-form.tsx:117-120`: "…explore the sample analysis." becomes a link to /sample-analysis.
- **Acceptance:** after a successful submit, the success card contains an anchor to /sample-analysis.

## BL-41 — Branded marketing 404 (cycle 1)
- **Apps:** marketing · **Sources:** 01-marketing-ux-09. Add `not-found.tsx` with links to home, /product, /sample-analysis.
- **Acceptance:** /nonexistent-page renders branded copy + ≥3 recovery links; tab title indicates not-found.

## BL-42 — Remove false affordance from integration cards (cycle 1)
- **Apps:** marketing · **Sources:** 01-marketing-ux-07. Jira/GitHub cards: remove the ↗ icons and gold hover border, or make the cards real links.
- **Acceptance:** no element with a link-arrow icon lacks an `<a>`/`<button>` ancestor on the homepage.

## BL-43 — Copy-mechanics pass (cycle 1)
- **Apps:** both · **Sources:** 09-content-ia-19/20, 02-product-ux-15.
- Scope: em dashes for " - " in prose; "+/-" → "±"; "under utilized" → "underutilized"; "Delivery target: Target not specified" doubled label; "FROM JIRA (OPTIONAL)" tab drops "(OPTIONAL)"; one display name for the finance role; de-duplicate "Analysis not found" heading; one-line glosses for "Pareto optimal" and "naive plan" where they appear (BL-09/BL-27 carry the load-bearing ones).
- **Acceptance:** each listed string fixed at its cited location; no rendered " - " mid-sentence on the sample/capacity surfaces audited.

## BL-44 — Suppress false session banner on password-change field error (cycle 1)
- **Apps:** client · **Sources:** 02-product-ux-14. Wrong current password on /account must show only "Current password is incorrect." — not the stacked "Sign-in required — Your session may have expired."
- **Acceptance:** wrong-current-password submit renders exactly one error, the field-level one.

## BL-45 — Visible-on-focus skip links (cycle 1)
- **Apps:** both · **Sources:** 07-accessibility-11 (WCAG 2.4.1 hardening).
- **Acceptance:** first Tab on any page reveals a "Skip to content" link that moves focus to `<main>`.

## BL-46 — Audit-log restricted state: heading + table semantics (cycle 1)
- **Apps:** client · **Sources:** 07-accessibility-15. "Access restricted" becomes an `h1`; surface uses theme token (no light-gray slab behind the black card in dark mode); audit table `th` gets `scope="col"`.
- **Acceptance:** axe `page-has-heading-one` clears on /audit-log (restricted); all audit-table headers have scope.

## BL-47 — Soften "recomputes instantly" (cycle 1)
- **Apps:** marketing · **Sources:** 08-performance-motion-04 (moderate, medium; production latency unverified) + the factual-honesty constraint. `apps/marketing/src/app/page.tsx:145-148`: "recomputes instantly" → "recomputes in seconds". Revisit if production measures <1.5s.
- **Acceptance:** the string "instantly" no longer appears in the homepage recompute claim.

## BL-48 — Reserve the stage-detail line's height in the sample run (cycle 1; coordinate with BL-03)
- **Apps:** marketing · **Sources:** 08-performance-motion-03 (minor, high; CLS 0.035/run from insert/remove of the detail line). Layout-only: render the detail line with reserved height (`visibility: hidden` / min-height) in all row states. **Does not touch timing logic.**
- **Acceptance:** CLS during a full staged run < 0.005; row Y-positions constant across the entire sequence (element bounding boxes stable between stage transitions).

## BL-49 — Remove or safeguard the dormant interactive-grid component (cycle 1)
- **Apps:** marketing · **Sources:** 08-performance-motion-09. `interactive-grid-pattern.tsx` is unmounted but has no visibility gating/reduced-motion path. Delete it, or add the hero's IntersectionObserver + reduced-motion guards before any reuse.
- **Acceptance:** the file is deleted, or contains visibility-pause and reduced-motion handling.

## BL-50 — "Review capacity" link label → "Open capacity board" (cycle 1)
- **Apps:** client · **Sources:** 09-content-ia-13. Nine instances on the analysis detail page read as an imperative.
- **Acceptance:** remediation/warning links to /planning/capacity are labeled "Open capacity board" (or equivalent noun-phrase matching the destination title).

## BL-51 — Deadline-risk note on the recommended card (cycle 2)
- **Apps:** client · **Sources:** 05-cfo-08 (moderate, single reviewer). When an org deadline exists and the recommended scenario's pessimistic duration exceeds it, add a text line: "Expected meets the 12-week target; pessimistic misses by ~6 weeks." Presentation comparison of already-displayed numbers; deferred to cycle 2 for wording/product review.
- **Acceptance:** on the 12-week demo analysis, the recommended card states the pessimistic-vs-deadline relationship in one sentence.

---

## Verification checklist for the cycle (roll-up)

1. axe (`wcag2a wcag2aa wcag21a wcag21aa wcag22aa`) light + dark on all routes of both apps: zero serious violations (BL-02, 15, 29, 30, 33, 46).
2. Manager journey login → analysis → export attempt → (reviewer approves) → export → reopen from Reports completes with no dead CTA, no "Conflict" text, consistent statuses, retrievable artifact (BL-01, 05, 06, 07).
3. Recompute with an override produces a visibly-labeled derived version, announced to AT, without scroll/focus loss (BL-04, 13).
4. The absorption ceiling reads in one canonical form with one definition sentence on home, sample, capacity board, and analysis detail (BL-08, 26).
5. Sample-analysis staged run: identical timing (7,350ms ±100ms), overlapping rows, ordered completion, restyled thicker bars with near-black tracks and metallic-gold gradient fills, readable in both themes, CLS < 0.005 (BL-03, 48).
6. No engine-computed number changed anywhere: re-run 04's determinism test (blank-override recompute → byte-identical scenario section) and 05's bucket-sum reconciliation (buckets sum to totals to the cent) before and after the cycle.
