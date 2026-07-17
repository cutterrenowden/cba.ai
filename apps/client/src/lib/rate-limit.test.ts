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
  it("combines the proxy-appended (rightmost) IP with the normalized email", () => {
    const request = new Request("http://localhost/api/login", {
      headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
    });
    expect(loginRateLimitKey(request, "  Admin@Acme.TEST ")).toBe(
      "10.0.0.1:admin@acme.test",
    );
  });

  it("ignores client-forged x-forwarded-for prefixes (H2 regression)", () => {
    // A client spoofing rotating IPs still keys to the real peer IP that the
    // trusted reverse proxy appended as the last hop.
    const spoofed = new Request("http://localhost/api/login", {
      headers: { "x-forwarded-for": "1.2.3.4, 198.51.100.7" },
    });
    const spoofedDifferently = new Request("http://localhost/api/login", {
      headers: { "x-forwarded-for": "5.6.7.8, 198.51.100.7" },
    });
    expect(loginRateLimitKey(spoofed, "a@b.c")).toBe(
      loginRateLimitKey(spoofedDifferently, "a@b.c"),
    );
    expect(loginRateLimitKey(spoofed, "a@b.c")).toBe("198.51.100.7:a@b.c");
  });

  it("falls back to unknown without forwarding headers", () => {
    const request = new Request("http://localhost/api/login");
    expect(loginRateLimitKey(request, "a@b.c")).toBe("unknown:a@b.c");
  });

  it("falls back to unknown for an empty header", () => {
    const request = new Request("http://localhost/api/login", {
      headers: { "x-forwarded-for": " " },
    });
    expect(loginRateLimitKey(request, "a@b.c")).toBe("unknown:a@b.c");
  });
});
