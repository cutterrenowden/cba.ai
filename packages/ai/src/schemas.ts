import { OptionEstimateInputSchema, OptionTypeSchema } from "@cba/core";
import { z } from "zod";

export const AgentOutputMetaSchema = z.object({
  agent_name: z.string(),
  prompt_version: z.string(),
  input_hash: z.string(),
  assumptions: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  warnings: z.array(z.string()),
  requires_human_review: z.boolean(),
});

export const TaskProfileSchema = z.object({
  task_type: z.string(),
  complexity: z.number().min(0).max(1),
  ambiguity: z.number().min(0).max(1),
  required_skills: z.array(z.string()),
  business_value_usd: z.number().nullable(),
  quality_threshold: z.number().min(0).max(1),
  security_sensitivity: z.enum(["none", "low", "medium", "high"]),
  regulatory_sensitivity: z.enum(["none", "low", "medium", "high"]),
  prohibited_data_detected: z.boolean(),
  requires_human_review: z.boolean(),
});

export const TaskIntakeResultSchema = AgentOutputMetaSchema.extend({
  result: TaskProfileSchema,
});

export const DecompositionResultSchema = AgentOutputMetaSchema.extend({
  result: z.object({
    subtasks: z.array(
      z.object({
        title: z.string(),
        description: z.string(),
        estimated_hours: z.number().nonnegative(),
      }),
    ),
  }),
});

export const EstimatorResultSchema = AgentOutputMetaSchema.extend({
  result: z.object({
    estimates: z.array(OptionEstimateInputSchema),
  }),
});

export const ComplianceResultSchema = AgentOutputMetaSchema.extend({
  result: z.object({
    risk_flags: z.array(z.string()),
    hard_blocks: z.array(z.string()),
    review_checklist: z.array(z.string()),
  }),
});

export const ExplanationResultSchema = AgentOutputMetaSchema.extend({
  result: z.object({
    explanation: z.string(),
    recommended_option: OptionTypeSchema.nullable(),
  }),
});

export const CriticResultSchema = AgentOutputMetaSchema.extend({
  result: z.object({
    math_verified: z.boolean(),
    issues: z.array(z.string()),
    approved: z.boolean(),
  }),
});
