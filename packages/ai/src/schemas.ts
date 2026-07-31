import { z } from "zod";

/**
 * Envelope every agent result shares: provenance metadata that lets the
 * deterministic layer treat LLM output as an auditable proposal, never as
 * a source of final numbers.
 */
export const AgentOutputMetaSchema = z.object({
  agent_name: z.string(),
  prompt_version: z.string(),
  input_hash: z.string(),
  assumptions: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  warnings: z.array(z.string()),
  requires_human_review: z.boolean(),
});

export type AgentOutputMeta = z.infer<typeof AgentOutputMetaSchema>;
