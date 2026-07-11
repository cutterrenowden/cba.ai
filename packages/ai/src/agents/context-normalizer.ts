import { z } from "zod";

import type { LlmClient } from "../llm/client.js";
import { ExtractedFactSchema, InferenceSchema } from "../llm/structured.js";
import { AgentOutputMetaSchema } from "../schemas.js";
import { buildContextPrompt, PLANNING_SYSTEM_PROMPT, PROMPT_VERSION } from "../prompts/planning.js";
import { inputHash } from "./shared.js";

/**
 * Paths the context normalizer may propose values for. Proposals outside
 * this list are dropped deterministically: LLM-inferred values fill gaps
 * only and never overwrite company-provided facts (enforced by the service
 * layer, which applies proposals only to missing paths).
 */
export const PROPOSABLE_PATHS = [
  "org.goals",
  "org.priorities",
  "org.riskTolerance",
  "org.techStack",
  "org.deadlines",
  "team.mentorCapacity",
  "team.reviewCapacity",
  "history.velocityPerWeek",
] as const;

const ContextLlmResponseSchema = z.object({
  facts: z.array(ExtractedFactSchema).default([]),
  inferences: z.array(InferenceSchema).default([]),
  clarifications: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1),
});

export const ContextNormalizationSchema = z.object({
  meta: AgentOutputMetaSchema,
  facts: z.array(ExtractedFactSchema),
  inferences: z.array(InferenceSchema),
  result: z.object({
    clarifications: z.array(z.string()),
    droppedProposals: z.array(z.string()),
  }),
});
export type ContextNormalization = z.infer<typeof ContextNormalizationSchema>;

export async function runContextNormalizer(
  client: LlmClient,
  rawNotes: string,
): Promise<ContextNormalization> {
  const { parsed } = await client.complete({
    system: PLANNING_SYSTEM_PROMPT,
    user: buildContextPrompt(rawNotes),
    schema: ContextLlmResponseSchema,
  });

  const allowed = new Set<string>(PROPOSABLE_PATHS);
  const facts = parsed.facts.filter((f) => allowed.has(f.path));
  const inferences = parsed.inferences.filter((i) => allowed.has(i.path));
  const droppedProposals = [
    ...parsed.facts.filter((f) => !allowed.has(f.path)).map((f) => f.path),
    ...parsed.inferences.filter((i) => !allowed.has(i.path)).map((i) => i.path),
  ];

  return ContextNormalizationSchema.parse({
    meta: {
      agent_name: "ContextNormalizerAgent",
      prompt_version: PROMPT_VERSION,
      input_hash: inputHash(rawNotes),
      assumptions: [],
      confidence: parsed.confidence,
      warnings: droppedProposals.length > 0
        ? [`Dropped proposals for unsupported paths: ${droppedProposals.join(", ")}`]
        : [],
      requires_human_review: false,
    },
    facts,
    inferences,
    result: { clarifications: parsed.clarifications, droppedProposals },
  });
}
