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
| `DEMO_REQUEST_FROM_EMAIL` | `onboarding@resend.dev` until a custom domain is verified in Resend | Set |
| `DEMO_REQUEST_TO_EMAIL` | Inbox for notifications; with the sandbox sender, must be the Resend account email | Set |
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
- Custom domain once attached

## Post-deploy checks

1. Open `/`, `/product`, `/safety`, `/sample-analysis`.
2. Submit `/request-demo` and confirm the notification email arrives.
3. If the deployment never becomes Ready, check Runtime Logs for
   `Refusing to start with unsafe production configuration`.

## Custom domain

1. Vercel → Project → Settings → Domains.
2. Add DNS records Vercel shows.
3. Add the domain to reCAPTCHA allowed hosts.
4. When the domain is verified in Resend, update `DEMO_REQUEST_FROM_EMAIL`
   and redeploy.

## Local reference

Keys for local/dev live in `apps/marketing/.env.local` (gitignored). Template:
`apps/marketing/.env.example`.
