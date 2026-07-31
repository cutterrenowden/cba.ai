# Marketing site — Vercel deployment

Public discovery site (`apps/marketing`). Separate from the authenticated
client, which deploys to Railway ([README.md](./README.md)).

## Linked project

| | |
|---|---|
| Team | Architect (`architect6`) |
| Project | [`marketing`](https://vercel.com/architect6/marketing) |
| GitHub | `cutterrenowden/cba.ai` (connected) |
| Dashboard settings | [Build & Deployment](https://vercel.com/architect6/marketing/settings/build-and-deployment) |

## Project settings (dashboard) — required once

CLI cannot set Root Directory. Confirm these in the dashboard before the first
Git deploy:

| Setting | Value |
|---|---|
| **Root Directory** | `apps/marketing` (not `.`) |
| Framework | Next.js |
| Node.js | 22.x (prefer over 24.x) |
| Include files outside Root Directory | **On** (monorepo packages) |
| Output Directory | Leave as **Next.js default** (blank). Do not set `.next` or `.next-build`. |
| Install / Build / Ignore | From `apps/marketing/vercel.json` |

Local `next build` writes to `.next-build` so it cannot clobber a running
`next dev`. On Vercel, `next.config.ts` forces `distDir` to `.next` via
`VERCEL=1` so the platform finds `routes-manifest.json`.

Without Root Directory = `apps/marketing`, Git deploys from the repo root and
the monorepo install/build commands will fail.

## Required environment variables

Set in Vercel → Project → Settings → Environment Variables for **Production**
(and **Preview** if demo-request should work on PR previews):

| Variable | Notes | Status on `architect6/marketing` |
|---|---|---|
| `RESEND_API_KEY` | Resend API key | Set (from local `.env.local`) |
| `DEMO_REQUEST_FROM_EMAIL` | `no-reply@mail.architectai.pro`. Must be a **bare** address on the Resend-verified `mail.architectai.pro` subdomain — `collectProductionEnvIssues` rejects the `Name <addr>` form and the server then refuses to start | Set |
| `DEMO_REQUEST_TO_EMAIL` | Inbox for notifications. (Only while using the `onboarding@resend.dev` sandbox sender does this have to be the Resend account email.) | Set |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | reCAPTCHA v3 site key (public; baked in at build time) | **Missing — add manually** |
| `RECAPTCHA_SECRET_KEY` | reCAPTCHA v3 secret | **Missing — add manually** |

Production refuses to start if any are missing
(`apps/marketing/src/instrumentation.ts` → `assertProductionEnv`).

After changing any `NEXT_PUBLIC_*` value, **redeploy** (client bundle is
built with the value at build time).

## reCAPTCHA domains

In [Google reCAPTCHA Admin](https://www.google.com/recaptcha/admin), allow:

- `localhost`
- `*.vercel.app` / your project’s `*.vercel.app` host
- `architectai.pro` and `www.architectai.pro`

## Post-deploy checks

1. Open `/`, `/product`, `/safety`, `/sample-analysis`.
2. Submit `/request-demo`. `DEMO_REQUEST_TO_EMAIL` receives two messages per
   submission: the notification (reply-to = the submitted work email) and a
   blind copy of the confirmation sent to the requester (reply-to = the team
   inbox). The confirmation is best effort — if only it fails, the submission
   still succeeds and the server logs `confirmation_failed`.
3. If the deployment never becomes Ready, check Runtime Logs for
   `Refusing to start with unsafe production configuration`.

## Custom domain

`architectai.pro` and `www.architectai.pro` are attached to this project; DNS
is hosted at Squarespace (apex `A` → Vercel, `www` `CNAME` → Vercel). The
client app is **not** on these hostnames — it lives on `app.architectai.pro`
(Railway, see the [client runbook](README.md#custom-domain)).

To attach a further domain:

1. Vercel → Project → Settings → Domains.
2. Add DNS records Vercel shows.
3. Add the domain to reCAPTCHA allowed hosts.
4. When the domain is verified in Resend, update `DEMO_REQUEST_FROM_EMAIL`
   and redeploy.

## Local reference

Keys for local/dev live in `apps/marketing/.env.local` (gitignored). Template:
`apps/marketing/.env.example`.
