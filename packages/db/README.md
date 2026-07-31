# `@cba/db`

Database access layer: Prisma schema, client singleton, and seed data.

## Purpose

Persist tenant-scoped entities for the decision-support platform:

- identity (company, users, roles)
- intake (tasks, projects, internship programs)
- assumptions and admin settings
- analysis runs, recommendations, review decisions
- outcomes, reports, audit logs
- integration connections/events
- prompt versions

## Requirements

- Node.js 20+
- Prisma 6
- PostgreSQL 16 (local: `docker compose up -d postgres` from the repo root)

## Environment

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (**required** — the client throws at import time without it) |

Local development value (matches [docker-compose.yml](../../docker-compose.yml)):

```text
DATABASE_URL=postgresql://cba:cba@localhost:5432/cba?schema=public
```

SQLite was retired in Phase 2; `file:` URLs are rejected with a setup hint.

## Migrations

Schema changes ship as committed migrations in `prisma/migrations/`:

- Development: `prisma migrate dev --name <change>` (creates + applies + regenerates client)
- CI / production: `prisma migrate deploy` (applies committed migrations only)
- `prisma db push` is retired — never sync schema without a migration

## Scripts

From repo root:

```bash
npx pnpm --filter @cba/db exec prisma generate
npx pnpm --filter @cba/db exec prisma migrate deploy
npx pnpm --filter @cba/db seed
npx pnpm --filter @cba/db exec prisma studio
```

Package scripts:

| Script | Command |
|---|---|
| `generate` | `prisma generate` |
| `migrate` | `prisma migrate dev` |
| `migrate:deploy` | `prisma migrate deploy` |
| `seed` | `tsx prisma/seed.ts` |
| `provision` | Create a new company and its first admin |
| `add-user` | Add a user to an existing company and print a one-time password |
| `studio` | `prisma studio` |

Add another user to an existing company:

```bash
DATABASE_URL="<target PostgreSQL URL>" npx pnpm --filter @cba/db add-user -- \
  --company-id "<company-id>" \
  --email "admin2@example.com" \
  --name "Second Admin" \
  --role admin
```

Supported roles are `manager`, `finance_analyst`, `reviewer`, and `admin`.
Pass `--department-id` to select a specific department; otherwise the first
department in the company is used. The temporary password is printed once.

## Folder structure

```text
packages/db/
├── prisma/
│   ├── schema.prisma   # models + enums (PostgreSQL)
│   ├── migrations/     # committed migration history
│   └── seed.ts         # demo tenant + users + assumptions + sample recommendation
└── src/
    └── index.ts        # Prisma client export (requires DATABASE_URL)
```

## Public exports

```ts
import { prisma, db, Role, Prisma } from "@cba/db";
```

- `prisma` / `db` — shared `PrismaClient`
- re-exports all `@prisma/client` types/enums

## Core models

| Model | Purpose |
|---|---|
| `Company` | Tenant |
| `User` | Tenant user with `Role` |
| `Department` | Org unit |
| `AdminSettings` | Weights, thresholds, retention |
| `Task` | Task intake + profile JSON + safety flags |
| `Project` | Project intake + optional subtasks JSON |
| `InternshipProgram` | Program economics inputs |
| `CostAssumption` | Versioned low/base/high assumptions |
| `AnalysisRun` | Analysis lifecycle + estimates/decision JSON |
| `Recommendation` | Ranked options, sensitivity, review status |
| `ReviewDecision` | Approve/reject/override/request_info with reason |
| `OutcomeRecord` | Actuals for calibration |
| `ReportExport` | Markdown/JSON report content |
| `AuditLog` | Append-only events with `payloadHash` |
| `IntegrationConnection` | Provider status, scopes, credentials JSON |
| `IntegrationEvent` | Notification/sync attempts |
| `ExternalWorkItem` | Imported tracker items (Jira first): relational keys/status + raw/normalized JSON |
| `IntegrationSyncRun` | Per-sync history with created/updated/unchanged counts |
| `PromptVersion` | Agent prompt registry |

## Roles (`Role` enum)

- `manager`
- `finance_analyst`
- `reviewer`
- `admin`

## Seed data

`prisma/seed.ts` creates:

- Company: **Acme Pilot Co**
- Users (password printed by the seed, or `SEED_DEMO_PASSWORD`): admin, manager, finance, reviewer
- Default cost assumptions (intern wage, burden, supervisor/employee/contractor/AI/reviewer rates)
- Disconnected integration rows for all providers
- Active prompt versions for mock agents
- Example task + analysis run + pending recommendation
- Initial audit events

Re-running seed **wipes and recreates** demo data.

## Privacy / retention notes

Schema follows blueprint privacy classifications at the product level:

- Do not store protected characteristics
- Prefer task/role assumptions over person-specific data
- Audit logs are append-only at the application layer (`AuditLog` has no update/delete APIs in app code)

Retention days are configurable in `AdminSettings.retentionDays` (enforcement jobs are not implemented in MVP).

## Usage rules

- Always filter by `companyId` from auth context
- Do not accept tenant id from untrusted request bodies
- Prefer writing mutations through `@cba/api` so audit/RBAC stay consistent
