import { z } from "zod";

import { RecomputeOverridesSchema } from "./common";

// ---------------------------------------------------------------------------
// Review endpoints (added in 1.2.0)
//   GET  /api/v1/reviews                — pending review queue
//   POST /api/v1/analyses/:id/review    — submit a review decision
// ---------------------------------------------------------------------------

export const ReviewDecisionTypeSchema = z.enum([
  "approve",
  "reject",
  "override",
  "request_info",
]);
export type ReviewDecisionType = z.infer<typeof ReviewDecisionTypeSchema>;

export const ReviewStatusSchema = z.enum([
  "not_required",
  "pending",
  "approved",
  "rejected",
  "overridden",
  "info_requested",
]);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

/**
 * POST /api/v1/analyses/:id/review — record a human review decision on the
 * analysis's recommendation. A machine-readable reasonCode and a free-text
 * reason are both mandatory (audit requirement). `selectedOption` is required
 * for override decisions.
 */
export const SubmitReviewRequestSchema = z
  .object({
    decision: ReviewDecisionTypeSchema,
    /** Machine-readable category, e.g. "capacity_confirmed", "costs_outdated". */
    reasonCode: z.string().trim().min(1).max(100),
    /** Free-text explanation recorded in the immutable review log. */
    reason: z.string().trim().min(1).max(5000),
    /** Plan/template id to adopt instead; required when decision=override. */
    selectedOption: z.string().min(1).optional(),
    /** Assumption changes noted by the reviewer (metadata for the audit log). */
    changedAssumptions: z.record(z.unknown()).optional(),
  })
  .refine((r) => r.decision !== "override" || r.selectedOption !== undefined, {
    message: "selectedOption is required when decision is override",
    path: ["selectedOption"],
  });
export type SubmitReviewRequest = z.infer<typeof SubmitReviewRequestSchema>;

export const ReviewDecisionResponseSchema = z.object({
  decisionId: z.string(),
  /** Planning analysis the decision applies to (null for legacy task runs). */
  analysisId: z.string().nullable(),
  recommendationId: z.string(),
  decision: ReviewDecisionTypeSchema,
  /** Recommendation review status after this decision. */
  reviewStatus: ReviewStatusSchema,
  reasonCode: z.string(),
  createdAt: z.string(),
});
export type ReviewDecisionResponse = z.infer<typeof ReviewDecisionResponseSchema>;

/**
 * A recorded review decision with its human attribution (added in 1.4.0).
 * Surfaced as `latestReviewDecision` on AnalysisResponse so decision pages
 * can state who decided, when, and why.
 */
export const ReviewDecisionSummarySchema = z.object({
  decisionId: z.string(),
  decision: ReviewDecisionTypeSchema,
  reasonCode: z.string(),
  /** Free-text rationale recorded with the decision. */
  reason: z.string(),
  /** Plan/template adopted instead; present for override decisions. */
  selectedOption: z.string().nullable(),
  decidedByName: z.string(),
  decidedByEmail: z.string(),
  decidedAt: z.string(),
});
export type ReviewDecisionSummary = z.infer<typeof ReviewDecisionSummarySchema>;

/** One entry in the review queue. */
export const PendingReviewSchema = z.object({
  /** Planning analysis id (null for legacy task-intake runs). */
  analysisId: z.string().nullable(),
  recommendationId: z.string(),
  goal: z.string().nullable(),
  requiresHumanReview: z.boolean(),
  reviewStatus: ReviewStatusSchema,
  confidence: z.number().min(0).max(1).nullable(),
  recommendedOption: z.string().nullable(),
  createdAt: z.string(),
  /**
   * Version lineage (added in 1.4.0): non-null when the underlying analysis
   * is a recompute, so two versions of the same goal are distinguishable in
   * the queue. Optional for pre-1.4.0 payload compatibility.
   */
  parentAnalysisId: z.string().nullable().optional(),
  overrides: RecomputeOverridesSchema.nullable().optional(),
  /**
   * Evidence standing for the queue row (added in 1.8.0) — the honest
   * replacement for surfacing the uncalibrated confidence decimal to
   * reviewers. Null for legacy task-intake rows without a stored analysis.
   */
  evidenceStanding: z.enum(["grounded", "provisional"]).nullable().optional(),
  /** Top confirm-before-approval actions for provisional rows (max 3). */
  confirmBeforeApproval: z.array(z.string()).max(3).optional(),
});
export type PendingReview = z.infer<typeof PendingReviewSchema>;

/** GET /api/v1/reviews — recommendations awaiting human review. */
export const ReviewsResponseSchema = z.object({
  reviews: z.array(PendingReviewSchema),
});
export type ReviewsResponse = z.infer<typeof ReviewsResponseSchema>;
