# `packages/db/prisma`

Prisma schema, local database file, and seed script.

## Files

| File | Purpose |
|---|---|
| `schema.prisma` | Models, enums, relations |
| `seed.ts` | Demo tenant bootstrap (destructive reset of demo data) |
| `dev.db` | Local SQLite database created by `prisma db push` |

## Commands

Run from `packages/db` or via pnpm filter:

```bash
npx pnpm --filter @cba/db exec prisma db push
npx pnpm --filter @cba/db seed
npx pnpm --filter @cba/db exec prisma studio
```

## Seed behavior

`seed.ts` deletes existing demo rows, then creates:

1. Company + Engineering department
2. Four users (admin/manager/finance/reviewer), password `password123`
3. Admin settings and default cost assumptions
4. Prompt versions for mock agents
5. Integration connection rows (disconnected)
6. Example task, analysis run, recommendation, audit events

Safe for local development only; do not run against production data.

## Switching to Postgres

1. Edit `schema.prisma` `datasource.db.provider` to `postgresql`
2. Point `DATABASE_URL` at Postgres
3. Re-run `prisma db push` (or create migrations with `prisma migrate dev`)

See [../README.md](../README.md) for full package docs.
