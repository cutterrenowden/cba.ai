import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiError, ok, withApi } from "./handler";

afterEach(() => {
  vi.restoreAllMocks();
});

function makeRequest(
  path = "/api/v1/test",
  method = "GET",
  headers: Record<string, string> = {},
): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, { method, headers });
}

describe("withApi", () => {
  it("adds x-request-id and logs one structured line per request", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const handler = withApi(async () => ok({ hello: "world" }));
    const response = await handler(makeRequest(), undefined);

    expect(response.status).toBe(200);
    const requestId = response.headers.get("x-request-id");
    expect(requestId).toMatch(/[0-9a-f-]{36}/);

    expect(logSpy).toHaveBeenCalledTimes(1);
    const line = JSON.parse(String(logSpy.mock.calls[0]?.[0]));
    expect(line).toMatchObject({
      msg: "api.request",
      requestId,
      method: "GET",
      path: "/api/v1/test",
      status: 200,
    });
    expect(typeof line.durationMs).toBe("number");
  });

  it("records the error code from apiError in the log line", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler = withApi(async () =>
      apiError("FORBIDDEN", "You lack the required permission."),
    );
    const response = await handler(makeRequest("/api/v1/usage"), undefined);

    expect(response.status).toBe(403);
    const line = JSON.parse(String(warnSpy.mock.calls[0]?.[0]));
    expect(line).toMatchObject({ status: 403, errorCode: "FORBIDDEN" });
  });

  it("rejects cross-origin mutations", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler = withApi(async () => ok({ reached: true }));
    const response = await handler(
      makeRequest("/api/v1/analyses", "POST", {
        origin: "https://evil.example.com",
        "content-type": "application/json",
      }),
      undefined,
    );
    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error.code).toBe("FORBIDDEN");
  });

  it("allows same-origin JSON mutations", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const handler = withApi(async () => ok({ reached: true }, 201));
    const response = await handler(
      makeRequest("/api/v1/analyses", "POST", {
        origin: "http://localhost:3000",
        "content-type": "application/json",
      }),
      undefined,
    );
    expect(response.status).toBe(201);
  });

  it("rejects non-JSON content types on mutations (blocks HTML form posts)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler = withApi(async () => ok({ reached: true }));
    const response = await handler(
      makeRequest("/api/v1/analyses", "POST", {
        "content-type": "application/x-www-form-urlencoded",
      }),
      undefined,
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("allows body-less mutations without a content type", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const handler = withApi(async () => ok({ reached: true }));
    const response = await handler(
      makeRequest("/api/v1/integrations/jira/disconnect", "POST"),
      undefined,
    );
    expect(response.status).toBe(200);
  });

  it("does not guard GET requests", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const handler = withApi(async () => ok({ reached: true }));
    const response = await handler(
      makeRequest("/api/v1/analyses", "GET", {
        origin: "https://elsewhere.example.com",
      }),
      undefined,
    );
    expect(response.status).toBe(200);
  });

  it("maps a lost unique-constraint write race to a retryable CONFLICT, not a 500", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const { Prisma } = await import("@cba/db");
    const handler = withApi(async () => {
      throw new Prisma.PrismaClientKnownRequestError("Unique constraint failed on the fields: (`inputHash`)", {
        code: "P2002",
        clientVersion: "test",
      });
    });
    const response = await handler(makeRequest("/api/v1/analyses", "GET"), undefined);

    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.error.code).toBe("CONFLICT");
    expect(body.error.retryable).toBe(true);
    // No Prisma internals reach the client.
    expect(JSON.stringify(body)).not.toContain("inputHash");
  });

  it("sets the Retry-After header on usage rate limits", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const { UsageRateLimitedError } = await import("@cba/api");
    const handler = withApi(async () => {
      throw new UsageRateLimitedError("Organization rate limit reached.", 30);
    });
    const response = await handler(makeRequest("/api/v1/analyses", "GET"), undefined);

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("30");
    const body = await response.json();
    expect(body.error.retryable).toBe(true);
  });

  it("maps service \"Validation:\" errors to the VALIDATION_ERROR envelope", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler = withApi(async () => {
      throw new Error('Validation: executedPlanId "nope" is not a stored candidate of this analysis.');
    });
    const response = await handler(makeRequest("/api/v1/analyses/x/outcomes", "GET"), undefined);

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.message).toBe(
      'executedPlanId "nope" is not a stored candidate of this analysis.',
    );
  });

  it("maps service \"Conflict:\" errors to a non-retryable CONFLICT envelope", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler = withApi(async () => {
      throw new Error(
        "Conflict: an undecided proposal already exists for this parameter — approve or reject it first.",
      );
    });
    const response = await handler(makeRequest("/api/v1/calibration/parameters", "GET"), undefined);

    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.error.code).toBe("CONFLICT");
    expect(body.error.retryable).toBe(false);
    expect(body.error.message).toMatch(/undecided proposal already exists/);
  });

  it("maps handler exceptions to the INTERNAL envelope without leaking details", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const handler = withApi(async () => {
      throw new Error("secret internal detail");
    });
    const response = await handler(makeRequest("/api/v1/test", "POST"), undefined);

    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error.code).toBe("INTERNAL");
    expect(JSON.stringify(body)).not.toContain("secret internal detail");
    // The detail goes to the server log only.
    expect(
      errorSpy.mock.calls.some((call) =>
        String(call[0]).includes("secret internal detail"),
      ),
    ).toBe(true);
  });
});
