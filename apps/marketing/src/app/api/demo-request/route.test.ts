/**
 * Integration tests for POST /api/demo-request. Google siteverify and the
 * Resend API are stubbed via the global fetch; env vars via vi.stubEnv.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  demoRequestEmailRateLimiter,
  demoRequestIpRateLimiter,
} from "@/lib/rate-limit";

import { POST } from "./route";

const SITEVERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";
const RESEND_URL = "https://api.resend.com/emails";

interface FetchStubConfig {
  siteverify?: { body?: unknown; status?: number };
  resend?: { status?: number; failCallIndexes?: number[] };
}

interface RecordedCall {
  url: string;
  init: RequestInit & { headers: Record<string, string>; body: string };
}

function stubFetch(config: FetchStubConfig = {}) {
  const siteverifyCalls: RecordedCall[] = [];
  const resendCalls: RecordedCall[] = [];
  const impl = vi.fn(async (url: string, init: RequestInit) => {
    const call = { url, init } as RecordedCall;
    if (url === SITEVERIFY_URL) {
      siteverifyCalls.push(call);
      return new Response(
        JSON.stringify(
          config.siteverify?.body ?? {
            success: true,
            score: 0.9,
            action: "demo_request",
            hostname: "marketing.test",
          },
        ),
        { status: config.siteverify?.status ?? 200 },
      );
    }
    if (url === RESEND_URL) {
      resendCalls.push(call);
      const index = resendCalls.length - 1;
      const fails = config.resend?.failCallIndexes?.includes(index) ?? false;
      return new Response("{}", {
        status: fails ? 500 : (config.resend?.status ?? 200),
      });
    }
    throw new Error(`Unexpected fetch to ${url}`);
  });
  vi.stubGlobal("fetch", impl);
  return { siteverifyCalls, resendCalls };
}

let ipCounter = 0;

function makeRequest(
  body: unknown,
  options: {
    ip?: string;
    origin?: string;
    contentType?: string | null;
    forwardedHost?: string;
  } = {},
): Request {
  ipCounter += 1;
  const headers: Record<string, string> = {
    "x-forwarded-for": options.ip ?? `10.0.0.${ipCounter}`,
  };
  if (options.contentType !== null) {
    headers["content-type"] = options.contentType ?? "application/json";
  }
  if (options.origin) headers.origin = options.origin;
  if (options.forwardedHost) headers["x-forwarded-host"] = options.forwardedHost;
  return new Request("http://marketing.test/api/demo-request", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const validBody = {
  name: "Jane Doe",
  email: "jane@corp.com",
  company: "Corp Inc",
  role: "vp_engineering",
  notes: "Compare routes.",
  website: "",
  recaptchaToken: "tok-123",
};

describe("POST /api/demo-request", () => {
  beforeEach(() => {
    demoRequestIpRateLimiter.clear();
    demoRequestEmailRateLimiter.clear();
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("DEMO_REQUEST_FROM_EMAIL", "no-reply@mail.architectai.pro");
    vi.stubEnv("DEMO_REQUEST_TO_EMAIL", "architectai.support@gmail.com");
    vi.stubEnv("RECAPTCHA_SECRET_KEY", "captcha-secret");
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("accepts a valid submission and emails the team inbox with reply-to", async () => {
    const { siteverifyCalls, resendCalls } = stubFetch();

    const response = await POST(makeRequest(validBody));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(siteverifyCalls).toHaveLength(1);
    expect(resendCalls).toHaveLength(2);

    const payload = JSON.parse(resendCalls[0].init.body);
    expect(payload.to).toEqual(["architectai.support@gmail.com"]);
    expect(payload.from).toBe("no-reply@mail.architectai.pro");
    expect(payload.reply_to).toBe("jane@corp.com");
    expect(payload.bcc).toBeUndefined();
    expect(payload.subject).toContain("Jane Doe");
    expect(payload.text).toContain("Company: Corp Inc");
    expect(payload.html).toContain("Corp Inc");
  });

  it("also confirms to the requester, with replies routed to the team inbox", async () => {
    const { resendCalls } = stubFetch();

    const response = await POST(makeRequest(validBody));

    expect(response.status).toBe(200);
    expect(resendCalls).toHaveLength(2);

    const payload = JSON.parse(resendCalls[1].init.body);
    expect(payload.to).toEqual(["jane@corp.com"]);
    expect(payload.from).toBe("no-reply@mail.architectai.pro");
    expect(payload.reply_to).toBe("architectai.support@gmail.com");
    expect(payload.bcc).toEqual(["architectai.support@gmail.com"]);
    expect(payload.subject).toBe("We got your ARCHITECT demo request");
    expect(payload.text).toContain("Hi Jane,");
    expect(payload.html).toContain("Hi Jane,");
  });

  it("still succeeds when only the confirmation fails to send", async () => {
    const { resendCalls } = stubFetch({ resend: { failCallIndexes: [1] } });

    const response = await POST(makeRequest(validBody));

    // The team was notified, so the visitor must not be told to retry.
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(resendCalls).toHaveLength(2);
  });

  it("rejects missing or invalid fields without contacting any provider", async () => {
    const { siteverifyCalls, resendCalls } = stubFetch();

    const response = await POST(
      makeRequest({ ...validBody, name: "", email: "nope" }),
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.message).toContain("name");
    expect(body.error.message).toContain("email");
    expect(siteverifyCalls).toHaveLength(0);
    expect(resendCalls).toHaveLength(0);
  });

  it("rejects a failed reCAPTCHA verification and sends no email", async () => {
    const { resendCalls } = stubFetch({
      siteverify: { body: { success: false } },
    });

    const response = await POST(makeRequest(validBody));

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("RECAPTCHA_FAILED");
    expect(resendCalls).toHaveLength(0);
  });

  it("rejects a missing token when captcha is configured", async () => {
    const { siteverifyCalls, resendCalls } = stubFetch();

    const response = await POST(
      makeRequest({ ...validBody, recaptchaToken: "" }),
    );

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("RECAPTCHA_FAILED");
    expect(siteverifyCalls).toHaveLength(0);
    expect(resendCalls).toHaveLength(0);
  });

  it("rejects when the score is too low", async () => {
    const { resendCalls } = stubFetch({
      siteverify: {
        body: {
          success: true,
          score: 0.1,
          action: "demo_request",
          hostname: "marketing.test",
        },
      },
    });

    const response = await POST(makeRequest(validBody));

    expect(response.status).toBe(400);
    expect(resendCalls).toHaveLength(0);
  });

  it("accepts the proxy-reported x-forwarded-host (port and case normalized)", async () => {
    const { resendCalls } = stubFetch({
      siteverify: {
        body: {
          success: true,
          score: 0.9,
          action: "demo_request",
          hostname: "www.architect.example",
        },
      },
    });

    // Internally the request URL host differs from the public host; only
    // the proxy header matches what Google saw.
    const response = await POST(
      makeRequest(validBody, { forwardedHost: "WWW.Architect.Example:443" }),
    );

    expect(response.status).toBe(200);
    expect(resendCalls).toHaveLength(2);
  });

  it("rejects when the token was minted on another hostname", async () => {
    const { resendCalls } = stubFetch({
      siteverify: {
        body: {
          success: true,
          score: 0.9,
          action: "demo_request",
          hostname: "attacker.example",
        },
      },
    });

    const response = await POST(makeRequest(validBody));

    expect(response.status).toBe(400);
    expect(resendCalls).toHaveLength(0);
  });

  it("fails closed when siteverify is unavailable", async () => {
    const { resendCalls } = stubFetch({ siteverify: { status: 503 } });

    const response = await POST(makeRequest(validBody));

    expect(response.status).toBe(400);
    expect(resendCalls).toHaveLength(0);
  });

  it("returns a generic 502 when email delivery fails", async () => {
    const { resendCalls } = stubFetch({ resend: { failCallIndexes: [0] } });

    const response = await POST(makeRequest(validBody));

    expect(response.status).toBe(502);
    const body = await response.json();
    expect(body.error.code).toBe("EMAIL_FAILED");
    // Generic copy only - no provider details leak to the client.
    expect(JSON.stringify(body)).not.toContain("Resend");
    expect(JSON.stringify(body)).not.toContain("500");
    expect(resendCalls).toHaveLength(1);
  });

  it("silently drops honeypot submissions", async () => {
    const { siteverifyCalls, resendCalls } = stubFetch();

    const response = await POST(
      makeRequest({ ...validBody, website: "https://spam.example" }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(siteverifyCalls).toHaveLength(0);
    expect(resendCalls).toHaveLength(0);
  });

  it("rate limits repeated submissions from one IP", async () => {
    stubFetch();

    for (let i = 0; i < 5; i += 1) {
      const response = await POST(
        makeRequest(
          { ...validBody, email: `user${i}@corp.com` },
          { ip: "198.51.100.7" },
        ),
      );
      expect(response.status).toBe(200);
    }

    const limited = await POST(
      makeRequest(
        { ...validBody, email: "user6@corp.com" },
        { ip: "198.51.100.7" },
      ),
    );
    expect(limited.status).toBe(429);
    expect((await limited.json()).error.code).toBe("RATE_LIMITED");
    expect(limited.headers.get("retry-after")).toMatch(/^\d+$/);
  });

  it("rate limits repeated submissions for one email address", async () => {
    const { resendCalls } = stubFetch();

    // Two sends per accepted submission: team notification + confirmation.
    for (let i = 0; i < 3; i += 1) {
      const response = await POST(makeRequest(validBody));
      expect(response.status).toBe(200);
    }
    expect(resendCalls).toHaveLength(6);

    const limited = await POST(makeRequest(validBody));
    expect(limited.status).toBe(429);
    expect((await limited.json()).error.code).toBe("RATE_LIMITED");
    expect(resendCalls).toHaveLength(6);
  });

  it("rejects cross-origin submissions", async () => {
    const { resendCalls } = stubFetch();

    const response = await POST(
      makeRequest(validBody, { origin: "https://evil.example" }),
    );

    expect(response.status).toBe(403);
    expect(resendCalls).toHaveLength(0);
  });

  it("rejects non-JSON content types", async () => {
    stubFetch();

    const response = await POST(
      makeRequest("name=Jane", { contentType: "application/x-www-form-urlencoded" }),
    );

    expect(response.status).toBe(400);
  });

  it("accepts without sending email when the provider is unconfigured in an explicit dev/test env", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const { resendCalls } = stubFetch();

    const response = await POST(makeRequest(validBody));

    expect(response.status).toBe(200);
    expect(resendCalls).toHaveLength(0);
  });

  it.each(["production", "staging", ""])(
    "fails closed when reCAPTCHA is unconfigured and NODE_ENV is %j",
    async (nodeEnv) => {
      vi.stubEnv("NODE_ENV", nodeEnv);
      vi.stubEnv("RECAPTCHA_SECRET_KEY", "");
      const { resendCalls } = stubFetch();

      const response = await POST(makeRequest(validBody));

      expect(response.status).toBe(500);
      expect((await response.json()).error.code).toBe("INTERNAL");
      expect(resendCalls).toHaveLength(0);
    },
  );

  it.each(["production", "staging", ""])(
    "fails closed when email is unconfigured and NODE_ENV is %j",
    async (nodeEnv) => {
      vi.stubEnv("NODE_ENV", nodeEnv);
      vi.stubEnv("RESEND_API_KEY", "");
      const { resendCalls } = stubFetch();

      const response = await POST(makeRequest(validBody));

      expect(response.status).toBe(500);
      expect((await response.json()).error.code).toBe("INTERNAL");
      expect(resendCalls).toHaveLength(0);
    },
  );
});
