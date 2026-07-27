/**
 * Structured JSON logging for backend API infrastructure.
 *
 * Policy: log routing metadata only - request ID, route, method, status,
 * duration, tenant/user ids, error codes. NEVER log request or response
 * bodies, tokens, credentials, prompts, or issue content (matches the audit
 * posture: hashes and counts, not payloads).
 */

export type LogLevel = "info" | "warn" | "error";

export interface ApiRequestLog {
  requestId: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  companyId?: string;
  userId?: string;
  errorCode?: string;
}

function levelForStatus(status: number): LogLevel {
  if (status >= 500) return "error";
  if (status >= 400) return "warn";
  return "info";
}

export function logApiRequest(fields: ApiRequestLog): void {
  emit(levelForStatus(fields.status), "api.request", { ...fields });
}

/** For unhandled errors: logs name/message/stack to the server log only. */
export function logServerError(
  requestId: string | undefined,
  err: unknown,
): void {
  const detail =
    err instanceof Error
      ? { errorName: err.name, errorMessage: err.message, stack: err.stack }
      : { errorMessage: String(err) };
  emit("error", "api.unhandled_error", { requestId, ...detail });
}

function emit(level: LogLevel, msg: string, fields: Record<string, unknown>): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    msg,
    ...fields,
  });
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}
