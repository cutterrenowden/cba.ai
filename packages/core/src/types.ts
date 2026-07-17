import { z } from "zod";

export const OptionTypeSchema = z.enum([
  "ai_only",
  "intern_only",
  "employee_only",
  "contractor_only",
  "hybrid_intern_ai",
  "hybrid_employee_ai",
  "hybrid_contractor_ai",
  "do_not_perform",
  "defer",
]);
export type OptionType = z.infer<typeof OptionTypeSchema>;

export const SensitivityLevelSchema = z.enum(["none", "low", "medium", "high"]);
export type SensitivityLevel = z.infer<typeof SensitivityLevelSchema>;

export const RoleSchema = z.enum([
  "manager",
  "finance_analyst",
  "reviewer",
  "admin",
]);
export type Role = z.infer<typeof RoleSchema>;

export const ReviewDecisionTypeSchema = z.enum([
  "approve",
  "reject",
  "override",
  "request_info",
]);
export type ReviewDecisionType = z.infer<typeof ReviewDecisionTypeSchema>;

export const CostComponentsSchema = z.object({
  directCost: z.number(),
  setupCost: z.number().default(0),
  trainingOrPromptingCost: z.number().default(0),
  supervisionCost: z.number().default(0),
  reviewCost: z.number().default(0),
  expectedReworkCost: z.number().default(0),
  expectedDelayCost: z.number().default(0),
  expectedRiskCost: z.number().default(0),
  maintenanceCost: z.number().default(0),
  strategicValueOffset: z.number().default(0),
  /**
   * Learning-specific portion of the offset (e.g. intern learning value).
   * Informational for the scoring `learning` dimension only; the cost sum
   * uses strategicValueOffset, which already includes this value.
   */
  learningValueOffset: z.number().default(0),
});
export type CostComponents = z.infer<typeof CostComponentsSchema>;

export const OptionEstimateInputSchema = z.object({
  optionType: OptionTypeSchema,
  expectedHours: z.number().nonnegative().optional(),
  internHours: z.number().nonnegative().optional(),
  employeeHours: z.number().nonnegative().optional(),
  contractorHours: z.number().nonnegative().optional(),
  supervisionHours: z.number().nonnegative().optional(),
  trainingHours: z.number().nonnegative().optional(),
  reviewHours: z.number().nonnegative().optional(),
  setupCost: z.number().nonnegative().optional(),
  equipmentCost: z.number().nonnegative().optional(),
  softwareCost: z.number().nonnegative().optional(),
  procurementCost: z.number().nonnegative().optional(),
  onboardingCost: z.number().nonnegative().optional(),
  recruitingCost: z.number().nonnegative().optional(),
  interviewCost: z.number().nonnegative().optional(),
  securityReviewCost: z.number().nonnegative().optional(),
  aiUsageCost: z.number().nonnegative().optional(),
  toolUsageCost: z.number().nonnegative().optional(),
  coordinationCost: z.number().nonnegative().optional(),
  integrationCost: z.number().nonnegative().optional(),
  contextSwitchingCost: z.number().nonnegative().optional(),
  opportunityCost: z.number().nonnegative().optional(),
  ipRiskCost: z.number().nonnegative().optional(),
  securityRiskCost: z.number().nonnegative().optional(),
  privacyRiskCost: z.number().nonnegative().optional(),
  maintenanceCost: z.number().nonnegative().optional(),
  productivityGain: z.number().nonnegative().optional(),
  learningValue: z.number().nonnegative().optional(),
  talentPipelineValue: z.number().nonnegative().optional(),
  domainKnowledgeOffset: z.number().nonnegative().optional(),
  flexibilityOffset: z.number().nonnegative().optional(),
  errorProbability: z.number().min(0).max(1).optional(),
  lateDetectionProbability: z.number().min(0).max(1).optional(),
  correctionCost: z.number().nonnegative().optional(),
  deadlineMissProbability: z.number().min(0).max(1).optional(),
  delayCost: z.number().nonnegative().optional(),
  expectedQuality: z.number().min(0).max(1),
  expectedTimeHours: z.number().nonnegative(),
  riskScore: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  excluded: z.boolean().optional(),
  exclusionReason: z.string().optional(),
});
export type OptionEstimateInput = z.infer<typeof OptionEstimateInputSchema>;

export const RateAssumptionsSchema = z.object({
  internHourlyWage: z.number().nonnegative(),
  payrollBurdenRate: z.number().min(0).max(1),
  supervisorHourlyCost: z.number().nonnegative(),
  employeeHourlyCost: z.number().nonnegative(),
  contractorHourlyRate: z.number().nonnegative(),
  reviewerHourlyCost: z.number().nonnegative(),
  aiBlendedUsageCost: z.number().nonnegative(),
  strategicOffsetCap: z.number().nonnegative().default(50_000),
});
export type RateAssumptions = z.infer<typeof RateAssumptionsSchema>;

export const ScoringWeightsSchema = z.object({
  cost: z.number().nonnegative().default(0.25),
  speed: z.number().nonnegative().default(0.15),
  quality: z.number().nonnegative().default(0.2),
  risk: z.number().nonnegative().default(0.2),
  strategic: z.number().nonnegative().default(0.1),
  learning: z.number().nonnegative().default(0.05),
  confidence: z.number().nonnegative().default(0.05),
});
export type ScoringWeights = z.infer<typeof ScoringWeightsSchema>;

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  cost: 0.25,
  speed: 0.15,
  quality: 0.2,
  risk: 0.2,
  strategic: 0.1,
  learning: 0.05,
  confidence: 0.05,
};

export const DEFAULT_RATE_ASSUMPTIONS: RateAssumptions = {
  internHourlyWage: 25,
  payrollBurdenRate: 0.12,
  supervisorHourlyCost: 90,
  employeeHourlyCost: 110,
  contractorHourlyRate: 125,
  reviewerHourlyCost: 90,
  aiBlendedUsageCost: 40,
  strategicOffsetCap: 50_000,
};

export interface CostResult {
  optionType: OptionType;
  components: CostComponents;
  expectedTotalCost: number;
  expectedNetValue: number;
  roi: number | null;
  breakEvenTaskValue: number;
  expectedTimeHours: number;
  expectedQuality: number;
  riskScore: number;
  confidence: number;
  warnings: string[];
  excluded: boolean;
  exclusionReason?: string;
}

export interface RankedOption extends CostResult {
  score: number;
  scoreBreakdown: Record<string, number>;
  requiresHumanReview: boolean;
  mainDrivers: string[];
}

export interface SensitivityDriver {
  assumption: string;
  base: number;
  flipThreshold: number | null;
  impactOnScore: number;
  description: string;
}

export interface DecisionContext {
  businessValue: number | null;
  qualityThreshold: number;
  regulatorySensitivity: SensitivityLevel;
  securitySensitivity: SensitivityLevel;
  jurisdictionClear: boolean;
  affectsPeopleOrStaffing: boolean;
  confidenceReviewThreshold: number;
  deadlineMissPolicyThreshold: number;
  prohibitedDataDetected: boolean;
  automatedHiringAttempt: boolean;
  rates: RateAssumptions;
  weights: ScoringWeights;
}
