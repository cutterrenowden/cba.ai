# ARCHITECT

**Capacity planning for hybrid human + AI engineering teams** — the planning
system that computes how much AI-agent output an organization can actually
absorb, and what mix of people and agents ships the roadmap for the least
money, with math a CFO can sign.

ARCHITECT answers the 2026 planning question: *we froze hiring and doubled
the AI budget — does the roadmap still land, what does it cost, and can we
defend the plan?* Dashboards measure last quarter; ARCHITECT plans the next
one. The system produces ranked staffing scenarios with
optimistic/expected/pessimistic ranges, a computed **absorption ceiling**
(how much agent output your review capacity can merge), structured policy
rejections, sensitivity flip points, and audit trails. Humans stay in
control of every staffing decision.

## Product overview

### The problem

Engineering organizations became hybrid workforces: humans plus AI agents on
usage-based billing. Review capacity — not code generation — is now the
binding constraint on delivery, AI spend is a volatile budget line, and
nobody can compute what the org can actually absorb. Plans are defended with
a finance spreadsheet, a backward-looking metrics dashboard, and gut.

### What ARCHITECT computes

1. **Import company context** — team composition, rate bands, review/mentor
   capacity, policies — as structured JSON with provenance and completeness
   scoring (`POST /api/v1/context/import`).
2. **Sync the backlog** — connect Jira Cloud (read-only service account) and
   pull normalized work items per tenant, or paste/structure a backlog
   directly (`POST /api/v1/integrations/jira/sync`).
3. **Run a planning analysis** — the deterministic engine schedules the work
   against real capacity and generates staffing scenarios
   (`POST /api/v1/analyses`).
4. **Read the ceiling** — the capacity board shows the absorption ceiling:
   review hours available vs. the review load full agent execution would
   create, with the binding constraint named (`GET /api/v1/capacity`).
5. **Compare scenarios** — engineer-heavy, AI-heavy, hybrid, and
   intern-staffed plans with O/E/P cost and duration; plans that violate
   budget, deadline, or policy are kept and shown with structured reasons
   (e.g. `REVIEWER_CAPACITY_EXCEEDED` states the sustainable share of the
   required review load).
6. **Recompute what-ifs instantly** — adjust effort, rates, capacity,
   budget, or deadline deterministically, never re-invoking the LLM
   (`POST /api/v1/analyses/:id/recompute`).
7. **Log actuals and calibrate** — logged outcomes feed a predicted-vs-actual
   calibration window; every analysis labels which assumptions are
   calibrated measurements and which are uncalibrated defaults.
8. **Review and export** — staffing-affecting plans require human sign-off;
   exports are review-gated; every mutation lands in a tenant-scoped,
   append-only audit log.

### The invariant

**The LLM only creates structured inputs and explanations.** The optional
normalizer/profiler agents turn pasted backlog text into typed work items
and profiles (AI suitability, review intensity, skills, evidence quotes,
missing-information questions) — Zod-validated proposals, metered, cached,
and never trusted for numbers. All costs, schedules, capacity, ceilings,
rejections, and rankings are computed deterministically in `@cba/core`.
Jira-synced and structured imports run fully deterministically with no LLM
at all.

---

## Current capabilities

| Area | What ARCHITECT does today |
|---|---|
| **Company context** | JSON import with provenance tagging, completeness scoring, missing-fact detection, resource-profile mirroring |
| **Jira integration** | Jira Cloud connect (API token, pilot posture), manual read-only sync, normalized backlog storage, sync-run history |
| **Absorption ceiling** | Deterministic review-capacity ceiling over the synced backlog: max sustainable multiple of full-agent review load, binding constraint named |
| **Planning analysis** | Scenario generation from goals + work items + context; named cards (cheapest, fastest, balanced, AI-heavy, engineer-heavy, intern-friendly) |
| **Cost & duration** | Deterministic O/E/P ranges per plan and per cost bucket (labor, AI, mentor, reviewer, QA, security review, coordination, rework) |
| **Timeline** | DAG scheduling with resource leveling; computed "timeline is reviewer-bound, not effort-bound" detection |
| **Task profiling** | LLM-proposed AI suitability, review intensity, skills, evidence, and gaps (pasted-backlog path only); deterministic conservative merges |
| **Calibration** | Predicted-vs-actual effort correction from logged outcomes (clamped, labeled); rework probability from company history; uncalibrated defaults explicitly labeled |
| **Policy gates** | Structured rejection reasons (budget, deadline, mentor/reviewer capacity, security-sensitive AI, intern suitability) — kept, never silently dropped |
| **Recompute** | Deterministic re-run from stored inputs with overrides; calibration replays byte-for-byte |
| **Usage metering** | Per-org LLM quotas, rate limits, input-hash caching; failed calls never consume quota |
| **Audit & tenancy** | Append-only audit log with payload hashes; every query scoped by `companyId` from the session |
| **Client UI** | `/dashboard`, `/planning/**`, `/settings/**`, `/account` — a single black/gold system wired live against `/api/v1`, no mocks |

Public API contracts live in `@cba/contracts` (`SCHEMA_VERSION` 1.3.0).
Route handlers are under `apps/client/src/app/api/v1/**`.

---

## Architecture

```text
Browser
  └── apps/client (authenticated Next.js — UI + /api/v1 route handlers)
        ├── packages/api     orchestration, RBAC, audit, Jira services, planning, calibration
        ├── packages/core    deterministic cost, capacity, timeline, policy, sensitivity, calibration math
        ├── packages/contracts  public Zod schemas, fixtures, API envelopes
        ├── packages/db      Prisma + PostgreSQL, migrations, seed (local only)
        ├── packages/ai      LLM client, normalizer/profiler agents, redaction, metering hooks
        ├── packages/integrations  Jira Cloud client + mapper (DB-free)
        └── packages/pricing model-pricing snapshot adapter

apps/marketing (public discovery site — separate from the planning API)

tools/docs-agents  Cursor SDK agents that keep docs/ model pricing fresh (supporting infra)
```

**Invariant:** LLM outputs are proposals. Final calculations, rankings,
policy decisions, ceilings, and sensitivity results are deterministic in
`@cba/core`. `@cba/core` has no database or network dependencies.

| Package | Role |
|---|---|
| [`apps/client`](./apps/client/) | Authenticated platform: pages, server actions, `/api/v1` REST handlers |
| [`packages/api`](./packages/api/) | Domain services: planning, context, capacity, calibration, Jira connect/sync, review, audit, usage |
| [`packages/core`](./packages/core/) | Pure planning engine: cost, capacity, absorption ceiling, timeline, scenarios, policy, sensitivity, calibration |
| [`packages/contracts`](./packages/contracts/) | Shared API schemas, error codes, fixtures for frontend and tests |
| [`packages/db`](./packages/db/) | PostgreSQL via Prisma; committed migrations only |
| [`packages/ai`](./packages/ai/) | LLM normalizer/profiler agents; mock provider for CI |
| [`packages/integrations`](./packages/integrations/) | Jira Cloud REST client, issue→`WorkItemInput` mapper |
| [`tools/docs-agents`](./tools/docs-agents/) | Automated refresh of `docs/model-pricing.md` and the pricing snapshot |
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

Without `ANTHROPIC_API_KEY`, the mock LLM provider is used automatically —
every deterministic path (structured items, Jira sync, the seeded demo)
works without a key.

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string. Local: `postgresql://cba:cba@localhost:5432/cba?schema=public` |
| `INTEGRATION_CREDENTIALS_KEY` | Yes (for Jira) | Secret passphrase; AES-256-GCM key derived via SHA-256. Min 16 chars; use 32+ random characters. Rotating invalidates stored credentials |
| `AUTH_SECRET` | Yes (production) | HMAC secret for `cba_session` cookies. Dev default exists but must be overridden in production |
| `APP_URL` | Optional | Base URL for redirects (default `http://localhost:3000`) |
| `ANTHROPIC_API_KEY` | Optional | Enables real LLM for pasted `backlogText`; Jira and structured paths never need it |
| `CURSOR_API_KEY` | Optional | Only for `npx pnpm docs:agents` automation |

Never commit real values. Use placeholders in docs and local shell only.

### Run the app

```bash
npx pnpm dev:client       # authenticated app → http://localhost:3000
npx pnpm dev:marketing    # public site → http://localhost:3001
```

### Seeded users (local seed only — password printed by `pnpm db:seed`, or set `SEED_DEMO_PASSWORD`)

| Email | Role |
|---|---|
| `admin@acme.test` | admin |
| `manager@acme.test` | manager |
| `finance@acme.test` | finance_analyst |
| `reviewer@acme.test` | reviewer |

### The seeded demo (reviewer-bound out of the box)

Sign in as `manager@acme.test` and press **"Load demo project"** on the
dashboard. The seeded tenant is tuned so the engine tells the absorption
story with live numbers:

- `/planning/capacity` shows the **absorption ceiling**: review capacity
  supports **77% of full agent execution** of the synced backlog
  (`reviewer capacity` is the binding constraint). Reviewer-bound plans
  still schedule — they stretch — and are rejected only when a deadline,
  budget, or policy makes the stretch infeasible.
- The demo analysis shows the AI-heavy scenario costing ~5x less than
  engineer-only (~$21k vs ~$111k, with symmetric cost accounting — see
  [docs/cost-model.md](./docs/cost-model.md)) yet delivering in virtually
  the same number of weeks, with the engine's own *"timeline is
  reviewer-bound, not effort-bound"* warning.
- Recompute with `reviewerCapacityMultiplier: 2` ("staff the rotation") to
  watch agent plans pay off in schedule, not just cost.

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

The pilot posture uses **Jira Cloud API token + Basic authentication**
against a dedicated service account — **OAuth 2.0 (3LO) is planned for
production use**, not the current architecture.

1. Create a **dedicated Jira service account** (not a personal account) and
   grant it browse access to the pilot project.
2. Create an API token at [id.atlassian.com](https://id.atlassian.com) →
   Security → API tokens.
3. Connect (`POST /api/v1/integrations/jira/connect` with `baseUrl`,
   `email`, `apiToken`) — credentials are validated against Jira `/myself`
   before storage and never returned in responses.
4. Sync (`POST /api/v1/integrations/jira/sync` with `projectKey`), inspect
   (`GET /api/v1/work-items`), then analyze with
   `"workItemSource": { "provider": "jira" }` — fully deterministic, no LLM.

Full API contract, error codes, and fixtures:
**[docs/frontend-integration/README.md](./docs/frontend-integration/README.md)**

---

## Security

- **Encrypted Jira credentials** — AES-256-GCM at rest; key derived from
  `INTEGRATION_CREDENTIALS_KEY`. Connect validates before storing.
- **Tenant isolation** — `companyId` always from the authenticated session,
  never from the request body. Cross-tenant access is blocked in services
  and covered by automated tests.
- **Data minimization** — synced Jira payloads are trimmed to mapped fields;
  audit logs record counts and hashes, not issue bodies or tokens. LLM
  prompts exclude labor rates unless explicitly opted in per org.
- **No secrets in source control** — environment variables and deployment
  secrets only. CI scans contract fixtures for secret-shaped strings.
- **Never run the seed against production** — `pnpm --filter @cba/db seed`
  wipes and recreates demo data. Local and CI only.

Decision-support boundaries: no automated hiring, no protected traits or
proxies, role-level planning only (no named individuals), human review for
staffing-affecting outputs, report export gated until review resolves.

---

## Documentation

| Document | Contents |
|---|---|
| [docs/strategy/hybrid-capacity-planning.md](./docs/strategy/hybrid-capacity-planning.md) | **Current strategy — source of truth**: market evidence, chosen direction, company definition, demo design, 30/90-day plan |
| [docs/frontend-integration/README.md](./docs/frontend-integration/README.md) | API contracts, endpoints, fixtures, field mapping, Jira flow, error codes |
| [TESTING.md](./TESTING.md) | Step-by-step local testing for marketing, client, database, and packages |
| [docs/cost-model.md](./docs/cost-model.md) | Cost accounting basis, bucket formulas, audited demo numbers, known simplifications |
| [docs/deployment/README.md](./docs/deployment/README.md) | Railway staging/production runbook |
| [packages/db/README.md](./packages/db/README.md) | PostgreSQL setup, migrations, models, seed behavior |
| [docs/](./docs/) | Agent-maintained reference docs (model pricing, provider notes) |
| [apps/client/STYLE.md](./apps/client/STYLE.md) | The client app's black/gold design system |
| [apps/client/src/app/planning/README.md](./apps/client/src/app/planning/README.md) | How the planning section is built: routes, permissions, data flow |

For UI work: marketing styles are in
[`apps/marketing/STYLE.md`](./apps/marketing/STYLE.md); the authenticated
client's design system is documented in
[`apps/client/STYLE.md`](./apps/client/STYLE.md). Start from
[`apps/client/README.md`](./apps/client/README.md).
