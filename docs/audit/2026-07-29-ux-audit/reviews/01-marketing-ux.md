# Marketing UX Review — ARCHITECT marketing site (localhost:3001)

**Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.**

Reviewer key: `01-marketing-ux` — first-time-visitor / marketing UX perspective.

---

## Method

All observations were made against the running dev server at http://localhost:3001 using Playwright (Chromium, headless), after a warm-up pass over every route so dev-compile latency would not be misattributed (first loads 1.8–2.9s, warm loads 0.5–0.7s — dev-server artifact, not judged).

- **Viewports:** desktop 1440x900; mobile 375x812 (touch emulation), plus a 390px header comparison.
- **Modes:** light and dark (`prefers-color-scheme` and the in-page toggle), and `prefers-reduced-motion: reduce`.
- **Routes walked:** `/`, `/product`, `/sample-analysis`, `/request-demo`, `/safety`, `/legal`, plus an intentional 404 (`/nonexistent-page`).
- **Interactions tested:** full landing scroll; every home CTA target; theme toggle (behavior + persistence); keyboard tab order; the sample analysis staged run watched end-to-end and **recorded on video** (`evidence/before/videos/01-marketing-ux--sample-analysis-run.webm`), including Skip, Replay, methodology expansion, and the reduced-motion bypass; the demo-request form (empty submit, invalid email, valid submit, immediate duplicate submit) with the `/api/demo-request` network responses captured; mobile overflow and tap-target measurement; computed-style contrast measurement of gold text in light mode.
- **Console/network:** captured on every script run. Across all routes the only console items were the React DevTools info banner and dev-only Fast Refresh logs; the only failed request was the intentional 404. No errors or failed requests on any real route.
- Repo source at `apps/marketing/src` read as supporting evidence (cited as file:line).

Screenshots referenced below live in `docs/audit/2026-07-29-ux-audit/evidence/before/`.

---

## Overall impression (first-time visitor test)

Within seconds the site answers most of the core questions. The hero — "AI ships faster than you can absorb." over "Capacity planning for hybrid human + AI engineering teams: see what your review capacity can merge, and the plan that ships — with math a CFO can sign." — states what it does, who it is for, and the differentiator in one screen (`01-marketing-ux--home-hero-light.png`). The scroll narrative (question → answer card → data grounding → CTA) is short and disciplined. Honesty is a genuine strength: "ILLUSTRATIVE SAMPLE — FIXED DATA" labels appear above and below the sample, the fictional org's numbers are flagged twice, the GitHub/AI-tool integration is explicitly "On the roadmap," Jira is "Available today" (and a real Jira integration exists in the client app — `apps/client/src/app/api/v1/integrations/jira/`), and there are no fake logos, testimonials, or invented usage metrics anywhere. I found none of the prohibited content.

The main failures are: mobile visitors lose the primary navigation entirely (no menu button); the signature gold fails contrast badly in the default light theme — including on the honesty labels themselves; the "View methodology" CTA points at a page with no methodology; and the "absorption ceiling" term/number is used before it is ever defined.

---

## Findings

### 01-marketing-ux-01 — Mobile has no primary navigation: Product and Sample Analysis links vanish with no menu button
- **Severity:** major · **Confidence:** high · **App:** marketing
- **Affected user task:** Navigating the site on a phone; reaching /product or /sample-analysis from any inner page.
- **OBSERVED:** At 375x812 the header contains only the logo, theme toggle, and REQUEST DEMO. DOM probe: `Product` and `Sample Analysis` links have `visible=false w=0`; `hasMenuButton: false` (no element with `aria-expanded` or a menu label exists). Source: nav is `hidden … md:flex` with no mobile alternative (`apps/marketing/src/components/site-header.tsx:60-63`). The footer contains only "Trust controls" and "Legal notice." On mobile, `/product` is reachable only via in-body links on the home page ("View methodology", "Product overview"); from `/legal`, `/safety`, or `/request-demo` there is no path to `/product` at all. Screenshots: `01-marketing-ux--mobile-home-hero-light.png`, `01-marketing-ux--mobile-home-full-light.png`.
- **INTERPRETATION:** A large share of first-visit B2B traffic is mobile (links opened from email/social). Losing the entire section nav — silently, with no hamburger — makes the site feel broken once a mobile visitor leaves the home page, and buries the product story pages the buying committee needs.
- **Recommendation:** Add a mobile menu (disclosure button with the two nav links; `aria-expanded` state), or at minimum surface Product / Sample Analysis links in the footer so every page has a path to them.

### 01-marketing-ux-02 — Gold text fails contrast in the default light theme (2.1:1), including the "Illustrative sample" honesty labels
- **Severity:** major · **Confidence:** high · **App:** marketing
- **Affected user task:** Reading section labels, the sample's answer headline, the recommended-plan row, hero diagram labels, and footer legal link — in the default theme, and for low-vision users at all.
- **OBSERVED:** Computed styles in light mode: gold `rgb(212,175,55)` on white measures **2.10:1** for the 12px/600 eyebrows (e.g. "HOW IT WORKS", and the trust-critical "ILLUSTRATIVE SAMPLE — FIXED DATA" label), the 24px answer headline "Review capacity caps agent output at 1.4x…", the 12px footer "Legal notice" link, and the 10px hero labels ("REVIEW GATEWAY"); **1.95:1** for the gold "Balanced hybrid" row on `rgb(246,246,246)`. WCAG AA requires 4.5:1 (3:1 for large text); every one of these fails, most by more than half. The same `--color-gold: 212 175 55` is used for both themes (`apps/marketing/src/app/globals.css:7,23`); on black it measures ~10:1 and is fine. Screenshots: `01-marketing-ux--home-hero-light.png`, `01-marketing-ux--home-scroll1-light.png`; measurements in method notes.
- **INTERPRETATION:** Light is the default theme, so the weakest rendering is the first one most visitors see. It is especially damaging that the labels doing the honesty work ("ILLUSTRATIVE SAMPLE — FIXED DATA") and the sample's single most important sentence (the gold answer headline) are the hardest text on the page to read. This undercuts both accessibility and the transparency positioning.
- **Recommendation:** Introduce a darker gold for text-on-light (e.g. in the `:root` block only; ~#8a6d1c region reaches 4.5:1 on white) while keeping the brighter gold for dark mode and for fills/borders. Keep black-on-gold buttons as they are (they pass).

### 01-marketing-ux-03 — 375px header is cramped: REQUEST DEMO clipped offscreen, toggle touches the wordmark
- **Severity:** moderate · **Confidence:** high · **App:** marketing
- **Affected user task:** Using the primary header CTA and theme toggle on a phone.
- **OBSERVED:** At 375x812, bounding boxes: logo right edge = 193px, toggle left edge = 193px (zero gap; the toggle pill visually collides with the serif "T" overhang — clearly visible in dark mode, `01-marketing-ux--mobile-request-demo-dark.png`), and the REQUEST DEMO button's right edge = **380px on a 375px viewport** — its right border is clipped offscreen (`body { overflow-x: hidden }` in `globals.css:48` hides the overflow rather than scrolling). The button label wraps to two lines. Same zero-gap at 390px. Screenshots: `01-marketing-ux--mobile-header-cramped.png`, `01-marketing-ux--mobile-home-hero-light.png`.
- **INTERPRETATION:** The single always-available conversion CTA looks broken on the most common small-phone width. Combined with finding 01, the mobile header is the weakest surface of an otherwise polished site.
- **Recommendation:** At small widths shrink the wordmark (or show only the gold "A" mark), and let the header CTA compress ("DEMO") or move into the mobile menu from finding 01. Verify at 360/375/390px.

### 01-marketing-ux-04 — "VIEW METHODOLOGY" links to /product, which contains no methodology
- **Severity:** moderate · **Confidence:** high · **App:** marketing
- **Affected user task:** A skeptical evaluator clicking the hero's secondary CTA to inspect the math.
- **OBSERVED:** Hero secondary CTA `VIEW METHODOLOGY → /product` (link dump). The /product page contains a four-step "How it works" and a "PROOF — Deterministic math" paragraph; the word "methodology" does not appear anywhere in its body text (full-page text capture). The actual methodology content — review-hours arithmetic, O–E–P ranges, rejection codes, sensitivity flip points — lives on /sample-analysis, inside a `<details>` that only exists after running the sample ("Methodology, assumptions, and full scenario detail", `01-marketing-ux--sample-methodology.png`).
- **INTERPRETATION:** For a product whose stated value is methodology transparency, the one CTA that promises methodology delivers a marketing overview instead. The visitor most likely to click it is the analytical buyer the site is courting; the mismatch reads as a bait-and-switch even though real methodology content exists two clicks away.
- **Recommendation:** Either point the CTA at /sample-analysis (perhaps auto-expanding the methodology section via a fragment), rename it to match /product ("How it works"), or add a genuine methodology section/anchor on /product.

### 01-marketing-ux-05 — The absorption ceiling is used before it is defined; "1.4x" is never explained on the homepage
- **Severity:** moderate · **Confidence:** medium · **App:** marketing
- **Affected user task:** A first-time visitor understanding the product's central concept — one of the audit's core questions.
- **OBSERVED:** The hero CTA reads "SEE YOUR ABSORPTION CEILING" before the term is defined anywhere (the hero subhead paraphrases the idea — "see what your review capacity can merge" — but never binds it to the label). The home answer card shows "1.4x / ABSORPTION CEILING" and "Review capacity caps agent output at 1.4x" with no unit or baseline on the page; the source defines it as `ceilingVsCurrentOutput: "1.4x"` (`apps/marketing/src/lib/sample-analysis.ts:71`) — i.e. relative to current merged output — but that baseline appears nowhere in the rendered homepage. Clicking the CTA lands on /sample-analysis, where the phrase "absorption ceiling" does not appear at all until the visitor runs the sample and expands the collapsed methodology (`01-marketing-ux--sample-result.png`: result leads with a different framing, "Review capacity supports 57% of the proposed AI-heavy plan"). The plain-language definition ("The org sustains 320 senior review hours/week; the AI-heavy plan needs 560…") is excellent but is the most buried text on the site (`01-marketing-ux--sample-methodology.png`).
- **INTERPRETATION:** The hero visual (agent output → review gateway → merged, with labeled lanes) does real explanatory work on desktop, and "1.4x" successfully signals "there is a computed number." But a visitor who wants to know *1.4x of what* cannot find out without running the sample and opening a disclosure — and the 57%-vs-1.4x switch between home and sample forces them to reconcile two framings of the same idea. The concept survives, but the explain-before-use test is only half passed.
- **Recommendation:** Add one defining clause where "1.4x" first appears (e.g. "1.4x current merged output — set by 320 review h/wk") and use the same framing (either the multiple or the percentage) on both home and sample result. Consider surfacing the two-sentence ceiling definition above the fold on /sample-analysis, since the hero CTA sends people there expressly to see it.

### 01-marketing-ux-06 — No privacy policy anywhere, while the demo form collects PII
- **Severity:** moderate · **Confidence:** high · **App:** marketing
- **Affected user task:** A privacy-conscious evaluator (or their counsel) deciding whether to submit name/work email/company.
- **OBSERVED:** The demo form collects name, work email, company, role, and free-text notes (`01-marketing-ux--request-demo-light.png`). The footer offers only "Trust controls" and "Legal notice"; /legal is a four-item disclaimer (information only / no professional advice / no guaranteed outcome / qualified review — `01-marketing-ux--legal-light.png`) and says nothing about how submitted personal data is handled, retained, or shared. /safety describes product-data principles ("Scoped data") but not website-visitor data. No privacy policy, no terms, no contact address exists on any page.
- **INTERPRETATION:** For a brand whose entire pitch is auditability and trust controls, having no statement about what happens to form PII is an incongruity buyers' legal reviewers will notice, and in many jurisdictions a compliance gap. (I did not verify legal requirements; flagging the trust/UX dimension.)
- **Recommendation:** Add a short privacy notice page, link it in the footer and next to the form's submit button.

### 01-marketing-ux-07 — Integration cards look clickable but are inert
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected user task:** Exploring the Jira / GitHub data-grounding claims on the homepage.
- **OBSERVED:** The "JIRA CLOUD" and "GITHUB & AI-TOOL USAGE" cards each carry an ↗ external-link arrow icon and a gold hover border (`hover:border-gold`), but DOM probing shows no `<a>`, `<button>`, or click handler on the card or any ancestor (`clickableAncestor: "none"`). Screenshot: `01-marketing-ux--home-scroll1-light.png`.
- **INTERPRETATION:** The ↗ affordance promises navigation that never happens — a small presentation-only element on a site that otherwise avoids them. Content of the cards is honest (Jira "Available today" matches a real integration in the client app; GitHub is labeled "On the roadmap").
- **Recommendation:** Remove the arrow icons and hover affordance, or make the cards link somewhere real (e.g. /product#how-it-works step 01).

### 01-marketing-ux-08 — Demo-form success card mentions the sample analysis without linking it
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected user task:** Continuing the journey after submitting a demo request.
- **OBSERVED:** After a successful POST (`/api/demo-request → 200 {"ok":true}`), the card reads "…Meanwhile, you can explore the sample analysis." as plain text — no link (`apps/marketing/src/components/demo-request-form.tsx:117-120`; screenshot `01-marketing-ux--demo-form-duplicate.png`). The only sample link on the page after success is in the sidebar aside. The form itself behaved well in testing: native validation on empty/invalid fields focuses the first invalid input, the button disables to "SUBMITTING...", an `aria-live` region announces progress, and errors render as `role="alert"`.
- **INTERPRETATION:** The success state is the one moment the visitor has explicitly asked for more; sending them to the self-serve proof is the obvious next step and the copy already promises it.
- **Recommendation:** Make "explore the sample analysis" a link to /sample-analysis.

### 01-marketing-ux-09 — 404 is the framework default with no recovery content
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected user task:** Recovering from a mistyped or dead link.
- **OBSERVED:** `/nonexistent-page` renders Next.js's default "404 | This page could not be found." inside the site chrome; the tab title stays the generic site default; no links or search in the body (`01-marketing-ux--404-light.png`; console shows the expected single 404 resource error).
- **INTERPRETATION:** Low traffic surface, low effort to fix; the default styling is a small brand seam on an otherwise consistent site.
- **Recommendation:** Add a branded `not-found.tsx` with links to home, product, and sample analysis.

### 01-marketing-ux-10 — Mobile drops the hero visualization that explains the core concept
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected user task:** A mobile visitor grasping the absorption-ceiling concept quickly.
- **OBSERVED:** At 375px the animated "AGENT OUTPUT → REVIEW GATEWAY → MERGED" canvas is absent; the hero is text-plus-buttons and scrolls straight to "How it works" (`01-marketing-ux--mobile-home-full-light.png`). On desktop the canvas is well built: `role="img"` wrapper with a genuinely descriptive `aria-label`, and a static scene under `prefers-reduced-motion` (verified; `01-marketing-ux--home-reduced-motion.png`).
- **INTERPRETATION:** Defensible performance tradeoff, but combined with finding 05 it means mobile first-timers get the least conceptual support of any audience.
- **Recommendation:** Consider a lightweight static SVG of the same three-lane diagram for small screens.

### 01-marketing-ux-11 — Footer "TRUST CONTROLS" tap target is 12px tall
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected user task:** Reaching the trust page from the footer on touch devices.
- **OBSERVED:** Mobile tap-target measurement: footer `TRUST CONTROLS` link 127x12px (WCAG 2.5.8 minimum is 24x24; common guidance 44px). Other small targets: theme toggle 49x32px. Measurement dump in method notes.
- **Recommendation:** Add padding to footer links to reach at least 24px height.

### 01-marketing-ux-12 — Eyebrow chips styled like buttons ("GET STARTED", "PILOT", "NEXT STEP")
- **Severity:** subjective · **Confidence:** medium · **App:** marketing
- **OBSERVED:** The CTA sections render their eyebrow label inside a bordered chip (`border border-gold/30 px-6 py-2`, `apps/marketing/src/components/marketing/cta-section.tsx:21-23`) directly above real buttons; visually it reads as a third, non-functional button (`01-marketing-ux--home-scroll2-light.png`).
- **INTERPRETATION:** Mild affordance noise; some designers would defend the chip as a section label device.
- **Recommendation:** Drop the border or restyle as plain eyebrow text.

---

## Positive observations (things to preserve)

- **Honest labeling is exemplary and consistent:** "ILLUSTRATIVE SAMPLE — FIXED DATA" appears above and below the sample on every state; the result footer repeats "Fixed illustrative numbers… In the product, every figure is computed deterministically"; the roadmap integration is labeled "On the roadmap"; no fake customers, logos, testimonials, usage metrics, or accuracy claims anywhere on any page. None of the prohibited positioning (intern-vs-AI, agency-first, mocked Slack) appears.
- **The sample analysis is the best page on the site** (video: `videos/01-marketing-ux--sample-analysis-run.webm`): staged loading (~8.5s) with meaningful stage labels, a Skip control, Replay, `aria-live` on the container, and a reduced-motion bypass straight to the result (verified). The result leads with one clear insight, shows rejected plans *with reasons and codes*, and the expandable methodology (O–E–P ranges, flip points) is exactly the transparency the brand promises.
- **Form engineering is solid:** honeypot, `aria-busy`, `role="alert"` errors, duplicate-submit guard, rate limits, and generic non-leaky error copy (`route.ts`).
- **Theme handling:** respects `prefers-color-scheme` on first paint (no flash observed), toggle is a labeled `role="switch"`, choice persists across navigation; dark mode is coherent on all pages.
- **Hygiene:** zero console errors and zero failed requests on all real routes; no horizontal overflow on any route at 375px; keyboard tab order is logical with visible focus.

---

## Journeys tested

1. Cold landing → full home scroll → hero CTA → /sample-analysis → run sample to result → expand methodology → Replay (desktop light, video recorded).
2. Home → View methodology → /product → Try sample analysis / Trust controls → /safety → Talk with us → /request-demo.
3. Demo request: empty submit → invalid email → valid submit → success card → immediate duplicate submit (network captured).
4. Mobile 375x812 walk of all six routes (light + dark), including running the sample and the form pages; header/tap-target measurement.
5. Theme toggle + persistence; keyboard tab-through of home; reduced-motion pass on home and sample; intentional 404.

## Limitations / uncertainty

- Dev servers only: first-load latencies and the Next.js dev badge ("N" bubble, bottom-left of many screenshots) are dev artifacts and were excluded from judgment; production bundling, SEO/meta rendering, analytics, and reCAPTCHA behavior (site key unset locally, so the live verification path was not exercised) could not be assessed.
- Contrast figures are computed from `getComputedStyle` colors with the WCAG relative-luminance formula; sub-pixel rendering and the animated gradient on the hero word "absorb" were not measured frame-by-frame.
- I did not test Safari/Firefox, screen readers end-to-end, high-zoom (400%) reflow, or real touch hardware.
- Email delivery on form submit is intentionally skipped in dev (`accepted_email_skipped` path), so the success state was verified against a 200 response, not actual delivery.
- I read client-app source only to verify the Jira "available today" claim; I did not audit the client app itself.

## Disagreement-risk notes (where other reviewers may reasonably differ)

- **Severity of the mobile nav gap (finding 01):** with only two nav destinations, some will argue the home-page body links suffice and rate this moderate rather than major. I rate it major because inner pages become navigational dead-ends on mobile.
- **Finding 05:** a reviewer focused on emotional resonance may argue "SEE YOUR ABSORPTION CEILING" works *because* it is intriguing-before-defined, and that the hero diagram plus subhead is definition enough; my medium confidence reflects that.
- **"0.79 measured on recent work" / "the measured absorption ceiling"** inside the sample's methodology uses measurement language for fictional numbers. I judged this acceptable because the surrounding frame says "fixed illustrative numbers" twice, but a stricter honesty reviewer could flag the word "measured" as implying real telemetry.
- **Hero CTA "SEE YOUR ABSORPTION CEILING" → a fixed sample:** the destination shows a fictional org's ceiling, not "yours." I read the double "illustrative" labeling as adequate; another reviewer might call the pronoun an over-promise.
- **The Jira mark** on the home data card is a third-party logo used to denote a real, shipped integration — standard practice, not identity copying — but a brand-focused reviewer may want a trademark-attribution line.
- **Finding 12** is taste; I marked it subjective deliberately.
