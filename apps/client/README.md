# `@cba/client`

Authenticated Next.js App Router client for ARCHITECT, a work-routing platform for comparing AI, team, and hybrid staffing routes.

## Purpose

Allow tenant users (managers, finance analysts, reviewers, admins) to:

- Intake tasks, projects, and internship programs
- Manage cost assumptions
- Run analyses and inspect recommendations
- Record decisions
- Export reports
- Log outcomes
- Configure admin policies, prompts, and integrations
- View append-only audit logs

This app is **not** a public marketing site and must not expose private client workflows anonymously.

This README covers the original (legacy) app. For the newer **Planning Copilot** section (`/planning/**` + `/account`, a client UI over the previously-headless `/api/v1/**` cost-benefit-analysis backend), see [`src/app/planning/README.md`](./src/app/planning/README.md) and the "Planning Copilot section" below.

## Requirements

- Node.js 20+
- Workspace packages installed (`npx pnpm install` from repo root)
- PostgreSQL 16 (Docker Compose or local) applied and seeded - see [`packages/db/README.md`](../../packages/db/README.md)
- Env vars (see `.env.example`):

| Variable | Required | Default / notes |
|---|---|---|
| `DATABASE_URL` | yes | `postgresql://cba:cba@localhost:5432/cba?schema=public` (SQLite is retired) |
| `AUTH_SECRET` | yes in production | HMAC secret for session cookies |
| `APP_URL` | recommended | `http://localhost:3000` for local redirects/deep links |
| `INTEGRATION_CREDENTIALS_KEY` | for Jira connect | 16+ character secret used to encrypt credentials at rest |

## Run

From repo root (typical local loop):

```bash
docker compose up -d postgres
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
npx pnpm db:migrate:deploy
npx pnpm --filter @cba/db seed
npx pnpm dev:client
# → http://localhost:3000 - login e.g. manager@acme.test / password123
```

Or from this package:

```bash
npx pnpm --filter @cba/client dev
npx pnpm --filter @cba/client build
npx pnpm --filter @cba/client start
npx pnpm --filter @cba/client test
```

**Planning Copilot** (new black/gold section under the **Planning** nav): run/test walkthrough in [`src/app/planning/README.md`](./src/app/planning/README.md#running-locally). Full manual QA checklist: [`TESTING.md` §3.11](../../TESTING.md#311-planning-copilot-flow-new-planning--account-ui).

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
│   │   ├── admin/           # settings, integrations, policies, prompts
│   │   ├── planning/        # Planning Copilot section - see planning/README.md
│   │   ├── account/         # password change (part of the Planning Copilot design system)
│   │   └── api/v1/          # Planning Copilot REST handlers (19 endpoints)
│   ├── components/
│   │   ├── app-shell.tsx    # Shared nav for every authenticated page (legacy + planning)
│   │   └── planning/ui/     # Black/gold UI primitives for planning/ + account/ - see ../STYLE.md
│   └── lib/
│       ├── auth.ts               # Session cookie auth helpers
│       ├── planning-api.ts       # Typed HTTP client for /api/v1
│       └── planning-data-source.ts  # Interface the planning/ pages depend on
├── next.config.ts
├── tailwind.config.ts
├── STYLE.md                 # Two coexisting design systems
└── .env.example
```

## Pages / routes

| Route | Auth | Roles (intended) | Description |
|---|---|---|---|
| `/` | public | - | Redirects to `/dashboard` or `/login` |
| `/login` | public | - | Email/password sign-in |
| `/dashboard` | required | all | Recent tasks, recommendations, pending review count |
| `/tasks/new` | required | manager, admin | Task intake + analysis |
| `/projects/new` | required | manager, admin | Project intake + analysis |
| `/programs/new` | required | manager, admin | Internship program economics |
| `/assumptions` | required | finance_analyst, admin (UI open; mutations RBAC-enforced in API) | Versioned cost assumptions |
| `/analysis-runs/[id]` | required | all authenticated | Estimates + decision engine JSON for a run |
| `/recommendations/[id]` | required | all authenticated | Full recommendation detail, sensitivity, export |
| `/recommendations/[id]/review` | required | reviewer, admin | Decision form |
| `/reviews` | required | reviewer, admin | Pending decision queue |
| `/audit-log` | required | reviewer, admin | Append-only audit events |
| `/reports` | required | manager, finance, reviewer, admin | Exported markdown/JSON reports |
| `/outcomes/new` | required | manager, finance, admin | Log actuals for calibration |
| `/admin` | required | admin | Admin hub |
| `/admin/integrations` | required | admin | Connect/disconnect integrations |
| `/admin/policies` | required | admin | Review thresholds, retention, offset caps |
| `/admin/prompts` | required | admin | Prompt version registry (mock agents) |

Copy should be pithy, tactile, direct, persuasive, and confident. Name the object in front of the user, then name the payoff. Keep legal disclaimer copy in the footer footnote and `/legal`.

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

- Confidence
- Assumptions
- Warnings
- Sensitivity drivers
- Decision status

Keep copy pithy, tactile, direct, persuasive, and confident.

## Planning Copilot section (`/planning/**`, `/account`)

A separate, newer client UI over `src/app/api/v1/**` (19 route handlers backed by
`@cba/contracts`, `@cba/api`, and the deterministic `packages/core` engines). Coexists
with everything above without modifying it.

| Route | Auth | Permission | Description |
|---|---|---|---|
| `/planning` | required | any session | Hub: pricing freshness, admin-only usage stats, links to every section |
| `/planning/context` | required | `viewRecommendations` | Company context: completeness, missing/contradictory facts, import |
| `/planning/capacity` | required | `viewRecommendations` | Utilization, bottlenecks, intern planning, reviewer capacity |
| `/planning/analyses` | required | `viewRecommendations` | List of analyses |
| `/planning/analyses/new` | required | `runAnalysis` | Plan Composer (backlog text / structured items / Jira) |
| `/planning/analyses/[id]` | required | `viewRecommendations` (+ `reviewRecommendations`, `runAnalysis`) | Scenario Simulator: candidates, sensitivity, recompute, review, export |
| `/planning/reviews` | required | `viewRecommendations` (+ `reviewRecommendations`) | Pending review queue |
| `/planning/reports` | required | `viewRecommendations` | Exported reports |
| `/planning/integrations` | required | `manageIntegrations` | Jira connect/disconnect/sync |
| `/planning/usage` | required | `adminSettings` | AI spend vs. policy cap |
| `/account` | required | any session | Password change |

Full detail - data flow, the client/server validation split needed because
`@cba/contracts`'s barrel isn't safe to import by value into client components, and
conventions for adding a new page - lives in
[`src/app/planning/README.md`](./src/app/planning/README.md). Visual design system:
[`STYLE.md`](./STYLE.md).

## Dependencies

| Package | Usage |
|---|---|
| `@cba/api` | Analysis, review, export, integrations |
| `@cba/db` | Direct reads for pages; auth user lookup |
| `@cba/core` | Intake prohibited-data / misuse detection in actions |
| `@cba/ui` | Shared banners/chips/panels (legacy routes only - not `/planning/**`) |
| `@cba/integrations` | Admin integrations metadata display |
| `@cba/contracts` | Zod schemas/types for `/planning/**`'s API client and forms (Planning Copilot only) |

## What not to put here

- Cost formulas (use `@cba/core`)
- Agent prompt logic (use `@cba/ai`)
- Integration protocol details (use `@cba/integrations`)
- Schema definitions (use `@cba/db`)
