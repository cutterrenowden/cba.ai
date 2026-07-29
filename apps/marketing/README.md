# `@cba/marketing`

Public product discovery site for **ARCHITECT** - capacity planning for hybrid human + AI engineering teams.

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

No database. No auth. No LLM calls. No workspace package dependencies.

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
| `/sample-analysis` | Static illustrative walkthrough of a hybrid quarter plan |
| `/request-demo` | Demo request form (POSTs to `/api/demo-request`; reCAPTCHA v3 + email delivery) |

## Sample analysis behavior

- Visitor presses "Plan the quarter" and watches three staged steps (backlog, absorption ceiling, scenarios) before the result
- All figures are fixed illustrative data in `src/lib/sample-analysis.ts`, shaped like the planning engine's real output (O/E/P triplets, policy rejections with codes, sensitivity flips)
- The module deliberately has no `@cba/core` dependency so the public site can never imply it runs live analyses
- Every stat is labeled illustrative; the product computes real numbers deterministically from imported context and backlog
- No storage, no network writes, no LLM

## Voice

Marketing copy should be pithy, tactile, direct, persuasive, and confident.

- Name concrete objects: backlog, plan, ceiling, cost range, constraint, brief.
- Prefer active verbs: compute, compare, cap, recompute, export, inspect.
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

Shared packages: none — the marketing site is fully self-contained.
