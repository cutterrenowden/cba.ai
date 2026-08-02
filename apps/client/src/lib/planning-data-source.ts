/**
 * Live data seam for the `/planning/**` section: page code should depend
 * only on the `PlanningDataSource` interface (and the `dataSource` singleton
 * below), never directly on `planning-api.ts`. This kept fixture-backed mock
 * data (`fixtureDataSource`, Phase 3) and live HTTP calls (`httpDataSource`,
 * Phase 5) interchangeable without touching any page or component; the mock
 * implementation was removed in Phase 6 once `httpDataSource` was verified
 * end-to-end against a seeded Postgres database (golden path: create
 * analysis → recompute → review → export → visible in reports, for every
 * seeded role, plus RBAC-denial and cross-origin-mutation checks).
 */
import type {
  AnalysisResponse,
  CapacityReportResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
  CompanyContext,
  ContextImport,
  CreateAnalysisRequest,
  DeleteAccountRequest,
  ExportReportRequest,
  IntegrationsResponse,
  JiraConnectRequest,
  JiraSyncRequest,
  PricingModelsResponse,
  QuestionAnswer,
  RecomputeOverrides,
  ReportExportResponse,
  ReportsResponse,
  ReviewDecisionResponse,
  ReviewsResponse,
  SubmitReviewRequest,
  SyncRunResponse,
  UsageSummaryResponse,
  WorkItemsResponse,
} from "@cba/contracts";

import * as planningApi from "./planning-api";
import type { ApiResult } from "./planning-api";

/** One method per `/api/v1` endpoint used by the planning section. */
export interface PlanningDataSource {
  getAnalyses(): Promise<ApiResult<AnalysisResponse[]>>;
  createAnalysis(input: CreateAnalysisRequest): Promise<ApiResult<AnalysisResponse>>;
  getAnalysis(id: string): Promise<ApiResult<AnalysisResponse>>;
  answerQuestions(id: string, answers: QuestionAnswer[]): Promise<ApiResult<AnalysisResponse>>;
  retryAnalysis(id: string): Promise<ApiResult<AnalysisResponse>>;
  deleteAnalysis(id: string): Promise<ApiResult<planningApi.AnalysisDeletionResponse>>;
  recomputeAnalysis(id: string, overrides: RecomputeOverrides): Promise<ApiResult<AnalysisResponse>>;
  submitReview(id: string, input: SubmitReviewRequest): Promise<ApiResult<ReviewDecisionResponse>>;
  exportAnalysis(id: string, input: ExportReportRequest): Promise<ApiResult<ReportExportResponse>>;
  getContext(): Promise<ApiResult<CompanyContext>>;
  importContext(input: ContextImport): Promise<ApiResult<CompanyContext>>;
  getCapacity(options?: { reviewHoursPerWeek?: number }): Promise<ApiResult<CapacityReportResponse>>;
  getUsage(): Promise<ApiResult<UsageSummaryResponse>>;
  getPricingModels(): Promise<ApiResult<PricingModelsResponse>>;
  getIntegrations(): Promise<ApiResult<IntegrationsResponse>>;
  connectJira(input: JiraConnectRequest): Promise<ApiResult<IntegrationsResponse>>;
  disconnectJira(): Promise<ApiResult<IntegrationsResponse>>;
  deleteJiraData(): Promise<ApiResult<planningApi.JiraDataDeletionResponse>>;
  syncJira(input: JiraSyncRequest): Promise<ApiResult<SyncRunResponse>>;
  getWorkItems(): Promise<ApiResult<WorkItemsResponse>>;
  getReviews(): Promise<ApiResult<ReviewsResponse>>;
  getReports(): Promise<ApiResult<ReportsResponse>>;
  changePassword(input: ChangePasswordRequest): Promise<ApiResult<ChangePasswordResponse>>;
  deleteAccount(input: DeleteAccountRequest): Promise<ApiResult<planningApi.AccountDeletionResponse>>;
}

/** Thin adapter over `planning-api.ts`'s live HTTP client. */
export const httpDataSource: PlanningDataSource = {
  getAnalyses: () => planningApi.getAnalyses(),
  createAnalysis: (input) => planningApi.createAnalysis(input),
  getAnalysis: (id) => planningApi.getAnalysis(id),
  answerQuestions: (id, answers) => planningApi.answerQuestions(id, answers),
  retryAnalysis: (id) => planningApi.retryAnalysis(id),
  deleteAnalysis: (id) => planningApi.deleteAnalysis(id),
  recomputeAnalysis: (id, overrides) => planningApi.recomputeAnalysis(id, overrides),
  submitReview: (id, input) => planningApi.submitReview(id, input),
  exportAnalysis: (id, input) => planningApi.exportAnalysis(id, input),
  getContext: () => planningApi.getContext(),
  importContext: (input) => planningApi.importContext(input),
  getCapacity: (options) => planningApi.getCapacity(options),
  getUsage: () => planningApi.getUsage(),
  getPricingModels: () => planningApi.getPricingModels(),
  getIntegrations: () => planningApi.getIntegrations(),
  connectJira: (input) => planningApi.connectJira(input),
  disconnectJira: () => planningApi.disconnectJira(),
  deleteJiraData: () => planningApi.deleteJiraData(),
  syncJira: (input) => planningApi.syncJira(input),
  getWorkItems: () => planningApi.getWorkItems(),
  getReviews: () => planningApi.getReviews(),
  getReports: () => planningApi.getReports(),
  changePassword: (input) => planningApi.changePassword(input),
  deleteAccount: (input) => planningApi.deleteAccount(input),
};

/** Single switch point for the whole planning section. */
export const dataSource: PlanningDataSource = httpDataSource;
