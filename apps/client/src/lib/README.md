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
