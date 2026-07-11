import { z } from "zod";

/**
 * Stable error codes returned by every /api/v1 endpoint.
 *
 * HTTP mapping (documented per endpoint in docs/frontend-integration):
 *   VALIDATION_ERROR       400
 *   UNAUTHORIZED           401
 *   FORBIDDEN              403
 *   NOT_FOUND              404
 *   CONFLICT               409
 *   CONTRADICTORY_CONTEXT  409
 *   NO_VIABLE_PLAN         422
 *   MISSING_INFORMATION    422
 *   INTEGRATION_NOT_CONNECTED 409
 *   RATE_LIMITED           429
 *   USAGE_LIMIT_EXCEEDED   429
 *   LLM_INVALID_OUTPUT     502
 *   INTEGRATION_AUTH_FAILED 502
 *   LLM_UNAVAILABLE        503
 *   PRICING_UNAVAILABLE    503
 *   INTEGRATION_UNAVAILABLE 503
 *   TIMEOUT                504
 *   INTERNAL               500
 */
export const ApiErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "CONTRADICTORY_CONTEXT",
  "NO_VIABLE_PLAN",
  "MISSING_INFORMATION",
  "INTEGRATION_NOT_CONNECTED",
  "INTEGRATION_AUTH_FAILED",
  "INTEGRATION_UNAVAILABLE",
  "LLM_UNAVAILABLE",
  "LLM_INVALID_OUTPUT",
  "PRICING_UNAVAILABLE",
  "RATE_LIMITED",
  "USAGE_LIMIT_EXCEEDED",
  "TIMEOUT",
  "INTERNAL",
]);
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

export const ApiErrorSchema = z.object({
  code: ApiErrorCodeSchema,
  message: z.string(),
  /** Structured detail, e.g. Zod issues for VALIDATION_ERROR. */
  details: z.unknown().optional(),
  /** True only when retrying the identical request may succeed. */
  retryable: z.boolean(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

/** Error envelope: every non-2xx response body has exactly this shape. */
export const ApiErrorResponseSchema = z.object({
  schemaVersion: z.string(),
  error: ApiErrorSchema,
});
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;

/** Success envelope: every 2xx response body has exactly this shape. */
export function apiResponseSchema<T extends z.ZodTypeAny>(data: T) {
  return z.object({
    schemaVersion: z.string(),
    data,
  });
}

export const HTTP_STATUS_BY_ERROR_CODE: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  CONTRADICTORY_CONTEXT: 409,
  INTEGRATION_NOT_CONNECTED: 409,
  NO_VIABLE_PLAN: 422,
  MISSING_INFORMATION: 422,
  RATE_LIMITED: 429,
  USAGE_LIMIT_EXCEEDED: 429,
  INTERNAL: 500,
  LLM_INVALID_OUTPUT: 502,
  INTEGRATION_AUTH_FAILED: 502,
  LLM_UNAVAILABLE: 503,
  PRICING_UNAVAILABLE: 503,
  INTEGRATION_UNAVAILABLE: 503,
  TIMEOUT: 504,
};

/** Codes where an identical retry is reasonable after a backoff. */
export const RETRYABLE_ERROR_CODES: ReadonlySet<ApiErrorCode> = new Set([
  "LLM_UNAVAILABLE",
  "PRICING_UNAVAILABLE",
  "INTEGRATION_UNAVAILABLE",
  "RATE_LIMITED",
  "TIMEOUT",
]);
