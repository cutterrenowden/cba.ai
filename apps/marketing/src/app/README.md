# `apps/marketing/src/app`

Next.js App Router entry points for the public marketing site.

## Style system (read first)

Before adding or editing a route, read:

1. **[`../../STYLE.md`](../../STYLE.md)** - canonical design guide (methodology, composition, spacing, typography, motion rules, anti-patterns)
2. **[`../components/marketing/README.md`](../components/marketing/README.md)** - reusable UI primitives
3. **[`../../tailwind.config.ts`](../../tailwind.config.ts)** - Tailwind token definitions
4. **[`globals.css`](./globals.css)** - global utilities (`.container-page`, `.eyebrow`, `.input-field`, scrollbar)

Marketing uses a **black / white / gold** dark theme. Do **not** use the client app's light blue palette or `@cba/ui` amber banners here. Use #D4AF37 for the gold.

Before custom layout work, apply the STYLE.md principles first: one job per section, clear hierarchy, intentional section rhythm, and restrained motion.

## Layout

| File | Role |
|---|---|
| [`layout.tsx`](./layout.tsx) | Root shell: fonts (Inter, Playfair Display), `SiteHeader`, `SiteFooter`, metadata |
| [`globals.css`](./globals.css) | Tailwind layers + marketing utility classes |
| [`page.tsx`](./page.tsx) | Landing `/` - hero, product explanation, integrations, CTA |

`layout.tsx` wraps every route. Pages should **not** duplicate header or footer.

## Routes

| File | URL | Notes |
|---|---|---|
| `page.tsx` | `/` | Landing only - uses marketing primitives and route-specific presentation |
| `product/page.tsx` | `/product` | `PageHeader` + `WorkflowSteps` + persona strip |
| `next.config.ts` redirect | `/use-cases` | Redirects to `/product` |
| `safety/page.tsx` | `/safety` | Compliance principles and product boundaries |
| `sample-analysis/page.tsx` | `/sample-analysis` | Wraps `SampleDemo` client component |
| `request-demo/page.tsx` | `/request-demo` | Wraps `DemoRequestForm` |

## Adding a new page

1. Create `your-route/page.tsx` under this directory.
2. Export `metadata` with a `title` (template adds `· ARCHITECT`).
3. Start with `<PageHeader>` for inner pages (not needed if extending landing patterns).
4. Wrap body sections in `<Section>` from `@/components/marketing`.
5. Use `Card`, `ButtonLink`, `CtaSection` when they match the section's job - no ad-hoc colors or chrome.
6. Update [`../../README.md`](../../README.md) routes table and [`../../../../TESTING.md`](../../../../TESTING.md) checklist.

## Server vs client

- Route `page.tsx` files are Server Components by default.
- Client interactivity lives in `@/components/*` (forms, sample demo, header scroll).
