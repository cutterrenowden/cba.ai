# ARCHITECT

**Hybrid human + AI planning for engineering teams** — decision support that turns company context and Jira backlog into scenario-based cost, staffing, and timeline analysis.

ARCHITECT helps engineering leaders answer: *given our team, constraints, and backlog, what staffing and delivery plans are viable, what do they cost, and what are the risks?* The system does not make hiring or employment decisions. It produces ranked scenarios with optimistic / expected / pessimistic ranges, policy explanations, and audit trails so humans stay in control.

## Product overview

### The problem

Engineering planning is fragmented. Backlog lives in Jira, capacity assumptions live in spreadsheets, and cost models live in people's heads. When leaders ask "should we add interns, lean on AI, or hire contractors for this quarter?", there is rarely one place that combines **real backlog**, **team capacity**, **policy constraints**, and **defensible cost math**.

### The Jira → planning workflow

ARCHITECT closes that gap with a repeatable pilot workflow:

1. **Import company context** — org goals, team structure, resource profiles, and policies as structured JSON (`POST /api/v1/context/import`).
2. **Connect Jira** — admin connects a Jira Cloud site with a dedicated service account and API token; credentials are validated and encrypted at rest.
3. **Sync the backlog** — manual pull maps Jira issues into normalized work items stored per tenant (`POST /api/v1/integrations/jira/sync`).
4. **Run a planning analysis** — the backend loads synced items server-side via `workItemSource: { provider: "jira" }` and runs the deterministic planning engine (`POST /api/v1/analyses`). No need to copy issue bodies into the request.
5. **Explore scenarios** — compare cheapest, fastest, balanced, AI-heavy, engineer-heavy, and intern-friendly staffing compositions with O/E/P cost and duration ranges.
6. **Recompute deterministically** — adjust assumptions (rates, effort, capacity, budget, deadline) with `POST /api/v1/analyses/:id/recompute` without calling the LLM again.
7. **Review and audit** — staffing-affecting plans enter human review; every mutation is logged with tenant-scoped audit events.

### Hybrid human + AI vision

ARCHITECT is built for **human judgment with machine assistance**, not automation of employment decisions.

- **Humans** own goals, policies, final staffing choices, and review approvals.
- **LLM agents** (optional) normalize pasted backlog text and profile tasks — outputs are Zod-validated proposals, metered, cached, and never trusted for numbers.
- **`@cba/core`** recomputes all cost, capacity, timeline, sensitivity, and policy math deterministically. Every number shown in the UI comes from the engine, not from model text.

Pasted backlog can use the LLM path; structured imports, JSON context, and Jira-synced items run **fully deterministically**.

---

## Current capabilities

| Area | What ARCHITECT does today |
|---|---|
| **Company context** | JSON import with provenance tagging, completeness scoring, missing-fact detection, and resource profile mirroring |
| **Jira integration** | Jira Cloud connect (API token + Basic auth, pilot posture), manual sync, normalized backlog storage (`ExternalWorkItem`), sync-run history |
| **Planning analysis** | Scenario generation from goals + work items + context; named cards (cheapest, fastest, balanced, AI-heavy, etc.) |
| **Cost & duration** | Deterministic optimistic / expected / pessimistic (O/E/P) ranges per plan and per cost bucket |
| **Staffing & capacity** | Role-level utilization, mentor/reviewer bottlenecks, intern suitability, supported intern ranges |
| **Sensitivity** | Flip detection and uncertainty drivers on key assumptions |
| **Policy gates** | Structured rejection reasons (budget, deadline, mentor capacity, security-sensitive AI, etc.) |
| **Recompute** | Deterministic re-run from stored inputs with overrides — never touches the LLM |
| **Usage metering** | Per-org LLM quotas, rate limits, input-hash caching; failed provider calls do not consume quota |
| **Audit & tenancy** | Append-only audit log with payload hashes; all queries scoped by `companyId` from session |
| **Client UI** | `/planning/**` + `/account` in `apps/client`: context, capacity, analyses (composer + scenario simulator), reviews, reports, Jira integrations, usage — a black/gold section wired live against `/api/v1`, no mocks. See [`apps/client/src/app/planning/README.md`](./apps/client/src/app/planning/README.md) |

Public API contracts live in `@cba/contracts` (`SCHEMA_VERSION` 1.2.0). Route handlers are under `apps/client/src/app/api/v1/**`.

Also available from Phase 0/1: legacy task/program intake via server actions, review workflows, report export gating, and Slack integration mocks.

---

## Architecture

```text
Browser
  └── apps/client (authenticated Next.js — UI + /api/v1 route handlers)
        ├── packages/api     orchestration, RBAC, audit, Jira services, planning
        ├── packages/core    deterministic cost, capacity, timeline, policy, sensitivity
        ├── packages/contracts  public Zod schemas, fixtures, API envelopes
        ├── packages/db      Prisma + PostgreSQL, migrations, seed (local only)
        ├── packages/ai      LLM client, normalizers, redaction, metering hooks
        ├── packages/integrations  Jira client + provider interfaces (DB-free)
        ├── packages/pricing model-pricing snapshot adapter
        └── packages/ui      shared React primitives (client app)

apps/marketing (public discovery site, cofounder-owned — separate from planning API)

tools/docs-agents  Cursor SDK agents that keep docs/ model pricing fresh (supporting infra)

intern_ai_cost_benefit_blueprint/  product specification (not runtime code)
```

**Invariant:** LLM outputs are proposals. Final calculations, rankings, policy decisions, and sensitivity results are deterministic in `@cba/core`.

Dependency flow: `apps/client` → `@cba/api` → `@cba/core`, `@cba/db`, `@cba/ai`, `@cba/integrations`, `@cba/contracts`, `@cba/pricing`. `@cba/core` has no database or network dependencies.

| Package | Role |
|---|---|
| [`apps/client`](./apps/client/) | Authenticated platform: pages, server actions, `/api/v1` REST handlers |
| [`packages/api`](./packages/api/) | Domain services: planning, context, Jira connect/sync, review, audit, usage |
| [`packages/core`](./packages/core/) | Pure planning engine: cost, capacity, timeline, scenarios, policy, sensitivity |
| [`packages/contracts`](./packages/contracts/) | Shared API schemas, error codes, fixtures for frontend and tests |
| [`packages/db`](./packages/db/) | PostgreSQL via Prisma; committed migrations only |
| [`packages/ai`](./packages/ai/) | LLM normalizers (backlog, task profile); mock provider for CI |
| [`packages/integrations`](./packages/integrations/) | Jira Cloud REST client, issue→`WorkItemInput` mapper, provider mocks |
| [`tools/docs-agents`](./tools/docs-agents/) | Automated refresh of `docs/model-pricing.md` and pricing snapshot |
| [`apps/marketing`](./apps/marketing/) | Public marketing site (not part of the planning API surface) |

See also: [`apps/README.md`](./apps/README.md), [`packages/README.md`](./packages/README.md).

---

## Local development setup

### Prerequisites

- Node.js 20+
- pnpm 9+ (`npx pnpm` works if pnpm is not installed globally)
- Docker Desktop (for local PostgreSQL), or any reachable PostgreSQL 16

### Database and dependencies

```bash
docker compose up -d postgres

# PowerShell
$env:DATABASE_URL = "postgresql://cba:cba@localhost:5432/cba?schema=public"
$env:INTEGRATION_CREDENTIALS_KEY = "<your-long-random-secret-at-least-16-chars>"
$env:AUTH_SECRET = "<your-dev-hmac-secret>"

# Bash
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
export INTEGRATION_CREDENTIALS_KEY="<your-long-random-secret-at-least-16-chars>"
export AUTH_SECRET="<your-dev-hmac-secret>"

npx pnpm install
npx pnpm db:migrate:deploy          # apply committed migrations (local + CI)
npx pnpm --filter @cba/db seed      # demo tenant and users (local only)
```

To author a new schema change in development:

```bash
npx pnpm db:migrate                 # prisma migrate dev — creates + applies a migration
```

Optional (only if using pasted-backlog LLM normalization):

```bash
# PowerShell: $env:ANTHROPIC_API_KEY = "<your-anthropic-api-key>"
# Bash: export ANTHROPIC_API_KEY="<your-anthropic-api-key>"
```

Without `ANTHROPIC_API_KEY`, the mock LLM provider is used automatically.

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string. Local: `postgresql://cba:cba@localhost:5432/cba?schema=public` |
| `INTEGRATION_CREDENTIALS_KEY` | Yes (for Jira) | Secret passphrase; AES-256-GCM key is derived via SHA-256. Min 16 chars; use 32+ random characters. Rotating invalidates stored credentials |
| `AUTH_SECRET` | Yes (production) | HMAC secret for `cba_session` cookies. Dev default exists but must be overridden in production |
| `APP_URL` | Optional | Base URL for redirects (default `http://localhost:3000`) |
| `ANTHROPIC_API_KEY` | Optional | Enables real LLM for pasted `backlogText`; Jira and structured paths do not need it |
| `CURSOR_API_KEY` | Optional | Only for `npx pnpm docs:agents` automation |

Never commit real values. Use placeholders in docs and local shell only.

### Run the app

```bash
npx pnpm dev:client       # authenticated app → http://localhost:3000
npx pnpm dev:marketing    # public site → http://localhost:3001
```

### Seeded users (local seed only — password: `password123`)

| Email | Role |
|---|---|
| `admin@acme.test` | admin |
| `manager@acme.test` | manager |
| `finance@acme.test` | finance_analyst |
| `reviewer@acme.test` | reviewer |

### Test, typecheck, and build

```bash
npx pnpm --filter "./packages/**" build    # typecheck all packages
npx pnpm --filter "./packages/**" test     # package tests (Postgres required)
npx pnpm --filter @cba/client build        # production build of client app
npx pnpm --filter @cba/marketing build     # production build of marketing site
```

Step-by-step testing guide: **[TESTING.md](./TESTING.md)**

---

## Jira pilot setup

Phase 2 uses **Jira Cloud API token + Basic authentication** against a dedicated service account. This is the pilot posture — **OAuth 2.0 (3LO) is planned for later production use**, not the current architecture.

### One-time Jira side

1. Create a **dedicated Jira service account** (not a personal employee account).
2. Grant it browse access to the pilot project.
3. Create an API token at [id.atlassian.com](https://id.atlassian.com) → Security → API tokens. Prefer scoped, expiring tokens when available.

### Connect, sync, and analyze (API)

Log in as `admin@acme.test` and use the session cookie with `/api/v1` endpoints (or browser devtools `fetch` with `credentials: "same-origin"`).

**1. Connect**

```http
POST /api/v1/integrations/jira/connect
Content-Type: application/json

{
  "baseUrl": "https://YOURSITE.atlassian.net",
  "email": "service-account@yourcompany.com",
  "apiToken": "YOUR_JIRA_API_TOKEN"
}
```

Credentials are validated against Jira `/myself` before storage. They are never returned in responses.

**2. Sync backlog**

```http
POST /api/v1/integrations/jira/sync
Content-Type: application/json

{
  "projectKey": "YOURPROJECT",
  "maxItems": 200
}
```

**3. Inspect synced items**

```http
GET /api/v1/work-items
```

**4. Run analysis (deterministic — no LLM)**

```http
POST /api/v1/analyses
Content-Type: application/json

{
  "goal": "Deliver the current sprint backlog",
  "workItemSource": { "provider": "jira" },
  "constraints": { "budgetUsd": null, "deadlineWeeks": null }
}
```

Optional: restrict to specific keys with `"externalKeys": ["PROJ-1", "PROJ-2"]`.

**5. Recompute with what-if overrides**

```http
POST /api/v1/analyses/:id/recompute
Content-Type: application/json

{
  "overrides": { "effortMultiplier": 1.2, "budgetUsd": 500000 }
}
```

Full API contract, error codes, and fixtures: **[docs/frontend-integration/README.md](./docs/frontend-integration/README.md)**

---

## Security

- **Encrypted Jira credentials** — AES-256-GCM at rest; key derived from `INTEGRATION_CREDENTIALS_KEY`. Connect validates before storing.
- **Tenant isolation** — `companyId` always from the authenticated session, never from request body. Cross-tenant access is blocked in services and covered by automated tests.
- **Data minimization** — synced Jira payloads are trimmed to mapped fields; audit logs record counts and hashes, not issue bodies or tokens. LLM prompts exclude labor rates unless explicitly opted in per org.
- **No secrets in source control** — use environment variables and deployment secrets only. CI scans contract fixtures for secret-shaped strings.
- **Never run the seed against production** — `pnpm --filter @cba/db seed` wipes and recreates demo data. Local and CI only.

Decision-support boundaries: no automated hiring, no protected traits or proxies, human review for staffing-affecting outputs, report export gated until review resolves.

---

## Repository status

| Phase | Status | Summary |
|---|---|---|
| **Phase 0** | Complete | Monorepo MVP: marketing site, authenticated client, shared packages, SQLite-era intake |
| **Phase 1** | Complete | Planning copilot backend: `@cba/contracts`, deterministic planning engine, `/api/v1` endpoints, LLM metering, fixtures, frontend-integration contract |
| **Phase 2** | Complete | PostgreSQL + Prisma migrations, Jira connect/sync, normalized backlog storage, `workItemSource` analysis path, tenant-isolation tests |
| **Phase 3** | Complete | Client UI for the planning copilot (`/planning/**`, `/account` in `apps/client`) wired live against `/api/v1`: Context, Capacity, Analyses (Plan Composer + Scenario Simulator), Reviews, Reports, Integrations, Usage — see [`apps/client/src/app/planning/README.md`](./apps/client/src/app/planning/README.md) |
| **Next** | Planned | Staging deployment |

---

## Documentation

| Document | Contents |
|---|---|
| [docs/frontend-integration/README.md](./docs/frontend-integration/README.md) | API contracts, endpoints, fixtures, field mapping, Jira flow, error codes |
| [TESTING.md](./TESTING.md) | Step-by-step local testing for marketing, client, database, and packages |
| [packages/db/README.md](./packages/db/README.md) | PostgreSQL setup, migrations (`migrate deploy`), models, seed behavior |
| [packages/db/prisma/README.md](./packages/db/prisma/README.md) | Migration commands and seed warnings |
| [intern_ai_cost_benefit_blueprint/](./intern_ai_cost_benefit_blueprint/) | Original product/system specification |
| [docs/](./docs/) | Agent-maintained reference docs (model pricing, provider notes) |
| [apps/client/STYLE.md](./apps/client/STYLE.md) | Client app's two coexisting design systems (legacy light theme vs. `/planning/**`'s black/gold theme) |
| [apps/client/src/app/planning/README.md](./apps/client/src/app/planning/README.md) | How the Planning Copilot client section is built: routes, permissions, data flow, client/server validation split |

For UI work: marketing styles are in [`apps/marketing/STYLE.md`](./apps/marketing/STYLE.md). The authenticated client has two design systems — legacy routes use `@cba/ui`; `/planning/**` and `/account` use a separate black/gold system (see [`apps/client/STYLE.md`](./apps/client/STYLE.md)). Start from [`apps/client/README.md`](./apps/client/README.md).
