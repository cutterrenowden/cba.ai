# `packages/db/prisma`

Prisma schema, migration history, and seed script.

## Files

| File | Purpose |
|---|---|
| `schema.prisma` | Models, enums, relations (PostgreSQL) |
| `migrations/` | Committed migration history — the only way schema changes reach a database |
| `seed.ts` | Demo tenant bootstrap (destructive reset of demo data) |

## Commands

Run from `packages/db` or via pnpm filter (requires `DATABASE_URL`; locally
`docker compose up -d postgres` then
`postgresql://cba:cba@localhost:5432/cba?schema=public`):

```bash
npx pnpm --filter @cba/db exec prisma migrate dev     # create + apply a migration (dev)
npx pnpm --filter @cba/db exec prisma migrate deploy  # apply committed migrations (CI/prod)
npx pnpm --filter @cba/db seed
npx pnpm --filter @cba/db exec prisma studio
```

`prisma db push` is retired: every schema change must ship with a migration.

## Seed behavior

**The seed is destructive and guarded.** It wipes every tenant before
recreating demo data, so it refuses to run when `NODE_ENV=production`, when a
Railway environment is detected (`RAILWAY_ENVIRONMENT_NAME` /
`RAILWAY_PROJECT_ID`), or when `APP_ENV` is `staging` or `production`. The only
override is explicitly setting `SEED_ALLOW_DESTRUCTIVE=yes` against a
disposable database. Never run the seed in staging or production — use the
provisioning script (`pnpm --filter @cba/db provision`) for real tenants.

`seed.ts` deletes existing demo rows, then creates:

1. Company + Engineering department
2. Four users (admin/manager/finance/reviewer); the password is printed by the seed run (override with `SEED_DEMO_PASSWORD`)
3. Admin settings and default cost assumptions
4. Prompt versions for mock agents
5. Integration connection rows (disconnected)
6. Example task, analysis run, recommendation, audit events

Safe for local development only; do not run against production data.

See [../README.md](../README.md) for full package docs.
