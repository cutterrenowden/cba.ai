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
- Local MVP: SQLite file (no external DB process)
- Production target: PostgreSQL

## Environment

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Connection string |

### Local SQLite (default MVP)

`src/index.ts` resolves `packages/db/prisma/dev.db` automatically when `DATABASE_URL` is missing or is a `file:` URL. You usually do not need a hand-tuned path.

### PostgreSQL (production)

1. Change `provider` in `prisma/schema.prisma` from `sqlite` to `postgresql`
2. Set `DATABASE_URL=postgresql://USER:PASS@HOST:5432/DB?schema=public`
3. Start Postgres (`docker compose up -d` from repo root)
4. Run `prisma db push` or migrations

## Scripts

From repo root:

```bash
npx pnpm --filter @cba/db exec prisma generate
npx pnpm --filter @cba/db exec prisma db push
npx pnpm --filter @cba/db seed
npx pnpm --filter @cba/db exec prisma studio
```

Package scripts:

| Script | Command |
|---|---|
| `generate` | `prisma generate` |
| `push` | `prisma db push` |
| `migrate` | `prisma migrate dev` |
| `seed` | `tsx prisma/seed.ts` |
| `studio` | `prisma studio` |

## Folder structure

```text
packages/db/
├── prisma/
│   ├── schema.prisma   # models + enums
│   ├── seed.ts         # demo tenant + users + assumptions + sample recommendation
│   └── dev.db          # local SQLite file (generated; gitignored ideally)
└── src/
    └── index.ts        # Prisma client export + SQLite path resolution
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
| `PromptVersion` | Agent prompt registry |

## Roles (`Role` enum)

- `manager`
- `finance_analyst`
- `reviewer`
- `admin`

## Seed data

`prisma/seed.ts` creates:

- Company: **Acme Pilot Co**
- Users (password `password123`): admin, manager, finance, reviewer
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
