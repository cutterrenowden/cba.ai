# Cycle 1 — Marketing implementation notes (Agent C)

Implementation agent C, 2026-07-29, branch `reposition/hybrid-capacity-planning`.
Scope: every cycle-1 backlog item touching `apps/marketing`, including the marketing half of cross-app items. No files outside `apps/marketing` and this directory were touched.

## Cross-app coordination values (client implementer / verifier: match these exactly)

- **BL-08 canonical definition sentence** (must appear word-for-word on the client capacity board):
  `The absorption ceiling is the share of proposed AI output your review capacity can sustain.`
  Exported as `ABSORPTION_CEILING_DEFINITION` in `apps/marketing/src/lib/sample-analysis.ts`. It renders on the home proof card and on /sample-analysis (always visible, above the demo card — not inside the collapsed methodology).
- **BL-08 canonical stat form** (as specified in backlog.md): `Review capacity supports N% of proposed AI output — X review h/wk sustained vs Y needed.` Marketing values: 57%, 320, 560.
- **BL-02 gold ink token**: `--color-gold-ink: 131 103 26` (`#83671A`) in light, `212 175 55` (`#D4AF37`) in dark. #83671A measures 5.36:1 on white, 4.96:1 on `#f6f6f6`, 4.62:1 on `#eeeeee` — chosen slightly darker than the backlog's example `#8a6d1c` (which is only 4.53:1 on `#f6f6f6`, too close to the 4.5 threshold for rounding safety). The client app should use the identical values.
- **BL-09 scenario family names**: marketing uses "AI-heavy", "Balanced hybrid", "Engineer-only", "Contractor boost". "Balanced hybrid" and "AI-heavy" are the shared family terms the client display names must match verbatim (the client demo's recommended family is Balanced hybrid). Marketing's "Engineer-only" was deliberately NOT renamed to "Engineer-led": the marketing sample scenario genuinely contains no agent labor, so "Engineer-only" is the accurate label for that illustrative dataset.
- **BL-20 O–E–P expansion**: "O–E–P: optimistic – expected – pessimistic" (spelled out at first use in the sample methodology).

## Per-item log

### BL-03 (P1, MANDATED) — sample-run progress bar restyle — DONE
- **File:** `apps/marketing/src/components/sample-demo.tsx` (StageRow only).
- Track: `h-1` → `h-1.5` (rendered box 6px vs previous 4px), background `bg-neutral-950/90` (computed `rgba(10,10,10,0.9)` — near-black in BOTH themes), hairline `border-outline-variant` kept so the track stays visible on the black dark-mode background.
- Fill: flat `bg-gold` → `bg-gradient-to-r from-[#8a6d1c] via-[#d4af37] to-[#e8cf6a]` (the backlog's example gradient); done-state dims via `opacity-60` (the `/60` equivalent), so completed bars stay quieter than the running bar.
- **Untouched:** `STAGGER_MS`, `STAGE_MS`, `STAGE_HOLD_MS`, `PROGRESS_TICK_MS`, `rowProgress()`, Skip, Replay, reduced-motion bypass.
- **Measured:** click→result 7,871ms in-page (= 7,350 run window + ≤80ms tick granularity + the pre-existing 450ms `STAGE_HOLD_MS`; the acceptance's "7,350ms" describes the run window — the hold predates this change and is explicitly preserved by the mandate). 3 rows simultaneously running at t≈3s; completion strictly ordered (done-set always a prefix across ~50 samples). Skip→result 18ms; reduced-motion click→result 17ms. Light-mode fill-vs-track contrast: mid stop #d4af37 7.5:1, darkest stop #8a6d1c 3.2:1 vs the effective ~#222 track — ≥3:1 (WCAG 1.4.11).

### BL-48 (P3) — reserve the stage-detail line height — DONE
- Same file/commit as BL-03. The detail `<p>` now renders in every row state with `visible`/`invisible` (+`aria-hidden` when not running) so row geometry never changes. Measured: every row's y/height byte-stable across the entire run; CLS during a full staged run **0.00013** (< 0.005; was 0.035).

### BL-02 (P0, marketing half) — light-theme gold ink token — DONE
- **Files:** `apps/marketing/src/app/globals.css`, `apps/marketing/tailwind.config.ts`, `apps/marketing/src/app/page.tsx` (hero gradient stop), `apps/marketing/STYLE.md` (token table).
- Mechanism per backlog: `--color-gold` stays the accent (fills/borders/buttons, unchanged both themes); new `--color-gold-ink` backs `text-gold` via a `theme.extend.textColor` mapping. The hero "absorb" gradient headline's gold stop now uses `var(--color-gold-ink)` (it renders as text).
- **Dev-server caveat (important for the verifier):** the running `next dev` server cached the pre-change `tailwind.config.ts` and does not re-read it without a restart (which was out of bounds). `resolveConfig` proves the mapping is correct for any fresh build. To make the fix live NOW, `globals.css` also restates the identical mapping as plain CSS for `.text-gold`, `.hover:text-gold`, and `.group-hover:text-gold`. Generated utilities and the restated rules resolve to the same token, so they cannot diverge. A verifier on a freshly built/restarted server will see the same result either way. If the team prefers, the CSS restatement can be dropped after the next server restart — but it is harmless and also covers any future config-caching.
- **Measured (light):** gold text renders `rgb(131,103,26)`: home canonical lead 5.36:1 on white, "Balanced hybrid" recommended row 4.96:1 on `#f6f6f6`, eyebrow/"ILLUSTRATIVE SAMPLE — FIXED DATA" 5.36:1. Dark unchanged: 9.99:1. axe (`wcag2a/aa` + 2.1/2.2): **zero violations of any kind on all 6 marketing routes in BOTH themes** (was: serious `color-contrast` on 6/6 light routes and `link-in-text-block` on 6 dark routes).

### BL-14 (P1) — mobile navigation and header — DONE
- **Files:** `apps/marketing/src/components/site-header.tsx`, `site-footer.tsx`.
- Below `md`: disclosure menu button (40×40, `aria-expanded`, `aria-controls="mobile-nav"`, Escape closes, panel always in the DOM with `hidden` so `aria-controls` resolves for axe) reaching Product and Sample Analysis; below `sm` the wordmark drops to the gold monogram; CTA gets `whitespace-nowrap` + `px-3` (was `px-stack-md`).
- Footer: `Product / Sample analysis / Trust controls` nav (fallback path from every page, incl. /legal).
- **Measured at 360/375/390:** zero header elements with right edge > viewport; logo→toggle gap 40/55/70px (≥8); CTA single text line (height 30px, `textLineCount` 1); menu opens/closes with correct `aria-expanded`, menu links 44px tall, navigation to /product works; footer links present on /legal (mobile).

### BL-22 (P2) — VIEW METHODOLOGY reaches methodology — DONE
- **Files:** `apps/marketing/src/app/page.tsx` (hero CTA → `/sample-analysis#methodology`), `sample-demo.tsx`.
- On mount with `#methodology` in the URL, the demo goes straight to the result state (no animation) with the methodology `<details id="methodology">` open and scrolled into view (`scroll-mt-24` clears the fixed header). The `<summary>` now wraps its text in an `<h2>` ("Methodology, assumptions, and full scenario detail") so the landing content has a heading containing "Methodology". `open` state syncs via `onToggle`; Replay resets it.
- **Measured:** direct hash load and home-CTA click both land with the details open, heading at y=96 (below the 80px header), O–E–P math visible without running the animation. axe on this state: zero violations.

### BL-27 (P2) — −$412k basis on-page — DONE
- **File:** `apps/marketing/src/app/page.tsx`.
- Gloss line directly under the stat band: `"Naive plan" — the AI-heavy plan as budgeted. With rework and review overtime counted it realistically costs $4.3M, about $412k more than the recommended hybrid's $3.9M.` ($4.3M is not a new number — it is the AI-heavy scenario's existing pessimistic/"realistic cost once rework and review overtime are counted" figure already in the sample data.) The AI-heavy table row also shows `$3.4M budgeted ($4.3M realistic)`, so the delta is derivable from row numbers alone ($4.3M vs the hybrid row's $3.9M).

### BL-28 (P2) — remove unsupported "contractor mixes" claim — DONE
- **Files:** `apps/marketing/src/components/workflow-steps.tsx` (step 3: "Engineer-heavy, AI-heavy, and hybrid mixes are ranked…"), `apps/marketing/src/lib/use-cases.ts` (VP use case: "mixing engineers and AI agents" — it also implied contractor planning).
- Kept: the sample's "Contractor boost" scenario and the sample stage line "Human, AI-agent, and contractor mixes…" — both live inside the illustrative-labeled fixed sample, explicitly allowed by the acceptance criteria. Verified `/product` rendered text contains no "contractor".

### BL-34 (P2) — hero pause control + gradient-text reduced motion — DONE
- **Files:** `apps/marketing/src/components/hero-motion-toggle.tsx` (new), `ui/animated-gradient-text.tsx`, `absorption-flow.tsx`, `globals.css`, `page.tsx`.
- A small caps text button ("Pause animation"/"Play animation", `aria-pressed`) under the hero CTAs sets `data-hero-motion="paused"` on `<html>`: CSS pauses the gradient headline; the canvas observes the attribute (same MutationObserver it already used for `data-theme`) and stops/starts its loop. Works on mobile too (where the canvas is not rendered but the gradient headline still runs). The control hides itself under reduced motion (nothing to pause). Attribute is cleaned up on unmount so other routes never inherit it.
- Gradient text additionally pauses offscreen (IntersectionObserver → `animationPlayState`) and `prefers-reduced-motion: reduce` disables its animation entirely (CSS `animation: none !important`).
- **Measured:** pause → rAF 60/s → 0/s and gradient `playState: paused`; play → 60/s + running. Reduced motion: 0 running animations in `document.getAnimations()`, 0 rAF/s (canvas static frame — pre-existing behavior regression-checked), pause button not rendered.

### BL-38 (P2) — surface Contractor boost + flip points — DONE
- **File:** `apps/marketing/src/components/sample-demo.tsx`.
- Result state now lists every non-recommended scenario (filter `status !== "recommended"`), so Contractor boost appears as a fourth visible card with its FEASIBLE status. The two "When does the recommendation flip?" sentences moved out of the `<details>` into a visible block between the recommended card and the methodology (removed from the details to avoid duplication); the flip referencing Contractor boost now points at visible content. Deep math stays collapsed.

### BL-08 (P1, marketing half) — canonical absorption-ceiling presentation — DONE
- **Files:** `page.tsx`, `sample-analysis/page.tsx`, `lib/sample-analysis.ts` (+ tests).
- Home proof card leads with the full canonical stat sentence (57% / 320 / 560, interpolated from `SAMPLE_ABSORPTION`), followed by the definition sentence; the 1.4x tile label is now "Vs. current merged output" (multiplier never bare; the old "1.4x / ABSORPTION CEILING" pairing is gone). Sample result headline/subline restated in the canonical vocabulary ("Review capacity supports 57% of proposed AI output." / "320 review h/wk sustained vs 560 needed — …"). Definition sentence always visible on /sample-analysis above the demo card. `SAMPLE_ABSORPTION.supportsPercentOfProposedAiOutput: 57` added (derived, test-guarded). The unused `SAMPLE_HEADLINE.answer` was updated to the same vocabulary for lib coherence.
- 57% (marketing) vs 77% (client demo) intentionally NOT unified — different datasets per backlog.

### BL-09 (P1, marketing half) — shared scenario family names — DONE (no code change needed)
- See coordination section. Marketing already used the family terms; nothing to rename on this side except documenting the "Engineer-only" decision.

### BL-20 (P2, marketing half) — O–E–P expanded at first use — DONE
- Legend line "Cost and duration ranges below are O–E–P: optimistic – expected – pessimistic." added at the top of the methodology detail, before the first `Cost (O–E–P)` line.

### BL-29 (P2, marketing half) — underline links at rest — DONE
- Footer links (all four) and inline prose links (/sample-analysis "Request a demo", /request-demo "Try the sample analysis", /safety pilot link, the new BL-40 success-card link) now `underline underline-offset-4` at rest. axe dark scans: zero `link-in-text-block` on all routes.

### BL-31 (P2, marketing half) — target sizes — DONE
- Footer nav links: `inline-flex items-center py-1.5` → measured 24px height (was 12). Header nav links got the same padding. Inline prose links rely on the WCAG 2.5.8 inline exception.

### BL-36 (P2, marketing half) — autocomplete tokens — DONE
- `demo-request-form.tsx`: `name` / `email` / `organization`; honeypot verified still `off`.

### BL-45 (P3, marketing half) — skip link — DONE
- `layout.tsx`: first-in-DOM "Skip to content" (`sr-only focus:not-sr-only`, gold-bordered when focused), `<main id="main-content" tabIndex={-1}>`. Measured: first Tab reveals it; Enter moves focus to MAIN.

### BL-39 / BL-40 / BL-41 / BL-42 / BL-43 / BL-47 / BL-49 (P3) — DONE
- **BL-39:** home "review-bound" → "reviewer-bound" (the only instance).
- **BL-40:** success card links "sample analysis" → /sample-analysis (verified after a live submit; console clean).
- **BL-41:** `app/not-found.tsx` — branded 404 (PageHeader/Section/ButtonLink), title "Page not found · ARCHITECT", 3 recovery links. axe: zero violations.
- **BL-42:** Jira/Roadmap cards: ↗ icons and gold hover border removed (cards are informational). Verified zero arrow-icon SVGs outside `<a>`/`<button>` on the homepage. `ArrowOutwardIcon` stays exported in `icons.tsx` (harmless, may be reused for real links).
- **BL-43 (marketing half):** " - " → em dashes in sample stage detail, AI-heavy rejection reason, reviewer-bound note, and the canvas aria-label; "+/-" → "±" (delivery + note); rendered sample/home surfaces grep clean of mid-sentence " - " and "+/-". (Client-half strings — "under utilized", finance role, etc. — belong to the client agent.)
- **BL-47:** "recomputes instantly" → "recomputes in seconds" on home; also applied to the same claim on /product (workflow step 4, eng-ops use case) for consistency — no "instantly" remains on either page.
- **BL-49:** `ui/interactive-grid-pattern.tsx` deleted (unmounted, no gating; no imports or doc references existed).

## Skipped / deferred

- **BL-35 (privacy notice):** NOT implemented. The backlog requires the page copy to come from the product owner/legal ("the implementer adds the page + links, not invented legal text"); no approved text exists in the repo, and inventing legal/privacy language would violate the factual-honesty constraint. Follow-up: once owner-approved copy lands, add `/privacy`, link it in `site-footer.tsx` and beside the submit button in `demo-request-form.tsx`.
- **BL-43 client-half strings** and all client items — other agent's scope.

## Test results

`npx pnpm --filter @cba/marketing test`: **7 files, 75 tests, all passing** (re-run after every commit group). Added 2 tests: canonical percent consistent with the hours ledger; canonical vocabulary present in the definition sentence.

## Verification evidence (untracked, `../evidence/after/`)

`implc--bl03-midrun-light.png`, `implc--bl03-midrun-dark.png`, `implc--bl03-result-light.png`, `implc--bl03-result-dark.png`, `implc--bl14-header-375-closed.png`, `implc--bl14-header-375-open.png`, `implc--bl14-footer-mobile.png`, `implc--bl22-methodology-deeplink.png`, `implc--bl34-hero-pause.png`, `implc--bl40-success-card.png`, `implc--bl41-404.png`, `implc--bl08-home-light.png`. Scripts: scratchpad `implc-01…06`.

Browser console: clean (no warnings/errors beyond the React DevTools info line) on every route in both themes, including the staged run, form submit, menu, and deep-link flows.

## Risks / notes for the verification pass

1. **Tailwind config caching** (BL-02): if the verifier restarts the dev servers, the config mapping takes over seamlessly; if not, the CSS restatement carries it. Either way the rendered values are identical.
2. **BL-08 cross-app match**: the definition sentence and family names above must be mirrored exactly by the client implementer; the sentence was chosen by this agent (backlog gives the stat form but no verbatim definition sentence) — reconcile if the client agent chose different wording.
3. **BL-03 timing acceptance arithmetic**: click→result is ~7.85s because of the pre-existing 450ms `STAGE_HOLD_MS` after the 7,350ms run window; nothing about timing changed in this cycle.
4. A test demo request ("Implc Verification" / implc-verify@example.com) was submitted against the dev API while verifying BL-40.
