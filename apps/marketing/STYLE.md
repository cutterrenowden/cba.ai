# Marketing style guide

Canonical visual and UX reference for all pages in `@cba/marketing`. Every public route should follow this document.

## Philosophy

The marketing site should feel **minimal, professional, and functional** — not decorative or AI-generated.

- Prefer clarity over flair.
- Prefer structure over ornament.
- Prefer short, direct copy over marketing hype.
- Every element should earn its place.

If a design choice does not help the user understand the product, remove it.

## Motion

**Allowed**

- Subtle hover states on links, buttons, and table rows (color/border change only).
- Focus rings for keyboard navigation.
- Essential UI feedback (form submission, active row state).

**Not allowed**

- Scroll-triggered reveals, fade-ins, or slide-ins.
- Parallax backgrounds.
- Staggered list animations.
- Decorative looping animations, glow blobs, aurora shaders, or particle effects.
- Auto-playing carousels.

The site is static and confident. Content is visible on load.

## Color palette

| Token | Hex | Usage |
|---|---|---|
| `black` | `#000000` | Page background, primary surfaces |
| `background` / `surface` | `#131313` | Elevated surfaces, table headers |
| `white` | `#ffffff` | Primary headlines, emphasis |
| `on-surface` | `#e5e2e1` | Body text |
| `on-surface-variant` | `#cfc4c5` | Secondary text, table data |
| `outline-variant` | `#4c4546` | Borders, dividers |
| `gold` | `#D4AF37` | Accents: eyebrows, CTAs, highlights, status badges |

Use **black and white** as the base. Use **gold sparingly** — eyebrows, primary buttons, key metrics, and one accent per section at most.

Do not introduce blue brand colors, amber warning boxes, gradients, or colored shadows on marketing pages.

## Typography

| Role | Font | Style |
|---|---|---|
| Headlines | Playfair Display | `font-display`, weights 500–700 |
| Body, labels, data | Inter | `font-sans`, weights 400–600 |
| Eyebrows | Inter | 12px, uppercase, `tracking-widest`, gold, weight 600 |
| Data tables | Inter | 14px, medium weight, slight letter-spacing |

Headline sizes:

- `headline-xl` — 48px hero titles
- `headline-lg` — 32px section titles
- `headline-md` — 24px card titles
- `body-lg` — 18px lead paragraphs
- `body-md` — 16px body copy
- `body-sm` — 14px captions and table cells
- `label-caps` — 12px uppercase labels

## Layout

| Token | Value |
|---|---|
| Max content width | `1440px` (`max-w-container-max`) |
| Desktop horizontal margin | `64px` (`px-margin-desktop`) |
| Mobile horizontal margin | `20px` (`px-margin-mobile`) |
| Section vertical padding | `48px` (`py-stack-lg`) |
| Element gaps | `8px` / `24px` / `48px` (`stack-sm` / `stack-md` / `stack-lg`) |

Border radius stays tight: `2px` default, `4px` for buttons, `8px` max for cards. Avoid large rounded corners (`rounded-2xl`, `rounded-3xl`).

## Components

Reuse primitives from `src/components/marketing/`:

| Component | When to use |
|---|---|
| `PageHeader` | Top of every inner page — eyebrow, title, description, optional trust banner |
| `Section` | Vertical section wrapper with consistent padding |
| `Card` | Bordered content blocks — no drop shadow |
| `ButtonLink` | Primary (gold) and secondary (white border) calls to action |
| `DataTable` | Tabular benchmark or comparison data |
| `CtaSection` | Bottom-of-page centered call to action |

Global shell:

- `SiteHeader` — fixed black header, ARCHITECT wordmark, caps nav, Request Access CTA
- `SiteFooter` — brand, legal links, copyright
- `TrustBanner` — decision-support disclaimer with gold border

## Copy tone

The site exists to make one thing obvious: **ARCHITECT is a cost-benefit engine for deciding how work gets done.** It connects to Jira and Slack to see what a team is actually working on, checks that against current AI model pricing and capability, and recommends the most cost-effective path forward — AI, a person, or a hybrid of both. Every headline, subhead, and CTA should trace back to that sentence.

Voice:

- **Pithy** — one idea per sentence where possible.
- **Direct** — state what the product does and does not do.
- **Professional** — no slang, emoji, or exclamation marks.
- **Clean** — no filler adjectives ("bespoke," "elite," "enterprise-grade") that don't add information.
- **Driven** — active verbs and concrete outcomes ("connects," "compares," "recommends") over abstract nouns ("framework," "architecture," "ecosystem").
- **Motivating** — invite the reader toward a clear next step; don't pressure or threaten them into one.
- **Honest** — illustrative numbers must be labeled as samples, not live benchmarks.

The product's premise is that AI, interns, employees, and contractors are all legitimate options with real tradeoffs. Copy compares tradeoffs; it never declares humans obsolete or ranks people as "legacy."

## Anti-patterns

Do not use on marketing pages:

- Light/white page backgrounds with blue accents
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
- Copy that implies human workers are obsolete, inefficient, or "legacy" by default — the product compares tradeoffs, it does not declare a winner

## Implementation

Tokens live in:

- [`tailwind.config.ts`](./tailwind.config.ts)
- [`src/app/globals.css`](./src/app/globals.css)

### Documentation map

| Doc | Path |
|---|---|
| This style guide | `apps/marketing/STYLE.md` |
| App overview + agent index | `apps/marketing/README.md` |
| Routes and layout | `apps/marketing/src/app/README.md` |
| Component organization | `apps/marketing/src/components/README.md` |
| UI primitives reference | `apps/marketing/src/components/marketing/README.md` |
| Sample analysis / content libs | `apps/marketing/src/lib/README.md` |
| Monorepo apps index | `apps/README.md` |
| Visual regression checklist | `TESTING.md` §2 |

When adding a new marketing page:

1. Use `PageHeader` + `Section` + `Card` primitives.
2. Stick to the palette above — no ad-hoc colors.
3. Wire CTAs to real routes (`/request-demo`, `/sample-analysis`, `/product`, etc.).
4. Include `TrustBanner` where employment or staffing decisions are discussed.
5. Run `npx pnpm --filter @cba/marketing build` before merging.

## Relationship to client app

This guide applies to **`apps/marketing` only**. The authenticated client (`apps/client`) and shared `@cba/ui` package retain their current styling until a separate rollout.
