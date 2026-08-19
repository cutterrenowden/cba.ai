/**
 * Shared helpers for the /api/v1 route handlers (backend-owned, additive
 * files only). Every response uses the @cba/contracts envelopes:
 * success { schemaVersion, data }, error { schemaVersion, error }.
 */
import {
  LlmTimeoutError,
  LlmUnavailableError,
  LlmValidationError,
} from "@cba/ai";
import {
  DeletionConfirmationError,
  HTTP_STATUS_BY_ERROR_CODE,
  IntegrationNotConnectedError,
  InvalidCurrentPasswordError,
  JiraAuthError,
  JiraRequestError,
  JiraUnavailableError,
  RETRYABLE_ERROR_CODES,
  ReviewRequiredError,
  SCHEMA_VERSION,
  UsageLimitExceededError,
  UsageRateLimitedError,
  type ApiErrorCode,
  type SessionUser as ApiSessionUser,
} from "@cba/api";
import { isUniqueConstraintViolation } from "@cba/db";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";

import { getSessionUser } from "@/lib/auth";

import { logApiRequest, logServerError } from "./logger";
import { apiRequestContext, currentRequestContext } from "./request-context";

export function ok(data: unknown, status = 200): NextResponse {
  return NextResponse.json({ schemaVersion: SCHEMA_VERSION, data }, { status });
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  details?: unknown,
  /** Override when retryability differs from the code's default (e.g. a lost write race is a retryable CONFLICT; a review-required CONFLICT is not). */
  retryable: boolean = RETRYABLE_ERROR_CODES.has(code),
): NextResponse {
  const store = currentRequestContext();
  if (store) store.errorCode = code;
  return NextResponse.json(
    {
      schemaVersion: SCHEMA_VERSION,
      error: { code, message, details, retryable },
    },
    { status: HTTP_STATUS_BY_ERROR_CODE[code] },
  );
}

/** 429 envelope with a Retry-After header (shared with the login route). */
export function rateLimitedResponse(retryAfterSeconds: number): NextResponse {
  const response = apiError(
    "RATE_LIMITED",
    "Too many attempts. Retry later.",
    { retryAfterSeconds },
  );
  response.headers.set("retry-after", String(retryAfterSeconds));
  return response;
}

export async function requireSession(): Promise<
  { user: ApiSessionUser } | { response: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return { response: apiError("UNAUTHORIZED", "No valid session. Sign in and retry.") };
  }
  const store = currentRequestContext();
  if (store) {
    store.companyId = user.companyId;
    store.userId = user.id;
  }
  return { user };
}

type RouteHandler<Ctx> = (
  request: NextRequest,
  context: Ctx,
) => Promise<Response> | Response;

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * CSRF defense-in-depth for cookie-authenticated JSON mutations, on top of
 * SameSite=Lax: rejects cross-origin requests (when a browser sends Origin)
 * and non-JSON content types (HTML forms cannot send application/json).
 * Requests without a body may omit Content-Type entirely.
 */
function mutationGuardResponse(request: NextRequest): NextResponse | null {
  if (!MUTATING_METHODS.has(request.method)) return null;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return apiError("FORBIDDEN", "Cross-origin requests are not allowed.");
      }
    } catch {
      return apiError("FORBIDDEN", "Invalid Origin header.");
    }
  }

  const contentType = request.headers.get("content-type");
  if (contentType && !contentType.toLowerCase().includes("application/json")) {
    return apiError(
      "VALIDATION_ERROR",
      "Unsupported content type. Send application/json.",
    );
  }
  return null;
}

/**
 * Wraps a route handler with per-request infrastructure: a request ID
 * (returned as `x-request-id`), one structured JSON log line per request
 * (metadata only - never bodies, tokens, or issue content), origin and
 * content-type checks on mutations, and last-resort error mapping to the
 * stable error contract.
 */
export function withApi<Ctx = unknown>(handler: RouteHandler<Ctx>): RouteHandler<Ctx> {
  return async (request, context) => {
    const requestId = randomUUID();
    const startedAt = Date.now();
    return apiRequestContext.run({ requestId }, async () => {
      let response: Response;
      try {
        response = mutationGuardResponse(request) ?? (await handler(request, context));
      } catch (err) {
        // Same mapping as route-level catches: known domain errors keep
        // their specific envelopes even when they escape a route's own
        // try/catch; only genuinely unknown errors become INTERNAL (and
        // are logged inside toErrorResponse).
        response = toErrorResponse(err);
      }
      response.headers.set("x-request-id", requestId);
      const store = currentRequestContext();
      logApiRequest({
        requestId,
        method: request.method,
        path: new URL(request.url).pathname,
        status: response.status,
        durationMs: Date.now() - startedAt,
        companyId: store?.companyId,
        userId: store?.userId,
        errorCode: store?.errorCode,
      });
      return response;
    });
  };
}

/** Maps thrown errors from services to the stable error contract. */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof ZodError) {
    return apiError("VALIDATION_ERROR", "Request body failed validation.", { issues: err.issues });
  }
  if (err instanceof UsageRateLimitedError) {
    const response = apiError("RATE_LIMITED", err.message, { retryAfterSeconds: err.retryAfterSeconds });
    response.headers.set("retry-after", String(err.retryAfterSeconds));
    return response;
  }
  if (err instanceof UsageLimitExceededError) {
    return apiError("USAGE_LIMIT_EXCEEDED", err.message, {
      kind: err.kind,
      overagesEnabled: err.overagesEnabled,
    });
  }
  if (err instanceof ReviewRequiredError) {
    return apiError("CONFLICT", err.message, { reason: "review_required" });
  }
  if (err instanceof InvalidCurrentPasswordError) {
    return apiError("UNAUTHORIZED", err.message);
  }
  if (err instanceof DeletionConfirmationError) {
    // Wrong password / mismatched workspace name on account deletion — a
    // user-correctable client error, not a server fault.
    return apiError("VALIDATION_ERROR", err.message);
  }
  if (err instanceof IntegrationNotConnectedError) {
    return apiError("INTEGRATION_NOT_CONNECTED", err.message, { provider: err.provider });
  }
  if (err instanceof JiraAuthError) {
    return apiError("INTEGRATION_AUTH_FAILED", "Jira rejected the stored credentials. Reconnect with a valid API token.", {
      provider: "jira",
      remoteStatus: err.remoteStatus,
    });
  }
  if (err instanceof JiraUnavailableError) {
    return apiError("INTEGRATION_UNAVAILABLE", "Jira is unavailable. Retry later.", {
      provider: "jira",
    });
  }
  if (err instanceof JiraRequestError) {
    return apiError("VALIDATION_ERROR", err.message, { provider: "jira" });
  }
  if (err instanceof LlmValidationError) {
    return apiError("LLM_INVALID_OUTPUT", "The AI model returned output that failed validation.");
  }
  if (err instanceof LlmTimeoutError) {
    return apiError("TIMEOUT", err.message);
  }
  if (err instanceof LlmUnavailableError) {
    return apiError("LLM_UNAVAILABLE", "The AI provider is unavailable. Retry later.");
  }
  if (err instanceof Error && err.message.startsWith("Forbidden")) {
    return apiError("FORBIDDEN", err.message);
  }
  if (err instanceof Error && err.message.startsWith("NotFound")) {
    return apiError("NOT_FOUND", err.message.replace(/^NotFound:\s*/, "Not found: "));
  }
  // Services signal domain validation/conflict failures with prefixed
  // messages (e.g. calibration: unknown executedPlanId, an undecided
  // proposal already open). Same envelopes as their Zod/unique-index
  // cousins above; a domain conflict is not retryable (the state must
  // change first), unlike the lost write race below.
  if (err instanceof Error && err.message.startsWith("Validation:")) {
    return apiError("VALIDATION_ERROR", err.message.replace(/^Validation:\s*/, ""));
  }
  if (err instanceof Error && err.message.startsWith("Conflict:")) {
    return apiError("CONFLICT", err.message.replace(/^Conflict:\s*/, ""));
  }
  if (isUniqueConstraintViolation(err)) {
    // A lost write-race on a unique index is a transient conflict, not an
    // internal fault: telling clients retryable=false for it was the bug.
    return apiError("CONFLICT", "A concurrent identical request finished first. Retry to see its result.", undefined, true);
  }
  logServerError(currentRequestContext()?.requestId, err);
  return apiError("INTERNAL", "Unexpected server error.");
}
