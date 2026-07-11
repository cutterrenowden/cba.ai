import { z } from "zod";

import { TripletSchema } from "./common.js";

export const ResourceTypeSchema = z.enum([
  "engineer",
  "intern",
  "contractor",
  "domain_specialist",
  "qa_engineer",
  "security_reviewer",
  "mentor",
  "reviewer",
  "ai_agent",
]);
export type ResourceType = z.infer<typeof ResourceTypeSchema>;

/** "na" applies where a level is meaningless (ai_agent, some contractors). */
export const RoleLevelSchema = z.enum(["junior", "mid", "senior", "staff", "na"]);
export type RoleLevel = z.infer<typeof RoleLevelSchema>;

export const AiModelAssignmentSchema = z.object({
  /** Pricing-table model id, e.g. "anthropic/claude-sonnet-5". */
  id: z.string(),
  capabilityTags: z.array(z.string()).default([]),
  /** 0-1 reliability rating; drives retry factors in AI cost math. */
  reliability: z.number().min(0).max(1).default(0.9),
});
export type AiModelAssignment = z.infer<typeof AiModelAssignmentSchema>;

/**
 * Role-level aggregate describing available capacity. Deliberately has no
 * person-name field: the schema cannot express a named-person ranking, and
 * recommendations are counts/ranges by role level only. Final personnel
 * decisions remain human-controlled.
 */
export const ResourceProfileSchema = z.object({
  id: z.string().optional(),
  /** Display label, e.g. "Senior backend engineers". Never a person name. */
  label: z.string(),
  type: ResourceTypeSchema,
  level: RoleLevelSchema,
  headcount: z.number().int().min(0),
  /** Fraction of a base week each head is available for any work (0-1). */
  availabilityPct: z.number().min(0).max(1),
  /** Fraction already committed to other work (0-1). */
  allocationPct: z.number().min(0).max(1),
  /** Max work packets one head works in parallel. */
  maxConcurrency: z.number().int().min(1).default(2),
  /** Loaded hourly cost in USD. Omitted for ai_agent (priced per token). */
  hourlyCostUsd: TripletSchema.optional(),
  skills: z.array(z.string()).default([]),
  /** Only meaningful when this profile can mentor (mentor/senior/staff). */
  mentorHoursPerWeek: z.number().min(0).optional(),
  /** Only meaningful when this profile can review. */
  reviewHoursPerWeek: z.number().min(0).optional(),
  /** Only for type "ai_agent". */
  aiModel: AiModelAssignmentSchema.optional(),
});
export type ResourceProfile = z.infer<typeof ResourceProfileSchema>;
