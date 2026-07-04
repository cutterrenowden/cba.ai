# `@cba/marketing`

Public product discovery site for CBA Decision Support.

This app explains the product to prospective buyers. It does **not** expose authenticated client workflows, tenant data, review queues, or audit logs.

## Purpose

- Landing and product education
- Persona use cases
- Safety / compliance positioning
- Lightweight public sample analysis (illustrative only)
- Demo request CTA (placeholder form; no persistence in MVP)

## Requirements

- Node.js 20+
- Workspace install from repo root
- Packages: `@cba/core`, `@cba/ui`

No database. No auth. No LLM calls.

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
| `/` | Landing hero, workflow preview, use-case cards, safety summary, CTAs |
| `/product` | Product overview and full workflow |
| `/use-cases` | Engineering, finance, HR/legal, PM/ops, executive personas |
| `/safety` | Decision-support boundaries in plain English |
| `/sample-analysis` | Public calculator using deterministic placeholder math |
| `/request-demo` | Demo request form (client-side placeholder only) |

## Sample analysis behavior

- Visitor enters title, task type, business value, deadline urgency, complexity
- Calculations run in-browser via `@cba/core` (`runDecisionEngine`)
- Placeholder rates match blueprint examples (e.g. intern $25/hr, supervisor $90/hr)
- Compares intern, employee, contractor, AI-only, hybrid intern+AI
- Results are watermarked **Sample only**
- Explicitly not a real recommendation
- No storage, no network writes, no LLM

## Product boundaries (copy and UX)

Marketing pages state that the product:

- Is decision support only
- Is not an automated hiring system
- Does not select, reject, or rank candidates
- Prohibits protected characteristics and proxies
- Requires human review for employment-affecting outputs
- Requires legal review before deployment

Do not claim guaranteed savings or legal compliance.

## Folder structure

```text
apps/marketing/
├── src/
│   ├── app/                 # routes
│   ├── components/          # header, footer, calculator, CTAs
│   └── lib/                 # sample analysis + use-case content
└── README.md
```

## Relationship to `@cba/client`

| App | Audience | Port (dev) |
|---|---|---|
| `@cba/marketing` | Public prospects | 3001 |
| `@cba/client` | Authenticated tenants | 3000 |

Shared packages: `@cba/ui` (trust banner), `@cba/core` (sample math only).
