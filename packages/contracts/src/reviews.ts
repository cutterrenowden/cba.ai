import { z } from "zod";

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
});
export type PendingReview = z.infer<typeof PendingReviewSchema>;

/** GET /api/v1/reviews — recommendations awaiting human review. */
export const ReviewsResponseSchema = z.object({
  reviews: z.array(PendingReviewSchema),
});
export type ReviewsResponse = z.infer<typeof ReviewsResponseSchema>;
