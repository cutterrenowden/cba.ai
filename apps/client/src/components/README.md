# `apps/client/src/components`

App-specific React components (not shared across apps).

## `app-shell.tsx`

Authenticated layout chrome:

- Product title + decision-support subtitle
- Current user name/role/email
- Sign-out form (`POST /api/logout`)
- Primary navigation links to all client routes
- Page content container

Use on every authenticated page:

```tsx
<AppShell user={user}>{/* page body */}</AppShell>
```

Shared decision-support UI primitives live in `@cba/ui`, not here.
