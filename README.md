# cba.ai

AI-Powered Intern-vs-AI Cost-Benefit **Decision Support** System.

This monorepo implements the authenticated client platform and shared packages described in [`intern_ai_cost_benefit_blueprint/`](./intern_ai_cost_benefit_blueprint/). The blueprint markdown files are the product source of truth; application code must preserve those boundaries.

**Decision support only.** The system does not make final hiring, compensation, or employment decisions. Human review is required for employment-affecting outputs. Protected traits and proxies are prohibited.

## Workspace layout

| Path | Purpose | README |
|---|---|---|
| [`apps/marketing`](./apps/marketing/) | Public product discovery / marketing site | [apps/marketing/README.md](./apps/marketing/README.md) |
| [`apps/client`](./apps/client/) | Authenticated Next.js client platform (UI + route handlers + server actions) | [apps/client/README.md](./apps/client/README.md) |
| [`packages/core`](./packages/core/) | Deterministic cost formulas, scoring, sensitivity, safety gates | [packages/core/README.md](./packages/core/README.md) |
| [`packages/db`](./packages/db/) | Prisma schema, SQLite/Postgres access, seed data | [packages/db/README.md](./packages/db/README.md) |
| [`packages/api`](./packages/api/) | Server-side domain services (analysis, review, reports, integrations) | [packages/api/README.md](./packages/api/README.md) |
| [`packages/ai`](./packages/ai/) | Agent interfaces, Zod schemas, mock agent implementations | [packages/ai/README.md](./packages/ai/README.md) |
| [`packages/integrations`](./packages/integrations/) | Slack and company-system provider interfaces/mocks | [packages/integrations/README.md](./packages/integrations/README.md) |
| [`packages/ui`](./packages/ui/) | Shared React UI primitives (banners, badges, panels) | [packages/ui/README.md](./packages/ui/README.md) |
| [`intern_ai_cost_benefit_blueprint/`](./intern_ai_cost_benefit_blueprint/) | Product/system specification (do not treat as runtime code) | [blueprint README](./intern_ai_cost_benefit_blueprint/README.md) |
| [`docs/`](./docs/) | Agent-maintained markdown (model pricing, provider notes, research) | [docs/README.md](./docs/README.md) |
| [`tools/docs-agents`](./tools/docs-agents/) | Cursor SDK agents that keep `docs/` up to date | [docs/README.md](./docs/README.md) |

Also see:

- [`apps/README.md`](./apps/README.md) — deployable applications
- [`packages/README.md`](./packages/README.md) — shared libraries and dependency rules
- [`apps/marketing/STYLE.md`](./apps/marketing/STYLE.md) — marketing site design system (black / white / gold)

### For agents working on UI

| Surface | Style docs |
|---|---|
| Marketing (public) | [`apps/marketing/STYLE.md`](./apps/marketing/STYLE.md) → [`src/components/marketing/README.md`](./apps/marketing/src/components/marketing/README.md) |
| Client (authenticated) | [`apps/client/README.md`](./apps/client/README.md) — uses `@cba/ui` light theme; **no style guide yet** |

## Prerequisites

- Node.js 20+
- pnpm 9+ (`npx pnpm` works if pnpm is not installed globally)
- Docker (for the local PostgreSQL instance), or any reachable PostgreSQL 16

## Setup

The platform uses **PostgreSQL** everywhere (SQLite was retired in Phase 2).
Schema changes are applied via committed Prisma migrations — see
[packages/db/README.md](./packages/db/README.md).

```bash
docker compose up -d postgres
# PowerShell: $env:DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
npx pnpm install
npx pnpm db:migrate:deploy
npx pnpm --filter @cba/db seed
npx pnpm dev:marketing   # public site → http://localhost:3001
npx pnpm dev:client      # authenticated app → http://localhost:3000
```

- Marketing (public): [http://localhost:3001](http://localhost:3001)
- Client (authenticated): [http://localhost:3000](http://localhost:3000)

### Seeded users (password: `password123`)

| Email | Role |
|---|---|
| admin@acme.test | admin |
| manager@acme.test | manager |
| finance@acme.test | finance_analyst |
| reviewer@acme.test | reviewer |

## Scripts

```bash
npx pnpm db:migrate:deploy                      # apply committed Prisma migrations
npx pnpm db:migrate                             # create a new migration (dev)
npx pnpm --filter @cba/db seed                  # seed tenant, users, assumptions, example recommendation
npx pnpm dev:marketing                          # public discovery site (:3001)
npx pnpm dev:client                             # authenticated client (:3000)
npx pnpm --filter @cba/core test                # cost/scoring/safety tests
npx pnpm --filter @cba/marketing test           # sample analysis tests
npx pnpm --filter @cba/integrations test        # Slack mock tests
npx pnpm --filter @cba/api test                 # export-gating tests
npx pnpm --filter @cba/marketing build          # production build of marketing
npx pnpm --filter @cba/client build             # production build of the client app
npx pnpm docs:agents                            # run due docs agents (needs CURSOR_API_KEY)
npx pnpm docs:agents:list                       # list registered docs agents
```

## Architecture (high level)

```text
Browser
  ├── apps/marketing (public discovery, no auth/DB)
  │     ├── packages/core  (sample calculator math only)
  │     └── packages/ui    (trust banner)
  └── apps/client (authenticated platform)
        ├── packages/api, ai, core, db, integrations, ui
```

Rules:

1. Cost formulas and ranking live only in `@cba/core`, never in React components.
2. Recommendations are persisted via `@cba/api` + `@cba/db`; UI is not the source of truth.
3. Tenant id always comes from the authenticated session, never from request body.
4. LLM/agent outputs are proposals; `@cba/core` recomputes math and applies gates.

## Testing

Step-by-step instructions for marketing, client, database, and package tests:

→ **[TESTING.md](./TESTING.md)**

## Product boundaries

- No automated hiring, candidate ranking, or candidate rejection
- No protected traits or proxies
- Deterministic services recompute all math
- Human review required for staffing / employment-adjacent recommendations
- Report export blocked while required review is unresolved
- Integrations are optional, permissioned, logged, and revocable

## Environment variables

| Variable | Used by | Purpose |
|---|---|---|
| `DATABASE_URL` | `@cba/db` | PostgreSQL connection string (required; local: `postgresql://cba:cba@localhost:5432/cba?schema=public`) |
| `AUTH_SECRET` | `apps/client` | HMAC secret for signed session cookies |
| `APP_URL` | `apps/client`, `@cba/api` | Base URL for redirects and Slack deep links (default `http://localhost:3000`) |

Copy `apps/client/.env.example` when configuring a new environment.
