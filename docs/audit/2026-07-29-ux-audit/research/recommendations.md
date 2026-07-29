# Research-Backed Recommendations — ARCHITECT (marketing site + planning app)

Research agent output, 2026-07-29. Product context: ARCHITECT is a capacity-planning SaaS for hybrid human + AI engineering teams — a public marketing site plus an authenticated planning app, black/gold enterprise design.

Each item is classified as exactly one of:
- **standards-backed** — a testable requirement or defined metric; the standard is cited.
- **recurring-pattern** — observed on 2+ current enterprise sites (fetched 2026-07-29). Caveat for ALL such items: these are references, not templates; visual popularity does not prove conversion performance. None of these observations are A/B-test evidence.
- **defect-fix-support** — research-backed general principle likely relevant to audit findings (NN/g, Baymard, PAIR, HAX and similar primary research; not a formal standard, not a mere fashion).
- **subjective-judgment** — the research agent's opinion; weigh accordingly.

Source numbers ("S#") refer to `sources.md` in this directory.

---

## A. Marketing site — messaging, hero, structure

**A1. Hero = outcome headline + one-sentence support + primary CTA + immediate trust signal.** — recurring-pattern (Linear, Stripe, Datadog, Snowflake; S28–S31, S33)
All four show a short outcome/category headline ("The product development system for teams and agents"; "Financial infrastructure to grow your revenue"; "AI-Powered Observability and Security"), one supporting sentence, one dominant CTA, and either customer logos or a scale metric directly beneath. For ARCHITECT: the hero should state the buyer outcome ("plan and commit engineering capacity across humans and AI agents" — in the product's own words), not the mechanism. Anything else above the fold competes with that message.

**A2. Show the real planning UI in or immediately below the hero; keep decorative 3D/2.5D scenes subordinate to it.** — recurring-pattern (Linear, Snowflake, Datadog, Vercel; S28, S31, S33, S30)
Linear's hero is a live in-product view; Snowflake shows interactive product screenshots; Datadog uses real dashboard captures. If ARCHITECT's 2.5D hero flow is abstract, pair it with (or replace it by) an actual plan/allocation screen so buyers can verify the product exists and looks credible. Industry commentary (S34, S35) claims abstract-3D heroes are declining in favor of product-led heroes — treat that claim as unproven for conversion, but product evidence is independently supported by NN/g trust research (S22: show the process, not just results).

**A3. Rewrite marketing copy for scanning: half the words, front-loaded conclusions, meaningful subheads, no "marketese."** — defect-fix-support (NN/g How Users Read on the Web, S21)
79% of users scan. Measured usability improved 58% from concise text and 27% from objective (non-promotional) language. Concretely: one idea per paragraph; verbs over adjectives; delete superlatives ("revolutionary", "seamless"); every section heading should carry information when read alone.

**A4. Define the category before selling it: explain "hybrid human + AI capacity planning" in plain terms and add an educational path.** — defect-fix-support (NN/g B2B Usability, S12)
NN/g found B2B sites routinely assume jargon knowledge and fail buyers who cannot yet frame their problem. ARCHITECT's category is novel; a buyer's first question is "what does it mean to plan capacity for AI agents alongside engineers?" Provide a short "How it works" section on the homepage and a methodology page (see A8). Serve the whole buying committee: an engineering-leader path (methodology, integrations) and an exec path (outcomes, risk, cost).

**A5. Publish pricing, or at minimum pricing indicators, and keep "Pricing" in the top nav.** — recurring-pattern (Stripe, Linear, Datadog, Vercel, Snowflake all carry top-nav Pricing; S28–S31, S33)
Independently supported by research: NN/g (S12) found users rated pricing information 29% more important than product availability, and its absence is the single most common B2B failure; NN/g credibility research (S22) lists upfront cost disclosure as a trust factor. If sales-led pricing is unavoidable, publish a starting price, a price-shaping explanation ("priced per planned seat, human or agent"), or a calculator — not a bare "Contact us."

**A6. Offer a dual conversion path: self-serve trial/sandbox CTA plus a sales/demo CTA, and repeat the CTA at page end.** — recurring-pattern (Vercel "Deploy now"/"Talk to sales"; Snowflake "Start for free"/"Contact sales"; Datadog "Free trial"/"See the platform"; Retool repeats its CTA at the footer; S30–S33)
Enterprise buyers split into evaluators who want to touch the product now and committees that need a guided demo. Do not force everyone through a demo form (see also A9).

**A7. Build a trust band: customer logos, one or two hard quantified outcomes, and third-party validation — preferably external.** — recurring-pattern (Stripe metrics + logo carousel; Datadog logo band + Gartner MQ; Linear "37,000+ product teams" + named-person quotes; Retool "$8M and 20,000+ hours saved"; S28–S32)
NN/g credibility research (S22) adds a constraint: external validation (analyst mentions, press, reviews, linked case studies) is trusted more than self-hosted testimonials. If ARCHITECT is early-stage with few logos, prefer one deep, named, numbers-bearing case study over an anonymous logo wall; do not fabricate scale signals.

**A8. Docs-forward trust: public documentation and a methodology page reachable from the top nav without registration.** — recurring-pattern (Datadog "Docs" in top nav; Linear "Docs"; Stripe "Developers" + "View developer docs"; S28, S29, S31)
For a data/decision product this doubles as methodology disclosure: publicly explain how capacity is modeled (inputs, assumptions, how AI-agent throughput is estimated, confidence/uncertainty handling, data retention). PAIR (S26) frames this as data-source and mechanism transparency; NN/g (S22) as "comprehensive, correct, current content." A capacity-planning tool asking teams to commit staffing decisions to its numbers must show its math before the login wall.

**A9. Keep early-research content outside registration walls.** — defect-fix-support (NN/g B2B Usability, S12)
Gating white papers, methodology, or sample plans behind forms deters prospects before credibility is established. Gate only high-intent assets (custom demo, POC), never the explanation of what the product is or how it computes.

**A10. Bento/feature-grid sections organized by workflow stage, not by internal feature names.** — recurring-pattern (Linear's Intake/Plan/Build/Monitor sections; Stripe's bento-style product categories; S28, S29)
For ARCHITECT the natural sequence is the planner's job: Model your team → Forecast capacity (human + agent) → Allocate & commit → Track vs plan. Label sections by these verbs; put feature nouns inside.

## B. Visual design system (black/gold, both apps)

**B1. Verify every gold-on-black and gray-on-black text pairing at ≥ 4.5:1 (normal text) / ≥ 3:1 (large text), and all meaningful non-text UI (chart lines, gauge fills, input borders, focus rings) at ≥ 3:1.** — standards-backed (WCAG 2.2 SC 1.4.3 Contrast (Minimum) AA; SC 1.4.11 Non-Text Contrast AA; S1, S3)
Dark-luxury palettes typically fail on: dimmed secondary text (gray ~#777 on near-black fails), gold used at low saturation for hints, and thin 1px hairline borders. Ratios must not be rounded — 4.499:1 fails. Action for the implementer: run an automated contrast pass over the token palette and fix at the token level, not per-screen.

**B2. Reserve gold for the top of the hierarchy: primary actions, key metrics, and current selection. Bulk UI in neutrals.** — subjective-judgment
With a two-tone identity, if gold marks everything premium it marks nothing important. Limit type scale to ~3 distinct sizes per view and let scale/spacing carry the rest of the hierarchy (NN/g visual hierarchy, S23, supports the general mechanism; the specific gold-budget rule is my judgment).

**B3. Focus indicators must be clearly visible on dark surfaces and never fully hidden under sticky headers/footers.** — standards-backed (WCAG 2.2 SC 2.4.7 Focus Visible AA; SC 2.4.11 Focus Not Obscured (Minimum) AA — new in 2.2; S1, S2, S6)
Default browser focus rings often vanish on black. Define a token-level focus style (e.g., 2px high-contrast ring + offset) and test that keyboard-focused elements scrolled into view are not obscured by the sticky nav.

## C. Motion and perceived performance

**C1. Honor `prefers-reduced-motion` everywhere; reduce, don't remove.** — standards-backed (WCAG 2.2 SC 2.3.3 Animation from Interactions — AAA but the cited conformance technique is exactly `prefers-reduced-motion`; SC 2.2.2 Pause, Stop, Hide — Level A — applies to any auto-playing hero motion longer than 5 s; S1, S5, S9)
The 2.5D hero flow and any parallax/scroll-driven motion must have a reduced variant: static or crossfade composition preserving the same information (web.dev pattern, S9: swap animation for opacity fades; serve static imagery via `<picture>`). Auto-playing motion > 5 s additionally needs a pause/stop control to meet Level A regardless of OS preference. JS-driven animation must check `matchMedia('(prefers-reduced-motion: reduce)')` and respond to live changes.

**C2. Hold both apps to Core Web Vitals "good" at p75: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 — with INP as the primary app metric.** — standards-backed (Google Core Web Vitals definitions and thresholds; S7, S8)
Marketing: the hero visual is almost certainly the LCP element — preload it, avoid blocking it on WebGL/JS boot, and give the staged sample-loading sequence reserved space so it cannot shift layout (CLS). App: plan recalculation, scenario switching, and drag interactions are INP-critical; INP counts the worst interaction of the session, so one 800 ms replan click fails the page. Measure in field (lab tools cannot measure INP; TBT is only a proxy — S7).

**C3. Tiered loading feedback: < 1 s nothing or subtle cue; ~1–10 s skeleton (full view) or spinner (single module); > 10 s determinate progress + interruptibility.** — defect-fix-support (NN/g Response Times, S18; Skeleton Screens 101, S19)
For ARCHITECT: sample-plan analysis and capacity recomputation should show a skeleton that mimics the final plan layout (same card/table geometry — S19), not a generic spinner; long AI-agent estimation runs (> 10 s) need percent-done or stage-labeled progress ("Analyzing repo… Estimating agent throughput…") and a cancel affordance. Skeletons that don't match the final layout, or that pop in after content, are worse than nothing (also a CLS risk, C2).

## D. Planning app — complexity, decision support, AI trust

**D1. Progressive disclosure with a defaults-first plan view; at most two disclosure levels.** — defect-fix-support (NN/g Progressive Disclosure, S11)
Initial plan screen: the few decisions every planner makes (team, horizon, capacity summary, biggest risks). Advanced parameters (per-agent efficiency curves, confidence thresholds, absorption modeling, stretch policies) behind clearly labeled expanders whose labels carry information scent ("Adjust agent throughput assumptions", not "Advanced"). Never exceed two levels of disclosure; decide the split from actual usage data, not org chart.

**D2. Safe experimentation: previewed, undoable, comparable plan changes.** — defect-fix-support (NN/g Complex Application Design, S14)
Capacity planning is a high-stakes, nonlinear workflow — exactly NN/g's complex-app profile. Implement: live preview of a parameter change's effect before commit; undo/history for plan edits; side-by-side scenario comparison; ability to jump between planning steps out of order (no rigid wizard); notes/annotations on plans (offload working memory across interrupted sessions); export to Excel/Sheets (coordinate with the tools the plan is actually socialized in).

**D3. Every AI-derived number must disclose its basis: assumptions in, confidence out.** — defect-fix-support (Google PAIR Explainability + Trust, S26; Microsoft HAX G11, S27)
Where the app shows an agent-capacity estimate or an absorption/stretch verdict, provide a one-click partial explanation: which inputs drove it, what data it was computed from, and what would change it. Prefer categorical confidence ("High/Medium/Low confidence" with defined meanings and recommended action) or ranges over bare percentages, which users misread without probability context (S26). This is the in-app half of the methodology disclosure in A8 — same content, two surfaces.

**D4. Calibrate trust in the AI planner: state what it can and cannot do, how well, and make correction cheap.** — defect-fix-support (Microsoft HAX G1, G2, G9, G14, G17, S27; PAIR expectation-setting, S26)
Onboarding and empty states should set scope honestly ("estimates agent throughput from historical PR data; does not account for X"). Every AI suggestion needs an efficient edit/override path whose override persists and is visibly respected (G9). When the estimation model changes, notify users and avoid silently re-rating existing committed plans (G14). Provide a global control over how aggressively the AI restages plans (G17). The goal is calibrated trust — a planner who over-trusts a capacity model ships a broken quarter.

**D5. Distinguish system states with words, not color alone — especially "stretched" vs "rejected" plan verdicts.** — standards-backed (WCAG 2.2 SC 1.4.1 Use of Color, Level A; S1)
Status semantics central to this product (feasible / stretched / rejected; human vs agent capacity) must be encoded redundantly: label + icon/shape + color. This also governs charts: series distinguishable by more than hue, and chart elements meeting SC 1.4.11 non-text contrast (S3).

**D6. Dashboard hierarchy: one primary answer per view, secondary detail via tooltip/expansion in place.** — defect-fix-support (NN/g Complex Application Design principles 7–8, S14; Visual Hierarchy, S23)
The plan overview should answer "can we commit to this plan?" at a glance — make that verdict the most salient element; supporting series and diagnostics accessible without leaving the screen (expand-in-place, hover/focus-triggered detail with keyboard-accessible equivalents). Remove decorative chrome that competes with data salience.

## E. Forms, validation, input flows (signup, plan parameters, team setup)

**E1. Error pattern: message adjacent to the field, in the field's own language, stating what happened and how to fix it; error summary at top for multi-error submits; `aria-describedby` linkage; never clear user input.** — standards-backed (GOV.UK Design System error message/summary pattern, S24; WCAG 2.2 SC 3.3.1 Error Identification A, SC 3.3.2 Labels or Instructions A, SC 3.3.3 Error Suggestion AA; S1)
Include a visually-hidden "Error:" prefix for screen readers and an icon so the state survives color-blindness (also NN/g S20). Do not use error styling for system problems the user can't fix (capacity/service issues get their own pattern — S24).

**E2. Validate on blur, not per keystroke while typing; clear the error keystroke-by-keystroke once the user fixes it; confirm success on complex fields.** — defect-fix-support (Baymard inline-validation research, S25; NN/g error-reporting guidelines, S20)
Premature validation measurably frustrates users; stale errors after correction destroy trust in the form. For numeric plan parameters (sprint capacity, agent counts), validate ranges on blur and show the computed consequence ("= 340 engineer-hours/sprint") as positive confirmation.

**E3. Honor WCAG 2.2's new form criteria: never re-ask for data already entered in the same flow (3.3.7 A); keep help mechanisms in a consistent position across pages (3.2.6 A); allow paste/password managers at login with no cognitive puzzles (3.3.8 AA).** — standards-backed (WCAG 2.2; S1, S2)
Concretely: org/team details entered at signup must pre-populate workspace setup; the help/contact affordance stays in one place across marketing and app; login must not block paste or require transcription/memory tests.

**E4. Interactive targets ≥ 24×24 CSS px, and any drag-based plan manipulation gets a single-pointer alternative.** — standards-backed (WCAG 2.2 SC 2.5.8 Target Size (Minimum) AA; SC 2.5.7 Dragging Movements AA; S1, S2)
Capacity tools love dense grids and drag-to-reallocate. Every drag (moving work between people/agents, resizing allocations) needs a click/tap equivalent (select → "move to…" menu, +/- steppers). Audit small hit areas: chart legend toggles, table row actions, timeline handles.

## F. Navigation and responsive behavior

**F1. Visible top-level navigation on desktop for both apps; hamburger only under small-screen constraint; submenus click-activated, not hover-only.** — defect-fix-support (NN/g Menu-Design Checklist, S15; Killing Off the Global Navigation, S16)
Hover-only menus fail touch and keyboard users; hidden desktop nav measurably reduces discovery. Marketing nav should mirror the recurring enterprise set — Product, Pricing, Docs, Customers/Resources, Login + primary CTA (pattern across S28–S31, S33) — but the visibility/click-activation rule is the research-backed part.

**F2. Reflow both apps at 320 CSS px width (= 1280 px at 400% zoom) with no two-dimensional scrolling; data-dense plan tables may scroll horizontally inside their own container, but page chrome, nav, and forms must reflow.** — standards-backed (WCAG 2.2 SC 1.4.10 Reflow AA; S4)
This is the standards floor for "responsive," and it is where planning grids usually fail: test the plan table, Gantt/timeline, and scenario-comparison views at 400% zoom. Cells within a scrolling table still need their content to meet the criterion.

**F3. Consistent navigation and naming between marketing site and app.** — defect-fix-support (NN/g menu labeling guidance S15; WCAG SC 3.2.3 Consistent Navigation AA reinforces the mechanics, S1)
If marketing sells "absorption analysis," the app must not call the same thing "load fitting." A vocabulary mismatch between the two apps is a trust and learnability defect; audit noun-for-noun.

---

## Cross-cutting note for the audit team

Two caveats govern how to weigh these items. (1) All recurring-pattern items describe what leading enterprise sites do, observed directly on 2026-07-29; convergence signals category convention and buyer familiarity, not measured conversion lift — do not cite them as performance evidence. (2) Standards-backed items are pass/fail and testable; treat any WCAG 2.2 AA failure (contrast, reflow, target size, focus, use-of-color, error identification) as a defect, not an opinion. Everything else is prioritized judgment: the strongest research signals for this specific product are pricing/methodology transparency (S12, S22, S26), progressive disclosure with safe experimentation in the planning app (S11, S14), and reduced-motion + INP discipline given the animated hero and computation-heavy app (S5, S8, S9, S18).
