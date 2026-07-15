# `apps/client/src/lib`

Client-local libraries (not shared packages).

## `auth.ts`

Cookie-based session auth for the MVP.

### Responsibilities

- Authenticate email/password against `@cba/db` users (`bcrypt` hashes)
- Sign/verify HTTP-only `cba_session` cookies with `AUTH_SECRET`
- Attach/clear cookies on `NextResponse` for route handlers
- `getSessionUser()` / `requireUser()` for server components and actions

### Public helpers

| Function | Use |
|---|---|
| `authenticate(email, password)` | Validate credentials; returns `SessionUser` or `null` |
| `attachSessionCookie(response, user)` | Set session cookie on a redirect response |
| `clearSessionCookie(response)` | Clear session cookie |
| `getSessionUser()` | Read session from request cookies |
| `requireUser()` | Read session or redirect to `/login` |

### Session payload

```ts
{
  id: string;
  email: string;
  name: string;
  role: "manager" | "finance_analyst" | "reviewer" | "admin";
  companyId: string;
}
```

### Requirements

- `AUTH_SECRET` must be set in production
- Passwords are stored only as bcrypt hashes in `User.passwordHash`

### Production replacement

Replace with SSO (SAML/OIDC) + MFA per blueprint security design. Keep the `SessionUser` shape stable so `@cba/api` RBAC continues to work.

## `planning-api.ts`

Typed HTTP client for `/api/v1/**` (one function per endpoint, 19 total) used **only**
by the Planning Copilot section (`/planning/**`, `/account`). Every function:

- Zod-validates its input (for mutations) before ever sending a request
- Builds the URL from `process.env.APP_URL`, forwards the `cba_session` cookie, and
  fetches with `cache: "no-store"`
- Parses the response against the matching `@cba/contracts` schema
- Returns a discriminated union: `{ ok: true, data } | { ok: false, error }` — never
  throws for an API-shaped error, so callers don't need `try`/`catch`

Because this file imports real Zod schemas (values, not just types) from
`@cba/contracts`, it must only ever run server-side (Server Components, Server
Actions, or route handlers) — never imported into a `"use client"` component. See
`../app/planning/README.md`'s "Client bundle constraint" section for why.

## `planning-data-source.ts`

Defines the `PlanningDataSource` interface and the single `dataSource` export that
every `/planning/**` page/action depends on — never `planning-api.ts` directly. This
seam let the whole section be built and visually verified against fixture-backed mock
data before the live backend was wired in; the mock implementation was removed after
verification (see git history / `apps/client/src/app/planning/README.md`). Today
`dataSource` is `httpDataSource`, a thin wrapper over `planning-api.ts`.
