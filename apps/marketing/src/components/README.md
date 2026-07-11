# `apps/marketing/src/components`

App-specific React components for the public marketing site. **Not shared with `apps/client`.**

## Style reference

All components here must follow **[`../../STYLE.md`](../../STYLE.md)**:

- Black background, white text, gold accents
- Bordered cards — no drop shadows or gradients
- No scroll-triggered animations

Reusable layout primitives live in **[`marketing/`](./marketing/README.md)**. Prefer importing from `@/components/marketing` before writing one-off markup.

## Directory map

| Path | Purpose |
|---|---|
| [`marketing/`](./marketing/README.md) | Design-system primitives (`PageHeader`, `Card`, `ButtonLink`, etc.) |
| [`site-header.tsx`](./site-header.tsx) | Fixed top nav — ARCHITECT wordmark, caps links, Request Access CTA |
| [`site-footer.tsx`](./site-footer.tsx) | Bottom legal/explore links |
| [`trust-banner.tsx`](./trust-banner.tsx) | Decision-support disclaimer (marketing-local; does **not** use `@cba/ui`) |
| [`workflow-steps.tsx`](./workflow-steps.tsx) | Numbered 6-step product workflow cards |
| [`sample-calculator.tsx`](./sample-calculator.tsx) | Client-side sample analysis form + results (`"use client"`) |
| [`demo-request-form.tsx`](./demo-request-form.tsx) | Placeholder demo request form (`"use client"`) |

## What not to put here

- Cost/scoring logic → `@cba/core` via `@/lib/sample-analysis`
- Static copy datasets → `@/lib/use-cases`
- Auth, database, or API calls — marketing has none

## `@cba/ui` vs marketing components

| Package / folder | Used by marketing? | Notes |
|---|---|---|
| `@/components/marketing/*` | Yes | Black/white/gold primitives |
| `@/components/trust-banner.tsx` | Yes | Local dark-theme disclaimer |
| `@cba/ui` | **No** | Light/amber primitives for `apps/client` only |

Do not import `DecisionSupportBanner` from `@cba/ui` on marketing pages.
