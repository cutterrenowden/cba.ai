# Research Sources — ARCHITECT UX/UI Audit

Research agent, multi-agent UX/UI audit. All sources accessed 2026-07-29.

Verification key:
- **[fetched]** — page content retrieved and read directly on 2026-07-29.
- **[search-surfaced]** — located and summarized via web search on 2026-07-29; content not read in full. Use as corroboration, not as sole load-bearing evidence.

---

## 1. Accessibility standards (W3C)

| # | Title | URL | Publisher | Supports | Access date |
|---|-------|-----|-----------|----------|-------------|
| 1 | Web Content Accessibility Guidelines (WCAG) 2.2 (W3C Recommendation) | https://www.w3.org/TR/WCAG22/ | W3C | Canonical normative reference for all WCAG success criteria cited in recommendations (incl. 2.1.1 Keyboard, 2.2.2 Pause Stop Hide, 2.4.3 Focus Order, 2.4.7 Focus Visible, 3.3.1–3.3.3 error handling, 1.4.1 Use of Color). [search-surfaced; individual criteria verified via the fetched pages below] | 2026-07-29 |
| 2 | What's New in WCAG 2.2 | https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ | W3C WAI | The nine new WCAG 2.2 criteria with levels: 2.4.11 Focus Not Obscured (Min) AA; 2.5.7 Dragging Movements AA; 2.5.8 Target Size (Min) AA (24×24 CSS px); 3.2.6 Consistent Help A; 3.3.7 Redundant Entry A; 3.3.8 Accessible Authentication (Min) AA; plus AAA criteria. [fetched] | 2026-07-29 |
| 3 | Understanding SC 1.4.3: Contrast (Minimum) | https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html | W3C WAI | 4.5:1 normal text / 3:1 large text at AA; exceptions (logos, inactive, decorative); pointer to SC 1.4.11 Non-Text Contrast for charts/UI components. Directly load-bearing for the black/gold palette. [fetched] | 2026-07-29 |
| 4 | Understanding SC 1.4.10: Reflow | https://www.w3.org/WAI/WCAG22/Understanding/reflow.html | W3C WAI | AA; content must reflow at 320 CSS px width (1280px @ 400% zoom) without 2-D scrolling; exception for genuinely 2-D content (data tables, diagrams) but surrounding UI must still reflow. Governs responsive behavior of both apps. [fetched] | 2026-07-29 |
| 5 | Understanding SC 2.3.3: Animation from Interactions | https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html | W3C WAI | AAA; interaction-triggered motion must be disableable unless essential; `prefers-reduced-motion` is an accepted conformance technique; vestibular-disorder rationale. Load-bearing for the marketing hero motion. [fetched] | 2026-07-29 |
| 6 | Understanding SC 2.4.11: Focus Not Obscured (Minimum) | https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum | W3C WAI | AA; focused element must not be fully hidden by sticky headers/footers/overlays. [search-surfaced] | 2026-07-29 |

## 2. Performance and Core Web Vitals (Google)

| # | Title | URL | Publisher | Supports | Access date |
|---|-------|-----|-----------|----------|-------------|
| 7 | Web Vitals | https://web.dev/articles/vitals | Google / web.dev | Current CWV set and "good" thresholds at 75th percentile: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1; field vs lab tooling; TBT as lab proxy for INP. [fetched] | 2026-07-29 |
| 8 | Interaction to Next Paint (INP) | https://web.dev/articles/inp | Google / web.dev | INP definition (worst interaction over page lifetime, outliers trimmed), 200/500 ms thresholds, optimization approach (field data first, test interactions during load). Load-bearing for the planning app's heavy interactions. [fetched] | 2026-07-29 |
| 9 | prefers-reduced-motion: Sometimes less movement is more | https://web.dev/articles/prefers-reduced-motion | Google / web.dev | CSS/JS implementation of reduced motion; "reduce, don't remove" pattern; conditional stylesheet loading; `<picture>`-based static fallbacks; dynamic preference changes. [fetched] | 2026-07-29 |
| 10 | Interaction to Next Paint becomes a Core Web Vital on March 12 | https://web.dev/blog/inp-cwv-march-12 | Google / web.dev | Historical context: INP replaced FID as a Core Web Vital (2024). [search-surfaced] | 2026-07-29 |

## 3. Usability research (Nielsen Norman Group)

| # | Title | URL | Publisher | Supports | Access date |
|---|-------|-----|-----------|----------|-------------|
| 11 | Progressive Disclosure | https://www.nngroup.com/articles/progressive-disclosure/ | NN/g | Definition; progressive vs staged disclosure; guidelines: correct feature split via task analysis, obvious progression mechanics, strong labels/information scent, ≤ 2 disclosure levels. [fetched] | 2026-07-29 |
| 12 | B2B Usability | https://www.nngroup.com/articles/b2b-usability/ | NN/g | B2B sites underperform mainstream sites (58% vs 66% task success); pricing rated 29% more important than availability yet usually omitted; registration walls deter early-stage researchers; jargon without educational context breeds skepticism; multiple buying-committee personas. [fetched] | 2026-07-29 |
| 13 | B2B Website Usability report (research report) | https://www.nngroup.com/reports/b2b-websites-usability/ | NN/g | 188 guidelines from testing 293 B2B sites; serving multiple decision-makers across a long considered purchase. [search-surfaced] | 2026-07-29 |
| 14 | Taming Complexity: Designing Complex Applications | https://www.nngroup.com/articles/complex-application-design/ | NN/g | Eight principles for complex apps: learn by doing/safe experimentation with previews, efficiency cues, flexible nonlinear pathways, track thought processes (notes), coordinate with external tools (Excel), staged disclosure to reduce clutter, primary↔secondary information transitions (tooltips/expandable), visual salience of critical data. Core reference for the planning app. [fetched] | 2026-07-29 |
| 15 | Menu-Design Checklist: 17 UX Guidelines | https://www.nngroup.com/articles/menu-design/ | NN/g | Keep nav visible on desktop (no hamburger where space allows); expected placement; contrast; clear familiar labels, front-loaded; click-activated (not hover-only) submenus; adequate target sizes; sticky menus for long pages; avoid gimmick navigation. [fetched] | 2026-07-29 |
| 16 | Killing Off the Global Navigation: One Trend to Avoid | https://www.nngroup.com/articles/killing-global-navigation-one-trend-avoid/ | NN/g | Hiding global nav on desktop harms discoverability ("out of sight, out of mind"); hamburger acceptable only under small-screen constraints. [search-surfaced] | 2026-07-29 |
| 17 | Mega Menus Work Well for Site Navigation | https://www.nngroup.com/articles/mega-menus-work-well/ | NN/g | Mega menus (grouped, all-visible panels) outperform cascading menus for multi-level B2B navigation. [search-surfaced] | 2026-07-29 |
| 18 | Response Times: 3 Important Limits | https://www.nngroup.com/articles/response-times-3-important-limits/ | NN/g | 0.1 s (feels instant, no feedback needed) / 1 s (flow preserved, subtle cue) / 10 s (attention limit — percent-done indicator + interruptibility required). Basis for loading-feedback tiers. [fetched] | 2026-07-29 |
| 19 | Skeleton Screens 101 | https://www.nngroup.com/articles/skeleton-screens/ | NN/g | Skeletons appropriate for full-page loads of ~2–10 s; must mimic final layout/hierarchy; spinners for single modules; progress bars beyond 10 s; avoid "frame-only" skeletons. [fetched] | 2026-07-29 |
| 20 | How to Report Errors in Forms: 10 Design Guidelines | https://www.nngroup.com/articles/errors-forms-design-guidelines/ | NN/g | Inline validation after field completion; error adjacent to field; icon + color (not color alone); avoid modal and tooltip-only errors; avoid summary-only errors; escalating help on repeated errors. [fetched] | 2026-07-29 |
| 21 | How Users Read on the Web | https://www.nngroup.com/articles/how-users-read-on-the-web/ | NN/g | 79% of users scan; concise (−50% word count), scannable, objective copy improved measured usability up to 124%; "marketese" damages credibility and comprehension. [fetched] | 2026-07-29 |
| 22 | Trustworthiness in Web Design: 4 Credibility Factors | https://www.nngroup.com/articles/trustworthy-design/ | NN/g | Credibility from: design quality (typos/broken UI destroy trust), upfront disclosure (pricing, policies, contact), comprehensive/current content (show the process, not just results), connection to the wider web (third-party validation beats self-hosted testimonials). [fetched] | 2026-07-29 |
| 23 | Visual Hierarchy in UX: Definition | https://www.nngroup.com/articles/visual-hierarchy-ux-definition/ | NN/g | Hierarchy via contrast/saturation, scale (≈3 distinct sizes), grouping/whitespace; squint test; hierarchy failure = clutter and task failure. [fetched] | 2026-07-29 |

## 4. Forms and validation (government design systems, Baymard)

| # | Title | URL | Publisher | Supports | Access date |
|---|-------|-----|-----------|----------|-------------|
| 24 | Error message (component) | https://design-system.service.gov.uk/components/error-message | GOV.UK Design System (Government Digital Service) | Error summary at page top + red message adjacent to field; explain what went wrong and how to fix it in the field's own language; hidden "Error:" prefix for screen readers; `aria-describedby` association; never clear user input; don't use error styling for service-side problems. [fetched] | 2026-07-29 |
| 25 | Usability Testing of Inline Form Validation (research) | https://baymard.com/blog/inline-form-validation | Baymard Institute | Validate on blur (not per keystroke while typing); premature validation observed to frustrate and mislead; positive/success indicators reduce anxiety; error messages must clear keystroke-by-keystroke once fixed; 31% of sites lack inline validation, 4% implement it destructively. [fetched] | 2026-07-29 |

## 5. AI transparency and calibrated trust

| # | Title | URL | Publisher | Supports | Access date |
|---|-------|-----|-----------|----------|-------------|
| 26 | People + AI Guidebook — Explainability + Trust | https://pair.withgoogle.com/chapter/explainability-trust/ | Google PAIR | Calibrated (not maximal) trust; partial explanations focused on what affects decisions; data-source disclosure (scope/reach/removal); confidence display options (categorical buckets, N-best alternatives, ranges) and the risk of raw percentages; expectation-setting during onboarding. Core reference for methodology disclosure in the planning app. [fetched] | 2026-07-29 |
| 27 | HAX Toolkit — Guidelines for Human-AI Interaction (G1–G18) | https://www.microsoft.com/en-us/haxtoolkit/library/?content_type%5B%5D=guideline | Microsoft (based on Amershi et al., CHI 2019) | G1 make clear what the system can do; G2 how well it does it; G9 support efficient correction; G11 make clear why it did what it did; G14 update/adapt cautiously; G17 global controls. Applies to AI-agent capacity estimates and plan suggestions. [fetched] | 2026-07-29 |

## 6. Reference sites — current enterprise software marketing (all homepages fetched 2026-07-29)

These are references for recurring patterns, not templates. Their visual popularity does not prove conversion performance; none of these observations are A/B-test evidence.

| # | Title | URL | Publisher | Supports | Access date |
|---|-------|-----|-----------|----------|-------------|
| 28 | Linear homepage | https://linear.app | Linear | Outcome headline + one-line sub; product UI as hero; nav: Product/Resources/Customers/Pricing/Docs; named-person testimonials (OpenAI, Ramp); scale metric ("37,000+ product teams"); workflow-stage sections (Intake/Plan/Build/Monitor). [fetched] | 2026-07-29 |
| 29 | Stripe homepage | https://stripe.com | Stripe | Category-defining headline ("Financial infrastructure…"); logo carousel incl. Amazon/OpenAI; hard trust metrics (99.999% uptime, $1.9T volume); Pricing + Developers in top nav; docs-forward ("View developer docs"); case studies with numbers; bento-style feature layout. [fetched] | 2026-07-29 |
| 30 | Vercel homepage | https://vercel.com | Vercel | Dual CTA "Deploy now" (self-serve) + "Talk to sales"; Enterprise + Pricing + Get a Demo in nav; three deep case studies with scale metrics (Notion, Zapier, Mintlify); dark/light responsive hero imagery. [fetched] | 2026-07-29 |
| 31 | Datadog homepage | https://www.datadoghq.com | Datadog | "Free trial" + "See the platform" CTA pair; Docs in top nav; customer-logo band directly under hero; third-party analyst validation (Gartner Magic Quadrant) as trust signal; product-card grid with real dashboard screenshots. [fetched] | 2026-07-29 |
| 32 | Retool homepage | https://retool.com | Retool | Logo wall (Amazon, DoorDash…); quantified customer outcomes ("$8M and 20,000+ hours saved" — Ramp); "10,000+ teams" scale claim; repeat CTA at page end. [fetched] | 2026-07-29 |
| 33 | Snowflake homepage | https://www.snowflake.com/en/ | Snowflake | "Start for free" + "Contact sales" dual CTA; nav: Product/Solutions/Why Snowflake/Resources/Developers/Pricing; interactive product screenshots in hero; customer logos (DoorDash, Siemens); ecosystem/community trust signals. [fetched] | 2026-07-29 |

## 7. Secondary industry commentary (non-authoritative; corroboration only)

| # | Title | URL | Publisher | Supports | Access date |
|---|-------|-----|-----------|----------|-------------|
| 34 | Best SaaS Landing Page Examples: Design Patterns That Convert (2026) | https://www.vezadigital.com/post/best-saas-landing-page-examples | Veza Digital (agency blog) | Claimed common hero formula (outcome headline, one-line support, single primary CTA, trust signal below); trend away from abstract 3D toward real product UI. Marketing-agency claims, not controlled research — corroboration only. [search-surfaced] | 2026-07-29 |
| 35 | SaaS website design in 2026 | https://www.stan.vision/journal/saas-website-design | Stan Vision (agency blog) | 2026 trend observations: product-led heroes, bento grids, dark dev-tool aesthetic (Linear/Vercel as benchmarks). Same caveat as above. [search-surfaced] | 2026-07-29 |
