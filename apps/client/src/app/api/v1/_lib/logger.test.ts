import { afterEach, describe, expect, it, vi } from "vitest";

import { logApiRequest, logServerError } from "./logger";

afterEach(() => {
  vi.restoreAllMocks();
});

function captureLine(spy: ReturnType<typeof vi.spyOn>): Record<string, unknown> {
  expect(spy).toHaveBeenCalledTimes(1);
  return JSON.parse(String(spy.mock.calls[0]?.[0]));
}

describe("logApiRequest", () => {
  it("emits a single structured JSON line with metadata only", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    logApiRequest({
      requestId: "req-1",
      method: "GET",
      path: "/api/v1/analyses",
      status: 200,
      durationMs: 12,
      companyId: "company-1",
      userId: "user-1",
    });
    const line = captureLine(spy);
    expect(line).toMatchObject({
      level: "info",
      msg: "api.request",
      requestId: "req-1",
      method: "GET",
      path: "/api/v1/analyses",
      status: 200,
      companyId: "company-1",
      userId: "user-1",
    });
    expect(typeof line.ts).toBe("string");
  });

  it("logs 4xx as warn and 5xx as error", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    logApiRequest({
      requestId: "req-2",
      method: "POST",
      path: "/api/v1/analyses",
      status: 403,
      durationMs: 3,
      errorCode: "FORBIDDEN",
    });
    expect(JSON.parse(String(warnSpy.mock.calls[0]?.[0]))).toMatchObject({
      level: "warn",
      errorCode: "FORBIDDEN",
    });

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    logApiRequest({
      requestId: "req-3",
      method: "POST",
      path: "/api/v1/analyses",
      status: 500,
      durationMs: 5,
      errorCode: "INTERNAL",
    });
    expect(JSON.parse(String(errorSpy.mock.calls[0]?.[0]))).toMatchObject({
      level: "error",
      errorCode: "INTERNAL",
    });
  });
});

describe("logServerError", () => {
  it("logs error name/message/stack as structured JSON", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logServerError("req-4", new Error("kaboom"));
    const line = captureLine(spy);
    expect(line).toMatchObject({
      level: "error",
      msg: "api.unhandled_error",
      requestId: "req-4",
      errorName: "Error",
      errorMessage: "kaboom",
    });
  });
});
