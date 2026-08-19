/**
 * Typed HTTP client for the `/api/v1/**` planning backend.
 *
 * Server-only: reads `process.env.APP_URL` and the `cba_session` cookie
 * directly, so every exported function here must only ever be called from a
 * Server Component, Route Handler, or Server Action - never from the
 * browser. Each function validates its input against the matching
 * `@cba/contracts` request schema before sending anything over the network,
 * and parses the response against the matching response schema before
 * handing data back to the caller.
 *
 * IMPORTANT (mutation guard finding): `mutationGuardResponse` in
 * `apps/client/src/app/api/v1/_lib/handler.ts` only rejects a mutating
 * request when an `Origin` header IS present and mismatches the request's
 * own host - it does not require an `Origin` header at all. Omitting it
 * entirely (as this file does) is therefore the simplest way to satisfy the
 * guard from a server-to-server fetch; sending a *mismatched* Origin would
 * fail instead. Do not add an `Origin` header here.
 */
import { cookies } from "next/headers";
import { z, type ZodError } from "zod";

import {
  AnalysisResponseSchema,
  ApiErrorResponseSchema,
  apiResponseSchema,
  CapacityReportResponseSchema,
  ChangePasswordRequestSchema,
  ChangePasswordResponseSchema,
  DeleteAccountRequestSchema,
  CompanyContextSchema,
  ContextImportSchema,
  CreateAnalysisRequestSchema,
  ExportReportRequestSchema,
  IntegrationsResponseSchema,
  JiraConnectRequestSchema,
  JiraSyncRequestSchema,
  PricingModelsResponseSchema,
  RecomputeRequestSchema,
  ReportExportResponseSchema,
  ReportsResponseSchema,
  ReviewDecisionResponseSchema,
  ReviewsResponseSchema,
  SubmitReviewRequestSchema,
  SyncRunResponseSchema,
  UsageSummaryResponseSchema,
  WorkItemsResponseSchema,
  type AnalysisResponse,
  type ApiError,
  type ChangePasswordRequest,
  type ChangePasswordResponse,
  type DeleteAccountRequest,
  type CompanyContext,
  type ContextImport,
  type CapacityReportResponse,
  type CreateAnalysisRequest,
  type ExportReportRequest,
  type IntegrationsResponse,
  type JiraConnectRequest,
  type JiraSyncRequest,
  type PricingModelsResponse,
  type QuestionAnswer,
  type RecomputeOverrides,
  type ReportExportResponse,
  type ReportsResponse,
  type ReviewDecisionResponse,
  type ReviewsResponse,
  type SubmitReviewRequest,
  type SyncRunResponse,
  type UsageSummaryResponse,
  type WorkItemsResponse,
} from "@cba/contracts";

const SESSION_COOKIE = "cba_session";

/** Discriminated result every planning-api function resolves to. */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

function appUrl(): string {
  const url = process.env.APP_URL;
  if (url) return url;
  // Development fallback: `next dev` serves `/api/v1/**` from the same
  // origin, so default to the local server. Production still requires an
  // explicit APP_URL (assertProductionEnv refuses to start without it).
  if (process.env.NODE_ENV !== "production") {
    return `http://localhost:${process.env.PORT ?? "3000"}`;
  }
  throw new Error("APP_URL is not set. Configure it in the environment (see .env.example).");
}

function validationError(error: ZodError): { ok: false; error: ApiError } {
  return {
    ok: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "Request failed local validation and was not sent.",
      details: { issues: error.issues },
      retryable: false,
    },
  };
}

const UNEXPECTED_RESPONSE_ERROR: ApiError = {
  code: "INTERNAL",
  message: "Unexpected response shape",
  retryable: false,
};

const NETWORK_ERROR: ApiError = {
  code: "INTERNAL",
  message: "Network error. Check your connection and retry.",
  retryable: true,
};

/**
 * Shared fetch + validate plumbing for every endpoint below. Never throws:
 * every failure mode (local validation, HTTP error envelope, response-shape
 * mismatch, network failure) resolves to an `ApiResult`.
 */
async function request<S extends z.ZodTypeAny>(
  path: string,
  init: { method: "GET" | "POST" | "DELETE"; body?: unknown },
  responseSchema: S,
): Promise<ApiResult<z.infer<S>>> {
  // Resolved outside the try/catch below: a missing/invalid APP_URL is a
  // configuration error and must fail loudly, never be reported to the
  // caller as a retryable "network error".
  const baseUrl = appUrl();
  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;

    const headers: Record<string, string> = {};
    if (token) headers.Cookie = `${SESSION_COOKIE}=${token}`;
    if (init.body !== undefined) headers["Content-Type"] = "application/json";

    const response = await fetch(`${baseUrl}${path}`, {
      method: init.method,
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });

    const json: unknown = await response.json();

    if (!response.ok) {
      const parsedError = ApiErrorResponseSchema.safeParse(json);
      if (!parsedError.success) return { ok: false, error: UNEXPECTED_RESPONSE_ERROR };
      return { ok: false, error: parsedError.data.error };
    }

    const parsed = apiResponseSchema(responseSchema).safeParse(json);
    if (!parsed.success) return { ok: false, error: UNEXPECTED_RESPONSE_ERROR };
    return { ok: true, data: parsed.data.data };
  } catch (err) {
    // Server-side diagnostics only; the user still receives the generic
    // retryable error without internal details or stack traces.
    console.error(
      `[planning-api] ${init.method} ${path} failed:`,
      err instanceof Error ? err.message : err,
    );
    return { ok: false, error: NETWORK_ERROR };
  }
}

// ---------------------------------------------------------------------------
// Analyses
// ---------------------------------------------------------------------------

export async function getAnalyses(): Promise<ApiResult<AnalysisResponse[]>> {
  return request("/api/v1/analyses", { method: "GET" }, z.array(AnalysisResponseSchema));
}

export async function createAnalysis(input: CreateAnalysisRequest): Promise<ApiResult<AnalysisResponse>> {
  const parsed = CreateAnalysisRequestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return request("/api/v1/analyses", { method: "POST", body: parsed.data }, AnalysisResponseSchema);
}

export async function getAnalysis(id: string): Promise<ApiResult<AnalysisResponse>> {
  return request(`/api/v1/analyses/${encodeURIComponent(id)}`, { method: "GET" }, AnalysisResponseSchema);
}

/** POST /api/v1/analyses/:id/answers — save planning-question answers. */
export async function answerQuestions(
  id: string,
  answers: QuestionAnswer[],
): Promise<ApiResult<AnalysisResponse>> {
  return request(
    `/api/v1/analyses/${encodeURIComponent(id)}/answers`,
    { method: "POST", body: { answers } },
    AnalysisResponseSchema,
  );
}

/** POST /api/v1/analyses/:id/retry — re-run an errored analysis from stored input. */
export async function retryAnalysis(id: string): Promise<ApiResult<AnalysisResponse>> {
  return request(
    `/api/v1/analyses/${encodeURIComponent(id)}/retry`,
    { method: "POST", body: {} },
    AnalysisResponseSchema,
  );
}

const AnalysisDeletionResponseSchema = z.object({ analysesDeleted: z.number().int() });
export type AnalysisDeletionResponse = z.infer<typeof AnalysisDeletionResponseSchema>;

/** DELETE /api/v1/analyses/:id — delete one analysis and its recompute lineage. */
export async function deleteAnalysis(
  id: string,
): Promise<ApiResult<AnalysisDeletionResponse>> {
  return request(
    `/api/v1/analyses/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    AnalysisDeletionResponseSchema,
  );
}

export async function recomputeAnalysis(
  id: string,
  overrides: RecomputeOverrides,
): Promise<ApiResult<AnalysisResponse>> {
  const parsed = RecomputeRequestSchema.safeParse({ overrides });
  if (!parsed.success) return validationError(parsed.error);
  return request(
    `/api/v1/analyses/${encodeURIComponent(id)}/recompute`,
    { method: "POST", body: parsed.data },
    AnalysisResponseSchema,
  );
}

export async function submitReview(
  id: string,
  input: SubmitReviewRequest,
): Promise<ApiResult<ReviewDecisionResponse>> {
  const parsed = SubmitReviewRequestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return request(
    `/api/v1/analyses/${encodeURIComponent(id)}/review`,
    { method: "POST", body: parsed.data },
    ReviewDecisionResponseSchema,
  );
}

export async function exportAnalysis(
  id: string,
  input: ExportReportRequest,
): Promise<ApiResult<ReportExportResponse>> {
  const parsed = ExportReportRequestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return request(
    `/api/v1/analyses/${encodeURIComponent(id)}/export`,
    { method: "POST", body: parsed.data },
    ReportExportResponseSchema,
  );
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

export async function getContext(): Promise<ApiResult<CompanyContext>> {
  return request("/api/v1/context", { method: "GET" }, CompanyContextSchema);
}

export async function importContext(input: ContextImport): Promise<ApiResult<CompanyContext>> {
  const parsed = ContextImportSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return request("/api/v1/context/import", { method: "POST", body: parsed.data }, CompanyContextSchema);
}

// ---------------------------------------------------------------------------
// Capacity, usage, pricing
// ---------------------------------------------------------------------------

/**
 * `reviewHoursPerWeek` reports the board against the declared review capacity
 * of the analysis being projected, rather than the workspace profiles' own —
 * see the route and `getCapacityReport`.
 */
export async function getCapacity(
  options: { reviewHoursPerWeek?: number } = {},
): Promise<ApiResult<CapacityReportResponse>> {
  const query =
    options.reviewHoursPerWeek !== undefined && Number.isFinite(options.reviewHoursPerWeek)
      ? `?reviewHoursPerWeek=${encodeURIComponent(String(options.reviewHoursPerWeek))}`
      : "";
  return request(`/api/v1/capacity${query}`, { method: "GET" }, CapacityReportResponseSchema);
}

export async function getUsage(): Promise<ApiResult<UsageSummaryResponse>> {
  return request("/api/v1/usage", { method: "GET" }, UsageSummaryResponseSchema);
}

export async function getPricingModels(): Promise<ApiResult<PricingModelsResponse>> {
  return request("/api/v1/pricing/models", { method: "GET" }, PricingModelsResponseSchema);
}

// ---------------------------------------------------------------------------
// Integrations (Jira)
// ---------------------------------------------------------------------------

export async function getIntegrations(): Promise<ApiResult<IntegrationsResponse>> {
  return request("/api/v1/integrations", { method: "GET" }, IntegrationsResponseSchema);
}

export async function connectJira(input: JiraConnectRequest): Promise<ApiResult<IntegrationsResponse>> {
  const parsed = JiraConnectRequestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return request(
    "/api/v1/integrations/jira/connect",
    { method: "POST", body: parsed.data },
    IntegrationsResponseSchema,
  );
}

export async function disconnectJira(): Promise<ApiResult<IntegrationsResponse>> {
  return request("/api/v1/integrations/jira/disconnect", { method: "POST" }, IntegrationsResponseSchema);
}

export async function syncJira(input: JiraSyncRequest): Promise<ApiResult<SyncRunResponse>> {
  const parsed = JiraSyncRequestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return request(
    "/api/v1/integrations/jira/sync",
    { method: "POST", body: parsed.data },
    SyncRunResponseSchema,
  );
}

const JiraDataDeletionResponseSchema = z.object({
  workItemsDeleted: z.number().int(),
  syncRunsDeleted: z.number().int(),
});
export type JiraDataDeletionResponse = z.infer<typeof JiraDataDeletionResponseSchema>;

/** DELETE /api/v1/integrations/jira/data — permanently delete imported Jira data. */
export async function deleteJiraData(): Promise<ApiResult<JiraDataDeletionResponse>> {
  return request(
    "/api/v1/integrations/jira/data",
    { method: "DELETE" },
    JiraDataDeletionResponseSchema,
  );
}

export async function getWorkItems(): Promise<ApiResult<WorkItemsResponse>> {
  return request("/api/v1/work-items", { method: "GET" }, WorkItemsResponseSchema);
}

// ---------------------------------------------------------------------------
// Reviews and reports
// ---------------------------------------------------------------------------

export async function getReviews(): Promise<ApiResult<ReviewsResponse>> {
  return request("/api/v1/reviews", { method: "GET" }, ReviewsResponseSchema);
}

export async function getReports(): Promise<ApiResult<ReportsResponse>> {
  return request("/api/v1/reports", { method: "GET" }, ReportsResponseSchema);
}

// ---------------------------------------------------------------------------
// Account
// ---------------------------------------------------------------------------

export async function changePassword(input: ChangePasswordRequest): Promise<ApiResult<ChangePasswordResponse>> {
  const parsed = ChangePasswordRequestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return request("/api/v1/auth/password", { method: "POST", body: parsed.data }, ChangePasswordResponseSchema);
}

const AccountDeletionResponseSchema = z.object({
  companyId: z.string(),
  deleted: z.literal(true),
});
export type AccountDeletionResponse = z.infer<typeof AccountDeletionResponseSchema>;

/** DELETE /api/v1/account — permanently delete the caller's entire workspace. */
export async function deleteAccount(
  input: DeleteAccountRequest,
): Promise<ApiResult<AccountDeletionResponse>> {
  const parsed = DeleteAccountRequestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return request("/api/v1/account", { method: "DELETE", body: parsed.data }, AccountDeletionResponseSchema);
}
