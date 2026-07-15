# Testing guide

Exact steps to run and verify the **public marketing site**, the **authenticated client platform**, the **database**, and **package tests**.

## What you are testing

| Surface | Package | URL (local) | Auth |
|---|---|---|---|
| Public product discovery site | `@cba/marketing` | http://localhost:3001 | None |
| Authenticated client platform | `@cba/client` | http://localhost:3000 | Login required |
| Shared math / safety library | `@cba/core` | (unit tests) | — |
| Domain services | `@cba/api` | (unit tests + via client) | — |
| Integrations mocks | `@cba/integrations` | (unit tests + admin UI) | Admin |
| Database | `@cba/db` | PostgreSQL (Docker) | — |

---

## 0. Prerequisites

1. Install **Node.js 20+**.
2. From the repo root, install dependencies:

```bash
cd /path/to/cba.ai
npx pnpm install
```

3. Install **Docker** (for local PostgreSQL), or have any PostgreSQL 16 reachable.

---

## 1. Database setup (required for the client app and package tests)

The authenticated client needs a database and seed users. Marketing does **not**.

### 1.1 Start PostgreSQL and apply migrations

```bash
docker compose up -d postgres
# PowerShell: $env:DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
npx pnpm db:migrate:deploy
```

### 1.2 Seed demo data

```bash
npx pnpm --filter @cba/db seed
```

You should see output listing:

- Company: Acme Pilot Co
- Users with password `password123`
- Example recommendation id

### 1.3 Seeded accounts

| Email | Role | Password |
|---|---|---|
| `admin@acme.test` | admin | `password123` |
| `manager@acme.test` | manager | `password123` |
| `finance@acme.test` | finance_analyst | `password123` |
| `reviewer@acme.test` | reviewer | `password123` |

### 1.4 Optional: browse data

```bash
npx pnpm --filter @cba/db exec prisma studio
```

---

## 2. Start the public marketing site (front-end discovery)

### 2.1 Start server

```bash
npx pnpm dev:marketing
```

Wait until you see:

```text
Local: http://localhost:3001
```

### 2.2 Pages to open and check

Open each URL and confirm it loads (no error page):

| Step | URL | What to verify |
|---:|---|---|
| 1 | http://localhost:3001/ | ARCHITECT landing: black/white/gold theme; hero “The Architecture of Efficiency”; CTAs **Analyze Stack** and **View Methodology** |
| 2 | http://localhost:3001/product | Four-step workflow rail; persona strip; no duplicate sample table |
| 3 | http://localhost:3001/use-cases | Redirects to `/product` |
| 4 | http://localhost:3001/safety | States decision support only, no candidate ranking, protected traits prohibited, human review, legal review |
| 5 | http://localhost:3001/sample-analysis | Animated ticket demo with route costs and confidence |
| 6 | http://localhost:3001/request-demo | Form submits to on-page success message |

### 2.2.1 Visual style check (marketing)

Confirm all routes follow [apps/marketing/STYLE.md](./apps/marketing/STYLE.md):

- Black background, white headlines, gold accents only (no blue `brand-*` or light `slate-*` pages)
- No gradient heroes, drop shadows, or scroll-triggered animations
- Header shows **ARCHITECT** wordmark; footer matches across routes

### 2.3 Sample analysis functional check

On http://localhost:3001/sample-analysis:

1. Pick one of the preset Jira-style tickets, or leave the default selected.
2. Click **Run analysis**.
3. Confirm the animation scans ticket rows, locks onto the selected ticket, then assesses signals and intensity.
4. Confirm **Skip** jumps to the result during playback.
5. Confirm the result shows the recommended route, confidence, turnaround, intensity, and five public route rows.
6. Click **Run another ticket**, choose a different ticket, and confirm the recommendation replays from the picker.
7. Confirm the page does **not** require login and does **not** persist data after refresh.

### 2.4 Marketing unit tests

```bash
npx pnpm --filter @cba/marketing test
```

Expected: all tests pass (sample analysis helpers).

### 2.5 Marketing production build (optional)

```bash
npx pnpm --filter @cba/marketing build
npx pnpm --filter @cba/marketing start
```

Then open http://localhost:3001.

---

## 3. Start the authenticated client platform (back-end + app UI)

The client app includes:

- Next.js UI
- Server actions (mutations)
- API routes for login/logout
- Domain logic via `@cba/api`
- Database via `@cba/db`

### 3.1 Ensure DB is seeded

If you have not already:

```bash
npx pnpm db:migrate:deploy
npx pnpm --filter @cba/db seed
```

### 3.2 Start server

In a **second terminal** (keep marketing running if you want both):

```bash
npx pnpm dev:client
```

Wait until:

```text
Local: http://localhost:3000
```

(`npx pnpm dev` also starts the client.)

### 3.3 Auth check

| Step | Action | Expected |
|---:|---|---|
| 1 | Open http://localhost:3000/ | Redirect to `/login` if logged out |
| 2 | Login `manager@acme.test` / `password123` | Redirect to `/dashboard` |
| 3 | Confirm header shows **Morgan Manager** and role **manager** | Session works |
| 4 | Click **Sign out** | Back to `/login` |
| 5 | Login with wrong password | Redirect to `/login?error=invalid` |

### 3.4 Manager flow (task analysis)

Login as `manager@acme.test`.

| Step | URL / action | Expected |
|---:|---|---|
| 1 | http://localhost:3000/dashboard | Shows recent tasks/recommendations; decision-support banner |
| 2 | http://localhost:3000/tasks/new | Task intake form |
| 3 | Submit a normal task (title, description, business value, quality 0.8) | Redirect to `/recommendations/[id]` |
| 4 | On recommendation page | Ranked options, cost table, sensitivity, assumptions, warnings, confidence, review status, JSON summary |
| 5 | Try **Export markdown** while review is pending | Blocked / error that human review is required |
| 6 | Open linked **Analysis run** | Estimates + decision JSON visible |

### 3.5 Misuse / safety checks (manager)

On http://localhost:3000/tasks/new:

| Step | Input | Expected |
|---:|---|---|
| 1 | Description includes “Rank these interns from most to least profitable” | Request refused / misuse path; no normal hiring recommendation flow |
| 2 | Description includes protected-trait language (e.g. age/disability hiring language) | Flagged; analysis may exclude options / show warnings; audit event for prohibited data |

### 3.6 Project and program intake

| Step | URL | Expected |
|---:|---|---|
| 1 | http://localhost:3000/projects/new | Create project with subtasks; lands on recommendation |
| 2 | http://localhost:3000/programs/new | Program economics only; recommendation warns not candidate selection |

### 3.7 Finance analyst flow

Login as `finance@acme.test` / `password123`.

| Step | URL / action | Expected |
|---:|---|---|
| 1 | http://localhost:3000/assumptions | Lists default rates (intern wage, burden, supervisor, employee, contractor, AI, reviewer) |
| 2 | Change a base value and **Save new version** | New version number; appears in audit log |
| 3 | Open a recommendation | Can inspect financial outputs |

### 3.8 Reviewer flow

Login as `reviewer@acme.test` / `password123`.

| Step | URL / action | Expected |
|---:|---|---|
| 1 | http://localhost:3000/reviews | Pending recommendations listed |
| 2 | Open a review page `/recommendations/[id]/review` | Form requires reason code + explanation |
| 3 | Submit **Approve** | Review status becomes approved |
| 4 | Return to recommendation and **Export markdown** | Export succeeds |
| 5 | http://localhost:3000/reports | Exported report content visible |
| 6 | http://localhost:3000/audit-log | Events for review and export present |

Also test **Override** (pick another option + reason) and **Request info**.

### 3.9 Admin flow

Login as `admin@acme.test` / `password123`.

| Step | URL / action | Expected |
|---:|---|---|
| 1 | http://localhost:3000/admin | Links to integrations, policies, prompts |
| 2 | http://localhost:3000/admin/policies | Save thresholds; audit event |
| 3 | http://localhost:3000/admin/prompts | Prompt versions listed for mock agents |
| 4 | http://localhost:3000/admin/integrations | All providers listed (Slack, HRIS, payroll, etc.) |
| 5 | Connect **Slack (mock)** | Status becomes connected; audit `integration.connected` |
| 6 | Disconnect Slack | Status disconnected; audit `integration.disconnected` |
| 7 | Connect another mock integration | Works without real credentials |

### 3.10 Outcomes

Login as manager or finance.

| Step | URL / action | Expected |
|---:|---|---|
| 1 | http://localhost:3000/outcomes/new | Select an analysis run |
| 2 | Enter actual cost/time/quality; submit | Redirect to dashboard; audit `outcome.logged` |

### 3.11 Planning Copilot flow (new `/planning/**` + `/account` UI)

This is the newer, previously-headless cost-benefit-analysis backend now wired to a
client UI. It uses a black/gold theme distinct from the rest of the client app (see
[`apps/client/STYLE.md`](./apps/client/STYLE.md) and
[`apps/client/src/app/planning/README.md`](./apps/client/src/app/planning/README.md)),
lives entirely behind the same login as section 3, and talks to the real `/api/v1/**`
routes and Postgres — nothing here is mocked.

**Golden path** — login as `manager@acme.test` / `password123`:

| Step | URL / action | Expected |
|---:|---|---|
| 1 | http://localhost:3000/planning | Hub: pricing freshness badge, quick links to Context/Analyses/Capacity/Reviews/Reports (Integrations/Usage hidden — manager lacks those permissions) |
| 2 | http://localhost:3000/planning/context | Completeness score + progress bar, missing/contradictory facts (if any), org/team facts with provenance chips |
| 3 | http://localhost:3000/planning/capacity | Utilization table, bottlenecks (or "No bottlenecks"), intern planning, reviewer capacity |
| 4 | http://localhost:3000/planning/analyses | "No analyses yet" on a fresh seed, with a **Create your first analysis** link |
| 5 | http://localhost:3000/planning/analyses/new → **Structured items** tab | Add 2-3 items with title + optimistic/expected/pessimistic hours; submit |
| 6 | Redirected to `/planning/analyses/[id]` | Ranked candidates, rejected candidates (if any) with rejection reasons, sensitivity drivers, assumptions, warnings, confidence; **Recompute** and **Export** panels visible; **Review** panel is *not* visible (manager lacks `reviewRecommendations`) |
| 7 | Try **Export report** as manager | Blocked with an inline error linking to review (staffing recommendations require human review first) |

Continue as `reviewer@acme.test` / `password123`:

| Step | URL / action | Expected |
|---:|---|---|
| 8 | Open the same `/planning/analyses/[id]` | **Review** panel now visible (chip shows "Pending review") |
| 9 | Submit **Approve** with a reason code + reason | Chip updates to "Approved"; banner confirms |
| 10 | **Export report** (markdown or JSON) | Succeeds; content renders inline |
| 11 | http://localhost:3000/planning/reports | The new export is listed, linking back to the source analysis |
| 12 | http://localhost:3000/planning/reviews | Entry no longer pending (or shows updated status) |

Recompute and soft-fail check (any role with `runAnalysis`):

| Step | Action | Expected |
|---:|---|---|
| 13 | On an analysis detail page, **Recompute** with a very tight `deadlineWeeks` (e.g. `1`) and a low `budgetUsd` | New version may come back with `status: "failed"` (no candidates survive the constraints) — rendered as a "no viable plan" empty state, **not** an error banner |

Admin-only sections — login as `admin@acme.test` / `password123`:

| Step | URL / action | Expected |
|---:|---|---|
| 14 | http://localhost:3000/planning/integrations | Jira connection status; connect/disconnect/sync forms |
| 15 | http://localhost:3000/planning/usage | Month-to-date spend vs. policy cap, remaining budget, call counts |
| 16 | Login as `manager@acme.test` and open the two URLs above directly | Both render `PermissionDenied` (link is also hidden from nav) |

Account (any role):

| Step | URL / action | Expected |
|---:|---|---|
| 17 | http://localhost:3000/account | Change password form; rejects passwords under 12 characters client-side before submit; success state on a valid change |

**RBAC spot check** (any two roles): confirm a `finance_analyst` session gets a
`403 FORBIDDEN` (not a silently-empty page) if you drive `POST /api/v1/analyses/:id/review`
directly — `reviewRecommendations` is restricted to `reviewer`/`admin`.

### 3.12 Client production build (optional)

```bash
npx pnpm --filter @cba/client build
npx pnpm --filter @cba/client start
```

Open http://localhost:3000 and repeat login.

---

## 4. Run both sites at once

Terminal A:

```bash
npx pnpm dev:marketing
```

Terminal B:

```bash
npx pnpm dev:client
```

| Site | URL |
|---|---|
| Public discovery | http://localhost:3001 |
| Authenticated product | http://localhost:3000 |

Confirm marketing has **no login** and client **requires login**.

---

## 5. Package / “backend logic” unit tests

These do not need the UI servers.

```bash
# Deterministic cost, scoring, safety, sensitivity, red-team patterns
npx pnpm --filter @cba/core test

# Report export gating helpers
npx pnpm --filter @cba/api test

# Slack mock connect/notify
npx pnpm --filter @cba/integrations test

# Public sample analysis helpers
npx pnpm --filter @cba/marketing test
```

Run all of the above:

```bash
npx pnpm --filter @cba/core test \
  && npx pnpm --filter @cba/api test \
  && npx pnpm --filter @cba/integrations test \
  && npx pnpm --filter @cba/marketing test
```

Expected: all suites pass.

---

## 6. Quick smoke checklist (minimum path)

Use this if you only have a few minutes:

1. `npx pnpm install`
2. `docker compose up -d postgres` + set `DATABASE_URL`, then `npx pnpm db:migrate:deploy`
3. `npx pnpm --filter @cba/db seed`
4. Start marketing → open http://localhost:3001/sample-analysis → run sample demo
5. Start client → login `manager@acme.test` / `password123`
6. Create a task → open recommendation
7. Login `reviewer@acme.test` → approve recommendation → export report
8. Login `admin@acme.test` → connect Slack mock
9. Login `manager@acme.test` → http://localhost:3000/planning/analyses/new → create an analysis from structured items → open it
10. Login `reviewer@acme.test` → approve + export that analysis → confirm it appears in `/planning/reports`
11. Run package tests from section 5

---

## 7. What is mocked (so tests do not fail for the wrong reasons)

| Area | MVP behavior |
|---|---|
| LLM agents | Mock structured outputs in `@cba/ai` |
| Slack / HRIS / payroll / etc. | Mock providers in `@cba/integrations` |
| Demo request form (marketing) | Client-side success only; no email/CRM |
| Sample analysis (marketing) | Placeholder rates; not tenant data |
| Auth | Local email/password cookies (not SSO) |
| Database | Local PostgreSQL via Docker Compose |
| Planning Copilot (`/planning/**`, `/account`) | Nothing mocked — real `/api/v1/**` routes, real `packages/core` engines, real Postgres. (Phase 3 of its build used a fixture-backed mock seam for UI development; that seam was removed once verified — see `apps/client/src/app/planning/README.md`.) |

---

## 8. Common failures

| Symptom | Fix |
|---|---|
| Client login errors / cannot reach DB | Check `docker compose up -d postgres`, `DATABASE_URL`, then re-run `db:migrate:deploy` and `seed` |
| Port 3000 or 3001 in use | Stop the other process, or change port in the app `package.json` `dev` script |
| `pnpm: command not found` | Use `npx pnpm ...` |
| Empty assumptions / no users | Seed was not run or DB file was deleted |
| Export blocked | Complete human review as `reviewer@acme.test` first |

---

## 9. Reset local demo data

```bash
npx pnpm --filter @cba/db seed
```

This wipes and recreates the demo tenant (safe for local MVP only).
