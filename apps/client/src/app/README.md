# `apps/client/src/app`

Next.js App Router entrypoints.

## Key files

| File / folder | Purpose |
|---|---|
| `layout.tsx` | Root HTML shell + global CSS |
| `page.tsx` | `/` redirect to dashboard or login |
| `globals.css` | Tailwind + shared form/button/card utilities |
| `actions.ts` | Server actions for all authenticated mutations |
| `api/login/route.ts` | `POST /api/login` |
| `api/logout/route.ts` | `POST /api/logout` |

## Page folders

Each folder maps to a URL segment. Dynamic segments use `[id]`.

| Folder | URL |
|---|---|
| `login/` | `/login` |
| `dashboard/` | `/dashboard` |
| `tasks/new/` | `/tasks/new` |
| `projects/new/` | `/projects/new` |
| `programs/new/` | `/programs/new` |
| `assumptions/` | `/assumptions` |
| `analysis-runs/[id]/` | `/analysis-runs/:id` |
| `recommendations/[id]/` | `/recommendations/:id` |
| `recommendations/[id]/review/` | `/recommendations/:id/review` |
| `reviews/` | `/reviews` |
| `audit-log/` | `/audit-log` |
| `reports/` | `/reports` |
| `outcomes/new/` | `/outcomes/new` |
| `admin/` | `/admin` |
| `admin/integrations/` | `/admin/integrations` |
| `admin/policies/` | `/admin/policies` |
| `admin/prompts/` | `/admin/prompts` |
| `planning/` | `/planning/**` — new Planning Copilot section, see [`planning/README.md`](./planning/README.md) |
| `account/` | `/account` — password change |

## Conventions

- Pages are **server components** by default and load data with Prisma/`requireUser()`.
- Mutations use **server actions** from `actions.ts` (except login/logout HTTP routes).
- Never trust `companyId` from form data; always use session user from `@/lib/auth`.
- Show `@cba/ui` decision-support banner on authenticated analysis surfaces.
- `planning/**` and `account/**` are a separate, newer black/gold design system (see [`../../STYLE.md`](../../STYLE.md) and [`planning/README.md`](./planning/README.md)) that coexists with the legacy light theme above rather than replacing it. Do not mix `@cba/ui` components into `planning/**`, and do not use `planning/ui/**` primitives outside `planning/**` or `account/**`.
