/**
 * Registry of docs-maintenance agents.
 *
 * Adding a new managed doc = adding one entry here plus a prompt file in
 * `src/prompts/`. The orchestrator reads this registry, decides which agents
 * are due (via each doc's `last_updated` frontmatter), and runs one Cursor SDK
 * agent per entry. Agents may only touch files matching `ownedPaths`; the
 * runner reverts anything else.
 */

export type UpdateFrequency = "daily" | "weekly" | "monthly";

export interface AgentDefinition {
  /** Unique id, also written to each managed doc's `owner_agent` frontmatter. */
  id: string;
  /** One-line purpose, shown in run summaries. */
  description: string;
  /**
   * Glob allowlist (relative to repo root) of files this agent may edit.
   * Enforced after each run via git diff, not just via the prompt.
   */
  ownedPaths: string[];
  /** Prompt file relative to `src/prompts/`, appended to `shared.md`. */
  promptFile: string;
  /** Authoritative sources the agent should consult. Empty = no external source. */
  sources: string[];
  /** How often the doc should be refreshed when the orchestrator runs. */
  frequency: UpdateFrequency;
  /** Cursor model id used for this agent's runs. */
  model: string;
  /**
   * Optional deterministic data provider (see data-providers.ts). Its output
   * is fetched by the runner and appended to the prompt as authoritative data.
   */
  dataProvider?: string;
}

export const registry: AgentDefinition[] = [
  {
    id: "model-pricing",
    description: "LLM per-token pricing for major providers",
    ownedPaths: ["docs/model-pricing.md"],
    promptFile: "model-pricing.md",
    sources: [
      "https://openai.com/api/pricing/",
      "https://www.anthropic.com/pricing",
      "https://ai.google.dev/gemini-api/docs/pricing",
      "https://mistral.ai/pricing",
      "https://openrouter.ai/models",
    ],
    frequency: "weekly",
    model: "composer-2.5",
    dataProvider: "openrouter-pricing",
  },
  {
    id: "provider-notes",
    description: "API/provider capability and integration notes",
    ownedPaths: ["docs/providers/**/*.md"],
    promptFile: "generic-doc.md",
    sources: ["https://openrouter.ai/docs"],
    frequency: "weekly",
    model: "composer-2.5",
  },
];

export function getAgent(id: string): AgentDefinition | undefined {
  return registry.find((agent) => agent.id === id);
}
