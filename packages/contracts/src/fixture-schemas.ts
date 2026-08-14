import { z } from "zod";

import { ProviderUsageExportFixtureSchema } from "./ai-usage-actuals";
import {
  AnalysisConstraintsSchema,
  AnalysisResponseSchema,
  CapacityReportResponseSchema,
  PricingModelsResponseSchema,
  UsageSummaryResponseSchema,
} from "./api";
import { ChangePasswordResponseSchema } from "./auth";
import { CompanyContextSchema, ContextImportSchema, WorkItemInputSchema } from "./context";
import { apiResponseSchema, ApiErrorResponseSchema } from "./errors";
import {
  IntegrationsResponseSchema,
  JiraConnectRequestSchema,
  SyncRunResponseSchema,
  WorkItemsResponseSchema,
} from "./integrations";
import { ExecutionPlanSchema, ScenarioSetSchema } from "./plan";
import { ReportExportResponseSchema, ReportsResponseSchema } from "./reports";
import { ReviewDecisionResponseSchema, ReviewsResponseSchema } from "./reviews";

const PlanFixtureSchema = z.object({
  schemaVersion: z.string(),
  plan: ExecutionPlanSchema,
});

/**
 * The seeded demo backlog (added in 1.3.0): sized so the capacity board's
 * absorption ceiling reads reviewer-bound and the AI-heavy scenario's cost
 * advantage buys no schedule - the reviewer-bound story, computed live.
 * Shared by the dashboard's "Load demo project" and the local seed.
 */
const DemoBacklogFixtureSchema = z.object({
  schemaVersion: z.string(),
  data: z.object({
    goal: z.string(),
    constraints: AnalysisConstraintsSchema,
    items: z.array(WorkItemInputSchema.extend({ externalKey: z.string() })),
  }),
});

export const CAPACITY_FIXTURE_SCHEMA = apiResponseSchema(CapacityReportResponseSchema);

/**
 * Every fixture in fixtures/ must appear here and parse against its schema
 * (enforced by contracts.test.ts). Adding a fixture without registering it
 * fails CI.
 */
export const FIXTURE_SCHEMAS: Record<string, z.ZodTypeAny> = {
  // Error envelopes
  "error-validation": ApiErrorResponseSchema,
  "error-authentication": ApiErrorResponseSchema,
  "error-rate-limit": ApiErrorResponseSchema,
  "error-timeout": ApiErrorResponseSchema,
  "error-usage-limit-exceeded": ApiErrorResponseSchema,
  "error-integration-not-connected": ApiErrorResponseSchema,
  "error-integration-auth-failed": ApiErrorResponseSchema,
  "llm-unavailable": ApiErrorResponseSchema,

  // Context
  "context-import-template": ContextImportSchema,
  "demo-backlog": DemoBacklogFixtureSchema,
  // YC demo fixtures (Meridian Web Co.): same shapes as the templates above.
  "meridian-context": ContextImportSchema,
  "meridian-backlog": DemoBacklogFixtureSchema,
  // Deadline-bound companion demo (audit BL-37, added in 1.4.0): the same
  // portal program sliced into 24 sprint-sized tickets under a 16-week
  // deadline, so the constraint bites — agent-heavy plans stretch past the
  // deadline on the 3.2 review-h/wk rotation (full-scope AI-heavy is
  // rejected) while engineer-led and hybrid mixes fit, with expected
  // durations differing by >25% across mixes. Demo CONTENT only: the
  // engine computes everything live from these items.
  "demo-deadline-backlog": DemoBacklogFixtureSchema,
  "context-complete": CompanyContextSchema,
  "context-missing-fields": CompanyContextSchema,
  "context-contradictory": CompanyContextSchema,

  // Analyses (engine-generated, wrapped in the response envelope)
  "analysis-success": apiResponseSchema(AnalysisResponseSchema),
  "analysis-no-viable-plan": apiResponseSchema(AnalysisResponseSchema),
  "analysis-missing-information": apiResponseSchema(AnalysisResponseSchema),
  "analysis-low-confidence": apiResponseSchema(AnalysisResponseSchema),
  "analysis-conflicting-information": apiResponseSchema(AnalysisResponseSchema),
  "analysis-high-risk-approval-required": apiResponseSchema(AnalysisResponseSchema),
  "analysis-approved": apiResponseSchema(AnalysisResponseSchema),
  "analysis-rejected": apiResponseSchema(AnalysisResponseSchema),
  "pricing-unavailable": apiResponseSchema(AnalysisResponseSchema),

  // Scenario sets and named plans (engine-generated)
  "scenarios-multiple-staffing": apiResponseSchema(ScenarioSetSchema),
  "scenario-cheapest": PlanFixtureSchema,
  "scenario-fastest": PlanFixtureSchema,
  "scenario-lowest-risk": PlanFixtureSchema,
  "scenario-balanced-recommendation": PlanFixtureSchema,
  "scenario-ai-heavy": PlanFixtureSchema,
  "scenario-engineer-heavy": PlanFixtureSchema,
  "scenario-intern-friendly": PlanFixtureSchema,
  "scenario-insufficient-mentor-capacity": PlanFixtureSchema,
  "scenario-insufficient-reviewer-capacity": PlanFixtureSchema,
  "scenario-too-many-interns": PlanFixtureSchema,

  // Envelope-wrapped endpoint payloads
  "usage-summary": apiResponseSchema(UsageSummaryResponseSchema),
  "pricing-models": apiResponseSchema(PricingModelsResponseSchema),

  // Integrations (Phase 2: Jira)
  "jira-connect-request": JiraConnectRequestSchema,
  "integrations-status": apiResponseSchema(IntegrationsResponseSchema),
  "sync-run-summary": apiResponseSchema(SyncRunResponseSchema),
  "work-items-imported": apiResponseSchema(WorkItemsResponseSchema),

  // Reviews, reports, account (added in 1.2.0)
  "reviews-pending": apiResponseSchema(ReviewsResponseSchema),
  "review-decision-approved": apiResponseSchema(ReviewDecisionResponseSchema),
  "report-export-markdown": apiResponseSchema(ReportExportResponseSchema),
  "reports-list": apiResponseSchema(ReportsResponseSchema),
  "error-review-required": ApiErrorResponseSchema,
  "password-changed": apiResponseSchema(ChangePasswordResponseSchema),

  // Capacity (Phase 3)
  "capacity-report": CAPACITY_FIXTURE_SCHEMA,

  // AI-usage actuals (pass 3): SYNTHETIC provider usage-export fixtures for
  // parseProviderUsageExport. No live provider ingestion exists — real
  // export ingestion is future work gated on the trust workstream.
  "provider-usage-export-anthropic": ProviderUsageExportFixtureSchema,
  "provider-usage-export-anthropic-partial": ProviderUsageExportFixtureSchema,
};
