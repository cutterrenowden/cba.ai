import { describe, expect, it } from "vitest";

import { clientIpFromRequest, FixedWindowRateLimiter } from "./rate-limit";

describe("FixedWindowRateLimiter", () => {
  it("limits after maxEvents within the window and recovers after it", () => {
    const limiter = new FixedWindowRateLimiter(2, 1000);
    const t0 = 1_000_000;

    expect(limiter.status("k", t0).limited).toBe(false);
    limiter.record("k", t0);
    limiter.record("k", t0 + 10);
    const limited = limiter.status("k", t0 + 20);
    expect(limited.limited).toBe(true);
    expect(limited.retryAfterSeconds).toBeGreaterThan(0);

    expect(limiter.status("k", t0 + 1000).limited).toBe(false);
  });

  it("tracks keys independently and supports clear()", () => {
    const limiter = new FixedWindowRateLimiter(1, 1000);
    const t0 = 5_000;
    limiter.record("a", t0);
    expect(limiter.status("a", t0).limited).toBe(true);
    expect(limiter.status("b", t0).limited).toBe(false);
    limiter.clear();
    expect(limiter.status("a", t0).limited).toBe(false);
  });
});

describe("clientIpFromRequest", () => {
  it("prefers the platform-set x-real-ip header over x-forwarded-for", () => {
    const request = new Request("http://localhost/api/demo-request", {
      headers: {
        "x-real-ip": "203.0.113.7",
        "x-forwarded-for": "1.2.3.4, 5.6.7.8",
      },
    });
    expect(clientIpFromRequest(request)).toBe("203.0.113.7");
  });

  it("trims whitespace in x-real-ip", () => {
    const request = new Request("http://localhost/api/demo-request", {
      headers: { "x-real-ip": "  203.0.113.7  " },
    });
    expect(clientIpFromRequest(request)).toBe("203.0.113.7");
  });

  it("uses the rightmost x-forwarded-for hop when x-real-ip is absent", () => {
    const request = new Request("http://localhost/api/demo-request", {
      headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8, 9.9.9.9" },
    });
    expect(clientIpFromRequest(request)).toBe("9.9.9.9");
  });

  it("handles a single-entry x-forwarded-for value", () => {
    const request = new Request("http://localhost/api/demo-request", {
      headers: { "x-forwarded-for": "203.0.113.9" },
    });
    expect(clientIpFromRequest(request)).toBe("203.0.113.9");
  });

  it("ignores empty and whitespace-only hops in x-forwarded-for", () => {
    const request = new Request("http://localhost/api/demo-request", {
      headers: { "x-forwarded-for": " 1.2.3.4 , , 5.6.7.8 , " },
    });
    expect(clientIpFromRequest(request)).toBe("5.6.7.8");
  });

  it("falls back to 'unknown' without either header", () => {
    const request = new Request("http://localhost/api/demo-request");
    expect(clientIpFromRequest(request)).toBe("unknown");
  });

  it("falls back to 'unknown' when x-forwarded-for is empty", () => {
    const request = new Request("http://localhost/api/demo-request", {
      headers: { "x-forwarded-for": "  " },
    });
    expect(clientIpFromRequest(request)).toBe("unknown");
  });
});
