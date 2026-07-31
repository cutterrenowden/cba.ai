# `@cba/client`

Authenticated Next.js App Router client for ARCHITECT — capacity planning
for hybrid human + AI engineering teams.

## Purpose

Allow tenant users (managers, finance analysts, reviewers, admins) to:

- Import and confirm company context (team, rates, policies, capacity)
- Sync a Jira backlog or compose one directly
- Run planning analyses and compare staffing scenarios (incl. the absorption ceiling)
- Recompute what-ifs deterministically
- Review and approve staffing-affecting plans
- Export review-gated reports
- Log actual outcomes (calibration)
- Manage the team, AI usage limits, and integrations
- View append-only audit logs

This app is **not** a public marketing site and must not expose private
tenant workflows anonymously.

## Requirements

- Node.js 20+
- Workspace packages installed (`npx pnpm install` from repo root)
- PostgreSQL 16 (Docker Compose or local) applied and seeded - see [`packages/db/README.md`](../../packages/db/README.md)
- Env vars (see `.env.example`):

| Variable | Required | Default / notes |
|---|---|---|
| `DATABASE_URL` | yes | `postgresql://cba:cba@localhost:5432/cba?schema=public` |
| `AUTH_SECRET` | yes in production | HMAC secret for session cookies |
| `APP_URL` | recommended | `http://localhost:3000` for local redirects/deep links |
| `INTEGRATION_CREDENTIALS_KEY` | for Jira connect | 16+ character secret used to encrypt credentials at rest |
| `ANTHROPIC_API_KEY` | optional | Only the pasted-backlog path uses the LLM; everything else is deterministic |

## Run

From repo root (typical local loop):

```bash
docker compose up -d postgres
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
npx pnpm db:migrate:deploy
npx pnpm --filter @cba/db seed
npx pnpm dev:client
# → http://localhost:3000 - login e.g. manager@acme.test / <password printed by pnpm db:seed>
```

Or from this package:

```bash
npx pnpm --filter @cba/client dev
npx pnpm --filter @cba/client build
npx pnpm --filter @cba/client start
npx pnpm --filter @cba/client test
```

Manual QA checklist: [`TESTING.md` §3](../../TESTING.md).

## Folder structure

```text
apps/client/
├── src/
│   ├── app/                 # App Router pages, layouts, actions, API routes
│   │   ├── api/login/       # POST login
│   │   ├── api/logout/      # POST logout
│   │   ├── api/v1/          # REST handlers (~20 endpoints, @cba/contracts-shaped)
│   │   ├── login/ forgot-password/ reset-password/ accept-invitation/
│   │   ├── dashboard/       # Product homepage: stepper, checklist, demo loader
│   │   ├── planning/        # Context, capacity, analyses, reviews, reports, integrations, usage
│   │   ├── settings/        # Settings hub + team management
│   │   ├── audit-log/       # Append-only audit events
│   │   ├── account/         # Password change
│   │   └── legal/
│   ├── components/
│   │   ├── app-shell.tsx    # Shared nav for every authenticated page
│   │   └── planning/ui/     # Black/gold UI primitives - see ../STYLE.md
│   └── lib/
│       ├── auth.ts               # Session cookie auth helpers
│       ├── planning-api.ts       # Typed HTTP client for /api/v1
│       └── planning-data-source.ts  # Interface the pages depend on
├── next.config.ts
├── tailwind.config.ts
├── STYLE.md                 # The black/gold design system
└── .env.example
```

## Pages / routes

| Route | Auth | Permission | Description |
|---|---|---|---|
| `/` | public | - | Redirects to `/dashboard` or `/login` |
| `/login`, `/forgot-password`, `/reset-password`, `/accept-invitation` | public | - | Auth self-service |
| `/dashboard` | required | any session | Workflow stepper, onboarding checklist, demo loader, analysis history |
| `/planning/context` | required | `viewRecommendations` | Company context: completeness, missing/contradictory facts, import |
| `/planning/capacity` | required | `viewRecommendations` | Absorption ceiling, utilization, bottlenecks, intern planning, reviewer capacity |
| `/planning/analyses` | required | `viewRecommendations` | List of analyses |
| `/planning/analyses/new` | required | `runAnalysis` | Plan Composer (backlog text / structured items / Jira) |
| `/planning/analyses/[id]` | required | `viewRecommendations` (+ role-gated panels) | Scenario Simulator: candidates, rejections, sensitivity, recompute, review, export, log actuals |
| `/planning/reviews` | required | `viewRecommendations` (+ `reviewRecommendations`) | Pending review queue |
| `/planning/reports` | required | `exportReports` | Exported reports |
| `/planning/integrations` | required | `manageIntegrations` | Jira connect/disconnect/sync |
| `/planning/usage` | required | `adminSettings` | AI spend vs. policy cap |
| `/settings` | required | any session | Hub: people, workspace, governance |
| `/settings/team` | required | `adminSettings` to act | Members, invitations |
| `/audit-log` | required | `viewAudit` | Append-only audit events |
| `/account` | required | any session | Password change |

Copy should be pithy, tactile, direct, persuasive, and confident. Name the
object in front of the user, then name the payoff. Keep legal disclaimer
copy in the footer footnote and `/legal`.

## HTTP API

`POST /api/login` (form: email, password → 303 + `cba_session` cookie),
`POST /api/logout`, unauthenticated `GET /api/health`, and the
`/api/v1/**` REST surface documented in
[`docs/frontend-integration/README.md`](../../docs/frontend-integration/README.md).

Mutations from pages use **server actions** which always:

1. Load the session via `requireUser()`
2. Derive `companyId` from the session (never from the form body)
3. Call `@cba/api` (or the `/api/v1` data source)
4. Write audit events for material changes

## Auth model

- Simple local auth (email + bcrypt password hash in DB)
- Signed cookie session (`AUTH_SECRET`), server-side expiry + session-version revocation
- Roles: `manager`, `finance_analyst`, `reviewer`, `admin`
- Authorization checks live primarily in `@cba/api` (`assertCan`)
- Invitations and password reset are token-based (hashed, single-use)

Production should replace this with SSO/OIDC + MFA.

## UI invariants

On analysis surfaces, always show:

- Confidence
- Assumptions (with provenance chips — calibrated vs default)
- Warnings
- Sensitivity drivers
- Decision status

## Dependencies

| Package | Usage |
|---|---|
| `@cba/api` | Planning, capacity, calibration, review, export, Jira services |
| `@cba/db` | Direct reads for auth user lookup |
| `@cba/core` | Types re-exported via `@cba/api` |
| `@cba/contracts` | Zod schemas/types for the API client and forms |
| `@cba/ai` | LLM client construction for the pasted-backlog route handler |

## What not to put here

- Cost formulas (use `@cba/core`)
- Agent prompt logic (use `@cba/ai`)
- Integration protocol details (use `@cba/integrations`)
