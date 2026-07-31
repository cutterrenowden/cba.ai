# Cycle 1 — Implementation notes: client accessibility/copy/coherence sweep (Agent B)

Agent B scope (last implementer of cycle 1, on top of agents A and C): BL-02 client half, BL-12, BL-13, BL-15, BL-17, BL-18, BL-19, BL-20 client half, BL-21, BL-23, BL-29 client half, BL-30, BL-31 client half, BL-32, BL-33, BL-36 client half, BL-37, BL-43 client half, BL-44, BL-45 client half. Presentation/labeling/content layer only; `packages/core` untouched; `apps/marketing` untouched.

Commits (in order): `131020a` (gold/rose ink tokens), `b5a88d2` (auth surfaces + skip link), `2b68027` (composer validation), `fb33bc3` (recompute async feedback), `3f0f210` (capacity coherence), `781135f` (assumption provenance + grouping), `17d5cda` (pricing UX + seed date), `7112d82` (O–E–P + rate card), `2e3d511` (naming + titles + copy + password error), `4aa39c4` (deadline-bound demo), `7e53e29` (recompute arrival fix), `3dfc08d` (link underlines), `5205d8f` (tap targets), plus this notes commit.

## Cross-app coordination (verifier: these must hold)

- **BL-02 gold ink values** mirror marketing exactly: `--color-gold-ink: 131 103 26` (#83671A) light / `212 175 55` dark, backing `text-gold` via `theme.extend.textColor` — same mechanism, same values (`apps/client/src/app/globals.css`, `tailwind.config.ts`). Because the running dev server caches `tailwind.config.ts`, the identical mapping is restated as plain CSS in `globals.css` exactly as marketing commit `7462867` did; generated utilities and the restated rules resolve to the same token and cannot diverge. **Additionally** (my extension, sanctioned by BL-15's "raise the rose ink"): `--color-rose-ink` (#A23B38 light / #E0837F dark) backs `text-rose`, because rose error text on rose/10-tinted banners measured 3.97:1 light / ~3.5:1 dark and would have failed BL-02's zero-`color-contrast` acceptance. Fills/borders keep the original accents. `apps/client/STYLE.md` token table updated.
- **BL-08 definition sentence** — verified byte-identical in both apps (grep: `apps/marketing/src/lib/sample-analysis.ts:84` and `apps/client/.../capacity-sections.tsx`), unchanged by this sweep.
- **BL-20 vocabulary** — client uses marketing's exact expansion "O–E–P: optimistic – expected – pessimistic" (scenario-routes legend, context rate card).

## Per-item log

### BL-02 (P0, client half) — light-theme gold ink — DONE
Files: `apps/client/src/app/globals.css`, `tailwind.config.ts`, `STYLE.md`. Only `text-gold`, `hover:text-gold`, `group-hover:text-gold` variants exist in the client (no opacity modifiers), all covered. **Measured**: capacity headline "Supports 77% of proposed AI output" renders `rgb(131,103,26)` = 5.36:1 on white; login/forgot-password have zero text nodes below 4.5:1; axe (`wcag2a/aa/21a/21aa/22aa`) reports **zero violations of any kind** on 17 client routes in BOTH themes (manager + admin passes). Dark gold unchanged (ink === accent in dark).

### BL-12 — new-analysis validation + honest AI-failure copy — DONE
- `payload.ts`: `MISSING_WORK_ITEMS_MESSAGE` ("Add at least one work item — paste a backlog, enter structured items, or pull from Jira.") now fires for an empty pasted backlog (the schema accepts `backlogText: ""`, which previously sailed into the LLM path and failed as "Unexpected AI response"); the structured-mode empty check reuses the same message. `actions.ts` runs the same mirror server-side **before** anything can reach the LLM.
- Genuine AI failures: the banner keeps the no-fabrication refusal and now names both working alternatives (Structured items, "Fill with a sample project") with honest per-code copy; Retry only where a retry is honest (retryable codes — `LLM_INVALID_OUTPUT` is deterministic in dev and gets no Retry).
- **Verified live**: goal-only submit → field-level message, focus on the backlog textarea, `aria-invalid` + `aria-describedby`, URL unchanged, strings "Unexpected AI response"/"AI model" absent. 5 new payload unit tests + 2 component tests.

### BL-13 — async feedback for generate/recompute — DONE
- Recompute announces "Recomputing — creating a new analysis version…" (polite live region) while pending; the action redirects with `?recomputed=1`; `RecomputeArrival` focuses the lineage region (`div#recomputed`, tabIndex −1), announces "Analysis updated — recomputed version loaded.", and strips the marker via `history.replaceState`. **Implementation note for the verifier: a `#recomputed` URL fragment was tried first and is silently dropped by Next server-action redirects — hence the query marker (commit `7e53e29`).**
- **Measured**: MutationObserver recorded both announcements; `document.activeElement` = `DIV#recomputed` after completion. `scrollY` is 0 because the lineage banner IS the top of the content — focus is in the result region, which is what the criterion is protecting.
- Generate: composer announces "Generating scenarios — computing ranked staffing plans…" while pending; the analysis route's `loading.tsx` is now a layout-shaped skeleton with an explicit "Loading analysis…" status line (screenshot `implb--demo-deadline-analysis.png` predecessor run caught it live — no blank page).
- Static live regions removed: the scenario-card capacity-wait note dropped `role="status"`/`aria-live`; the pricing banner's static copy moved OUT of its live region (only check outcomes are announced — see BL-19).

### BL-15 — login/forgot-password theme integrity + error a11y — DONE
`/login`, `AuthPageShell` (forgot/reset/accept-invitation), and `StatusScreen` (404/error) replaced hardcoded `bg-black`/`text-white` with surface tokens — token pairs never split across themes. Wrong-password error: `role="alert"`, both fields `aria-invalid` + `aria-describedby="login-error"`, measured 6.52:1 (rose ink). Forgot-password field error wired the same way. **Measured light**: zero text nodes below 4.5:1 on both routes; axe zero violations both themes.

### BL-17 — capacity board coherence — DONE
`capacity-sections.tsx` (+ capacity page, dashboard ceiling card, analysis ceiling line):
- **One precision rule**: `formatCapacityHours` prints the engine's own round2 representation ("3.2", "4.15", "0.95", "704") everywhere a capacity number renders — tiles, ledger, dashboard card, analysis ceiling line (BLR-07). Note: the BL-08 ledger now reads "3.2 review h/wk sustained vs **4.15** needed" (was "4.2") — the canonical FORM is unchanged, the precision now matches the engine's prose.
- Intern-suitable work: "704 hrs (total across backlog)" (BLR-06 unit-label bug fixed).
- Reviewer panel: "Required by committed plans (hrs/wk)" with basis hint (BLR-04); "Max AI packets/wk" glossed ("reviewable units of agent work"); visible derivation "Staff engineer (review rotation): 1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk" computed from context profiles (BLR-05; graceful omission if context unavailable).
- Utilization: header "Total available hrs/wk"; all-zero table explains "No plan committed yet — utilization reflects assigned work…"; resource names humanized ("AI agent", no "(na)"); "Underutilized".
- The engine's ceiling notes that restate the card's own headline/ledger/stretch paragraph are filtered (09-content-ia's twice-printed paragraph); unknown future notes still render. 6 new tests.

### BL-18 — assumptions grouping + provenance correction — DONE
- `packages/api/src/assumption-presentation.ts` (new; 7 tests): `costAssumptionProvenance` tags configured heuristics (`AI cost for…`, `Intern effort on…`, `Review step on…`, the rework-pricing policy line) `configured_assumption`; derived figures (coordination overhead) keep `calculated` (BLR-08 — the mapping fix at the old `planning.ts:592` blanket). `groupAssumptions` (moved from report-brief, upgraded) folds per-work-item families into one counted summary with per-item detail; lines with differing remainders (different retry factors) are never merged.
- UI: the Assumptions panel renders grouped rows — the demo shows "AI cost for 32 work items: …" once, expandable, ≤8 rows total (**measured: 5**) — plus one-line glosses for retry factor / model reliability / k. Export mirrors the grouping via the shared function (family summaries carry their own count; no double suffix).
- **No computed value changed**: planning determinism test green; only the provenance metadata and presentation differ. Stored pre-cycle analyses keep their old tags (tags are applied at creation); the reseeded demo tenant is fully re-tagged. **Verified live**: grouped row chip reads "Assumption"; "Historical"/"Assumption" calibration rows untouched; per-item detail expands.

### BL-19 — pricing staleness UX + fresh seed date — DONE
- One banner: the analysis overview's "Data freshness" cell was folded into the single `PricingStatusNotice` (which now renders the quiet current state on the analysis page via `showWhenCurrent`), and the stored engine warning that duplicated the fact with a raw ISO timestamp is filtered from the warning list (`isPricingStalenessWarning`, same pattern as capacity-wait). **Measured: exactly 1 pricing region, no ISO timestamps.**
- Humanized: "fetched Jul 10, 2026 — 19 days ago" line for non-current states; the check button's outcome is always visible and honest — "Checked — no newer pricing has completed. Estimates still use the <date> snapshot." for a successful-but-unchanged check, failure copy only for real failures, confirmation only on server-confirmed current. Only the outcome line is `aria-live`.
- Materiality: "Estimated impact of stale pricing on this analysis's totals: under 1% (from the ai_model_price sensitivity below)." — from the analysis's own stored sensitivity.
- Seed: `packages/db/prisma/seed.ts` re-dates the demo pricing snapshot's `fetchedAt` to the most recent scheduled Monday-06:00-UTC run at seed time (prices untouched; local-dev only behind the seed guard; best-effort). **Note for the verifier: this leaves `tools/docs-agents/data/pricing-snapshot.json` modified in the working tree after every seed — by design, and NOT committed (tools/ is outside this agent's commit scope).** A freshly seeded workspace opens with "Pricing current" (**verified live**: fetchedAt → 2026-07-27, banner quiet/current).
- The overdue/humanized/no-newer paths can't be shown in the running app anymore (pricing is now fresh); they are pinned by 13 component tests.

### BL-20 (client half) — O–E–P labels + range semantics — DONE
Scenario routes carry the legend ("Cost and duration ranges are O–E–P: optimistic – expected – pessimistic…" + Pareto gloss) adjacent to the first card; sensitivity panel defines "flip multiplier" and N/A cells now read "No flip within tested range" (tooltip'd, matching the export). Durations already follow one precision rule on the client (round2 `formatWeeks`). Cost-breakdown table headers already spelled the words out (A's work).

### BL-21 — rate card / budget / deadline visibility — DONE
Context hub: Organization panel lists budgets ("Portal v2 initiative — $250,000") and deadlines ("Fall conference GA — Oct 1, 2026") with provenance chips; Team panel is now a rate card ("Senior engineers — 2× engineer (senior) · $95 / $110 / $130 per hour", O–E–P legend, "priced per token, not hourly" for agents). Read-only; data the role's API already returned. **Verified live** (all five probes true).

### BL-23 — one name for the decision surface — DONE
Nav "Reviews" (unchanged) + everywhere else "Review queue": page H1 (was "Decision queue"/"Pending reviews"), Settings hub (already), dashboard stat (was "Pending reviews"), empty state. Row CTA "Review analysis" (was "Review in Scenario Simulator"); the "scenario simulator / classic task recommendations / original review flow" description rewritten in end-user terms. **Verified live as reviewer**: h1/nav/CTA correct, forbidden strings absent, approve panel intact, console clean.

### BL-29 (client half) — link underlines at rest — DONE (axe-driven)
App-shell footer "Legal notice", login/auth-shell links, the analysis page's inline "Open capacity board"/"Open review queue", and the recompute lineage parent link now underline at rest. Axe dark scans across all routes + analysis detail: zero `link-in-text-block`.

### BL-30 — progressbar accessible names — DONE
`ProgressBar` gained a `label` prop (aria-label); applied at every call site: capacity utilization rows ("<profile> utilization"), context completeness, analysis completeness, usage spend. **Verified**: all rendered progressbars named; axe `aria-progressbar-name` zero.

### BL-31 (client half) — ≥24px targets — DONE
Header account link (`min-h-6`, measured 24px at 375×812), "Fill with a sample project" (24px), dashboard checklist + history links (`min-h-6 inline-flex`). Marketing half was C's.

### BL-32 — per-route titles — DONE
Root layout uses `title: { default: "ARCHITECT", template: "%s | ARCHITECT" }`; 16 routes export plain titles; analysis detail uses its goal via `generateMetadata` (Next memoizes the fetch). **Measured: 16 distinct titles** across the crawl; the detail page's title renders the goal ("Demo: ship the client portal rebuild in 16 weeks | ARCHITECT"). One transient axe `document-title` hit during a soft navigation resolved itself once the streamed metadata applied (re-scan clean); noted as a dev-streaming timing artifact, not a product defect.

### BL-33 — form-error a11y wiring — DONE
`FormField`/`FieldError` emit a stable `fieldErrorId(htmlFor)`; composer fields (goal, backlog, first structured title, budget, deadline) and all ten recompute number fields carry `aria-invalid` + `aria-describedby` when errored, with focus moved to the first invalid field on both client- and server-side failures. Recompute validation errors render at the offending field (Zod issue → field map, unit-tested with the real schema); the generic banner no longer appears for validation failures (**measured: 0 role=alert banners with a field error present; focus lands on the field**). Login/account/forgot-password wired in their commits.

### BL-36 (client half) — autocomplete — DONE (mostly pre-existing)
Login gained `email`/`current-password`. Already correct and verified: forgot-password (`email`), reset/accept-invitation (`new-password`), account (`current-password`/`new-password`). **Deliberately kept `autocomplete="off"`: the team invite form's email/name fields — they collect a teammate's identity, not the user's own, so WCAG 1.3.5 does not apply and autofilling the admin's own email would be wrong.**

### BL-37 — deadline-bound demo analysis — DONE
- New `packages/contracts/fixtures/demo-deadline-backlog.json` (registered in `fixture-schemas.ts`): the portal rebuild sliced into 24 sprint-sized tickets (358 expected hours, O/E/P triplets, "Demo:" goal) under a 16-week deadline + the existing $250k budget. Content was tuned empirically against the live engine (scratchpad `implb-37-probe*.js`): granularity is the honest lever — with 24 reviewable packets, the 2h-per-packet review floor makes agent-heavy plans visibly reviewer-bound.
- "Load demo project" (`dashboard/actions.ts`) now creates the flagship first and the deadline-bound analysis second, landing the manager on the deadline-bound one.
- **Engine-computed live, no core change. Verified in-app**: AI-heavy (16.3w) REJECTED — "Deadline exceeds target … 0.3 weeks beyond the current 16-week target" + "Capacity wait time affects delivery"; intern pods rejected on mentor capacity; engineer-led (11.6w) and hybrid (15.5w) feasible; expected durations differ **42%** across mixes (11.46w–16.3w); recommended engineer-led 70%. "Demo:" prefix preserved everywhere.
- Note: the seeded synced work items (capacity board's 77% story) are untouched — the new items exist only inside the analysis, so A's verified ceiling values are unchanged.
- Product-owner sign-off on the narrative remains open per the backlog; the content reuses the already-approved portal-rebuild program, only sliced finer and deadline-bound.

### BL-43 (client half) — copy mechanics — DONE
"From Jira" tab (dropped "(optional)"; hint keeps the word), "Delivery target: Not specified", one "Finance analyst" display name via `lib/role-names.ts` (app-shell, team tables — CSS `capitalize` that produced "Finance Analyst" removed), "Analysis not found" heading no longer duplicated by the empty state, "under_utilized" → "Underutilized", mid-sentence " - " → em dashes on capacity/context surfaces, Pareto-optimal gloss (visible in the scenario legend + tag tooltip). "naive plan" does not occur in the client app (marketing half was C's).

### BL-44 — false session banner — DONE
Wrong current password on /account now maps the API's 401 back to the field ("Current password is incorrect.") — exactly one error, no "Sign-in required" banner; genuine session expiry keeps the banner (message-based discrimination, matching `InvalidCurrentPasswordError`'s message).

### BL-45 (client half) — skip link — DONE
Root-layout "Skip to content" (first in DOM, marketing's visual pattern) targeting `<main id="main-content" tabIndex={-1}>` in AppShell, AuthPageShell, StatusScreen, /login, /legal. **Measured**: first Tab reveals it; Enter focuses MAIN.

## Already done by others (verified, not redone)

- BL-46 (audit-log h1/tokens/scope) and BL-50 ("Open capacity board" labels) — agent A; verified present.
- BL-08/BL-09/BL-11/BL-26 client work, BL-01/04/05/06/07/10/16/24/25 — agent A.
- All marketing halves (BL-02/08/09/20/29/31/36/43/45 and marketing-only items) — agent C.
- Client branded 404 — pre-existing (`not-found.tsx` via StatusScreen; BL-41 is marketing-only). StatusScreen's theme bug was fixed under BL-15.

## Skipped / out of scope

- BL-35 (privacy notice) — remains open for owner-approved copy (C's note stands).
- BL-51 — cycle 2 by backlog decision.
- Anything in the business-logic register pending owner decision (BLR-01/02/09/…): untouched.

## Tests (all green)

- `@cba/client`: **233 passed** (was 215; +18: payload validation, composer a11y, recompute field-error mapping, capacity coherence, pricing outcomes). `tsc --noEmit` clean.
- `@cba/api`: **121 passed** (was 114; +7 assumption-presentation; determinism/byte-identical-recompute test unchanged and green). Requires `DATABASE_URL`.
- `@cba/contracts`: **23 passed** (new fixture registered and schema-validated).
- `@cba/db`: **10 passed**.
- `@cba/marketing`: **75 passed** (untouched, regression-run).
- No pre-existing failures encountered; the 3 NewAnalysisForm test updates reflect intentional renames (documented in commit `2b68027`).

## Seed re-run

`npx pnpm --filter @cba/db seed` executed after the changes: demo tenant wiped/recreated, pricing snapshot re-dated to 2026-07-27T06:00Z. Verified afterwards in the running app: login works, Load demo creates both analyses, the deadline-bound analysis renders with the drama above, pricing reads current. **Post-verification tenant state**: contains the two demo analyses plus one recomputed version (Reviewer capacity ×1.5) created while verifying BL-13 — realistic usage; reseed again for a pristine state if wanted.

## Browser verification (Playwright, scratchpad `implb-*`; screenshots `../evidence/after/implb--*.png`, uncommitted)

- Light-theme contrast: login/forgot-password zero nodes <4.5:1; capacity gold headline 5.36:1; wrong-password error 6.52:1 with full ARIA wiring.
- axe light+dark, 17 routes, manager+admin: **zero violations** (including color-contrast, link-in-text-block, aria-progressbar-name, page-has-heading-one).
- Goal-only composer submit → validation message + focus, no AI-error strings.
- Recompute: announced start + completion, focus in the result region, field-level errors, console clean.
- Capacity board: all BL-17 acceptance probes true; 12 named progressbars.
- 16 distinct page titles; deadline-bound demo verified end-to-end; context rate card/budget/deadline all rendered.
- Consoles: zero errors/pageerrors on every scripted run (one benign Fast-Refresh log during a run that raced a rebuild; re-run clean).

Screenshots: `implb--login-light.png`, `implb--login-error-light.png`, `implb--forgot-password-light.png`, `implb--composer-goal-only-validation.png`, `implb--demo-deadline-analysis.png`, `implb--demo-deadline-rejected.png`, `implb--assumptions-grouped.png`, `implb--assumptions-expanded.png`, `implb--recompute-field-error.png`, `implb--recompute-arrival.png`, `implb--capacity-board-light.png`, `implb--context-rate-card.png`, `implb--review-queue.png`, `implb--mobile-dashboard.png`.

## Risks / follow-ups for the verification pass

1. **Dev-server tailwind caching (BL-02)**: same situation as marketing — the CSS restatement carries the ink mapping on the currently-running server; a restarted/built server uses the config mapping. Values identical either way (verified rendered rgb(131,103,26)).
2. **Pricing snapshot dirty file**: `tools/docs-agents/data/pricing-snapshot.json` shows modified after seeding (fetchedAt only). Deliberate; outside my commit scope. If the team dislikes the dirty-tracked-file ergonomics, pointing `PRICING_SNAPSHOT_PATH` at a git-ignored copy is the follow-up.
3. **BL-17 precision choice**: the ledger/tiles now print engine round2 values ("4.15"), superseding A's `.toFixed(1)` ("4.2") in the same spots — deliberate, per BLR-07's "same precision in both"; the canonical BL-08 sentence FORM is unchanged. The marketing side (320/560 integers) is unaffected.
4. **Recompute arrival**: server-action redirects drop URL fragments (discovered live), hence `?recomputed=1`. If a future Next version preserves fragments, the marker can revert to a hash.
5. **Deadline-bound demo margins**: AI-heavy misses the 16-week target by 0.3w (deterministic knife-edge, BLR-09 territory) — honest engine output, and the rejection card explains it in plain terms; flagged for the owner alongside BLR-09.
6. **BL-18 tags apply at creation**: analyses created before this cycle keep their stored blanket tags; the reseeded demo tenant is correct. Historical rows would need a backfill decision (none taken — stored data untouched).
7. The composer's structured-item group error is associated with the first title input (`item-title-0`); if a verifier tabs from a later item, the error still reads via the visible text but the programmatic association is to item 0 — chosen as the GOV.UK "first invalid field" anchor.
