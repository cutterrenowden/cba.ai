/**
 * Health-report builder for GET /api/health (Railway healthcheck target).
 *
 * Output policy: no secrets, connection details, stack traces, credential
 * state, or customer data - booleans and freshness metadata only. Stale or
 * missing pricing reports "degraded" but never makes the app unavailable;
 * only database unreachability does.
 */

export type HealthStatus = "ok" | "degraded" | "unavailable";

export interface HealthReport {
  status: HealthStatus;
  version: string | null;
  timestamp: string;
  checks: {
    database: "ok" | "unavailable";
    pricing: {
      status: "ok" | "degraded";
      fetchedAt: string | null;
      isStale: boolean;
    };
  };
}

export interface HealthDeps {
  /** Resolves when the database answers a trivial query; rejects otherwise. */
  pingDatabase: () => Promise<void>;
  /** Returns pricing freshness; may throw or report unavailable. */
  loadPricing: () =>
    | { available: true; fetchedAt: string; isStale: boolean }
    | { available: false };
  /** Deploy identifier (e.g. short commit SHA); never a secret. */
  version?: string | null;
  now?: Date;
}

export async function buildHealthReport(deps: HealthDeps): Promise<HealthReport> {
  let databaseOk = false;
  try {
    await deps.pingDatabase();
    databaseOk = true;
  } catch {
    databaseOk = false;
  }

  let pricing: HealthReport["checks"]["pricing"];
  try {
    const result = deps.loadPricing();
    pricing = result.available
      ? {
          status: result.isStale ? "degraded" : "ok",
          fetchedAt: result.fetchedAt,
          isStale: result.isStale,
        }
      : { status: "degraded", fetchedAt: null, isStale: true };
  } catch {
    pricing = { status: "degraded", fetchedAt: null, isStale: true };
  }

  const status: HealthStatus = !databaseOk
    ? "unavailable"
    : pricing.status === "degraded"
      ? "degraded"
      : "ok";

  return {
    status,
    version: deps.version ?? null,
    timestamp: (deps.now ?? new Date()).toISOString(),
    checks: {
      database: databaseOk ? "ok" : "unavailable",
      pricing,
    },
  };
}

/** HTTP status: pricing degradation stays 200; only a down database is 503. */
export function healthHttpStatus(report: HealthReport): number {
  return report.status === "unavailable" ? 503 : 200;
}
