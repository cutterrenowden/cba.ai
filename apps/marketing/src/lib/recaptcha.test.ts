import { describe, expect, it, vi } from "vitest";

import { verifyRecaptchaToken } from "./recaptcha";

function siteverifyFetch(body: unknown, status = 200): typeof fetch {
  return vi.fn(async () =>
    new Response(JSON.stringify(body), { status }),
  ) as unknown as typeof fetch;
}

const baseOptions = {
  token: "a-token",
  secretKey: "a-secret",
  expectedAction: "demo_request",
  allowedHostnames: ["example.com"],
};

const goodBody = {
  success: true,
  score: 0.9,
  action: "demo_request",
  hostname: "example.com",
};

describe("verifyRecaptchaToken", () => {
  it("accepts a successful, matching verification", async () => {
    const verdict = await verifyRecaptchaToken({
      ...baseOptions,
      fetchImpl: siteverifyFetch(goodBody),
    });
    expect(verdict).toEqual({ ok: true });
  });

  it("sends the secret and token as form-encoded fields", async () => {
    const fetchImpl = siteverifyFetch(goodBody);
    await verifyRecaptchaToken({
      ...baseOptions,
      remoteIp: "203.0.113.9",
      fetchImpl,
    });
    const [url, init] = (fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe("https://www.google.com/recaptcha/api/siteverify");
    const params = new URLSearchParams(init.body);
    expect(params.get("secret")).toBe("a-secret");
    expect(params.get("response")).toBe("a-token");
    expect(params.get("remoteip")).toBe("203.0.113.9");
  });

  it("rejects an empty token without calling Google", async () => {
    const fetchImpl = siteverifyFetch(goodBody);
    const verdict = await verifyRecaptchaToken({
      ...baseOptions,
      token: "",
      fetchImpl,
    });
    expect(verdict).toEqual({ ok: false, reason: "missing_token" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects when Google reports success: false", async () => {
    const verdict = await verifyRecaptchaToken({
      ...baseOptions,
      fetchImpl: siteverifyFetch({ ...goodBody, success: false }),
    });
    expect(verdict).toEqual({ ok: false, reason: "not_successful" });
  });

  it("rejects a mismatched action", async () => {
    const verdict = await verifyRecaptchaToken({
      ...baseOptions,
      fetchImpl: siteverifyFetch({ ...goodBody, action: "login" }),
    });
    expect(verdict).toEqual({ ok: false, reason: "wrong_action" });
  });

  it("rejects a low score", async () => {
    const verdict = await verifyRecaptchaToken({
      ...baseOptions,
      fetchImpl: siteverifyFetch({ ...goodBody, score: 0.1 }),
    });
    expect(verdict).toEqual({ ok: false, reason: "low_score" });
  });

  it("rejects a missing score (v2-style response)", async () => {
    const { score: _score, ...withoutScore } = goodBody;
    const verdict = await verifyRecaptchaToken({
      ...baseOptions,
      fetchImpl: siteverifyFetch(withoutScore),
    });
    expect(verdict).toEqual({ ok: false, reason: "low_score" });
  });

  it("rejects an unexpected hostname", async () => {
    const verdict = await verifyRecaptchaToken({
      ...baseOptions,
      fetchImpl: siteverifyFetch({ ...goodBody, hostname: "evil.example.net" }),
    });
    expect(verdict).toEqual({ ok: false, reason: "wrong_hostname" });
  });

  it("compares hostnames case-insensitively", async () => {
    const verdict = await verifyRecaptchaToken({
      ...baseOptions,
      allowedHostnames: ["Example.COM"],
      fetchImpl: siteverifyFetch({ ...goodBody, hostname: "EXAMPLE.com" }),
    });
    expect(verdict).toEqual({ ok: true });
  });

  it("fails closed when Google returns a non-OK status", async () => {
    const verdict = await verifyRecaptchaToken({
      ...baseOptions,
      fetchImpl: siteverifyFetch({}, 502),
    });
    expect(verdict).toEqual({ ok: false, reason: "unavailable" });
  });

  it("fails closed when the request throws", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    const verdict = await verifyRecaptchaToken({ ...baseOptions, fetchImpl });
    expect(verdict).toEqual({ ok: false, reason: "unavailable" });
  });
});
