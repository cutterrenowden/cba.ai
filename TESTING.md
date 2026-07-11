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
| 1 | http://localhost:3001/ | ARCHITECT landing: black/white/gold theme; hero “The Architecture of Efficiency”; CTAs **Analyze Stack** and **View Methodology**; Prediction Matrix labeled illustrative |
| 2 | http://localhost:3001/product | Workflow steps 1–6; dark bordered cards; no automated hiring claims |
| 3 | http://localhost:3001/use-cases | Five personas: engineering manager, finance, HR/legal, PM/ops, executive |
| 4 | http://localhost:3001/safety | States decision support only, no candidate ranking, protected traits prohibited, human review, legal review |
| 5 | http://localhost:3001/sample-analysis | Dark form + comparison table; **Sample only** watermark; “illustrative” warnings |
| 6 | http://localhost:3001/request-demo | Form submits to on-page success message (no backend storage) |

### 2.2.1 Visual style check (marketing)

Confirm all six routes follow [apps/marketing/STYLE.md](./apps/marketing/STYLE.md):

- Black background, white headlines, gold accents only (no blue `brand-*` or light `slate-*` pages)
- No gradient heroes, drop shadows, or scroll-triggered animations
- Header shows **ARCHITECT** wordmark; footer matches across routes
- Trust disclaimer (gold border) on product, use-cases, safety, sample-analysis, request-demo

### 2.3 Sample analysis functional check

On http://localhost:3001/sample-analysis:

1. Leave defaults (KPI dashboard, business value `12000`, medium urgency, complexity ~0.65).
2. Click **Run sample comparison**.
3. Confirm table shows: Intern-only, Employee-only, Contractor-only, AI-only, Hybrid intern + AI.
4. Confirm costs/ROI/quality/risk columns populate.
5. Change complexity to high (~0.95) and re-run; AI-only may show as excluded (quality gate).
6. Confirm page does **not** require login and does **not** persist data after refresh (inputs reset to defaults on full reload).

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

### 3.11 Client production build (optional)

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
4. Start marketing → open http://localhost:3001/sample-analysis → run sample
5. Start client → login `manager@acme.test` / `password123`
6. Create a task → open recommendation
7. Login `reviewer@acme.test` → approve recommendation → export report
8. Login `admin@acme.test` → connect Slack mock
9. Run package tests from section 5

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
