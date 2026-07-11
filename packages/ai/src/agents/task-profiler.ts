import { SensitivityLevelSchema, type WorkItemInput } from "@cba/contracts";
import { z } from "zod";

import type { LlmClient } from "../llm/client.js";
import { AgentOutputMetaSchema } from "../schemas.js";
import { buildTaskProfilePrompt, PLANNING_SYSTEM_PROMPT, PROMPT_VERSION } from "../prompts/planning.js";
import { inputHash } from "./shared.js";

const TaskProfileLlmResponseSchema = z.object({
  category: z.string(),
  requiredSkills: z.array(z.string()).default([]),
  /** How much of the work an AI agent could do with human review, 0-1. */
  aiSuitability: z.number().min(0).max(1),
  aiSuitabilityRationale: z.string(),
  complexity: z.number().min(0).max(1),
  ambiguity: z.number().min(0).max(1),
  securitySensitivityGuess: SensitivityLevelSchema,
  confidence: z.number().min(0).max(1),
});

export const WorkItemProfileSchema = z.object({
  meta: AgentOutputMetaSchema,
  result: z.object({
    externalKey: z.string(),
    category: z.string(),
    requiredSkills: z.array(z.string()),
    aiSuitability: z.number().min(0).max(1),
    aiSuitabilityRationale: z.string(),
    complexity: z.number().min(0).max(1),
    ambiguity: z.number().min(0).max(1),
    /** Max of the declared sensitivity and the LLM's guess (conservative). */
    securitySensitivity: SensitivityLevelSchema,
  }),
});
export type WorkItemProfile = z.infer<typeof WorkItemProfileSchema>;

const SENSITIVITY_ORDER = ["none", "low", "medium", "high"] as const;

export async function runTaskProfiler(
  client: LlmClient,
  item: WorkItemInput & { externalKey: string },
): Promise<WorkItemProfile> {
  const { parsed } = await client.complete({
    system: PLANNING_SYSTEM_PROMPT,
    user: buildTaskProfilePrompt({
      title: item.title,
      description: item.description,
      acceptanceCriteria: item.acceptanceCriteria,
      labels: item.labels,
    }),
    schema: TaskProfileLlmResponseSchema,
  });

  // Deterministic conservatism: declared sensitivity can only be raised by
  // the LLM guess, never lowered.
  const declared = SENSITIVITY_ORDER.indexOf(item.securitySensitivity);
  const guessed = SENSITIVITY_ORDER.indexOf(parsed.securitySensitivityGuess);
  const securitySensitivity = SENSITIVITY_ORDER[Math.max(declared, guessed)];

  return WorkItemProfileSchema.parse({
    meta: {
      agent_name: "TaskProfilerAgent",
      prompt_version: PROMPT_VERSION,
      input_hash: inputHash(item),
      assumptions: [parsed.aiSuitabilityRationale],
      confidence: parsed.confidence,
      warnings:
        guessed > declared
          ? [
              `Security sensitivity raised from declared "${item.securitySensitivity}" to "${securitySensitivity}" based on task content.`,
            ]
          : [],
      requires_human_review: false,
    },
    result: {
      externalKey: item.externalKey,
      category: parsed.category,
      requiredSkills: parsed.requiredSkills,
      aiSuitability: parsed.aiSuitability,
      aiSuitabilityRationale: parsed.aiSuitabilityRationale,
      complexity: parsed.complexity,
      ambiguity: parsed.ambiguity,
      securitySensitivity,
    },
  });
}
