# Marketing UX Re-Review — verification cycle 1 (localhost:3001)

**Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.**

Reviewer key: `01-marketing-ux`. Baseline: `docs/audit/2026-07-29-ux-audit/reviews/01-marketing-ux.md`.

---

## Method

All observations were made independently against the running dev server at http://localhost:3001 with Playwright (Chromium, headless), after two warm-up passes over every route (first loads 1.0–2.2s, warm 1.1–1.3s — dev artifact, excluded from judgment). I did not read the implementers' notes; each prior finding was re-verified against the live DOM.

- **Viewports:** 1440x900 desktop; 375x812 mobile (touch emulation).
- **Modes:** light and dark (`prefers-color-scheme`), `prefers-reduced-motion: reduce`.
- **Routes:** `/`, `/product`, `/sample-analysis`, `/request-demo`, `/safety`, `/legal`, intentional 404.
- **Measurements:** bounding boxes of every header element at 375px; WCAG contrast computed from `getComputedStyle` for all gold-hued text in light mode (home and sample result); per-stage progress-bar geometry/colors sampled 5x during the staged run; link dumps; tap-target sizes; `document.scrollWidth` overflow checks.
- **Interactions:** full staged sample run **recorded on video** (`evidence/after/videos/01-marketing-ux--v2-sample-analysis-run.webm`), Skip, Replay, methodology expansion, reduced-motion bypass; mobile menu open/close/navigate by click, tap, and keyboard (Enter/Escape); theme toggle + persistence; PAUSE ANIMATION toggle; demo form valid submit with network capture; tab-order walks (desktop + mobile).
- **Console/network:** captured on every run. Across all routes and both themes the only console items were the React DevTools banner and dev-only Fast Refresh logs; the only failed request was the intentional 404. Zero errors, zero failed requests, zero horizontal overflow on real routes.
- Source read as supporting evidence only (cited file:line). Nothing modified.

Screenshots: `docs/audit/2026-07-29-ux-audit/evidence/after/01-marketing-ux--v2-*.png`.

---

## Disposition of prior findings

### 01-marketing-ux-01 — Mobile has no primary navigation → **RESOLVED**
- **Fresh evidence:** At 375x812 the header now contains a 40x40 menu button (`aria-label="Open navigation menu"`, `aria-expanded` false→true, `aria-controls="mobile-nav"`; `site-header.tsx:94-126`). Open menu shows PRODUCT and SAMPLE ANALYSIS as full-width 375x44 items (`01-marketing-ux--v2-mobile-menu-open-light.png`, `-dark.png`). Verified navigation via mouse click, touch tap, and keyboard Enter (all landed on /product and /sample-analysis); menu closes on Escape and auto-closes after navigation (`aria-expanded` returns "false"). The button exists on inner pages too (/legal probe: `hasMenuButton: true`), and the footer now carries PRODUCT / SAMPLE ANALYSIS / TRUST CONTROLS on every page, so no page is a dead-end. (An initial scripted click appeared not to navigate; re-test with a precise `#mobile-nav a[href="/product"]` locator navigated every time — the miss was my loose locator, not the app.)

### 01-marketing-ux-02 — Gold text fails contrast in light theme (2.1:1) → **RESOLVED**
- **Fresh evidence:** Light mode now uses a dedicated ink token `--color-gold-ink: 131 103 26` for `text-gold` while fills/borders keep bright gold (`globals.css:7-11`; dark keeps `212 175 55`, `globals.css:27-29`). Measured on the home page: every gold text element — "HOW IT WORKS", the 24px answer headline, "GROUNDED IN YOUR DATA", "GET STARTED", footer "Legal notice", 10px hero lane labels — computes `rgb(131,103,26)` on white = **5.36:1** (was 2.10:1); "Balanced hybrid" on `rgb(246,246,246)` = **4.96:1** (was 1.95:1). On the sample result: "Illustrative sample — fixed data", "The constraint", the gold subline, rejection codes, "Dec 12 (±9 days)", "Recommended · Feasible" all measure 5.36 or 4.96:1. All pass AA 4.5:1. Dark mode measured ~9.9:1 (unchanged, fine). Black-on-gold buttons unchanged.

### 01-marketing-ux-03 — 375px header cramped, REQUEST DEMO clipped → **RESOLVED**
- **Fresh evidence:** Below `sm` the wordmark collapses to the 24x24 gold "A" monogram (`site-header.tsx:62-69`). Measured at 375px: logo 20–44, theme toggle 99–163, REQUEST DEMO 171–307 (one line, `demoLines: 1`), menu button 315–355 — rightmost edge 355px < 375, clear gaps everywhere, `document.scrollWidth` = 375. Same in dark. Screenshots: `01-marketing-ux--v2-mobile-home-hero-light.png`, `-dark.png`.

### 01-marketing-ux-04 — "VIEW METHODOLOGY" links to /product with no methodology → **RESOLVED**
- **Fresh evidence:** The hero CTA now points at `/sample-analysis#methodology` (link dump). Clicking it lands with the `<details id="methodology">` **open** (`open=true`) and at the top of the viewport (target top = 96px, scrollY 1082): "Methodology, assumptions, and full scenario detail / THE ABSORPTION CEILING / The org sustains 320 senior review hours/week; the AI-heavy plan needs 560…" plus O–E–P ranges and rejection codes (`01-marketing-ux--v2-view-methodology-landing.png`). The deep link bypasses the staged animation via a hash effect (`sample-demo.tsx:182-193`). The CTA now delivers exactly what it promises.

### 01-marketing-ux-05 — Absorption ceiling used before defined; 1.4x unexplained → **RESOLVED**
- **Fresh evidence:** The home answer card now carries a one-sentence definition directly under the headline: "The absorption ceiling is the share of proposed AI output your review capacity can sustain." The 1.4x stat is labeled "**VS. CURRENT MERGED OUTPUT**" (`01-marketing-ux--v2-home-scroll1-light.png`). The headline itself embeds the arithmetic: "Review capacity supports 57% of proposed AI output — 320 review h/wk sustained vs 560 needed." /sample-analysis repeats the same definition **above the card before the run**, and its result leads with the *same* framing ("Review capacity supports 57% of proposed AI output." — `01-marketing-ux--v2-sample-result-light.png`), eliminating the 57%-vs-1.4x reconciliation problem. The hero CTA label still precedes the definition, but the subhead paraphrase plus definition-at-first-numeric-use passes the explain-before-use test.

### 01-marketing-ux-06 — No privacy policy while the demo form collects PII → **UNCHANGED**
- **Fresh evidence:** Text captures of /legal, /safety, /product and both footers contain no occurrence of "privacy" (grep of rendered text and of `apps/marketing/src`); /legal is still the four-item disclaimer (`01-marketing-ux-v2-out-legal.txt`); the demo form still collects name, work email, company, role, notes with no data-handling statement near the submit button. Severity stands (moderate, high confidence).

### 01-marketing-ux-07 — Integration cards look clickable but are inert → **RESOLVED**
- **Fresh evidence:** DOM probe of the JIRA CLOUD and GITHUB & AI-TOOL USAGE cards: `hasArrowIcon: false`, no `hover:border-gold`, still `clickableAncestor: "none"` — they are now plainly static informational cards (`page.tsx:218-249`), and the false ↗ affordance is gone. Two real links ("Product Overview", "Sample Analysis") sit beside them with genuine hover affordances (`page.tsx:193-214`).

### 01-marketing-ux-08 — Demo-form success card mentions sample analysis without linking → **RESOLVED**
- **Fresh evidence:** Valid submit (POST `/api/demo-request` → 200) renders "…Meanwhile, you can explore the **sample analysis**." with "sample analysis" as an underlined `<a href="/sample-analysis">` inside the success card (`01-marketing-ux--v2-demo-success-light.png`; link probe found it in `<main>`). Form behavior otherwise as before (disabled submit during flight, success card).

### 01-marketing-ux-09 — 404 is the framework default → **RESOLVED**
- **Fresh evidence:** `/nonexistent-page` now renders a branded page — eyebrow "404", "This page does not exist.", explanatory line, and BACK TO HOME / PRODUCT / SAMPLE ANALYSIS buttons — with tab title "Page not found · ARCHITECT" (`not-found.tsx:1-29`; `01-marketing-ux--v2-404-light.png`). Only console item is the expected 404 resource status.

### 01-marketing-ux-10 — Mobile drops the hero visualization → **UNCHANGED**
- **Fresh evidence:** At 375px the `role="img"` hero wrapper is present in DOM but not visible (`roleImgVisible: false`); the body text contains no "REVIEW GATEWAY" lane labels; the mobile hero is text-plus-buttons (`01-marketing-ux--v2-mobile-home-hero-light.png`). Still a defensible performance tradeoff; the impact is softened now that the ceiling definition appears in the answer card (finding 05), so mobile visitors do get a textual explanation. Remains minor.

### 01-marketing-ux-11 — Footer "TRUST CONTROLS" tap target 12px tall → **RESOLVED**
- **Fresh evidence:** Mobile footer link boxes now measure PRODUCT 67x24, SAMPLE ANALYSIS 130x24, TRUST CONTROLS **127x24** (was 127x12) — meets the WCAG 2.5.8 24px minimum recommended in the baseline (44px would be more generous, but the stated bar is met). Mobile menu items are 44px tall.

### 01-marketing-ux-12 — Eyebrow chips styled like buttons → **UNCHANGED (subjective)**
- **Fresh evidence:** The CTA eyebrow still renders in a bordered chip (`border border-gold/30 px-6 py-2`, `cta-section.tsx:21-23`) above real buttons (`01-marketing-ux--v2-home-scroll3-light.png`). Deliberately rated subjective in the baseline; no change, no escalation.

**Disposition totals: 9 resolved, 0 improved, 3 unchanged (06 moderate/high; 10 minor; 12 subjective), 0 regressed.**

---

## New state judged: the reworked staged-loading progress bars

**Facts (measured mid-run and on video):** Six stage rows, each with its own bar. Track: 6px tall (`h-1.5`), `rgba(10,10,10,0.9)` near-black with a 1px outline border, on both themes; fill: metallic-gold gradient `#8a6d1c → #d4af37 → #e8cf6a` (`sample-demo.tsx:127-138`). Rows start staggered at 950ms intervals with equal 2600ms windows (`sample-demo.tsx:29-30`); sampled states show genuine overlap — at t=4.0s three rows were simultaneously running at 82% / 54% / 5% — and completion resolved strictly in order in every sample (row *i* always ✓ before row *i+1*). Running rows get a gold border, gold label, spinner, and a one-line detail; done rows dim the bar to 60% opacity and prefix ✓; pending rows sit at 45% opacity with the reserved detail line preventing layout shift. Result appears at ~8.0s; Skip appears throughout and jumps straight to the result; Replay returns to idle; the reduced-motion bypass still goes straight to the result (verified: `REDUCED_MOTION_BYPASS {hasReplay:true}`). Video: `evidence/after/videos/01-marketing-ux--v2-sample-analysis-run.webm`; stills: `…v2-sample-loading-{early,mid,late}-light.png`, `…-{early,mid}-dark.png`, mobile `…v2-mobile-sample-loading-light.png`.

**Judgment:** Readable in both themes. In light mode the gold-on-near-black bars are the highest-contrast element on the card (mid-gold vs track ≈ 9:1) and the unfilled remainder is unambiguous; in dark mode the border keeps the track legible against the black card. The staggered starts + wobble make the rows feel like concurrent computations, while the strictly ordered ✓s keep the sequence scannable — the motion successfully communicates "overlapping computation with ordered completion." The one aesthetic note (below) does not affect comprehension.

---

## New findings

### 01-marketing-ux-v2-N1 — Light theme: near-black progress tracks are the only "dark-slab" element in an otherwise white card
- **Severity:** subjective · **Confidence:** low · **App:** marketing
- **OBSERVED:** In light mode the six `rgba(10,10,10,0.9)` tracks read as dark slabs inside a white card (`01-marketing-ux--v2-sample-loading-mid-light.png`); no other light-mode component uses a near-black fill.
- **INTERPRETATION:** This is plainly a deliberate accent and it maximizes fill/track contrast; some designers would call it a striking signature, others a theme inconsistency. Readability is unaffected — flagged only for the record.

No other new issues found: consoles clean and zero failed requests on every route in both themes; no horizontal overflow at 375px anywhere (including during the staged run); no prohibited content appeared (no fake logos/testimonials/metrics, no unsupported-integration claims — GitHub still labeled "On the roadmap", Jira "Available today"; no intern/agency positioning; no Slack claims). Honest labeling is intact and now *more* legible (the "ILLUSTRATIVE SAMPLE — FIXED DATA" labels pass contrast). The new PAUSE ANIMATION hero control works (`aria-pressed` toggles, label swaps to PLAY ANIMATION) and disappears under reduced motion where a static scene renders.

---

## Journeys re-tested

1. Cold landing → full home scroll → hero CTA → /sample-analysis → staged run to result (video) → expand methodology → Replay → run again → Skip (desktop light).
2. Home → VIEW METHODOLOGY → lands on open methodology at `#methodology` (desktop light).
3. Dark-mode staged run end-to-end; dark home scroll.
4. Mobile 375x812: home, menu open/navigate (click, tap, keyboard) to /product and /sample-analysis, staged run to result, /legal footer escape-hatch check — light and dark.
5. Demo request: valid submit → 200 → success card → sample-analysis link present.
6. Reduced-motion: home hero static scene; sample bypass straight to result.
7. Theme toggle + persistence across navigation; desktop and mobile tab-order walks; intentional 404.

## Limitations

- Dev servers only: the Next.js dev badge appears in screenshots; production bundling, SEO/meta, analytics, and the reCAPTCHA verification path (site key unset locally) were not assessed.
- Contrast figures computed from `getComputedStyle` + WCAG relative luminance; the animated hero gradient on "absorb" and sub-pixel rendering were not measured frame-by-frame.
- No Safari/Firefox, no end-to-end screen-reader pass, no 400% zoom reflow, no real touch hardware. The aria-live behavior of the staged run was verified structurally (attribute present), not with a screen reader.
- Email delivery on form submit is dev-skipped; success verified against the 200 response only.
- One duplicate demo-request submission was added to the local dev store by this test.
