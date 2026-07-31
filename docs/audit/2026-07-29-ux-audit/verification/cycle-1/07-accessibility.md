# Accessibility re-review (WCAG 2.2 AA) — verification cycle 1

**Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.**

Reviewer key: `07-accessibility`
Baseline: `docs/audit/2026-07-29-ux-audit/reviews/07-accessibility.md` (15 findings).
Apps: marketing http://localhost:3001, client http://localhost:3000 (seeded workspace; manager + reviewer accounts).

---

## Method

Same instrumentation as the first pass, re-run from scratch against the running apps:

- **Axe:** `@axe-core/playwright` (tags `wcag2a wcag2aa wcag21a wcag21aa wcag22aa best-practice`) on all 6 marketing routes and 17 client routes (incl. one analysis detail), **light and dark** each — 46 route×scheme scans. Raw JSON: scratchpad `07v-axe-marketing.json`, `07v-axe-client.json`.
- **Contrast:** in-page computed ratios with alpha compositing over the effective ancestor background; ratios below are measured, not read from tokens.
- **Keyboard journey:** login → dashboard → capacity (Tab/Enter only) → new analysis (empty-submit validation, sample fill, generate) → recompute → reviewer account: open pending review → approve → export → reports. Focus info logged per step; live regions monitored with MutationObservers (existing regions + dynamically added ones).
- **Reduced motion:** `reduce` vs `no-preference` on marketing hero (WAAPI census + pixel-diff frames 1.2 s apart), sample-analysis staged run (timed, live-log), and client recompute (animation census mid-run).
- **Mobile:** 375×812 touch emulation; every visible `a/button/input/select` measured against 24×24 (WCAG 2.5.8); overflow check; marketing menu semantics driven by keyboard incl. Escape.
- Evidence PNGs: `docs/audit/2026-07-29-ux-audit/evidence/after/07-accessibility--*.png`. Scripts: scratchpad `07-accessibility-v02…v12`.
- Dev servers pre-warmed on every route before judging; the `nextjs-portal` dev artifact excluded as before.

### Axe summary (after)

- **Marketing:** 0 violations on all 6 routes, light AND dark (before: `color-contrast` on 6/6 light routes, `link-in-text-block` on 6/6 dark).
- **Client:** 0 violations on 16/17 routes in both schemes (before: `color-contrast` on 17/17 light, `link-in-text-block` on 15/16 dark, `aria-progressbar-name` ×8, landmark/region on login + forgot-password). Only remainder: `page-has-heading-one` (moderate, best-practice tag) on **/audit-log** in the manager "Access restricted" state, both schemes.

---

## Disposition of prior findings

### 07-accessibility-01 — Gold-on-white light theme (was major) → **RESOLVED**
- **Measured:** light gold ink is now `rgb(131,103,26)` on white = **5.36:1** everywhere sampled: capacity headline "Supports 77% of proposed AI output" (24px/500, was 2.10), "Binding constraint: reviewer capacity" (14px), eyebrows (12px/600), footer "Legal notice", "Forgot password?". Dark gold unchanged at 8.84–9.99:1. Axe light-mode `color-contrast`: **0 nodes on all 23 routes** (was up to 26 nodes/route). Screenshots: `07-accessibility--client-capacity-light.png`, `--marketing-home-light.png`, `--client-dashboard-light.png`.
- **Interpretation:** the light theme now has its own darkened gold ink; the bright gold survives on dark. Exactly the recommended fix.

### 07-accessibility-02 — Login/forgot-password mixed themes in light mode (was major) → **RESOLVED**
- **Measured:** `/login` under `prefers-color-scheme: light` renders a light surface (card `rgb(255,255,255)`, inputs white, body `rgb(248,250,252)`); tagline and legal footer `rgb(64,64,64)` on white = **10.37:1** (was 2.03 on black); "Forgot password?" 5.36:1 underlined. Dark login: card `rgb(19,19,19)`, all sampled text 8.84–21:1. Screenshots: `--client-login-light.png`, `--client-login-dark.png`.

### 07-accessibility-03 — Recompute: focus dumped to top, no announcement (was major) → **RESOLVED**
- **Measured (live trace):** pressing Enter on focused RECOMPUTE → polite region fires **"Recomputing — creating a new analysis version…"** (aria-busy=1 mid-run); on completion an `sr-only` polite region fires **"Analysis updated — recomputed version loaded."** and `document.activeElement` is **`DIV#recomputed`** — the "Recomputed version — derived from …" banner at the top of the new version page (scrollY 0 because the focused banner is at page top, not a blind reset). Generate-scenarios likewise announces "Generating scenarios — computing ranked staffing plans…" and lands on a page whose title is the analysis goal (see -05), so the route announcer says something meaningful. Repeated under reduced motion with identical announcements. Screenshots: `--detail-recompute-focus.png`, `--detail-recompute-mid.png`, `--detail-recompute-after.png`.
- **Interpretation:** start announced, completion announced, focus placed on the versioning context. This is the fix I asked for, verified end-to-end twice.

### 07-accessibility-04 — New-analysis validation not associated/announced (was moderate) → **RESOLVED**
- **Measured:** empty submit → `aria-invalid="true"` on `#goal` and `#backlogText`, `aria-describedby="goal-error"` resolving to "Goal is required.", and focus moved to **`INPUT#goal`** (first invalid field). Screenshot: `--new-analysis-validation.png`.

### 07-accessibility-05 — Every client page titled "ARCHITECT" (was moderate) → **RESOLVED**
- **Measured `document.title` per route:** Sign in, Dashboard, Company context, Capacity board, Analyses, New analysis, Jira integration, Review queue, Reports, AI usage & limits, Settings, Team, Your account, Audit log, Legal notice, Reset your password — all "X | ARCHITECT"; analysis details are titled with the analysis goal ("Deliver the client portal rebuild in 12 weeks | ARCHITECT"). The Next.js route announcer therefore announces distinct titles on client-side navigation.

### 07-accessibility-06 — Footer link distinguishable only by 1.34:1 color (was moderate) → **RESOLVED**
- **Measured:** footer "Legal notice" now `text-decoration: underline` **at rest** in both apps and both schemes (link-vs-text still 1.35:1 dark / 1.94:1 light, which is fine *with* the underline per 1.4.1). Axe `link-in-text-block`: 0 across all 46 scans.

### 07-accessibility-07 — Progress bars unnamed (was moderate) → **RESOLVED**
- **Measured:** capacity board bars carry `aria-label` "Coding agents utilization", "Interns (planned) utilization", … (6 named; the second set of 6 in the DOM is the responsive duplicate under `display:none`, hence hidden from AT — verified); context page "Context completeness"; analysis detail "Analysis completeness". Axe `aria-progressbar-name`: 0.

### 07-accessibility-08 — Login error contrast + association (was moderate) → **RESOLVED**
- **Measured:** `/login?error=1` renders `p#login-error` with `role="alert"`; rose ink now **6.26:1** dark (`rgb(224,131,127)` on `rgb(37,25,25)`, was 3.77) and **5.73:1** light; both inputs get `aria-invalid="true"` + `aria-describedby="login-error"`. Screenshot: `--login-error-state.png`.

### 07-accessibility-09 — Marketing mobile nav hidden, no menu control (was moderate) → **RESOLVED**
- **Measured at 375×812:** header now has a 40×40 "Open navigation menu" button with `aria-expanded` and `aria-controls="mobile-nav"`; Enter opens full-width Product / Sample Analysis links (375×44), label flips to "Close navigation menu" with `aria-expanded="true"`; **Escape closes and returns focus to the menu button**. Screenshots: `--mobile-mkt-home.png`, `--mobile-mkt-menu-open.png`.

### 07-accessibility-10 — Targets under 24 px (was minor) → **IMPROVED**
- **Measured at 375×812:** marketing is clean (the only <24px node is the 1×1 *unfocused* skip link, which is 162×38 when focusable/visible — not a target-size failure). Client remainder: dashboard "Open capacity board" **139×21**, footer "Legal notice" **69×15** (inline-text exception applies — it sits inside the disclaimer sentence). Previous offenders ("TRUST CONTROLS" 127×12, "Morgan" 51×20, "Fill with a sample project" 164×21, five 283×21 history rows) all measure ≥24 or were restructured. One non-exempt 21 px control remains, so improved rather than resolved.

### 07-accessibility-11 — No skip link (was minor) → **RESOLVED**
- **Measured:** both apps: first Tab lands on "SKIP TO CONTENT", visible at 16,16 (162×38); Enter moves focus to `main#main-content`. Screenshots: `--client-skiplink-focus.png`, `--marketing-skiplink-focus.png`.

### 07-accessibility-12 — Missing autocomplete tokens (was minor) → **RESOLVED**
- **Measured:** login `email`/`current-password`; request-demo `name`/`email`/`organization`; honeypot still correctly `off`.

### 07-accessibility-13 — Hero animates indefinitely, no pause (was minor) → **RESOLVED**
- **Measured:** a "PAUSE ANIMATION" toggle button now sits under the hero CTAs (`aria-pressed` false→true, label flips to "PLAY ANIMATION"); after activation `document.getAnimations()` reports `paused` and frames 1.2 s apart are pixel-identical. Under `prefers-reduced-motion: reduce`, frames remain pixel-identical with no interaction. Screenshot: `--hero-paused.png`.

### 07-accessibility-14 — Static content marked role="status" (was minor) → **RESOLVED**
- **Measured on analysis detail:** live regions are now only the route announcer, an `sr-only` recompute-arrival announcer, and two *empty* polite status paragraphs that fill during async runs. The permanently visible timeline notes and the pricing banner are no longer live regions (the strategy is now the right way round: static text quiet, async status announced — see -03).

### 07-accessibility-15 — Audit-log restricted state: no heading, mismatched surface (was minor) → **IMPROVED**
- **Measured:** the *real* audit log (reviewer) now has H1 "Audit log", title "Audit log | ARCHITECT", and `th scope="col"` on all five column headers (was missing). The *manager* "Access restricted" state, however, still has **zero h1–h3** (axe `page-has-heading-one`, both schemes — the one remaining axe hit product-wide) and in dark mode the main area behind the black card still renders light gray (`--audit-log-restricted-dark.png`). Table `caption` still absent (minor hardening).

**Disposition counts: 13 resolved, 2 improved, 0 unchanged, 0 regressed.**

---

## NEW findings

### 07-accessibility-16 — Review decision and export: success is silent and focus is dropped to body
- **Severity:** moderate | **Confidence:** high | **App:** client | **WCAG:** 4.1.3 Status Messages; 2.4.3 Focus Order
- **Affected task:** the reviewer approve step and the export step of the core journey (both newly exercised to completion this cycle; the first pass only inspected them).
- **OBSERVED (measured):** submitting an Approve decision: MutationObservers on all live regions recorded **zero** announcements; after completion `document.activeElement` is **BODY** (the form unmounts and is replaced by "Record a superseding decision"); the visible confirmation "Review decision recorded…" renders via the `Banner` component which is `role="note"` — not a live region (`apps/client/src/components/planning/ui/banner.tsx:11`). Pressing EXPORT REPORT behaves the same: zero live-region updates, focus ends on BODY, while a role="note" banner + "Download .md file" link appear below (`apps/client/src/app/planning/analyses/[id]/ExportPanel.tsx:97-113`). Mechanism: the submit button disables itself while pending (`disabled={disabled || pending}`, `apps/client/src/components/planning/ui/form.tsx:59`), so the browser drops focus of the disabled element to body. Scroll position is preserved. Screenshots: `--review-after-approve.png`, `--after-export.png`.
- **INTERPRETATION:** the recompute/generate loops got proper announcers this cycle, but the review and export server-action forms did not — a screen-reader user approving or exporting hears nothing and lands nowhere; the new download link is easy to miss entirely. Lower cost than the old recompute bug (scroll intact, confirmations visible), hence moderate.
- **Recommendation:** reuse the recompute pattern: announce "Recording decision…"/"Decision recorded" and "Exporting…"/"Report exported — download link available" through the existing sr-only polite region, and move focus to the confirmation banner or download link.

### 07-accessibility-17 — Review "Decision" radio group has no programmatic group name
- **Severity:** minor | **Confidence:** high | **App:** client | **WCAG:** 1.3.1 Info and Relationships
- **OBSERVED (measured):** the four decision radios (Approve / Reject / Override / Request more information) each have a correctly associated wrapping label, but the group is a plain `div` — no `fieldset/legend`, no `role="radiogroup"`, no `aria-label` (`apps/client/src/components/planning/ui/form.tsx:150-172`); the visible "Decision" label is rendered by `FormField` without `htmlFor` so it is associated with nothing (`ReviewPanel.tsx:148-155`). A SR user tabbing in hears "Approve, radio, 1 of 4" with no indication the question is the review decision. Also noted: the required "Reason" textarea relies on native `required` validation (focus does move to it on empty submit — acceptable, but inconsistent with the aria-invalid wiring added to the new-analysis form.)
- **Recommendation:** `fieldset`+`legend` (or `role="radiogroup"` + `aria-labelledby` pointing at the existing label).

### Observations, not scored
- On routes without a top-nav entry (/planning/capacity, /planning/context, /planning/usage, …) no nav item carries `aria-current`; unique titles + H1s orient adequately, and aria-current is correctly present on Dashboard/Analyses/Reports/Settings routes (Settings is active on /audit-log).
- Focus after client-side route navigation rests on body (standard Next.js); with per-route titles the route announcer now conveys the destination, which resolves the practical harm noted in the first pass.
- "Load demo project" was not present on the dashboard (workspace already seeded), so its empty-state accessibility remains unverified — same limitation as the first pass.

---

## Positives preserved (verified, not just assumed)

- Dark-theme ratios unchanged and excellent (gold 8.84–9.99:1, muted body 13.48:1, labels 11.93:1).
- Full keyboard operability held through the extended journey, now including reviewer approve and export; no traps; client focus ring (2px gold box-shadow) intact; marketing skip link and UA rings visible on both themes.
- Sample-analysis staged run is still the model async pattern: keyboard-triggerable "PLAN THE QUARTER", 14 polite live updates over the ~8 s run with a visible SKIP button, and under reduced motion the simulation is skipped with the result (and one summary announcement) at ~0.1 s.
- Under reduced motion the analysis detail page runs **zero** animations at idle and during recompute (spinner census: 0 running).
- No horizontal overflow at 375×812 on any audited route (375/375 everywhere).
- No prohibited content observed on any audited route (no fake logos/testimonials/metrics; the exported report correctly labels itself decision support and carries the approval trail).

## Journeys re-tested

1. Keyboard sign-in incl. wrong password (light + dark), skip-link activation on both apps.
2. Dashboard tab walk (14 stops logged) → keyboard to capacity board.
3. New analysis: empty-submit validation → sample fill → generate (live-log traced) → detail.
4. Recompute with focus/scroll/live-region trace — normal and reduced motion.
5. Reviewer: queue → open pending analysis → approve (empty-reason validation, then submit) → export → reports history.
6. Marketing: hero motion census + pause toggle, request-demo autocomplete, sample-analysis staged run (both motion modes), mobile menu open/Escape.
7. Mobile 375×812 sweeps (marketing home; client dashboard/capacity/analyses/new).
8. Manager + reviewer /audit-log states.

## Limitations / uncertainty

- No real assistive technology (NVDA/JAWS/VoiceOver); announcement claims derive from DOM live-region mutation traces. In particular, `role="note"` banner insertions (finding -16) are *probably* silent in real SRs but some verbalize newly inserted content — the focus loss is measured fact either way.
- Chromium only; the marketing UA focus ring and reduced-motion behavior were not cross-checked in Firefox/Safari.
- The dashboard empty state ("Load demo project", incl. the new deadline-bound demo analysis seeding) could not be exercised — the workspace was already seeded.
- My live-region monitor logs mutations of tracked regions; a region *inserted with its final text in one shot* logs nothing (this is why -16 was verified against source, not just the trace).
- Contrast measured against composited solid backgrounds; text over the hero glow not sampled at every point.
- The finance and admin accounts were not exercised this cycle.
