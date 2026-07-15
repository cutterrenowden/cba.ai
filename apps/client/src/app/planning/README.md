# `apps/client/src/app/planning`

The **Planning Copilot** section: a client UI over the previously-headless `/api/v1/**`
cost-benefit-analysis backend (19 route handlers, `packages/core`'s deterministic
engines, `PlanningAnalysis`/`CompanyContext`/`ResourceProfile` in Postgres). Coexists
with the legacy pages one level up (`dashboard/`, `tasks/new/`, etc.) without touching
them — see [`../README.md`](../README.md) for how the two sections relate.

Read [`../../../STYLE.md`](../../../STYLE.md) before touching anything here: this
section uses a black/gold dark theme (mirroring `apps/marketing`), not the legacy
light theme.

## Routes

| Folder | URL | Permission | Purpose |
|---|---|---|---|
| `page.tsx` | `/planning` | any session | Hub: pricing freshness, admin-only usage stats, quick links to every section |
| `context/` | `/planning/context` | `viewRecommendations` | Company context: completeness score, missing/contradictory facts, org/team facts, import form |
| `capacity/` | `/planning/capacity` | `viewRecommendations` | Utilization table, bottlenecks, intern planning, reviewer capacity |
| `analyses/` | `/planning/analyses` | `viewRecommendations` | List of analyses (goal, status, confidence) |
| `analyses/new/` | `/planning/analyses/new` | `runAnalysis` | Plan Composer: create an analysis from pasted backlog text, structured work items, or synced Jira items |
| `analyses/[id]/` | `/planning/analyses/:id` | `viewRecommendations` (+ `reviewRecommendations` to review, `runAnalysis` to recompute) | Scenario Simulator: ranked/rejected candidates, sensitivity, recompute, review, export |
| `reviews/` | `/planning/reviews` | `viewRecommendations` (+ `reviewRecommendations` to act) | Pending review queue; entries route to `/planning/analyses/[id]` (analysis-backed) or the legacy `/recommendations/[id]/review` (legacy-origin) |
| `reports/` | `/planning/reports` | `viewRecommendations` | Previously exported decision-support reports, linking back to source analyses |
| `integrations/` | `/planning/integrations` | `manageIntegrations` | Jira connect/disconnect/sync |
| `usage/` | `/planning/usage` | `adminSettings` | Month-to-date AI spend vs. policy cap |
| `../account/` | `/account` | any session | Password change (not under `/planning` for URL-hygiene reasons, but part of this design system) |

Permissions are `packages/api/src/rbac.ts`'s `can(user, action)`. Pages that gate on a
permission render `PermissionDenied` (see `components/planning/ui/panel.tsx`) and skip
the data fetch entirely when denied — no partial/leaked data ever reaches the client.

## Layout and data flow

- `layout.tsx` — applies the black/gold background/text for every route under
  `/planning/**`. It does **not** render its own nav; `AppShell`
  (`apps/client/src/components/app-shell.tsx`) already renders a "Planning" nav group
  above `{children}` for every authenticated page, including these.
- Every page is a Server Component that calls `dataSource` (see
  `apps/client/src/lib/planning-data-source.ts`) directly — no client-side fetching for
  initial reads. `dataSource` is `httpDataSource`, a thin typed wrapper
  (`apps/client/src/lib/planning-api.ts`) over `fetch` against this same app's own
  `/api/v1/**` routes, forwarding the `cba_session` cookie and validating every
  request/response against `@cba/contracts` Zod schemas.
- Mutations (create/recompute/review/export/import/connect/disconnect/sync/password
  change) are Next.js Server Actions in each route's `actions.ts`, using
  `useActionState` on the client side for pending/error/success state. Each action
  re-validates with the real Zod schema server-side even when a client component
  already did a lighter client-side check (see "Client bundle constraint" below).
- Soft states are rendered from response fields, not treated as errors: an empty
  `scenarioSet.candidates` ("no viable plan"), non-empty `clarifications` ("missing
  information"), non-empty `contradictoryFacts`, and `pricingFetchedAt: null`
  ("pricing degraded") are all normal `200`/`201` responses per the backend's
  "never throw for a soft business outcome" design — see each page's empty/soft-state
  branch rather than its `ErrorBanner` branch.

## Client bundle constraint: `@cba/contracts` value imports

`@cba/contracts`'s package barrel re-exports `fixtures.ts`, which uses `node:fs` at
module scope. Importing any **value** (not just a `type`) from `@cba/contracts` inside
a `"use client"` component — even transitively — breaks `next build` with an
`UnhandledSchemeError` for the `node:` scheme. Every form in this section that needs
both instant client-side feedback and authoritative server-side validation splits the
two:

- A plain, hand-rolled client-side pre-check (no `@cba/contracts` value import) for
  instant feedback — e.g. `analyses/new/payload.ts`'s `validateComposerFormValues`.
- The real `@cba/contracts` Zod schema, imported only by the `"use server"` action or a
  server-only module it alone imports — e.g. `analyses/new/validate.ts`, imported only
  from `analyses/new/actions.ts`.

`type`-only imports (`import type { X } from "@cba/contracts"`) are always safe in
client components; only **value** imports (schemas, functions, constants) trigger this.
When adding a new client form here, follow this split rather than importing a schema
directly into a `"use client"` file.

## Design system

Shared primitives live in `components/planning/ui/` (barrel-exported from
`components/planning/ui/index.ts`): `Panel`, `StatCard`, `EmptyState`,
`PermissionDenied`, `DataTable` (responsive: real `<table>` at `md:` and up, stacked
cards below), `Banner`, `WarningList`, `ErrorBanner`, `ConfidenceBadge`,
`ReviewStatusChip`, `ProvenanceChip`, `PricingFreshnessBadge`, `ProgressBar`,
`TripletBar`, `Spinner`, form primitives (`Button`, `Input`, `Textarea`, `Select`,
`Checkbox`, `RadioGroup`, `Label`, `FieldError`, `FormField`), and minimal inline SVG
icons. Every status/warning/error affordance pairs an icon and a text label — color
(including the `rose` error color, reserved for hard errors/rejected states) is never
the only signal. Reuse these instead of writing new ad-hoc styling.

## Running locally

Planning pages need the same Postgres + seeded tenant as the rest of the client app.
They talk to live `/api/v1/**` handlers — nothing is mocked.

From the **repo root**:

```bash
# 1. Database (Docker Compose, or any Postgres 16 with the same URL)
docker compose up -d postgres
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
npx pnpm db:migrate:deploy
npx pnpm --filter @cba/db seed

# 2. Env in apps/client/.env (copy from .env.example if needed)
#    DATABASE_URL=postgresql://cba:cba@localhost:5432/cba?schema=public
#    AUTH_SECRET=dev-secret-change-me
#    APP_URL=http://localhost:3000
#    INTEGRATION_CREDENTIALS_KEY=<16+ char secret>   # required for Jira connect

# 3. Dev server
npx pnpm dev:client
# → http://localhost:3000
```

Seeded logins (password `password123`):

| Email | Role | What you can do in Planning |
|---|---|---|
| `manager@acme.test` | manager | Context, capacity, create/recompute analyses; **cannot** review or open Integrations/Usage |
| `reviewer@acme.test` | reviewer | Review + export analyses |
| `admin@acme.test` | admin | Everything, including Integrations and Usage |
| `finance@acme.test` | finance_analyst | View analyses/context; import context; **cannot** review |

After login, use the **Planning** bar under the main header (black/gold), or go
straight to http://localhost:3000/planning.

### Smoke walkthrough (browser)

1. Login as **manager** → `/planning` → open **Context** and **Capacity**.
2. **Analyses** → **New analysis** → **Structured items**: add a few titles + hours → submit.
3. On the analysis detail page: browse candidates / rejected plans; try **Export** (should block until review).
4. Sign out; login as **reviewer** → open the same analysis → **Approve** with a reason → **Export**.
5. Confirm the report appears under `/planning/reports`.
6. Login as **admin** → `/planning/integrations` and `/planning/usage`.
7. Optional: `/account` and change password (12+ characters).

Full step-by-step expectations (including permission-denied checks):
**[TESTING.md §3.11](../../../../../TESTING.md#311-planning-copilot-flow-new-planning--account-ui)**.

### Automated tests

```bash
npx pnpm --filter @cba/client test    # includes planning form + planning-api tests
npx pnpm --filter @cba/client build   # typecheck + production build
```

## Adding a new page here

1. Add the route under this folder; gate it with `can(user, "...")` from `@cba/api` if
   it needs a permission, rendering `PermissionDenied` (and skipping the fetch) when
   denied.
2. Fetch data via `dataSource` (never `planning-api.ts` or `fetch` directly from a
   page).
3. Reuse `components/planning/ui/**` primitives; do not import `@cba/ui` here.
4. If the page needs both a client form and a `@cba/contracts` schema, follow the
   client/server validation split above.
5. Update this table and [`../../../../../TESTING.md`](../../../../../TESTING.md)'s
   Planning Copilot checklist.
