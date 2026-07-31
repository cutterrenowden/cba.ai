# `@cba/ai`

The LLM layer: a provider-agnostic client plus the normalizer/profiler
agents that turn unstructured input into typed, Zod-validated proposals.

**Agents produce structured proposals only.** They are never the final
authority for arithmetic, policy, capacity, or rankings — all of that is
recomputed deterministically in `@cba/core` / `@cba/api`.

## What lives here

| Module | Responsibility |
|---|---|
| `src/llm/client.ts` | `createLlmClient` — single-shot completion with one schema-repair retry |
| `src/llm/providers/anthropic.ts` | Anthropic Messages API via fetch (no SDK) |
| `src/llm/providers/mock.ts` | Scripted mock provider (CI and keyless dev) |
| `src/llm/deployment.ts` | Deployment config; falls back to `mock` without `ANTHROPIC_API_KEY` |
| `src/llm/redact.ts` | Allowlist-based prompt redaction; reports included data categories |
| `src/llm/structured.ts` | Structured-output helpers around `AgentOutputMetaSchema` |
| `src/agents/backlog-normalizer.ts` | Pasted backlog → typed work items; deterministic key assignment + cycle detection |
| `src/agents/task-profiler.ts` | Per-item profile: AI suitability, review intensity, skills, complexity, ambiguity, evidence quotes, missing information, dependency hints; conservative security-sensitivity merge |
| `src/agents/context-normalizer.ts` | Notes → proposed context facts with evidence (not yet wired into a product path) |
| `src/prompts/planning.ts` | Prompt templates + `PROMPT_VERSION` (bump on change — cache keys include it) |
| `src/schemas.ts` | `AgentOutputMetaSchema` — the provenance envelope every agent result carries |

## Guarantees

- Every agent result carries `agent_name`, `prompt_version`, `input_hash`,
  `assumptions`, `confidence`, `warnings`, and `requires_human_review`.
- Deterministic post-processing wins: security sensitivity can only be
  raised, never lowered; dependency hints never mutate the DAG; missing
  information becomes clarification questions, never invented values.
- Metering, quotas, and input-hash caching live in `@cba/api`
  (`meteredComplete`); failed provider calls never consume quota.

## Requirements

- `@cba/contracts` (schemas), `@cba/core` (safety checks), `zod`
- No database access in this package

## Scripts

```bash
npx pnpm --filter @cba/ai build   # typecheck
npx pnpm --filter @cba/ai test
```
