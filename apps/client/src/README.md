# `apps/client/src`

Application source for the authenticated client.

## Layout

| Path | Purpose |
|---|---|
| [`app/`](./app/) | Next.js App Router pages, layouts, server actions, API routes — includes both the legacy app and the newer `app/planning/` + `app/account/` section |
| [`components/`](./components/) | Shared app chrome (navigation shell) and the `components/planning/ui/` design system for `/planning/**` + `/account` |
| [`lib/`](./lib/) | Auth/session helpers, plus the typed `/api/v1` client and data-source seam used by `/planning/**` |

See the parent [apps/client/README.md](../README.md) for routes, endpoints, and env
setup, and [app/planning/README.md](./app/planning/README.md) for how the newer
Planning Copilot section specifically works.
