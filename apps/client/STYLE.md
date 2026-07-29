# Client app style guide

The app has **one design system**: the black/white/gold theme shared with
`apps/marketing`, applied to every authenticated page (`/dashboard`,
`/planning/**`, `/settings/**`, `/audit-log`, `/account`, `/login`, and the
shared `AppShell` header). The canonical visual reference is
[`apps/marketing/STYLE.md`](../marketing/STYLE.md) — read it before
building here; everything in that document applies, with the client-side
additions below.

History note: the app previously carried a second, legacy light theme
(`@cba/ui` + `.card`/`.btn` classes) for the original intake routes. Those
routes and the `@cba/ui` package were removed with the July 2026
reposition; do not reintroduce the legacy palette
(`ink`/`panel`/`accent`, raw `slate-*`, `.card`/`.btn`/`.input`).

### The component library

`apps/client/src/components/planning/ui/` provides the app's primitives
(panels, banners, badges, form fields, tables), styled with the tokens
below. Every authenticated page imports from this barrel.

### Tokens (`tailwind.config.ts`)

The planning token set mirrors `apps/marketing` and now supports light and dark mode through CSS variables. First visit follows `prefers-color-scheme`; the top-right `AppShell` horizontal switch saves a manual preference in `localStorage`. Theme toggles fade colors over ~250ms (`theme-transitioning`); the fade is skipped when `prefers-reduced-motion: reduce`.

### Voice

Client copy should be **pithy, tactile, direct, persuasive, and confident**.

- Use short sentences that name concrete objects: backlog, route, cost, timeline, confidence, report.
- Prefer action verbs: generate, compare, choose, export, tune, inspect.
- Remove page-level disclaimer banners. Keep legal language in the footer
  footnote and `/legal`.
- Avoid apology copy and timid qualifiers. Error states can be calm without sounding unsure.
- Keep compliance mechanics in code and docs, not in every product surface.

| Token | Dark value | Light value | Usage |
|---|---|---|---|
| `gold` | `#D4AF37` | `#D4AF37` | Accents as FILLS/BORDERS: CTAs, borders, rings, badges |
| `gold-ink` | `#D4AF37` | `#83671A` | Gold as TEXT. `text-gold` maps here (WCAG 1.4.3, audit BL-02); identical values to apps/marketing |
| `rose-ink` | `#E0837F` | `#A23B38` | Rose as TEXT. `text-rose` maps here (audit BL-15); `border-rose`/`bg-rose` keep the accent |
| `background` | black | white | Dashboard/planning/account/settings backgrounds |
| `surface` | charcoal | white | AppShell header, elevated surfaces, table headers |
| `on-surface` | white | black | Primary text |
| `on-surface-variant` | muted light gray | muted dark gray | Secondary text, table data |
| `outline-variant` | `#4c4546` | light warm gray | Borders, dividers |
| `surface-container-high` | `#2a2a2a` | soft warm gray | Table header background, progress track |
| `surface-container-low` | `#1c1b1b` | very light warm surface | Banner/alert background |
| `rose` | `#c2534f` | same | **New.** Hard error/rejected states only - see below |

Page background/text: `bg-background text-on-surface`, applied by the
route layouts/pages themselves (a historical artifact of the two-theme era;
safe to consolidate into the root layout in a future cleanup).

Spacing: `container-max` (1440px), `margin-desktop` (64px), `margin-mobile`
(20px), `stack-sm/md/lg` (8/24/48px), `gutter` (24px) - same as marketing.

Fonts: `font-display` (Playfair Display, headlines) and `font-plan-sans`
(Inter, body/labels/data). **Note the name**: Tailwind's default `font-sans`
utility still points at the original stack (historical); components must
use `font-plan-sans` explicitly, not `font-sans`. Font faces are loaded
once, additively, in the root
`src/app/layout.tsx` via `next/font/google` (`--font-inter`,
`--font-playfair` CSS variables on `<html>`).

Font sizes: `label-caps`, `body-sm/md/lg`, `headline-md/lg/xl`, `mono-data`
- identical scale to marketing.

Border radius: marketing overrides Tailwind's reserved `DEFAULT`/`lg`/`xl`
borderRadius keys directly. This app instead exposes the same three radius
values under **non-colliding key names** (a convention kept from the
two-theme era; changing it now would churn every component):

| Class | Value | Marketing equivalent |
|---|---|---|
| `rounded-plan` | `0.125rem` | `rounded` (DEFAULT) |
| `rounded-plan-lg` | `0.25rem` | `rounded-lg` |
| `rounded-plan-xl` | `0.5rem` | `rounded-xl` |

Use `rounded-plan*` classes in components; never `rounded-xl` (that still
means Tailwind's default `0.75rem`).

### Error color extension: `rose`

Marketing's STYLE.md forbids amber/emerald alert boxes, and this guide keeps
that rule. `/planning/**` is an operational surface that needs a non-color-
only affordance for hard error/rejected states (failed API calls, rejected
recommendations, insufficient confidence, stale/unavailable pricing) that
gold can't represent without becoming ambiguous with normal accents.

`rose` (`#c2534f`) is a single, restrained, desaturated red - not a bright
"bootstrap" red - added for exactly this purpose. Rules:

- Use `rose` **only** for hard error/rejected states. Never for warnings-in-
  general, disabled states, or decoration.
- Always pair `rose` with a text label and an icon glyph. Never rely on
  color alone to convey the error/rejected state.
- Prefer the shared primitives below (`ErrorBanner`, `WarningList`,
  `FieldError`, the `rejected`/`Insufficient` states of `ReviewStatusChip`/
  `ConfidenceBadge`) over ad-hoc `text-rose`/`border-rose` usage so this
  stays consistent.

### Components - `src/components/planning/ui/`

Import from the barrel:

```tsx
import {
  Banner,
  ErrorBanner,
  WarningList,
  ConfidenceBadge,
  ReviewStatusChip,
  ProvenanceChip,
  PricingFreshnessBadge,
  Panel,
  StatCard,
  EmptyState,
  PermissionDenied,
  ProgressBar,
  TripletBar,
  Spinner,
  DataTable,
  PlanningPageHeader,
  Button,
  Input,
  Textarea,
  Select,
  Checkbox,
  RadioGroup,
  Label,
  FieldError,
  FormField,
} from "@/components/planning/ui";
```

| Component | Notes |
|---|---|
| `PlanningPageHeader` | Top of every `/planning/**` page: eyebrow, `font-display` headline, description, optional actions. |
| `Panel` | Bordered content block (`border-outline-variant bg-surface`). |
| `StatCard` | Small label/value/hint stat block. |
| `EmptyState` | Centered neutral empty state with optional action link. |
| `PermissionDenied` | RBAC-failure panel - "Access restricted", no hard 404. |
| `Banner` | Gold-bordered note for concrete success/info states. It renders nothing without children. |
| `ErrorBanner` | Renders any `@cba/contracts` `ApiError`-shaped object with friendly copy per error code, icon, optional Retry button (`retryable`), optional `actionHref`/`actionLabel` link. |
| `WarningList` | Rose-bordered list, one icon+text row per warning. |
| `ConfidenceBadge` | Confidence thresholds; rose only below 0.5 ("Insufficient"). |
| `ReviewStatusChip` | Styled per `@cba/contracts` `ReviewStatus`: gold for pending/info_requested, neutral for approved/overridden/not_required, rose for rejected. |
| `ProvenanceChip` | Labels a fact's `@cba/contracts` `Provenance` value. |
| `PricingFreshnessBadge` | Takes a `PricingStatus` from `lib/pricing-freshness.ts`: "Pricing current" (gold dot), "Pricing update overdue" (gold), "Pricing update failed"/"Pricing data unavailable" (rose). |
| `ProgressBar` | Determinate 0-1 progress bar, `gold` or `rose` fill. |
| `TripletBar` | Optimistic/expected/pessimistic range visualization; takes a `format` fn for currency vs. duration. |
| `Spinner` | Inline spinner; falls back to a static glyph under `prefers-reduced-motion`. |
| `DataTable<T>` | Generic table: real `<table>` at `md:`+, stacked cards below. |
| `Button` / `Input` / `Textarea` / `Select` / `Checkbox` / `RadioGroup` / `Label` / `FieldError` / `FormField` | Form primitives styled with the tokens above. |

See each file under `src/components/planning/ui/` for exact prop types.

### When adding a new `/planning/**` or `/account` page

1. Wrap content in `PlanningPageHeader` + `Panel`/`DataTable`/etc. from the
   barrel above - never `@cba/ui`.
2. Stick to the tokens above; no ad-hoc hex colors or Tailwind default
   `slate`/`blue`/`amber`/`emerald` classes.
3. Every error/rejected-state affordance must pair `rose` with text + an
   icon.
4. Run `npx pnpm --filter @cba/client build` before merging.
