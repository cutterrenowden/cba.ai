# `apps/marketing/src/components/marketing`

Reusable UI primitives for the ARCHITECT marketing design system.

**Canonical style rules and methodology:** [`../../STYLE.md`](../../STYLE.md)

**Token sources:** [`../../tailwind.config.ts`](../../tailwind.config.ts), [`../../src/app/globals.css`](../../src/app/globals.css)

## Import

```tsx
import {
  PageHeader,
  Section,
  Card,
  Button,
  ButtonLink,
  DataTable,
  DataTableRow,
  CtaSection,
} from "@/components/marketing";
```

Barrel export: [`index.ts`](./index.ts)

## Components

### `PageHeader`

Top-of-page block for inner routes (not the landing hero).

```tsx
<PageHeader
  eyebrow="Product"
  title="Decide how work should get done."
  description="Optional lead paragraph."
/>
```

Renders: gold eyebrow → Playfair `h1` → muted description.

### `Section`

Vertical section with consistent padding and `container-page` wrapper.

```tsx
<Section borderTop>  {/* optional top border */}
  {children}
</Section>
```

Use STYLE.md section rhythm guidance before overriding spacing.

### `Card`

Bordered content block. Use when grouping or interaction benefits from a contained surface. **No shadow.**

```tsx
<Card id="optional-anchor" className="sm:p-8">
  {children}
</Card>
```

Classes: `border border-outline-variant bg-black p-stack-md`

### `Button` / `ButtonLink`

| Variant | Appearance | Use for |
|---|---|---|
| `primary` (default) | Gold fill, black text | Main CTA |
| `secondary` | White border, transparent | Secondary action |

```tsx
<ButtonLink href="/request-demo">Request demo</ButtonLink>
<ButtonLink href="/product" variant="secondary">View Methodology</ButtonLink>
<Button type="submit">Submit</Button>
```

### `DataTable` / `DataTableRow`

Styled comparison table for true tabular comparisons.

```tsx
<DataTable columns={["COL A", "COL B", "COL C"]}>
  <DataTableRow cells={["Label", <span className="text-gold">98%</span>, "value"]} />
</DataTable>
```

First column left-aligned; remaining columns right-aligned.

### `CtaSection`

Centered bottom-of-page call to action. Keep it compact; page-end spacing decisions belong in STYLE.md.

```tsx
<CtaSection
  eyebrow="NEXT STEP"
  title="See how structured decision support works."
  primaryLabel="Request demo"
  primaryHref="/request-demo"
  secondaryLabel="Try sample analysis"   // optional
  secondaryHref="/sample-analysis"
/>
```

## Color tokens (Tailwind)

| Class | Hex | Use |
|---|---|---|
| `bg-black` | `#000000` | Page/card background |
| `text-white` | `#ffffff` | Headlines |
| `text-on-surface` | `#e5e2e1` | Body text |
| `text-on-surface-variant` | `#cfc4c5` | Muted text |
| `border-outline-variant` | `#4c4546` | Borders |
| `text-gold` / `bg-gold` | `#D4AF37` | Accents, CTAs, eyebrows |
| `bg-surface-container-high` | `#2a2a2a` | Table header background |

## Typography tokens

| Class | Font | Size |
|---|---|---|
| `font-display` | Playfair Display | headlines |
| `font-sans` | Inter | body, labels |
| `text-headline-xl` | — | 48px hero |
| `text-headline-lg` | — | 32px section |
| `text-headline-md` | — | 24px card title |
| `text-body-lg/md/sm` | — | 18 / 16 / 14px |
| `text-label-caps` | — | 12px uppercase |
| `eyebrow` | — | global utility in `globals.css` |

## Global utilities (`globals.css`)

| Class | Purpose |
|---|---|
| `.container-page` | Centered max-width container with responsive horizontal padding |
| `.section` | `py-stack-lg` section spacing |
| `.eyebrow` | Gold caps label |
| `.prose-muted` | Muted body paragraph |
| `.input-field` | Dark form input styling |

## Anti-patterns

When using these primitives, do **not**:

- Add `shadow-*`, `rounded-2xl`, or `rounded-3xl`
- Use `brand-*` (removed), `slate-*`, `amber-*`, or `emerald-*`
- Add `framer-motion`, scroll observers, or fade-in classes
- Bypass primitives with inline styles or one-off hex colors

## Related shell components

Not in this folder but part of the same visual system:

- [`../site-header.tsx`](../site-header.tsx)
- [`../site-footer.tsx`](../site-footer.tsx)
