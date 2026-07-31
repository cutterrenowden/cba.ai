# `@cba/marketing`

Public product discovery site for **ARCHITECT** - work routing across AI, people, and hybrid execution paths.

This app explains the product to prospective buyers. It does **not** expose authenticated client workflows, tenant data, review queues, or audit logs.

**Visual style and methodology:** All marketing pages follow the black / white / gold design system and page-composition principles documented in [STYLE.md](./STYLE.md).

## Documentation map (for agents)

| Doc | Path | When to read |
|---|---|---|
| **Style guide** | [STYLE.md](./STYLE.md) | Before any visual, layout, motion, or copy change |
| **App overview** | [README.md](./README.md) | Routes, run commands, product boundaries |
| **Routes** | [src/app/README.md](./src/app/README.md) | Adding/editing pages, layout conventions |
| **Components** | [src/components/README.md](./src/components/README.md) | Shell vs feature components, `@cba/ui` exclusion |
| **Primitives** | [src/components/marketing/README.md](./src/components/marketing/README.md) | `PageHeader`, `Card`, `ButtonLink`, tokens |
| **Lib** | [src/lib/README.md](./src/lib/README.md) | Sample analysis logic, use-case content |
| **Tokens** | [tailwind.config.ts](./tailwind.config.ts), [src/app/globals.css](./src/app/globals.css) | Color/spacing/font class names |

## Purpose

- Landing and product education
- Persona signals on the product page
- Trust-control positioning
- Lightweight public sample demo (illustrative only)
- Demo request form (server-validated, reCAPTCHA v3 protected, sends internal notification + requester confirmation emails via Resend; see `.env.example`)

## Requirements

- Node.js 20+
- Workspace install from repo root
- Packages: `@cba/core`

No database. No auth. No LLM calls.

## Deploy (Vercel)

Public hosting is on Vercel (not Railway). Full runbook:
[docs/deployment/marketing-vercel.md](../../docs/deployment/marketing-vercel.md).

Dashboard: Root Directory = `apps/marketing`. Install/build/ignore commands live
in [`vercel.json`](./vercel.json). Production requires the env vars in
[`.env.example`](./.env.example).

## Run

From repo root:

```bash
npx pnpm install
npx pnpm --filter @cba/marketing dev
```

Open [http://localhost:3001](http://localhost:3001).

Other scripts:

```bash
npx pnpm --filter @cba/marketing build
npx pnpm --filter @cba/marketing start
npx pnpm --filter @cba/marketing test
```

## Routes

| Route | Description |
|---|---|
| `/` | Landing hero, product explanation, integrations, CTAs |
| `/product` | Product overview, workflow, and persona signals |
| `/use-cases` | Redirects to `/product` |
| `/safety` | Trust controls and rollout confidence |
| `/sample-analysis` | Scenario-driven demo using deterministic placeholder math |
| `/request-demo` | Demo request form (POSTs to `/api/demo-request`; reCAPTCHA v3, then two emails: team notification + requester confirmation blind-copied to the team) |

## Sample analysis behavior

- Visitor picks a preset Jira-style ticket, then watches scan, assess, and result stages
- Preset ticket signals drive the task-signal rationale and adjust the comparison
- Calculations run in-browser via `@cba/core` (`runDecisionEngine`)
- Placeholder rates match blueprint examples (e.g. intern $25/hr, supervisor $90/hr)
- Compares intern, employee, contractor, AI-only, hybrid intern+AI
- Results compare public work-route options
- No storage, no network writes, no LLM

## Voice

Marketing copy should be pithy, tactile, direct, persuasive, and confident.

- Name concrete objects: backlog, route, cost, timeline, confidence, report.
- Prefer active verbs: compare, route, generate, export, inspect.
- Avoid page-level disclaimers and timid qualifiers.
- Explain trust through controls, proof points, and workflow details.
- Do not claim guaranteed savings.

## Folder structure

```text
apps/marketing/
├── STYLE.md                 # design system + page methodology
├── src/
│   ├── app/                 # routes (+ README.md)
│   ├── components/          # header, footer, sample demo (+ README.md)
│   │   └── marketing/       # design-system primitives (+ README.md)
│   └── lib/                 # sample analysis + use-case content (+ README.md)
└── README.md
```

## Relationship to `@cba/client`

| App | Audience | Port (dev) |
|---|---|---|
| `@cba/marketing` | Public prospects | 3001 |
| `@cba/client` | Authenticated tenants | 3000 |

Shared packages: `@cba/core` (sample math only).
