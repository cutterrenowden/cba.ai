# `apps/client/src/components`

App-specific React components (not shared across apps).

## `app-shell.tsx`

Authenticated layout chrome, shared by every authenticated page (legacy **and**
`/planning/**`/`/account`):

- Product title + decision-support subtitle
- Current user name/role/email
- Sign-out form (`POST /api/logout`)
- Primary navigation links to legacy routes, plus a visually distinct black/gold
  "Planning" nav group (Context, Analyses, Capacity, Reviews, Reports, and
  permission-gated Integrations/Usage) and an Account link
- Page content container

Use on every authenticated page:

```tsx
<AppShell user={user}>{/* page body */}</AppShell>
```

Shared decision-support UI primitives for **legacy** routes live in `@cba/ui`, not
here.

## `planning/ui/`

A separate, black/gold component library used **only** by `/planning/**` and
`/account` — `Panel`, `DataTable`, `Banner`, `ErrorBanner`, badges, form primitives,
etc. Full component-by-component reference: [`../../STYLE.md`](../../STYLE.md).
Never import `@cba/ui` inside `/planning/**`/`/account`, and never import
`planning/ui/**` outside them — see that doc for why two systems coexist here.
