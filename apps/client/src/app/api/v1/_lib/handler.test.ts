import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiError, ok, withApi } from "./handler";

afterEach(() => {
  vi.restoreAllMocks();
});

function makeRequest(path = "/api/v1/test", method = "GET"): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, { method });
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
