import { afterEach, describe, expect, it, vi } from "vitest";

import { isCrossOriginRequest } from "./request-origin";

function req(headers: Record<string, string>): Request {
  return new Request("https://app.example.com/api/login", {
    method: "POST",
    headers,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isCrossOriginRequest", () => {
  it("allows a same-origin form post (matching Origin)", () => {
    expect(isCrossOriginRequest(req({ origin: "https://app.example.com" }))).toBe(
      false,
    );
  });

  it("allows same-origin via Sec-Fetch-Site when Origin is absent", () => {
    expect(
      isCrossOriginRequest(req({ "sec-fetch-site": "same-origin" })),
    ).toBe(false);
  });

  it("blocks a cross-origin Origin (login CSRF / session fixation)", () => {
    expect(isCrossOriginRequest(req({ origin: "https://evil.example" }))).toBe(
      true,
    );
  });

  it("blocks a cross-site Sec-Fetch-Site signal", () => {
    expect(
      isCrossOriginRequest(req({ "sec-fetch-site": "cross-site" })),
    ).toBe(true);
  });

  it("treats a malformed Origin header as hostile", () => {
    expect(isCrossOriginRequest(req({ origin: "not a url" }))).toBe(true);
  });

  it("allows a request with neither header (non-browser client)", () => {
    // curl/server-to-server: no browser CSRF surface; still auth + rate limited.
    expect(isCrossOriginRequest(req({}))).toBe(false);
  });

  describe("behind a reverse proxy", () => {
    it("allows Origin matching x-forwarded-host when request.url host differs", () => {
      // Railway: request.url carries the internal host; the public host the
      // browser saw arrives in x-forwarded-host.
      expect(
        isCrossOriginRequest(
          req({
            origin: "https://app.architectai.pro",
            "x-forwarded-host": "app.architectai.pro",
          }),
        ),
      ).toBe(false);
    });

    it("uses the first entry of a comma-separated x-forwarded-host", () => {
      expect(
        isCrossOriginRequest(
          req({
            origin: "https://app.architectai.pro",
            "x-forwarded-host": "app.architectai.pro, internal.proxy.example",
          }),
        ),
      ).toBe(false);
    });

    it("allows Origin matching the APP_URL host", () => {
      vi.stubEnv("APP_URL", "https://app.architectai.pro");
      expect(
        isCrossOriginRequest(req({ origin: "https://app.architectai.pro" })),
      ).toBe(false);
    });

    it("still blocks when Origin matches neither request host, x-forwarded-host, nor APP_URL", () => {
      vi.stubEnv("APP_URL", "https://app.architectai.pro");
      expect(
        isCrossOriginRequest(
          req({
            origin: "https://evil.example",
            "x-forwarded-host": "app.architectai.pro",
          }),
        ),
      ).toBe(true);
    });

    it("ignores an unparseable APP_URL", () => {
      vi.stubEnv("APP_URL", "not a url");
      expect(
        isCrossOriginRequest(req({ origin: "https://evil.example" })),
      ).toBe(true);
      expect(
        isCrossOriginRequest(req({ origin: "https://app.example.com" })),
      ).toBe(false);
    });
  });

  it("keeps rejecting Sec-Fetch-Site cross-site even when the Origin host matches", () => {
    // Cannot occur from a real browser (a cross-site page cannot present a
    // matching Origin), but keep the rejection precedence: the browser-set
    // cross-site signal wins over any host comparison.
    expect(
      isCrossOriginRequest(
        req({
          origin: "https://app.example.com",
          "sec-fetch-site": "cross-site",
        }),
      ),
    ).toBe(true);
  });
});
