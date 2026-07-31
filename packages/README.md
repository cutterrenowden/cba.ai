# `/packages`

Shared libraries used by applications. Packages are TypeScript source consumed directly by Next.js via `transpilePackages` (no separate publish step in MVP).

## Package map

| Package | Name | Responsibility |
|---|---|---|
| [`core/`](./core/) | `@cba/core` | Pure deterministic planning engine: cost, capacity, absorption ceiling, timeline, scenarios, policy, sensitivity, calibration, safety |
| [`contracts/`](./contracts/) | `@cba/contracts` | Public Zod schemas, error codes, fixtures, API envelopes |
| [`db/`](./db/) | `@cba/db` | Prisma client, schema, seed |
| [`api/`](./api/) | `@cba/api` | Domain services, RBAC, audit, orchestration |
| [`ai/`](./ai/) | `@cba/ai` | LLM client + normalizer/profiler agents (proposals only) |
| [`integrations/`](./integrations/) | `@cba/integrations` | Jira Cloud client + issue mapper (DB-free) |
| [`pricing/`](./pricing/) | `@cba/pricing` | Model-pricing snapshot adapter |

## Dependency rules

Preferred direction (dependents point downward):

```text
apps/client
    → @cba/api → @cba/ai, @cba/core, @cba/db, @cba/integrations, @cba/contracts, @cba/pricing
    → @cba/db (auth/session reads)
    → @cba/contracts (types for client components)

apps/marketing
    → no workspace packages (fully self-contained)
```

Guidelines:

- `@cba/core` must stay free of DB, network, and React dependencies.
- `@cba/ai` may depend on `@cba/contracts` schemas and `@cba/core` safety checks only.
- `@cba/integrations` must stay free of DB; persistence of connection state lives in `@cba/api` + `@cba/db`.

## Testing packages

```bash
npx pnpm --filter @cba/core test
npx pnpm --filter @cba/integrations test
npx pnpm --filter @cba/api test
```

Each package README documents its public API and how to extend it.
