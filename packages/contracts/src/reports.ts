import { z } from "zod";

// ---------------------------------------------------------------------------
// Report export endpoints (added in 1.2.0)
//   POST /api/v1/analyses/:id/export — export a decision-support report
//   GET  /api/v1/reports             — previously exported reports
//
// Export is gated by the human-review requirement: recommendations flagged
// requiresHumanReview must be approved or overridden first, otherwise the
// endpoint returns CONFLICT (409) with details.reason "review_required".
// ---------------------------------------------------------------------------

export const ReportFormatSchema = z.enum(["markdown", "json"]);
export type ReportFormat = z.infer<typeof ReportFormatSchema>;

/** POST /api/v1/analyses/:id/export request body. */
export const ExportReportRequestSchema = z.object({
  format: ReportFormatSchema.default("markdown"),
});
export type ExportReportRequest = z.infer<typeof ExportReportRequestSchema>;

export const ReportExportResponseSchema = z.object({
  id: z.string(),
  /** Planning analysis the report belongs to (null for legacy task runs). */
  analysisId: z.string().nullable(),
  recommendationId: z.string(),
  format: ReportFormatSchema,
  /** Full report body (markdown text or pretty-printed JSON). */
  content: z.string(),
  createdAt: z.string(),
  /**
   * Human-readable export metadata (added in 1.4.0): the source analysis
   * goal, the recommended option identifier at export time, and who
   * exported (resolved from the audit trail). All optional so pre-1.4.0
   * payloads remain valid; null when not resolvable.
   */
  goal: z.string().nullable().optional(),
  recommendedOption: z.string().nullable().optional(),
  exportedBy: z
    .object({ name: z.string(), email: z.string() })
    .nullable()
    .optional(),
});
export type ReportExportResponse = z.infer<typeof ReportExportResponseSchema>;

/** GET /api/v1/reports — newest first. */
export const ReportsResponseSchema = z.object({
  reports: z.array(ReportExportResponseSchema),
});
export type ReportsResponse = z.infer<typeof ReportsResponseSchema>;
