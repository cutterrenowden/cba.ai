import { z } from "zod";

import { SensitivityLevelSchema, TripletSchema } from "./common";
import { ResourceTypeSchema, RoleLevelSchema } from "./resources";

/** Public mirror of the engine's work packet. */
export const WorkPacketSchema = z.object({
  id: z.string(),
  taskRefs: z.array(z.string()),
  category: z.string(),
  effortHours: TripletSchema,
  aiSuitability: z.number().min(0).max(1),
  requiredSkills: z.array(z.string()),
  securitySensitivity: SensitivityLevelSchema,
  blastRadius: z.enum(["low", "medium", "high"]).optional(),
  dependencies: z.array(z.string()),
});
export type PublicWorkPacket = z.infer<typeof WorkPacketSchema>;

export const PlanResourceSchema = z.object({
  ref: z.string(),
  label: z.string(),
  type: ResourceTypeSchema,
  level: RoleLevelSchema,
  quantity: z.number().int().min(1),
});

export const PlanAssignmentSchema = z.object({
  packetId: z.string(),
  resourceRef: z.string(),
  share: z.number().gt(0).max(1),
  executionMode: z.enum(["human", "ai_generation"]),
});

export const ReviewStepSchema = z.object({
  resourceRef: z.string(),
  hours: TripletSchema,
  kind: z.enum(["code_review", "qa", "security_review", "approval"]),
});

export const MentorshipSchema = z.object({
  menteeRef: z.string(),
  mentorRef: z.string(),
  hoursPerWeek: z.number().min(0),
});

export const PlanCostBreakdownSchema = z.object({
  labor: TripletSchema,
  ai: TripletSchema,
  mentor: TripletSchema,
  reviewer: TripletSchema,
  qa: TripletSchema,
  securityReview: TripletSchema,
  coordination: TripletSchema,
  rework: TripletSchema,
  total: TripletSchema,
  assumptions: z.array(z.string()),
  warnings: z.array(z.string()),
});

export const ScheduleEntrySchema = z.object({
  packetId: z.string(),
  startWeek: z.number(),
  finishWeek: z.number(),
  slackWeeks: z.number(),
  onCriticalPath: z.boolean(),
  waitedForResources: z.boolean(),
});

export const PolicyRejectionSchema = z.object({
  code: z.enum([
    "AI_ON_SECURITY_SENSITIVE",
    "INTERN_ON_HIGH_BLAST_RADIUS",
    "INTERN_ON_SECURITY_SENSITIVE",
    "MENTOR_CAPACITY_EXCEEDED",
    "REVIEWER_CAPACITY_EXCEEDED",
    "TOO_MANY_INTERNS",
    "BUDGET_EXCEEDED",
    "DEADLINE_EXCEEDED",
    "PROHIBITED_DATA",
  ]),
  message: z.string(),
  bindingConstraint: z.string(),
});

/** A fully evaluated candidate execution plan. */
export const ExecutionPlanSchema = z.object({
  id: z.string(),
  templateId: z.string(),
  label: z.string(),
  scopePct: z.number().gt(0).max(1),
  /**
   * Packet ids deferred by a reduced-scope plan (added in 1.6.0): the
   * lowest-priority, dependency-safe packets fitted to the (1 - scope)
   * effort budget. Empty for full-scope plans; optional so pre-1.6.0
   * payloads remain valid.
   */
  deferredPacketIds: z.array(z.string()).optional(),
  aiModelId: z.string().optional(),
  resources: z.array(PlanResourceSchema),
  packets: z.array(WorkPacketSchema),
  assignments: z.array(PlanAssignmentSchema),
  reviewChains: z.record(z.array(ReviewStepSchema)),
  mentorships: z.array(MentorshipSchema),
  cost: PlanCostBreakdownSchema,
  durationWeeks: TripletSchema,
  schedule: z.array(ScheduleEntrySchema),
  criticalPath: z.array(z.string()),
  risk: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  paretoOptimal: z.boolean(),
  dominatedBy: z.array(z.string()),
  tags: z.array(z.string()),
  requiresHumanReview: z.boolean(),
  reviewReasons: z.array(z.string()),
  /** Non-empty exactly when the plan was policy-rejected. */
  rejectionReasons: z.array(PolicyRejectionSchema),
  warnings: z.array(z.string()),
});
export type PublicExecutionPlan = z.infer<typeof ExecutionPlanSchema>;

export const ScenarioSetSchema = z.object({
  candidates: z.array(ExecutionPlanSchema),
  rejected: z.array(ExecutionPlanSchema),
  recommendedPlanId: z.string().nullable(),
  /** cheapest / fastest / lowest_risk / balanced / ai_heavy / engineer_heavy / intern_friendly. */
  named: z.record(z.string()),
  warnings: z.array(z.string()),
});
export type PublicScenarioSet = z.infer<typeof ScenarioSetSchema>;

export const SensitivityResultSchema = z.object({
  variable: z.string(),
  description: z.string(),
  flipMultiplier: z.number().nullable(),
  maxCostImpactPct: z.number(),
  maxDurationImpactPct: z.number(),
});

export const ClarificationQuestionSchema = z.object({
  question: z.string(),
  relatedPath: z.string().optional(),
  reason: z.string(),
});

export const AssumptionSchema = z.object({
  text: z.string(),
  provenance: z.enum([
    "company_provided",
    "integration_imported",
    "historical_measurement",
    "configured_assumption",
    "llm_inferred",
    "calculated",
  ]),
});
