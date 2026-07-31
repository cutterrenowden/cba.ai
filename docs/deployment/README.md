# Deployment runbook — Railway (staging + production)

The deployable unit is one Next.js server (`apps/client`: UI + `/api/v1`) plus
PostgreSQL. Primary platform: **Railway** (app + managed Postgres). Fallback:
Render (see [Fallback: Render](#fallback-render)).

Everything below except "One-time setup" is repeatable, day-to-day operation.

## Topology

Two Railway environments in one project, deployed from this repository:

| | Staging | Production |
|---|---|---|
| Purpose | Internal testing, migration verification, pre-release QA | First company pilot, real customer data |
| Database | Own Railway Postgres | Own Railway Postgres (never shared with staging) |
| Data | Synthetic only (smoke tenant); never real customer data or production Jira credentials | Real pilot data |
| Domain | Railway-generated URL | `app.architectai.pro` (see [Custom domain](#custom-domain)) |
| Anthropic key | Separate key, conservative limits | Separate key |
| Deploys | On every push to `main` (or manual) | Manual promotion of a staging-verified commit |

The container image is defined by the root [`Dockerfile`](../../Dockerfile);
deploy behavior by [`railway.json`](../../railway.json):

- **Build**: Dockerfile (multi-stage, Next.js standalone output).
- **Pre-deploy** (release phase, runs before the new version receives traffic):
  `prisma migrate deploy` against the environment's database.
- **Start**: `node apps/client/server.js`.
- **Health check**: `GET /api/health` (no auth, no secrets in the payload;
  `503` only when the database is unreachable, stale pricing reports as
  `degraded` with HTTP 200).

## Required environment variables

Set per environment in Railway (Service → Variables). The server **refuses to
start** in production mode when any required value is missing or unsafe
(`apps/client/src/instrumentation.ts`).

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Reference Railway Postgres: `${{Postgres.DATABASE_URL}}` |
| `AUTH_SECRET` | yes | 32+ random chars, unique per environment. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `INTEGRATION_CREDENTIALS_KEY` | yes | 16+ (use 32+) random chars; encrypts stored Jira credentials. Rotating it invalidates stored integration credentials. |
| `APP_URL` | yes | Absolute base URL. Staging: the Railway-generated URL. Production: `https://app.architectai.pro`. Also the origin of emailed password-reset and invitation links. |
| `RESEND_API_KEY` | yes | Resend API key used to send password-reset and invitation email. Shared with the marketing app's demo-request mailer (same provider account). |
| `AUTH_EMAIL_FROM` | yes | Sender for password-reset and invitation email only: `ARCHITECT <no-reply@mail.architectai.pro>`. `mail.architectai.pro` is the Resend-verified sending subdomain; the display-name form is accepted here (unlike the marketing app's `DEMO_REQUEST_FROM_EMAIL`, which must be a bare address). |
| `ANTHROPIC_API_KEY` | staging/prod | Separate key per environment. Without it the mock LLM provider is used (fine for CI, not for pilots). |

> **Deploying the invitation/password-reset release for the first time**: set
> `RESEND_API_KEY` and `AUTH_EMAIL_FROM` in each environment *before* rolling
> it out. They are validated by `assertProductionEnv()`, so a deploy without
> them fails the health check and rolls back rather than starting a workspace
> where nobody can be invited or recover an account.

Do not set `NODE_ENV` (the image sets `production`) or `PORT` (Railway
injects it). Never copy production values into staging or vice versa.

## One-time setup

1. Create a Railway project; connect this GitHub repository. Railway picks up
   `railway.json` automatically.
2. Create two environments: `staging` and `production`.
3. In **each** environment:
   - Add a PostgreSQL database service.
   - Add the app service from the repo (root directory `/`, Dockerfile build).
   - Set the variables from the table above (fresh random secrets per
     environment — never reuse between environments).
   - Generate a public domain for the service (staging) / attach the custom
     domain (production, see [Custom domain](#custom-domain)).
4. Configure deploy triggers: staging deploys from `main`; production has
   auto-deploy **disabled** (promotion is manual, see below).
5. Verify staging (see [Post-deploy verification](#post-deploy-verification)).

## Custom domain

`architectai.pro` and `www.architectai.pro` serve the marketing site from
Vercel (project `architect6/marketing`); DNS is hosted at Squarespace. The
client app takes its own subdomain so the two deployments never contend for a
hostname.

1. Railway → service → Settings → Networking → Custom Domain →
   `app.architectai.pro`. Railway returns a CNAME target
   (`<id>.up.railway.app`) and issues the TLS certificate itself.
2. Squarespace DNS → add a record: host `app`, type `CNAME`, data the Railway
   target. Leave the apex `A` record, the `www` `CNAME`, and the Resend
   DKIM/SPF records untouched.
3. Set `APP_URL=https://app.architectai.pro` and redeploy.

Step 3 is load-bearing. `APP_URL` is the base for the post-login redirect
(`apps/client/src/app/api/login/route.ts`) and for emailed password-reset and
invitation links (`apps/client/src/lib/auth-emails.ts`), and the `cba_session`
cookie is host-only. A stale `APP_URL` therefore bounces anyone who signs in on
the custom domain over to the old Railway host, where they arrive with no
session and appear logged out.

## Release workflow

1. Merge to `main` → CI runs (packages + client standalone build, mock-only,
   no secrets) → staging deploys automatically. The pre-deploy step applies
   any new migrations; the deploy only goes live if `/api/health` passes.
2. Verify on staging (below).
3. Promote **the same commit** to production: Railway → production
   environment → app service → Deployments → deploy the verified commit (or
   `railway up`/redeploy pinned to that SHA). Never deploy to production a
   commit that has not run on staging.

### Post-deploy verification

```bash
# 1. Health (expect status ok, or degraded only for pricing staleness)
curl -fsS https://<host>/api/health

# 2. Full API smoke suite against the permanent synthetic smoke tenant.
#    First ensure the tenant exists (see below), then:
SMOKE_BASE_URL=https://<host> SMOKE_PASSWORD=<smoke password> node scripts/smoke-test.mjs
```

The smoke suite (19 checks) covers login, context import, deterministic
analysis, review gating, report export, and auth guards. It uses only the
synthetic smoke tenant — safe to run against staging at any time. Run it
against production only right after a deploy, and remember its LLM budget is
tiny by design.

### Smoke tenant (staging)

One permanent synthetic tenant, company name `CBA Smoke Tenant (synthetic)`,
admin `smoke-admin@synthetic.invalid`. Synthetic data only — never real
customer information or Jira credentials. To (re)create or reset **only this
tenant** (all other tenants untouched):

```bash
DATABASE_URL=<staging url> SMOKE_PASSWORD=<stable secret> npx pnpm --filter @cba/db smoke:reset
```

Never use `pnpm db:seed` for this: the demo seed wipes the whole database and
refuses to run outside local development (`packages/db/prisma/seed-guard.ts`).

## Migrations

- Migrations are applied by the pre-deploy command; do not run them by hand
  in normal operation.
- All schema changes must ship as committed Prisma migrations (CI has a drift
  check). Never run `prisma migrate dev`, `db push`, or `migrate reset`
  against staging or production.
- Manual apply (recovery only):
  `DATABASE_URL=<url> npx pnpm --filter @cba/db migrate:deploy`

## Rollback

App rollback (bad code, migrations compatible — the common case):

1. Railway → environment → service → Deployments.
2. Redeploy the previous good deployment (its image is retained; the
   pre-deploy migrate step is a no-op when no new migrations exist).

Bad migration: prefer **rolling forward** with a new corrective migration —
`migrate deploy` has no automatic down path. If data was damaged, restore from
backup (below), accepting the data loss window since that backup.

## Backups

- Railway Postgres has scheduled backups; verify they are enabled for the
  production database and take a manual backup before risky migrations.
- Extra pre-migration snapshot (recommended before production promotions that
  include migrations): `pg_dump "$DATABASE_URL" -Fc -f backup-$(date +%Y%m%d-%H%M%S).dump`
- Restore: provision a fresh Postgres, `pg_restore` into it, point
  `DATABASE_URL` at it, redeploy.

## Production safety checklist

Before every production promotion:

- [ ] Same commit verified on staging (CI green, smoke suite passed).
- [ ] New migrations reviewed; backup taken if they are risky/destructive.
- [ ] No staging/test values in production variables; secrets are unique.
- [ ] `/api/health` returns `ok` on staging.
- [ ] No real customer data or production Jira credentials in staging.

Standing rules:

- The demo seed (`pnpm db:seed`) must never run against staging or production
  (it is guarded, but do not attempt overrides outside local dev).
- Destructive database operations are restricted to local development; the
  only sanctioned destructive operation in deployed environments is the
  smoke-tenant reset, which is scoped to that single synthetic tenant.
- Anthropic spend is bounded per company by `UsagePolicy` (hard cap); pilot
  defaults are $20 warn / $25 hard cap per month (see
  [pilot onboarding](../pilot-onboarding.md)).

## Observability

- All API responses carry `x-request-id`; server logs are structured JSON
  (`api.request` per request, `server.error` with the request id on
  unexpected failures). Railway → service → Logs; filter by `requestId` to
  correlate a user report with server activity.
- Logs never contain passwords, tokens, or credential material.
- `GET /api/health` reports `status`, per-check results (`database`,
  `pricing`), uptime, and the deployed commit (`RAILWAY_GIT_COMMIT_SHA`) —
  nothing sensitive.

## Fallback: Render

If Railway becomes unviable: Render supports the same Dockerfile unchanged
(Web Service, Docker runtime) plus a managed Postgres. Set the same
environment variables; use `/api/health` as the health-check path; put the
`prisma migrate deploy` command (from `railway.json` `preDeployCommand`) in
Render's "Pre-Deploy Command". Two Render environments replace the two
Railway environments; everything else in this runbook applies as-is.
