# `/apps`

Deployable applications in the monorepo.

## Contents

| App | Package name | Description | Dev URL |
|---|---|---|---|
| [`marketing/`](./marketing/) | `@cba/marketing` | Public product discovery site (ARCHITECT black/white/gold) | http://localhost:3001 |
| [`client/`](./client/) | `@cba/client` | Authenticated client platform | http://localhost:3000 |

## How apps should use packages

Apps may depend on shared packages:

- `@cba/ui` — presentation only
- `@cba/api` — server-side domain operations (server actions / route handlers)
- `@cba/db` — database access (prefer going through `@cba/api` when possible)
- `@cba/core`, `@cba/ai`, `@cba/integrations` — usually via `@cba/api`, not directly from UI components

Apps must **not**:

- Embed cost formulas in React components
- Trust `companyId` from form bodies
- Expose private tenant workflows on public routes

## Running apps

From the repo root:

```bash
npx pnpm dev:marketing   # :3001 public site
npx pnpm dev:client      # :3000 authenticated app
```

See [marketing/README.md](./marketing/README.md) and [client/README.md](./client/README.md).

### Marketing visual style

The public site has its **own design system and page methodology**, separate from the client app:

- **[marketing/STYLE.md](./marketing/STYLE.md)** — canonical style and methodology guide
- **[marketing/src/components/marketing/README.md](./marketing/src/components/marketing/README.md)** — UI primitives and Tailwind tokens

Do not apply marketing styles to `apps/client` or vice versa outside of an explicit client style rollout — one now exists for a single section, not the whole app.

### Client visual style

`apps/client` has **two coexisting design systems**, not one:

- The original light theme (legacy routes: `/tasks`, `/projects`, `/programs`, `/assumptions`, `/recommendations`, `/reviews`, `/reports`, `/admin/*`, `/dashboard`) — Tailwind defaults + `@cba/ui`. Unchanged, frozen.
- A black/gold dark theme for `/planning/**` and `/account`, deliberately mirroring `apps/marketing/STYLE.md` by explicit product decision — see **[client/STYLE.md](./client/STYLE.md)** and **[client/src/app/planning/README.md](./client/src/app/planning/README.md)**.

Never mix the two: no `@cba/ui` inside `/planning/**`/`/account`, no `planning/ui/**` primitives outside them.
