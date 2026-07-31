# Managed docs

Markdown files in this folder are maintained by the docs agents in
[`tools/docs-agents`](../tools/docs-agents/). Each file's YAML frontmatter
records its owner agent, last update, sources, confidence level, and next
review date.

Humans can edit these files freely — agents preserve existing structure and
only update stale facts — but large manual rewrites should be reflected in the
owning agent's prompt in `tools/docs-agents/src/prompts/`.

| File / folder | Owner agent | Contents |
|---|---|---|
| [`model-pricing.md`](./model-pricing.md) | `model-pricing` | Per-token API pricing for major LLM providers |
| [`providers/`](./providers/) | `provider-notes` | API/provider capability and integration notes |
| [`research/`](./research/) | (unassigned) | Competitor and market research |
| [`deployment/`](./deployment/) | (human-owned) | Railway client runbook + [marketing on Vercel](./deployment/marketing-vercel.md) |
| [`pilot-onboarding.md`](./pilot-onboarding.md) | (human-owned) | Operator checklist for onboarding a pilot company |
| [`frontend-integration/`](./frontend-integration/) | (human-owned) | API contracts and fixtures for the frontend |
| [`strategy/`](./strategy/) | (human-owned) | **Current strategy source of truth** — hybrid capacity planning |
| [`cost-model.md`](./cost-model.md) | (human-owned) | Cost accounting basis and audited demo numbers |
| [`go-to-market/`](./go-to-market/) | (human-owned) | **Historical, pre-pivot** agency GTM playbooks (banner-marked; superseded by `strategy/`) |

To list agents: `npx pnpm docs:agents:list`
