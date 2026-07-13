import { describe, expect, it } from "vitest";

import { buildHealthReport, healthHttpStatus } from "./health";

const freshPricing = () =>
  ({ available: true, fetchedAt: "2026-07-10T00:00:00.000Z", isStale: false }) as const;

describe("buildHealthReport", () => {
  it("reports ok when database and pricing are healthy", async () => {
    const report = await buildHealthReport({
      pingDatabase: async () => {},
      loadPricing: freshPricing,
      version: "abc123",
    });
    expect(report.status).toBe("ok");
    expect(report.checks.database).toBe("ok");
    expect(report.checks.pricing.status).toBe("ok");
    expect(healthHttpStatus(report)).toBe(200);
  });

  it("reports degraded (not unavailable) when pricing is stale", async () => {
    const report = await buildHealthReport({
      pingDatabase: async () => {},
      loadPricing: () => ({
        available: true,
        fetchedAt: "2020-01-01T00:00:00.000Z",
        isStale: true,
      }),
    });
    expect(report.status).toBe("degraded");
    expect(healthHttpStatus(report)).toBe(200);
  });

  it("reports degraded when the pricing snapshot is missing or throws", async () => {
    const missing = await buildHealthReport({
      pingDatabase: async () => {},
      loadPricing: () => ({ available: false }),
    });
    expect(missing.status).toBe("degraded");
    expect(missing.checks.pricing.fetchedAt).toBeNull();
    expect(healthHttpStatus(missing)).toBe(200);

    const throwing = await buildHealthReport({
      pingDatabase: async () => {},
      loadPricing: () => {
        throw new Error("boom");
      },
    });
    expect(throwing.status).toBe("degraded");
    expect(healthHttpStatus(throwing)).toBe(200);
  });

  it("reports unavailable with 503 only when the database is unreachable", async () => {
    const report = await buildHealthReport({
      pingDatabase: async () => {
        throw new Error("connection refused at postgres://secret:secret@host");
      },
      loadPricing: freshPricing,
    });
    expect(report.status).toBe("unavailable");
    expect(report.checks.database).toBe("unavailable");
    expect(healthHttpStatus(report)).toBe(503);
    // The report must never leak error details or connection strings.
    expect(JSON.stringify(report)).not.toContain("secret");
    expect(JSON.stringify(report)).not.toContain("connection refused");
  });

  it("exposes only whitelisted fields", async () => {
    const report = await buildHealthReport({
      pingDatabase: async () => {},
      loadPricing: freshPricing,
      version: null,
    });
    expect(Object.keys(report).sort()).toEqual([
      "checks",
      "status",
      "timestamp",
      "version",
    ]);
    expect(Object.keys(report.checks).sort()).toEqual(["database", "pricing"]);
  });
});
