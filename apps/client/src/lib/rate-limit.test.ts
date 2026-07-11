import { describe, expect, it } from "vitest";

import { FixedWindowRateLimiter, loginRateLimitKey } from "./rate-limit";

describe("FixedWindowRateLimiter", () => {
  it("allows events under the limit", () => {
    const limiter = new FixedWindowRateLimiter(3, 60_000);
    const t0 = 1_000_000;
    limiter.record("k", t0);
    limiter.record("k", t0 + 1);
    expect(limiter.status("k", t0 + 2).limited).toBe(false);
  });

  it("limits after maxEvents within the window and reports retry-after", () => {
    const limiter = new FixedWindowRateLimiter(3, 60_000);
    const t0 = 1_000_000;
    limiter.record("k", t0);
    limiter.record("k", t0 + 1);
    limiter.record("k", t0 + 2);
    const status = limiter.status("k", t0 + 30_000);
    expect(status.limited).toBe(true);
    expect(status.retryAfterSeconds).toBe(30);
  });

  it("resets when the window elapses", () => {
    const limiter = new FixedWindowRateLimiter(1, 60_000);
    const t0 = 1_000_000;
    limiter.record("k", t0);
    expect(limiter.status("k", t0 + 59_999).limited).toBe(true);
    expect(limiter.status("k", t0 + 60_000).limited).toBe(false);
  });

  it("tracks keys independently and supports reset", () => {
    const limiter = new FixedWindowRateLimiter(1, 60_000);
    const t0 = 1_000_000;
    limiter.record("a", t0);
    expect(limiter.status("a", t0 + 1).limited).toBe(true);
    expect(limiter.status("b", t0 + 1).limited).toBe(false);
    limiter.reset("a");
    expect(limiter.status("a", t0 + 2).limited).toBe(false);
  });
});

describe("loginRateLimitKey", () => {
  it("combines the first forwarded IP with the normalized email", () => {
    const request = new Request("http://localhost/api/login", {
      headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
    });
    expect(loginRateLimitKey(request, "  Admin@Acme.TEST ")).toBe(
      "203.0.113.9:admin@acme.test",
    );
  });

  it("falls back to unknown without forwarding headers", () => {
    const request = new Request("http://localhost/api/login");
    expect(loginRateLimitKey(request, "a@b.c")).toBe("unknown:a@b.c");
  });
});
