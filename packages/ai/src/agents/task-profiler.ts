import { SensitivityLevelSchema, type WorkItemInput } from "@cba/contracts";
import { z } from "zod";

import type { LlmClient } from "../llm/client";
import { AgentOutputMetaSchema } from "../schemas";
import { buildTaskProfilePrompt, PLANNING_SYSTEM_PROMPT, PROMPT_VERSION } from "../prompts/planning";
import { inputHash } from "./shared";

const TaskProfileLlmResponseSchema = z.object({
  category: z.string(),
  requiredSkills: z.array(z.string()).default([]),
  /** How much of the work an AI agent could do with human review, 0-1. */
  aiSuitability: z.number().min(0).max(1),
  aiSuitabilityRationale: z.string(),
  /**
   * How much human review the finished work needs relative to its size,
   * 0-1. Defaults to 1/3, which the engine maps to its historical 10%
   * review-effort fraction, so an LLM that omits the field changes nothing.
   */
  reviewIntensity: z.number().min(0).max(1).default(1 / 3),
  complexity: z.number().min(0).max(1),
  ambiguity: z.number().min(0).max(1),
  securitySensitivityGuess: SensitivityLevelSchema,
  /** Verbatim quotes from the item that support the assessment. */
  evidence: z.array(z.string()).default([]),
  /**
   * Facts the profiler needed but the item does not state. The prompt asks
   * for at most 3 material gaps; tolerant truncation (not .max()) enforces
   * the cap so an over-eager model never burns the repair retry — question
   * volume is a product constraint, not a validity failure.
   */
  missingInformation: z
    .array(z.string())
    .default([])
    .transform((gaps) => gaps.slice(0, 3)),
  /**
   * Identifiers/titles of other work this item appears to depend on, quoted
   * from the text. Hints for humans only - they never mutate the DAG.
   */
  dependencyHints: z.array(z.string()).default([]),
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
    reviewIntensity: z.number().min(0).max(1),
    complexity: z.number().min(0).max(1),
    ambiguity: z.number().min(0).max(1),
    /** Max of the declared sensitivity and the LLM's guess (conservative). */
    securitySensitivity: SensitivityLevelSchema,
    evidence: z.array(z.string()),
    missingInformation: z.array(z.string()),
    dependencyHints: z.array(z.string()),
    /**
     * Where this profile came from. Always "llm_inferred" for this agent;
     * the deterministic fallback path labels its profiles "default" and
     * user-supplied fields are "declared".
     */
    provenance: z.literal("llm_inferred"),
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

  // Dependency hints that name keys already declared on the item are noise;
  // only genuinely new hints are surfaced (and only as human-facing text).
  const knownDependencies = new Set(item.dependencies.map((d) => d.toLowerCase()));
  const newDependencyHints = parsed.dependencyHints.filter(
    (hint) => !knownDependencies.has(hint.toLowerCase()),
  );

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
      reviewIntensity: parsed.reviewIntensity,
      complexity: parsed.complexity,
      ambiguity: parsed.ambiguity,
      securitySensitivity,
      evidence: parsed.evidence,
      missingInformation: parsed.missingInformation,
      dependencyHints: newDependencyHints,
      provenance: "llm_inferred",
    },
  });
}
