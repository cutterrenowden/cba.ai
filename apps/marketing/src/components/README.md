# `apps/marketing/src/components`

App-specific React components for the public marketing site. **Not shared with `apps/client`.**

## Style reference

All components here must follow **[`../../STYLE.md`](../../STYLE.md)**:

- Black background, white text, gold accents
- Bordered cards — no drop shadows or gradients
- No scroll-triggered animations
- Shared composition and spacing methodology before one-off styling

Reusable layout primitives live in **[`marketing/`](./marketing/README.md)**. Prefer importing from `@/components/marketing` before writing one-off markup.

## Directory map

| Path | Purpose |
|---|---|
| [`marketing/`](./marketing/README.md) | Design-system primitives (`PageHeader`, `Card`, `ButtonLink`, etc.) |
| [`site-header.tsx`](./site-header.tsx) | Fixed top nav — ARCHITECT wordmark, caps links, Request Demo CTA |
| [`site-footer.tsx`](./site-footer.tsx) | Bottom legal/explore links |
| [`workflow-steps.tsx`](./workflow-steps.tsx) | Numbered product workflow rail |
| [`sample-demo.tsx`](./sample-demo.tsx) | Client-side animated sample analysis demo (`"use client"`) |
| [`demo-request-form.tsx`](./demo-request-form.tsx) | Demo request form (`"use client"`) |

## What not to put here

- Cost/scoring logic → `@cba/core` via `@/lib/sample-analysis`
- Static copy datasets → `@/lib/use-cases`
- Auth, database, or API calls — marketing has none

## `@cba/ui` vs marketing components

| Package / folder | Used by marketing? | Notes |
|---|---|---|
| `@/components/marketing/*` | Yes | Black/white/gold primitives |
| `@cba/ui` | **No** | Light/amber primitives for `apps/client` only |

Do not import `DecisionSupportBanner` from `@cba/ui` on marketing pages.
