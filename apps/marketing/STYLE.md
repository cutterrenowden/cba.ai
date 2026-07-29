# Marketing style guide

Canonical visual, UX, and design-methodology reference for all pages in `@cba/marketing`. Every public route should follow this document.

## Philosophy

The marketing site should feel **minimal, professional, and functional** - not decorative or AI-generated.

- Prefer clarity over flair.
- Prefer structure over ornament.
- Prefer short, direct copy over marketing hype.
- Every element should earn its place.

If a design choice does not help the user understand the product, remove it.

## Design methodology

Use this guide to make new pages feel like part of the same product, not to copy a single existing route.

- **One job per section.** A section should usually have one eyebrow, one headline, one supporting idea, and one clear next step. Avoid competing promo blocks, stat strips, or CTA clusters in the same band.
- **Lead with hierarchy.** The first viewport should establish brand, product promise, primary action, and one dominant visual idea before introducing secondary details.
- **Teach with one clear example.** When explaining product behavior, prefer one concrete artifact over a dense dashboard.
- **Use cards with intent.** Cards are for interaction, comparison, or clear grouping. If a border/background/radius does not improve understanding, remove it. Avoid card chrome in hero areas.
- **Keep closing CTAs compact.** End-of-page CTAs are final prompts, not content sections. Do not inflate them only to match the spacing of earlier sections.

## Section rhythm

Start with shared spacing and adjust only when the page composition needs it.

- Default sections use `py-stack-lg` (48px) through `.section`.
- Add vertical air when a short band feels compressed between neighboring sections. Change that section only; do not globally increase section padding.
- If a page-end CTA feels low when the user reaches the bottom of the page, add space after the CTA/footer divider, not empty space below the button inside the CTA.
- Prefer shared hairline borders (`border-outline-variant`) for separation instead of custom divider elements.
- Do not force symmetry between sections with different jobs. A mid-page explanatory band and a closing CTA should not necessarily share the same padding.

## Motion

**Allowed**

- Subtle hover states on links, buttons, and table rows (color/border change only).
- Focus rings for keyboard navigation.
- Essential UI feedback (form submission, active row state).
- Rare atmospheric motion in a primary visual, only when it supports hierarchy and stays sparse, brand-token based, and non-interactive.
- A purposeful staged product simulation on `/sample-analysis`, using brand tokens only, with skip control and reduced-motion fallback.

**Not allowed**

- Scroll-triggered reveals, fade-ins, or slide-ins.
- Parallax backgrounds.
- Staggered list animations.
- Dense decorative looping animations, glow blobs, aurora shaders, or particle effects.
- Auto-playing carousels.
- Motion that implies an element is interactive when it is not.

The site is static and confident. Content is visible on load. Prefer no motion over motion that competes with the message.

## Color palette

The site supports light and dark mode through semantic CSS variables mapped in `tailwind.config.ts`. The first visit follows `prefers-color-scheme`; the top-right `SiteHeader` horizontal switch saves a manual preference in `localStorage`. Theme toggles fade colors over ~250ms (`theme-transitioning`); the fade is skipped when `prefers-reduced-motion: reduce`.

| Token | Dark value | Light value | Usage |
|---|---|---|---|
| `background` | black | white | Page background |
| `surface` | charcoal | white | Header, elevated surfaces, table headers |
| `on-surface` | white | black | Headlines and body text |
| `on-surface-variant` | muted light gray | muted dark gray | Secondary text, table data |
| `outline-variant` | `#4c4546` | light warm gray | Borders, dividers |
| `surface-container-high` | `#2a2a2a` | soft warm gray | Table/header fills, progress tracks |
| `surface-container-low` | `#1c1b1b` | very light warm surface | Subtle cards/banners |
| `grid-stroke` | muted light gray | muted dark gray | Animated homepage grid lines |
| `efficiency-from` | white | black | Homepage "Efficiency" gradient text stop |
| `gold` | `#D4AF37` | `#D4AF37` | Accent fills/borders: CTAs, status-badge borders, grid flashes |
| `gold-ink` | `#D4AF37` | `#83671A` | Gold rendered as text (`text-gold` maps here): eyebrows, key metrics, gold links. Darkened in light mode for WCAG 4.5:1 contrast |

Use **semantic tokens** (`bg-background`, `bg-surface`, `text-on-surface`) rather than hardcoded `bg-black` / `text-white`. Use **gold sparingly** - eyebrows, primary buttons, key metrics, and one accent per section at most.

Do not introduce blue brand colors, amber warning boxes, gradients, or colored shadows on marketing pages.

## Typography

| Role | Font | Style |
|---|---|---|
| Headlines | Playfair Display | `font-display`, weights 500–700 |
| Body, labels, data | Inter | `font-sans`, weights 400–600 |
| Eyebrows | Inter | 12px, uppercase, `tracking-widest`, gold, weight 600 |
| Data tables | Inter | 14px, medium weight, slight letter-spacing |

Headline sizes:

- `headline-xl` - 48px hero titles
- `headline-lg` - 32px section titles
- `headline-md` - 24px card titles
- `body-lg` - 18px lead paragraphs
- `body-md` - 16px body copy
- `body-sm` - 14px captions and table cells
- `label-caps` - 12px uppercase labels

## Layout

| Token | Value |
|---|---|
| Max content width | `1440px` (`max-w-container-max`) |
| Desktop horizontal margin | `64px` (`px-margin-desktop`) |
| Mobile horizontal margin | `20px` (`px-margin-mobile`) |
| Section vertical padding | `48px` (`py-stack-lg`) |
| Element gaps | `8px` / `24px` / `48px` (`stack-sm` / `stack-md` / `stack-lg`) |

Spacing exceptions should follow the section rhythm principles above; do not normalize intentional composition choices back to the default without checking the page.

Border radius stays tight: `2px` default, `4px` for buttons, `8px` max for cards. Avoid large rounded corners (`rounded-2xl`, `rounded-3xl`).

## Components

Reuse primitives from `src/components/marketing/`:

| Component | When to use |
|---|---|
| `PageHeader` | Top of every inner page - eyebrow, title, description |
| `Section` | Vertical section wrapper with consistent padding |
| `Card` | Bordered content blocks when grouping helps comprehension - no drop shadow |
| `ButtonLink` | Primary (gold) and secondary (white border) calls to action |
| `DataTable` | True tabular benchmark or comparison data |
| `CtaSection` | Bottom-of-page centered call to action |

Global shell:

- `SiteHeader` - fixed semantic-surface header, ARCHITECT wordmark, caps nav, horizontal sun/moon theme switch, Request Demo CTA
- `SiteFooter` - brand, legal links, copyright

## Copy tone

The site exists to make one thing obvious: **ARCHITECT is a cost-benefit engine for deciding how work gets done.** It connects to Jira and Slack to see what a team is actually working on, checks that against current AI model pricing and capability, and recommends the most cost-effective path forward - AI, a person, or a hybrid of both. Every headline, subhead, and CTA should trace back to that sentence.

Voice:

- **Pithy** - one idea per sentence. Short beats comprehensive.
- **Tactile** - name concrete objects: backlog, route, cost, timeline, confidence, report.
- **Direct** - state what the product does.
- **Persuasive** - show the gain: faster routing, cleaner tradeoffs, defensible reports.
- **Confident** - avoid apology copy, page-level disclaimers, and timid qualifiers.
- **Professional** - no slang, emoji, or exclamation marks.
- **Clean** - no filler adjectives ("bespoke," "elite," "enterprise-grade") that don't add information.
- **Driven** - active verbs and concrete outcomes ("connects," "compares," "recommends") over abstract nouns ("framework," "architecture," "ecosystem").
- **Motivating** - invite the reader toward a clear next step; don't pressure or threaten them into one.

The product's premise is that AI, interns, employees, and contractors are all legitimate options with real tradeoffs. Copy compares tradeoffs; it never declares humans obsolete or ranks people as "legacy."

## Anti-patterns

Do not use on marketing pages:

- Blue-accented light themes or ad-hoc theme colors outside the semantic token set
- Gradient hero sections
- Large drop shadows (`shadow-soft`, `shadow-lg`)
- Amber or emerald alert boxes
- Pill-shaped cards with heavy rounding
- Scroll animations or intersection observers for reveal effects
- Stock-photo hero imagery or abstract AI art
- Glow effects, glassmorphism, or aurora backgrounds
- Overly dense icon grids without purpose
- Fake social proof or unlabeled performance metrics
- "New economy" / "elite access" framing, gatekeeping language ("access only," "secure your spot"), or urgency/fear tactics
- Copy that implies human workers are obsolete, inefficient, or "legacy" by default - the product compares tradeoffs, it does not declare a winner
- Page-level disclaimer copy. Keep legal language in the footer footnote and `/legal`.

## Implementation

Tokens live in:

- [`tailwind.config.ts`](./tailwind.config.ts)
- [`src/app/globals.css`](./src/app/globals.css)

### Documentation map

| Doc | Path |
|---|---|
| This style guide and methodology | `apps/marketing/STYLE.md` |
| App overview + agent index | `apps/marketing/README.md` |
| Routes and layout | `apps/marketing/src/app/README.md` |
| Component organization | `apps/marketing/src/components/README.md` |
| UI primitives reference | `apps/marketing/src/components/marketing/README.md` |
| Sample analysis / content libs | `apps/marketing/src/lib/README.md` |
| Monorepo apps index | `apps/README.md` |
| Visual regression checklist | `TESTING.md` §2 |

When adding a new marketing page:

1. Use `PageHeader` + `Section` + `Card` primitives.
2. Stick to the palette above - no ad-hoc colors.
3. Apply the composition, rhythm, motion, and copy principles before inventing route-specific patterns.
4. Wire CTAs to real routes (`/request-demo`, `/sample-analysis`, `/product`, etc.).
5. Run `npx pnpm --filter @cba/marketing build` before merging.

## Relationship to client app

This guide applies to **`apps/marketing` only**. The authenticated client (`apps/client`) and shared `@cba/ui` package retain their current styling until a separate rollout.
