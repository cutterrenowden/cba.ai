# `/packages`

Shared libraries used by applications. Packages are TypeScript source consumed directly by Next.js via `transpilePackages` (no separate publish step in MVP).

## Package map

| Package | Name | Responsibility |
|---|---|---|
| [`core/`](./core/) | `@cba/core` | Pure deterministic economics, scoring, sensitivity, safety |
| [`db/`](./db/) | `@cba/db` | Prisma client, schema, seed |
| [`api/`](./api/) | `@cba/api` | Domain services, RBAC, audit, orchestration |
| [`ai/`](./ai/) | `@cba/ai` | Agent contracts + mock implementations |
| [`integrations/`](./integrations/) | `@cba/integrations` | External system provider interfaces/mocks |
| [`ui/`](./ui/) | `@cba/ui` | Shared React UI primitives |

## Dependency rules

Preferred direction (dependents point downward):

```text
apps/client
    → @cba/api → @cba/ai, @cba/core, @cba/db, @cba/integrations
    → @cba/ui
    → @cba/db (auth/session reads)
    → @cba/core (intake safety checks in server actions)

apps/marketing
    → @cba/core (sample analysis only)
    → local components in src/components/marketing/ (not @cba/ui)
```

Guidelines:

- `@cba/core` must stay free of DB, network, and React dependencies.
- `@cba/ai` may depend on `@cba/core` types/schemas only.
- `@cba/integrations` must stay free of DB; persistence of connection state lives in `@cba/api` + `@cba/db`.
- `@cba/ui` is presentation-only (no business logic). Used by `apps/client`; **not** used by `apps/marketing` (see [apps/marketing/STYLE.md](../apps/marketing/STYLE.md)).

## Testing packages

```bash
npx pnpm --filter @cba/core test
npx pnpm --filter @cba/integrations test
npx pnpm --filter @cba/api test
```

Each package README documents its public API and how to extend it.
