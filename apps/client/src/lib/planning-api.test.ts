/**
 * Unit tests for the typed `/api/v1` HTTP client. `global.fetch` and
 * `next/headers`'s `cookies()` are mocked so these run as plain Node unit
 * tests (matching this file's `vitest.config.ts` "node" environment; no
 * jsdom pragma needed since nothing here touches the DOM).
 *
 * Response fixtures are loaded from the real `@cba/contracts` package
 * fixtures (already schema-valid, envelope-shaped `{ schemaVersion, data }`
 * bodies) rather than hand-invented shapes, per this package's own
 * `contracts.test.ts` guarantee that every fixture parses against its
 * documented schema.
 */
import { cookies } from "next/headers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ContextImportSchema,
  CreateAnalysisRequestSchema,
  ExportReportRequestSchema,
  loadFixture,
  RecomputeRequestSchema,
  SubmitReviewRequestSchema,
  type ApiErrorResponse,
} from "@cba/contracts";

import {
  createAnalysis,
  exportAnalysis,
  getAnalyses,
  getAnalysis,
  getCapacity,
  getContext,
  importContext,
  recomputeAnalysis,
  submitReview,
} from "./planning-api";

const APP_URL = "https://app.example.test";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

function mockCookieJar(token?: string) {
  return {
    get: (name: string) => (name === "cba_session" && token ? { value: token } : undefined),
  };
}

function mockFetchResponse(ok: boolean, body: unknown) {
  return { ok, json: async () => body };
}

function lastFetchCall() {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls;
  const [url, init] = calls[calls.length - 1] as [string, RequestInit];
  return { url, init };
}

beforeEach(() => {
  vi.stubEnv("APP_URL", APP_URL);
  vi.stubGlobal("fetch", vi.fn());
  (cookies as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockCookieJar());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("getAnalyses", () => {
  it("issues a GET with the session cookie forwarded and parses a valid response", async () => {
    (cookies as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockCookieJar("session-token-abc"));
    const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: fixture.schemaVersion, data: [fixture.data] }),
    );

    const result = await getAnalyses();

    const { url, init } = lastFetchCall();
    expect(url).toBe(`${APP_URL}/api/v1/analyses`);
    expect(init.method).toBe("GET");
    expect(init.headers).toEqual({ Cookie: "cba_session=session-token-abc" });
    expect(init.body).toBeUndefined();

    expect(result).toEqual({ ok: true, data: [fixture.data] });
  });

  it("returns ok:false when a 2xx response does not match the response schema", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: [{ id: "only-an-id" }] }),
    );

    const result = await getAnalyses();

    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Unexpected response shape", retryable: false },
    });
  });

  it("surfaces a non-2xx error envelope as ok:false", async () => {
    const errorFixture = loadFixture<ApiErrorResponse>("error-validation");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(false, errorFixture));

    const result = await getAnalyses();

    expect(result).toEqual({ ok: false, error: errorFixture.error });
  });
});

describe("createAnalysis", () => {
  const validInput = {
    goal: "Ship portal v2 before the fall conference",
    backlogText: "Backlog notes pasted from planning doc.",
    constraints: { budgetUsd: 5000, deadlineWeeks: 6, riskTolerance: "medium" as const },
  };

  it("sends a POST with the parsed body and Content-Type, and parses a valid response", async () => {
    const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(true, fixture));

    const result = await createAnalysis(validInput);

    const { url, init } = lastFetchCall();
    expect(url).toBe(`${APP_URL}/api/v1/analyses`);
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(init.body as string)).toEqual(CreateAnalysisRequestSchema.parse(validInput));

    expect(result).toEqual({ ok: true, data: fixture.data });
  });

  it("fails local validation and never calls fetch when no input mode is provided", async () => {
    const result = await createAnalysis({ goal: "Missing an input mode" } as never);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("VALIDATION_ERROR");
      expect(result.error.retryable).toBe(false);
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns ok:false when the response is missing required AnalysisResponse fields", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: { id: "fx-1", goal: "x" } }),
    );

    const result = await createAnalysis(validInput);

    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Unexpected response shape", retryable: false },
    });
  });

  it("surfaces a non-2xx error envelope as ok:false", async () => {
    const errorFixture = loadFixture<ApiErrorResponse>("error-validation");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(false, errorFixture));

    const result = await createAnalysis(validInput);

    expect(result).toEqual({ ok: false, error: errorFixture.error });
  });
});

describe("getAnalysis", () => {
  it("GETs the analysis by URL-encoded id and parses a valid response", async () => {
    const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(true, fixture));

    const result = await getAnalysis("fx analysis/success");

    const { url, init } = lastFetchCall();
    expect(url).toBe(`${APP_URL}/api/v1/analyses/${encodeURIComponent("fx analysis/success")}`);
    expect(init.method).toBe("GET");
    expect(result).toEqual({ ok: true, data: fixture.data });
  });

  it("returns ok:false when the response does not match AnalysisResponseSchema", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: { id: "fx-1" } }),
    );

    const result = await getAnalysis("fx-1");

    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Unexpected response shape", retryable: false },
    });
  });

  it("surfaces a non-2xx error envelope as ok:false", async () => {
    const errorFixture = loadFixture<ApiErrorResponse>("error-validation");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(false, errorFixture));

    const result = await getAnalysis("fx-1");

    expect(result).toEqual({ ok: false, error: errorFixture.error });
  });
});

describe("recomputeAnalysis", () => {
  const overrides = {
    laborRateMultiplier: 1.1,
    budgetUsd: 20000,
    riskTolerance: "high" as const,
    aiToolingAvailable: true,
  };

  it("posts the parsed { overrides } body and parses a valid response", async () => {
    const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(true, fixture));

    const result = await recomputeAnalysis("fx-analysis-success", overrides);

    const { url, init } = lastFetchCall();
    expect(url).toBe(`${APP_URL}/api/v1/analyses/fx-analysis-success/recompute`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual(RecomputeRequestSchema.parse({ overrides }));
    expect(result).toEqual({ ok: true, data: fixture.data });
  });

  it("returns ok:false when the response does not match AnalysisResponseSchema", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: {} }),
    );

    const result = await recomputeAnalysis("fx-analysis-success", overrides);

    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Unexpected response shape", retryable: false },
    });
  });

  it("surfaces a non-2xx error envelope as ok:false", async () => {
    const errorFixture = loadFixture<ApiErrorResponse>("error-validation");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(false, errorFixture));

    const result = await recomputeAnalysis("fx-analysis-success", overrides);

    expect(result).toEqual({ ok: false, error: errorFixture.error });
  });
});

describe("submitReview", () => {
  const validInput = {
    decision: "approve" as const,
    reasonCode: "capacity_confirmed",
    reason: "Capacity confirmed, proceeding.",
  };

  it("posts the parsed review decision and parses a valid response", async () => {
    const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("review-decision-approved");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(true, fixture));

    const result = await submitReview("fx-analysis-success", validInput);

    const { url, init } = lastFetchCall();
    expect(url).toBe(`${APP_URL}/api/v1/analyses/fx-analysis-success/review`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual(SubmitReviewRequestSchema.parse(validInput));
    expect(result).toEqual({ ok: true, data: fixture.data });
  });

  it("fails local validation and never calls fetch when overriding without a selectedOption", async () => {
    const result = await submitReview("fx-analysis-success", {
      decision: "override",
      reasonCode: "costs_outdated",
      reason: "Picking a different plan.",
    } as never);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("VALIDATION_ERROR");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns ok:false when the response does not match ReviewDecisionResponseSchema", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: { decisionId: "only-this" } }),
    );

    const result = await submitReview("fx-analysis-success", validInput);

    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Unexpected response shape", retryable: false },
    });
  });

  it("surfaces a non-2xx error envelope as ok:false", async () => {
    const errorFixture = loadFixture<ApiErrorResponse>("error-review-required");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(false, errorFixture));

    const result = await submitReview("fx-analysis-success", validInput);

    expect(result).toEqual({ ok: false, error: errorFixture.error });
  });
});

describe("exportAnalysis", () => {
  const validInput = { format: "markdown" as const };

  it("posts the parsed export request and parses a valid response", async () => {
    const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("report-export-markdown");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(true, fixture));

    const result = await exportAnalysis("fx-analysis-success", validInput);

    const { url, init } = lastFetchCall();
    expect(url).toBe(`${APP_URL}/api/v1/analyses/fx-analysis-success/export`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual(ExportReportRequestSchema.parse(validInput));
    expect(result).toEqual({ ok: true, data: fixture.data });
  });

  it("returns ok:false when the response does not match ReportExportResponseSchema", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: { id: "fx-report-1" } }),
    );

    const result = await exportAnalysis("fx-analysis-success", validInput);

    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Unexpected response shape", retryable: false },
    });
  });

  it("surfaces a non-2xx error envelope as ok:false (e.g. export blocked pending review)", async () => {
    const errorFixture = loadFixture<ApiErrorResponse>("error-review-required");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(false, errorFixture));

    const result = await exportAnalysis("fx-analysis-success", validInput);

    expect(result).toEqual({ ok: false, error: errorFixture.error });
  });
});

describe("getContext", () => {
  it("issues a GET with no body and parses a valid response", async () => {
    const context = loadFixture<Record<string, unknown>>("context-complete");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: context }),
    );

    const result = await getContext();

    const { url, init } = lastFetchCall();
    expect(url).toBe(`${APP_URL}/api/v1/context`);
    expect(init.method).toBe("GET");
    expect(init.headers).toEqual({});
    expect(result).toEqual({ ok: true, data: context });
  });

  it("returns ok:false when the response does not match CompanyContextSchema", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: { org: {} } }),
    );

    const result = await getContext();

    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Unexpected response shape", retryable: false },
    });
  });

  it("surfaces a non-2xx error envelope as ok:false", async () => {
    const errorFixture = loadFixture<ApiErrorResponse>("error-authentication");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(false, errorFixture));

    const result = await getContext();

    expect(result).toEqual({ ok: false, error: errorFixture.error });
  });
});

describe("importContext", () => {
  const validInput = loadFixture<Record<string, unknown>>("context-import-template");

  it("posts the parsed import payload and parses a valid response", async () => {
    const context = loadFixture<Record<string, unknown>>("context-complete");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: context }),
    );

    const result = await importContext(validInput as never);

    const { url, init } = lastFetchCall();
    expect(url).toBe(`${APP_URL}/api/v1/context/import`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual(ContextImportSchema.parse(validInput));
    expect(result).toEqual({ ok: true, data: context });
  });

  it("fails local validation and never calls fetch when schemaVersion is missing", async () => {
    const result = await importContext({ org: {} } as never);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("VALIDATION_ERROR");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns ok:false when the response does not match CompanyContextSchema", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: { org: {} } }),
    );

    const result = await importContext(validInput as never);

    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Unexpected response shape", retryable: false },
    });
  });

  it("surfaces a non-2xx error envelope as ok:false", async () => {
    const errorFixture = loadFixture<ApiErrorResponse>("error-validation");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(false, errorFixture));

    const result = await importContext(validInput as never);

    expect(result).toEqual({ ok: false, error: errorFixture.error });
  });
});

describe("getCapacity", () => {
  it("issues a GET with no body and parses a valid response", async () => {
    const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("capacity-report");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(true, fixture));

    const result = await getCapacity();

    const { url, init } = lastFetchCall();
    expect(url).toBe(`${APP_URL}/api/v1/capacity`);
    expect(init.method).toBe("GET");
    expect(result).toEqual({ ok: true, data: fixture.data });
  });

  it("returns ok:false when the response does not match CapacityReportResponseSchema", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      mockFetchResponse(true, { schemaVersion: "1.2.0", data: { utilization: "not-an-array" } }),
    );

    const result = await getCapacity();

    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Unexpected response shape", retryable: false },
    });
  });

  it("surfaces a non-2xx error envelope as ok:false", async () => {
    const errorFixture = loadFixture<ApiErrorResponse>("error-authentication");
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockFetchResponse(false, errorFixture));

    const result = await getCapacity();

    expect(result).toEqual({ ok: false, error: errorFixture.error });
  });
});

describe("network failure handling", () => {
  it("maps a rejected fetch promise to a retryable INTERNAL network error", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("connection refused"));

    const result = await getAnalyses();

    expect(result).toEqual({
      ok: false,
      error: {
        code: "INTERNAL",
        message: "Network error. Check your connection and retry.",
        retryable: true,
      },
    });
  });
});
