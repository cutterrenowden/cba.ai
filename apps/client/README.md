# `@cba/client`

Authenticated Next.js App Router client for the Intern-vs-AI cost-benefit decision support platform.

## Purpose

Allow tenant users (managers, finance analysts, reviewers, admins) to:

- Intake tasks, projects, and internship programs
- Manage cost assumptions
- Run analyses and inspect recommendations
- Complete human review
- Export reports (when review allows)
- Log outcomes
- Configure admin policies, prompts, and integrations
- View append-only audit logs

This app is **not** a public marketing site and must not expose private client workflows anonymously.

## Requirements

- Node.js 20+
- Workspace packages installed (`npx pnpm install` from repo root)
- Database applied and seeded (see [`packages/db/README.md`](../../packages/db/README.md))
- Env vars (see `.env.example`):

| Variable | Required | Default / notes |
|---|---|---|
| `DATABASE_URL` | optional for SQLite MVP | `@cba/db` auto-resolves `packages/db/prisma/dev.db` |
| `AUTH_SECRET` | yes in production | HMAC secret for session cookies |
| `APP_URL` | recommended | `http://localhost:3000` for local redirects/deep links |

## Run

From repo root:

```bash
npx pnpm dev
```

Or from this package:

```bash
npx pnpm --filter @cba/client dev
npx pnpm --filter @cba/client build
npx pnpm --filter @cba/client start
```

## Folder structure

```text
apps/client/
├── src/
│   ├── app/                 # App Router pages, layouts, actions, API routes
│   │   ├── actions.ts       # Server actions (mutations)
│   │   ├── api/login/       # POST login
│   │   ├── api/logout/      # POST logout
│   │   ├── login/
│   │   ├── dashboard/
│   │   ├── tasks/new/
│   │   ├── projects/new/
│   │   ├── programs/new/
│   │   ├── assumptions/
│   │   ├── analysis-runs/[id]/
│   │   ├── recommendations/[id]/
│   │   ├── recommendations/[id]/review/
│   │   ├── reviews/
│   │   ├── audit-log/
│   │   ├── reports/
│   │   ├── outcomes/new/
│   │   └── admin/           # settings, integrations, policies, prompts
│   ├── components/          # App shell / navigation
│   └── lib/auth.ts          # Session cookie auth helpers
├── next.config.ts
├── tailwind.config.ts
└── .env.example
```

## Pages / routes

| Route | Auth | Roles (intended) | Description |
|---|---|---|---|
| `/` | public | — | Redirects to `/dashboard` or `/login` |
| `/login` | public | — | Email/password sign-in |
| `/dashboard` | required | all | Recent tasks, recommendations, pending review count |
| `/tasks/new` | required | manager, admin | Task intake + analysis |
| `/projects/new` | required | manager, admin | Project intake + analysis |
| `/programs/new` | required | manager, admin | Internship program economics (not candidate selection) |
| `/assumptions` | required | finance_analyst, admin (UI open; mutations RBAC-enforced in API) | Versioned cost assumptions |
| `/analysis-runs/[id]` | required | all authenticated | Estimates + decision engine JSON for a run |
| `/recommendations/[id]` | required | all authenticated | Full recommendation detail, sensitivity, export |
| `/recommendations/[id]/review` | required | reviewer, admin | Human review form |
| `/reviews` | required | reviewer, admin | Pending review queue |
| `/audit-log` | required | reviewer, admin | Append-only audit events |
| `/reports` | required | manager, finance, reviewer, admin | Exported markdown/JSON reports |
| `/outcomes/new` | required | manager, finance, admin | Log actuals for calibration |
| `/admin` | required | admin | Admin hub |
| `/admin/integrations` | required | admin | Connect/disconnect integrations |
| `/admin/policies` | required | admin | Review thresholds, retention, offset caps |
| `/admin/prompts` | required | admin | Prompt version registry (mock agents) |

Every authenticated page shows the decision-support banner from `@cba/ui`.

## HTTP API endpoints

These are the only HTTP endpoints in the client app today. Most mutations use **server actions** (see below).

### `POST /api/login`

Authenticates a user and sets an HTTP-only signed session cookie (`cba_session`).

**Form fields**

| Field | Type | Required |
|---|---|---|
| `email` | string | yes |
| `password` | string | yes |

**Responses**

- `303` → `/dashboard` on success (sets `cba_session`)
- `303` → `/login?error=invalid` on failure

**Example**

```bash
curl -c cookies.txt -X POST http://localhost:3000/api/login \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  --data 'email=manager@acme.test&password=password123'
```

### `POST /api/logout`

Clears the session cookie and redirects to `/login`.

## Server actions (`src/app/actions.ts`)

Server actions are form-posted from pages. They always:

1. Load the session via `requireUser()`
2. Derive `companyId` from the session (never from the form body)
3. Call `@cba/api` / `@cba/db`
4. Write audit events for material changes

| Action | Form fields (key ones) | Result |
|---|---|---|
| `createTaskAction` | title, description, taskType, businessValue, deadlineAt, qualityThreshold, sensitivities, expectedUsers, dependencies, reviewRequirements | Creates task, runs analysis, redirects to recommendation |
| `createProjectAction` | title, description, deadlineAt, businessValue, subtasks (newline-separated) | Creates project + task, runs analysis |
| `createProgramAction` | title, durationWeeks, internCount, hoursPerWeek, workCategories, supervision capacity, business/learning/talent values | Program economics analysis |
| `updateAssumptionAction` | key, low/base/high, unit, source, staleAfterDays | Creates new assumption version + audit |
| `reviewAction` | recommendationId, decision, reasonCode, reason, selectedOption | Records review decision |
| `exportReportAction` | recommendationId, format (`markdown`\|`json`) | Exports report or redirects with error if review unresolved |
| `logOutcomeAction` | analysisRunId, actual cost/time/quality, optional hours, deadlineMet, notes | Stores outcome record |
| `connectIntegrationAction` | provider, optional botToken/channel | Connects mock integration |
| `disconnectIntegrationAction` | provider | Disconnects integration |
| `updatePoliciesAction` | confidenceReviewThreshold, deadlineMissPolicyThreshold, strategicOffsetCap, retentionDays | Updates admin settings |

## Auth model

- Simple local auth (email + bcrypt password hash in DB)
- Signed cookie session (`AUTH_SECRET`)
- Roles: `manager`, `finance_analyst`, `reviewer`, `admin`
- Authorization checks live primarily in `@cba/api` (`assertCan`)

Production should replace this with SSO/OIDC + MFA (see blueprint `03_system_design.md`).

## UI invariants

On recommendation and analysis surfaces, always show:

- “Decision support only” banner
- Confidence
- Assumptions
- Warnings
- Sensitivity drivers
- Human-review status

Never present recommendations as automated hiring or employment decisions.

## Dependencies

| Package | Usage |
|---|---|
| `@cba/api` | Analysis, review, export, integrations |
| `@cba/db` | Direct reads for pages; auth user lookup |
| `@cba/core` | Intake prohibited-data / misuse detection in actions |
| `@cba/ui` | Shared banners/chips/panels |
| `@cba/integrations` | Admin integrations metadata display |

## What not to put here

- Cost formulas (use `@cba/core`)
- Agent prompt logic (use `@cba/ai`)
- Integration protocol details (use `@cba/integrations`)
- Schema definitions (use `@cba/db`)
