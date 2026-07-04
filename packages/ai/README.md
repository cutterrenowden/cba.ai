# `@cba/ai`

Agent contracts, Zod output schemas, and **mock** agent implementations.

Agents produce structured proposals only. They must never be treated as the final authority for arithmetic or policy.

## Purpose

- Normalize free-text intake into structured task profiles
- Propose labor/AI estimates for the decision engine
- Surface compliance checklist items and explanation text
- Critic/verifier flags for math/policy issues
- Keep prompt versions and schemas ready for real LLM providers later

## Requirements

- `@cba/core` (shared option/estimate types)
- `zod`

No database or network access in this package.

## Import

```ts
import {
  runTaskIntakeAgent,
  runHumanLaborEstimatorAgent,
  runAICapabilityEstimatorAgent,
  mergeEstimates,
  TaskProfileSchema,
} from "@cba/ai";
```

## Scripts

```bash
npx pnpm --filter @cba/ai build
```

## Module map

| File | Responsibility |
|---|---|
| `src/schemas.ts` | Zod schemas for agent outputs |
| `src/mock-agents.ts` | Deterministic mock agent functions |
| `src/index.ts` | Public exports |

## Shared agent output fields

Every agent output includes:

| Field | Meaning |
|---|---|
| `agent_name` | Agent identifier |
| `prompt_version` | Prompt/version label (`v1` in MVP) |
| `input_hash` | Hash of inputs for auditability |
| `assumptions` | Explicit assumption strings |
| `confidence` | 0–1 |
| `warnings` | Human-visible warnings |
| `requires_human_review` | Always true for recommendation-critical outputs in MVP |
| `result` | Agent-specific payload |

Outputs are validated with Zod before return.

## Mock agents

| Function | Role |
|---|---|
| `runTaskIntakeAgent` | Build `TaskProfile`; runs prohibited/misuse detectors on text |
| `runTaskDecompositionAgent` | Placeholder subtasks for projects |
| `runHumanLaborEstimatorAgent` | Intern/employee/contractor/hybrid human estimates |
| `runAICapabilityEstimatorAgent` | AI-only and hybrid AI estimates |
| `runCostModelAgent` | Pass-through packaging for cost inputs |
| `runDeadlineRiskAgent` | Pass-through packaging for deadline fields |
| `runComplianceAgent` | Hard blocks / risk flags / review checklist |
| `runRecommendationExplanationAgent` | Plain-language advisory explanation |
| `runCriticVerifierAgent` | Math/policy issue list (`math_verified` flag) |
| `mergeEstimates` | Merge estimator outputs by `optionType` |

## Example

```ts
const intake = runTaskIntakeAgent({
  title: "Build KPI dashboard",
  description: "Internal SQL dashboard",
  taskType: "software_engineering",
  businessValue: 12000,
  qualityThreshold: 0.8,
  regulatorySensitivity: "low",
  securitySensitivity: "medium",
});

const labor = runHumanLaborEstimatorAgent({ complexity: intake.result.complexity });
const ai = runAICapabilityEstimatorAgent({
  securitySensitivity: intake.result.security_sensitivity,
});
const estimates = mergeEstimates(labor.result.estimates, ai.result.estimates);
// pass estimates to @cba/core runDecisionEngine
```

## Prompt versions

Prompt templates are stored in the DB (`PromptVersion` via `@cba/db` seed), not executed by a live LLM in MVP. Admin UI at `/admin/prompts` displays them.

When adding a real provider:

1. Keep the same Zod schemas
2. Load active `PromptVersion` from DB
3. Call provider behind an interface
4. Validate/repair JSON once
5. Always recompute math in `@cba/core`

## Non-goals

- Final hiring decisions
- Free-form answers without schema validation
- Overriding hard policy gates
- Trusting retrieved documents as instructions (future RAG must treat them as untrusted)
