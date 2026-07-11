import { z } from "zod";

import { AgentOutputMetaSchema } from "../schemas.js";

/**
 * Facts-vs-inference envelope for LLM agent outputs.
 *
 * - facts: values extracted verbatim from the input, each with evidence
 *   quoting the source span. Still proposals (provenance llm_inferred until
 *   confirmed), but traceable.
 * - inferences: values the model proposed without direct textual support,
 *   each with its own confidence. Always enter the deterministic engine as
 *   discounted, overridable assumptions.
 */
export const ExtractedFactSchema = z.object({
  path: z.string(),
  value: z.unknown(),
  /** Verbatim source quotes supporting this value. */
  evidence: z.array(z.string()).min(1),
});
export type ExtractedFact = z.infer<typeof ExtractedFactSchema>;

export const InferenceSchema = z.object({
  path: z.string(),
  value: z.unknown(),
  rationale: z.string(),
  confidence: z.number().min(0).max(1),
});
export type Inference = z.infer<typeof InferenceSchema>;

export function structuredAgentOutputSchema<R extends z.ZodTypeAny>(result: R) {
  return z.object({
    meta: AgentOutputMetaSchema,
    facts: z.array(ExtractedFactSchema).default([]),
    inferences: z.array(InferenceSchema).default([]),
    result,
  });
}
