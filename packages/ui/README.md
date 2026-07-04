# `@cba/ui`

Shared React UI primitives for decision-support surfaces.

## Purpose

Provide consistent, hard-to-miss presentation of:

- Decision-support-only messaging
- Confidence
- Review status
- Warnings
- Simple content panels

Used by `apps/client` today; intended for a future `apps/marketing` site as well (marketing must not import private workflow components that assume auth).

## Requirements

- React 19 peer dependency
- No business logic, no DB, no auth

## Import

```tsx
import {
  DecisionSupportBanner,
  ConfidenceBadge,
  ReviewStatusChip,
  WarningList,
  Panel,
} from "@cba/ui";
```

## Scripts

```bash
npx pnpm --filter @cba/ui build
```

## Components

| Component | Props | Use when |
|---|---|---|
| `DecisionSupportBanner` | optional `children` | Every authenticated analysis/recommendation page |
| `ConfidenceBadge` | `value: number` (0–1) | Near recommendation headline |
| `ReviewStatusChip` | `status: string` | Show pending/approved/overridden/etc. |
| `WarningList` | `warnings: string[]` | Compliance, safety, or validation warnings |
| `Panel` | `title`, `children` | Section cards on detail pages |

Default banner copy states that the system is decision support only and requires human review for employment-affecting uses.

## Styling notes

MVP components use inline styles so they work without requiring consumers to import a CSS bundle. The client app also uses Tailwind for page layout.

When evolving this package:

- Prefer accessible semantics (`role="note"`, non-color-only status)
- Keep risk/warning text readable without relying on color alone
- Do not hide uncertainty in collapsed footnotes

## Non-goals

- Form controls for intake (live in `apps/client`)
- Charts/visualizations (can be added later)
- Embedding cost calculations
