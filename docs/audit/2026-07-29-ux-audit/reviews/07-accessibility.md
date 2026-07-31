# Accessibility Review (WCAG 2.2 AA) — ARCHITECT marketing site + client app

**Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.**

Reviewer key: `07-accessibility`
Apps: marketing http://localhost:3001 (6 routes), client http://localhost:3000 (17 routes, seeded demo data, manager/reviewer accounts).

---

## Method

- **Automated scan:** `@axe-core/playwright` (axe-core, tags `wcag2a wcag2aa wcag21a wcag21aa wcag22aa best-practice`) on all 6 marketing routes and 17 client routes (login, forgot-password, dashboard, all /planning routes incl. one analysis detail, settings, settings/team, account, audit-log, legal), each in **light and dark** color schemes (Chromium emulation of `prefers-color-scheme`). Raw JSON retained in scratchpad (`07a-axe-marketing.json`, `07a-axe-client.json`).
- **Keyboard-only journey:** login (incl. wrong-password) → dashboard walk (45 tab stops) → capacity → new analysis (fill-with-sample, empty-submit validation, generate) → analysis detail → recompute with overrides. All driven by Tab/Enter only; focus info (element, outline, box-shadow, rect) logged per stop.
- **Screen-reader semantics (DOM-level):** landmarks, heading hierarchy, control names, label association (`input.labels`), `aria-invalid`/`aria-describedby`, live regions monitored with MutationObserver during async operations (new-analysis run, recompute, marketing sample-analysis staged run, demo-form submit).
- **Contrast:** computed WCAG ratios in-page from rendered `getComputedStyle` colors with alpha compositing over the effective background (ancestor walk). Ratios below are **measured**, not read from tokens.
- **Reduced motion:** `prefers-reduced-motion: reduce` vs `no-preference` on marketing hero (WAAPI census + pixel-diff of frames 1.2 s apart) and sample-analysis staged loading.
- **Mobile:** 375×812 touch emulation; every visible `a/button/input/select` measured against WCAG 2.5.8 (24×24); horizontal-overflow check; nav availability.
- Viewports: 1440×900 and 375×812. Browser: headless Chromium (Playwright). Both dev servers pre-warmed before any timing/behavior judgment.
- Evidence: PNGs in `docs/audit/2026-07-29-ux-audit/evidence/before/` prefixed `07-accessibility--`.

### Axe summary (violation types per route)

- **Marketing, light:** `color-contrast` (serious) on all 6 routes — nodes: / 6, /product 10, /sample-analysis 3, /request-demo 4, /safety 5, /legal 2. All are gold `#d4af37` on white.
- **Marketing, dark:** `link-in-text-block` (serious, 1 node — footer "Legal notice") on all 6 routes. Nothing else.
- **Client, light:** `color-contrast` (serious) on all 17 routes — up to 26 nodes on analysis detail, 24 on /planning/analyses, 20 on dashboard and reviews; plus `aria-progressbar-name` (serious: capacity ×6, context ×1, detail ×1), `landmark-one-main` + `region` (moderate: login, forgot-password), `page-has-heading-one` (moderate: audit-log restricted state).
- **Client, dark:** `link-in-text-block` (serious, footer link) on every route except /legal; same `aria-progressbar-name` and landmark findings. `/legal` dark: zero violations.

---

## Findings

### 07-accessibility-01 — Light theme: gold-on-white text fails contrast product-wide (2.10:1)
- **Severity:** major | **Confidence:** high | **App:** both | **WCAG:** 1.4.3 Contrast (Minimum)
- **Affected task:** Reading the absorption-ceiling result, navigating (active nav item), opening analyses from tables — in light mode, which users reach via OS preference *or* the in-app "Switch to light mode" toggle present in both headers.
- **OBSERVED:** Axe reports serious `color-contrast` on 6/6 marketing and 17/17 client routes in light mode. Measured ratios: gold `#d4af37` on white = **2.10:1** for: the capacity board's headline result "Supports 77% of proposed AI output" (24px/500 — large text still needs 3:1), "Binding constraint: reviewer capacity" (14px), the active nav item (`a[aria-current="page"]`, 14px), every gold table link on /planning/analyses (24 nodes) and /planning/reports (17 nodes), all eyebrow labels (12px/600), footer "Legal notice"; "Balanced hybrid" recommended-plan label on marketing home = **1.95:1** on `#f6f6f6`; login demo-accounts helper = **4.33:1** (12px). Screenshots: `07-accessibility--client-capacity-light.png`, `07-accessibility--client-dashboard-light.png`, `07-accessibility--marketing-home-light.png`. Dark mode equivalents measured 8.84–9.99:1 (pass).
- **INTERPRETATION:** The gold accent was designed for black and was carried into the light theme unadjusted. The single most important number in the product (the absorption ceiling result) is among the failures, so this is not cosmetic. Because the app itself offers the toggle, "we only support dark" is not a defense.
- **Recommendation:** Introduce a light-theme gold ink (e.g. a darkened gold/bronze ≥ 4.5:1 on white for text-size uses, ≥ 3:1 for ≥24px/18.5px-bold) mapped via the existing `text-gold` token when `data-theme="light"`; keep bright gold for non-text accents. Re-run axe light-mode to zero.

### 07-accessibility-02 — Client light mode on login/forgot-password mixes themes; text at 2.03:1 on black
- **Severity:** major | **Confidence:** high | **App:** client | **WCAG:** 1.4.3
- **Affected task:** Signing in (first screen of the product) with OS light preference.
- **OBSERVED:** With `prefers-color-scheme: light`, `/login` renders a black page (`bg-black` hardcoded, `apps/client/src/app/login/page.tsx:17`) while text tokens flip to light-theme ink: the tagline and the legal-disclaimer footer render `#404040` on `#000000` = **2.03:1** (measured; axe: 2.02). The card turns white while the inputs stay `bg-black` (solid black bars on a white card); "Forgot password?" gold-on-white = 2.10:1. Screenshot: `07-accessibility--client-login-light.png`. Same pattern on /forgot-password (axe: footer 2.02).
- **INTERPRETATION:** This is a broken hybrid, not a designed light login: hardcoded `bg-black` + theme-switched ink makes the value proposition and the legal disclaimer nearly invisible. Distinct root cause from 07-accessibility-01 (hardcoded surface vs. unadjusted accent).
- **Recommendation:** Make the login surface follow the theme (replace hardcoded `bg-black`/input `bg-black` with surface tokens), or pin the login page to dark *including* its text tokens so pairs never split.

### 07-accessibility-03 — Recompute (core journey): focus dumped to top, no status announcement
- **Severity:** major | **Confidence:** high | **App:** client | **WCAG:** 4.1.3 Status Messages, 2.4.3 Focus Order
- **Affected task:** Recompute with overrides on an analysis — the product's central what-if loop.
- **OBSERVED:** With focus on the RECOMPUTE button (visible gold ring, `07-accessibility--detail-recompute-focus.png`), pressing Enter runs the recompute (button shows spinner + disabled, `07-accessibility--detail-recompute-mid.png`). A MutationObserver registered on all `[aria-live]/[role=status]/[role=alert]` regions recorded **zero** updates during and after the run. After completion the document scrolled to top (`scrollY: 0`) and `document.activeElement` was `BODY` (`07-accessibility--detail-recompute-after.png` shows page top). The same pattern holds for the new-analysis "GENERATE SCENARIOS" run: `aria-busy=true` appears on one element mid-run, but no live-region text ever fires; completion is only conveyed by client-side navigation to a route whose title is the generic "ARCHITECT" (see -05).
- **INTERPRETATION:** A keyboard or screen-reader user who triggers the product's most important action gets no confirmation it started or finished, loses their reading position, and must re-traverse the whole page (the RECOMPUTE section is below ~25 H2/H3 sections) to compare results. Sighted-mouse users are also thrown to the top but can re-scroll faster.
- **Recommendation:** After recompute, keep or restore focus (button or new-version heading), do not reset scroll, and announce "Recomputing…" / "Analysis updated (version N)" through a polite live region. For generate-scenarios, announce run start and completion before navigating.

### 07-accessibility-04 — New-analysis validation error not programmatically associated or announced
- **Severity:** moderate | **Confidence:** high | **App:** client | **WCAG:** 3.3.1 Error Identification, 1.3.1, 4.1.3
- **Affected task:** Creating an analysis; recovering from an empty required Goal.
- **OBSERVED:** Submitting with empty Goal renders "Goal is required." (red text + icon under the field, `07-accessibility--new-analysis-validation.png`), but: `aria-invalid` present on **0** inputs, no `aria-describedby` linking error to `#goal`, no `role="alert"`/live region carries it (checked), native `:invalid` matches 0 elements (fields are not `required`), and focus stays on the submit button. All fields *do* have correctly associated `<label>`s (verified via `input.labels`).
- **INTERPRETATION:** A screen-reader user hears nothing on submit and, tabbing back, hears "Goal, edit text" with no error. Visually the treatment is fine; the failure is purely programmatic.
- **Recommendation:** On failed submit set `aria-invalid="true"` + `aria-describedby` to the error id, move focus to the first invalid field, and mirror the message in a `role="alert"`.

### 07-accessibility-05 — Every client page titled "ARCHITECT"; SPA route changes unintelligible
- **Severity:** moderate | **Confidence:** high | **App:** client | **WCAG:** 2.4.2 Page Titled
- **Affected task:** Orientation: knowing which page you are on (tabs, history, screen-reader route announcements).
- **OBSERVED:** `document.title` is exactly "ARCHITECT" on /dashboard, /planning/analyses, /planning/capacity, /planning/context, /planning/reports, /planning/reviews, /planning/usage, /planning/integrations, /settings, /account, /audit-log, /legal and analysis details (measured live). Only /settings/team ("Team | ARCHITECT") and /forgot-password ("Reset your password | ARCHITECT") differ. Next.js's route announcer (the `role=status` span found on every page) announces the title on client-side navigation, so every navigation announces the same word. Marketing titles are unique per route (verified).
- **INTERPRETATION:** Fails 2.4.2 across essentially the whole authenticated app and degrades the one live region the app does have. Two pages prove the pattern already exists.
- **Recommendation:** Add per-route `metadata.title` (template "X | ARCHITECT") to every client page.

### 07-accessibility-06 — Footer "Legal notice" link distinguishable only by low-contrast color (1.34:1)
- **Severity:** moderate | **Confidence:** high | **App:** both | **WCAG:** 1.4.1 Use of Color
- **Affected task:** Finding the legal/disclaimer notice — a trust-relevant link on every page.
- **OBSERVED:** Axe serious `link-in-text-block` on all 6 marketing routes and 15/16 client routes in dark mode: gold link text `#d4af37` vs surrounding `#cfcfcf` disclaimer text = **1.34:1** (needs 3:1), underline only on hover. Same pattern for the inline "Request a demo" link on /sample-analysis. In light mode the same links additionally fail contrast against white (2.10:1, folded into -01).
- **INTERPRETATION:** Low-vision users who don't perceive the hue difference cannot find the link; it sits inside the very disclaimer sentence the product's honesty posture relies on.
- **Recommendation:** Underline inline links at rest (footer + prose links). This one CSS change clears the entire dark-mode axe sheet except progressbars/landmarks.

### 07-accessibility-07 — Progress bars have no accessible name (capacity ×6, context, analysis completeness)
- **Severity:** moderate | **Confidence:** high | **App:** client | **WCAG:** 1.1.1 / 4.1.2 Name, Role, Value
- **Affected task:** Reading utilization per role on the capacity board; completeness on context/analysis pages.
- **OBSERVED:** Axe serious `aria-progressbar-name`: six `role="progressbar"` bars in the Utilization column of /planning/capacity, one on /planning/context, one on analysis detail ("Analysis completeness"). Each has `aria-valuenow` but no `aria-label`/`aria-labelledby`. The adjacent visible "0%"/"100%" text is a sibling, not associated.
- **INTERPRETATION:** A screen reader announces "progress bar, 0" six times with no subject. The data exists in row context, so this is a wiring fix, not a redesign.
- **Recommendation:** `aria-label` per bar (e.g. "Coding agents utilization") or `aria-labelledby` to the row header cell; consider `aria-hidden` if the % text next to it is made the accessible value.

### 07-accessibility-08 — Login error: 3.77:1 contrast and no field association
- **Severity:** moderate | **Confidence:** high | **App:** client | **WCAG:** 1.4.3; 3.3.1 (partial)
- **Affected task:** Recovering from a failed sign-in.
- **OBSERVED:** Wrong password redirects to `/login?error=1` (full page load) rendering "Invalid email or password." as a plain `<p>` — measured `rgb(194,83,79)` on composited `rgb(37,25,25)` = **3.77:1** at 14px/400 (needs 4.5:1). No `role="alert"`, no `aria-invalid`, no `aria-describedby` on either input (`07-accessibility--login-error-state.png`; `apps/client/src/app/login/page.tsx:31-35`).
- **INTERPRETATION:** Because it's a server-rendered reload, a screen reader will encounter the message in reading order before the form, so discoverability is acceptable; the firm failure is contrast, with association as hardening.
- **Recommendation:** Lighten the rose ink on dark (≥ 4.5:1), add `role="alert"` and `aria-invalid`/`aria-describedby`.

### 07-accessibility-09 — Marketing mobile: primary nav hidden with no menu control
- **Severity:** moderate | **Confidence:** medium | **App:** marketing | **WCAG:** none directly (usability; 2.4.5-adjacent)
- **Affected task:** Reaching /product and /sample-analysis from any page on a phone.
- **OBSERVED:** At 375×812 the header contains only logo + theme toggle + REQUEST DEMO; the Product and Sample Analysis links exist in the DOM but are hidden (zero-width), and no hamburger/menu button exists (searched all buttons for menu/nav names). The pages remain reachable via footer links at page bottom (`07-accessibility--mobile-mkt--home.png`).
- **INTERPRETATION:** Not a strict WCAG failure (multiple ways exist via footer), but on mobile the primary journey (home → sample analysis) requires scrolling the full page to find navigation, which disproportionately hurts users with motor/attention constraints.
- **Recommendation:** Keep the two links visible at small widths (they fit) or add a disclosure menu button with proper `aria-expanded`.

### 07-accessibility-10 — Small targets: several controls under 24 px minimum
- **Severity:** minor | **Confidence:** high | **App:** both | **WCAG:** 2.5.8 Target Size (Minimum)
- **Affected task:** Tapping footer/utility controls on mobile.
- **OBSERVED (measured at 375×812):** marketing footer "TRUST CONTROLS" 127×12; client header account link "Morgan" 51×20; "Fill with a sample project" button 164×21; five dashboard analysis-history links 283×21 each (stacked rows). Footer "Legal notice"/"Request a demo" qualify for the inline-text exception. No horizontal overflow on any audited route (scrollWidth 375/375); capacity table scrolls in its own container.
- **INTERPRETATION:** Heights of 12–21 px fail the 24 px minimum unless the undersized-with-spacing exception applies; the stacked history rows sit close enough that relying on the exception is doubtful. Low individual harm, easy fix.
- **Recommendation:** Add vertical padding to hit ≥24 px hit-height on these controls.

### 07-accessibility-11 — No skip link on either app
- **Severity:** minor | **Confidence:** high | **App:** both | **WCAG:** 2.4.1 Bypass Blocks
- **OBSERVED:** First Tab lands on the logo on both apps; no "skip to content" link (checked DOM). Mitigations observed: proper `header/nav(aria-label="Primary")/main/footer` landmarks and clean heading trees on all main pages; repeated block is short (5 stops marketing, 8 client).
- **INTERPRETATION:** Landmark navigation covers screen-reader users; sighted keyboard users still re-tab 8 stops per page. Borderline pass by technique, cheap to fix properly.
- **Recommendation:** Add a visible-on-focus skip link before the header.

### 07-accessibility-12 — Missing autocomplete tokens on identity fields
- **Severity:** minor | **Confidence:** high | **App:** both | **WCAG:** 1.3.5 Identify Input Purpose
- **OBSERVED:** Login `#email`/`#password` have `autocomplete=null` (should be `email`/`current-password`); request-demo `name`/`email`/`company` have none (`autocomplete` present only on the honeypot, correctly `off`). All these fields collect user-identity data.
- **Recommendation:** Add standard tokens; also gives password managers a fair chance.

### 07-accessibility-13 — Hero animates indefinitely with no pause control (reduced-motion itself works)
- **Severity:** minor | **Confidence:** medium | **App:** marketing | **WCAG:** 2.2.2 Pause, Stop, Hide
- **OBSERVED:** With `no-preference`, hero frames 1.2 s apart differ (continuous 2.5D flow motion) and an infinite 13.3 s CSS `gradient` animation runs on the headline span; no on-page pause control exists. With `reduce`, captured frames are **pixel-identical** (motion visually stops; WAAPI still lists the gradient animation as "running" but with no visible change). Sample-analysis staged loading under `reduce` skips the whole simulated sequence and shows the result at 0.1 s (excellent — see Positives).
- **INTERPRETATION:** Auto-playing motion >5 s without a pause mechanism is a textbook 2.2.2 gap; honoring the OS setting is strong mitigation many auditors accept, so severity stays minor.
- **Recommendation:** Either stop the hero loop after a few cycles or add a small pause control.

### 07-accessibility-14 — Live-region misuse: static content marked role="status"
- **Severity:** minor | **Confidence:** medium | **App:** client | **WCAG:** 4.1.3 (misapplication)
- **OBSERVED:** On analysis detail, four permanently visible timeline notes ("Some of this timeline includes capacity wait time…") and the "Pricing update overdue" banner are `role="status"`/`aria-live="polite"` containers rendered with the page; meanwhile the events that *should* announce (recompute, generate) announce nothing (see -03).
- **INTERPRETATION:** Inverted live-region strategy: static text is marked live (risking spurious announcements on re-render) while real async status is silent.
- **Recommendation:** Reserve live regions for dynamic status; static caveats should be plain text (or `note` role).

### 07-accessibility-15 — Audit-log restricted state: no heading, mismatched theme surface
- **Severity:** minor | **Confidence:** high | **App:** client | **WCAG:** 1.3.1/2.4.6 (weak); best practice
- **OBSERVED:** As manager, /audit-log renders "Access restricted" as styled text with **zero** h1–h3 on the page (axe `page-has-heading-one`); in dark mode the main area behind the black card renders light gray (`07-accessibility--audit-log.png`). As reviewer, the real audit log is fine: H1 "Audit log", data table (though `th` elements lack `scope` and the table has no caption).
- **Recommendation:** Make "Access restricted" an `h1`, paint the surface with the theme token, add `scope="col"` to audit table headers.

---

## Positives worth preserving (do not regress)

- **Dark theme contrast is excellent and is the default:** measured 8.84–21:1 on every sampled text style (gold on black 9.99:1; muted body 13.48:1; table text 11.93:1). The black/gold identity itself is not the problem — only its light-mode translation is.
- **Keyboard operability end-to-end:** the full login → dashboard → new analysis (sample fill) → generate → detail → recompute journey completed with Tab/Enter only; no keyboard traps (the only stray tab stop is Next.js's dev-only `nextjs-portal`, a dev-server artifact).
- **Focus visibility:** client controls have a consistent 2px gold `focus-visible` ring (screenshots `07-accessibility--dashboard-tab1.png`, `--login-focus-tab1.png`); marketing relies on the Chromium UA ring, which is clearly visible on black (`--marketing-nav-focus.png`).
- **Semantics:** correct landmarks + labeled nav on all main client pages, single H1s, logical heading trees (analysis detail nests H2→H3→H4 correctly); every form field on login, new-analysis, and request-demo has a properly associated `<label>`; the theme toggle is a textbook `role="switch"` with `aria-checked` and a name; logo has `aria-label="ARCHITECT"` despite the styled first letter.
- **Sample-analysis staged run is the model to copy:** trigger is a real button, the staged panel is `aria-live="polite"` (14 announcements tracked during the 8 s run, then the result), and under reduced motion the simulation is skipped entirely with the result shown immediately.
- **Request-demo form:** native `required` validation focuses the first invalid field; success state announced via `role="status"` ("Request received…"); honeypot correctly `autocomplete="off"` with an instruction label.
- No horizontal scrolling at 375×812 on any audited route; wide tables scroll in their own containers.

## Journeys tested

1. Keyboard-only sign-in (wrong password, then correct) — dark and light schemes.
2. Dashboard full tab walk (45 stops, wrap-around) + theme-toggle semantics.
3. Capacity board reading (dark/light) incl. utilization table and progressbars.
4. New analysis: empty-submit validation → fill-with-sample → generate scenarios (keyboard only, live regions monitored).
5. Analysis detail: structure sweep, keyboard RECOMPUTE with focus/scroll/live-region tracking.
6. Marketing: home tab walk, sample-analysis staged run (both motion modes, keyboard trigger), request-demo empty + successful submit.
7. Mobile 375×812 browse: marketing home/sample/request-demo; client dashboard/capacity/analyses/new (target sizes, overflow, nav).
8. Reviewer account: audit-log table, decision queue.

## Limitations / uncertainty

- No real assistive technology was run (no NVDA/JAWS/VoiceOver); screen-reader impact is inferred from DOM/ARIA and live-region mutation tracking. Real-SR behavior (esp. announcement timing and verbosity of the sample-analysis panel) may differ.
- Chromium only. Marketing's reliance on the UA focus ring may look different (fainter) in Safari/Firefox; the "pixel-identical under reduced motion" hero result was not cross-checked in other engines.
- Contrast was computed from solid composited backgrounds; text over the hero's gradient glow was not sampled at every point.
- The dashboard "Load demo project" empty state was not observed (workspace already seeded by prior sessions); first-run accessibility unverified.
- The review-approval submit flow (as reviewer, on a pending analysis) was inspected but not executed to completion.
- Dev-server artifacts (`nextjs-portal` tab stop, on-demand compilation latency) were excluded from findings.

## Disagreement-risk notes (where other reviewers may reasonably differ)

- **Severity of light-mode contrast (-01/-02):** a reviewer who treats dark as "the product" may call these moderate; I rate major because the app ships and advertises its own light toggle and axe flags 23 routes.
- **-03 recompute focus/announcement:** a mouse-first reviewer will likely file the scroll-to-top as a UX annoyance, not an accessibility major; I weight it by the keyboard/SR re-traversal cost on a ~25-section page.
- **-09 mobile nav:** others may consider footer duplication sufficient and score it minor; conversely a mobile-first reviewer may score it major. Content is reachable, so I stayed at moderate.
- **-13 hero motion:** auditors split on whether honoring `prefers-reduced-motion` satisfies 2.2.2 without an on-page pause; I noted it minor rather than pass or moderate.
- **2.4.1 skip link (-11):** some checklists accept landmarks+headings as full conformance; I flagged it anyway as cheap hardening.
- The "Interns (planned)" capacity row and intern-pod scenarios are resource-planning data, not the banned intern-vs-AI *positioning*; other reviewers may read that differently — flagging the observation for the synthesis stage without scoring it here.
