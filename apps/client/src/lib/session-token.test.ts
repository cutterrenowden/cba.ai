import { describe, expect, it } from "vitest";

import {
  createSessionToken,
  parseSessionToken,
  SESSION_TTL_MS,
  type SessionTokenUser,
} from "./session-token";

const user: SessionTokenUser = {
  id: "user-1",
  email: "admin@acme.test",
  name: "Ada Admin",
  role: "admin",
  companyId: "company-1",
};

describe("session tokens (H1 regression)", () => {
  it("round-trips a valid token within the TTL", () => {
    const now = 1_700_000_000_000;
    const token = createSessionToken(user, 3, now);
    const payload = parseSessionToken(token, now + 1000);
    expect(payload).toMatchObject({ ...user, sv: 3 });
    expect(payload?.exp).toBe(now + SESSION_TTL_MS);
  });

  it("rejects an expired token", () => {
    const now = 1_700_000_000_000;
    const token = createSessionToken(user, 0, now);
    expect(parseSessionToken(token, now + SESSION_TTL_MS)).toBeNull();
    expect(parseSessionToken(token, now + SESSION_TTL_MS + 1)).toBeNull();
  });

  it("accepts a token right up to expiry", () => {
    const now = 1_700_000_000_000;
    const token = createSessionToken(user, 0, now);
    expect(parseSessionToken(token, now + SESSION_TTL_MS - 1)).not.toBeNull();
  });

  it("rejects tampered tokens", () => {
    const token = createSessionToken(user, 0);
    const [value, sig] = [
      token.slice(0, token.lastIndexOf(".")),
      token.slice(token.lastIndexOf(".") + 1),
    ];
    const forgedPayload = Buffer.from(
      JSON.stringify({ ...user, role: "admin", exp: Date.now() + 10 * SESSION_TTL_MS, sv: 0 }),
    ).toString("base64url");
    expect(parseSessionToken(`${forgedPayload}.${sig}`)).toBeNull();
    expect(parseSessionToken(`${value}.AAAA${sig.slice(4)}`)).toBeNull();
    expect(parseSessionToken("garbage")).toBeNull();
  });

  it("rejects legacy tokens without exp/sv claims", () => {
    // Pre-fix tokens signed the bare user payload with no expiry. Rebuild one
    // with the same signing scheme and confirm it is no longer accepted.
    const { createHmac } = require("node:crypto") as typeof import("node:crypto");
    const value = Buffer.from(JSON.stringify(user)).toString("base64url");
    const sig = createHmac("sha256", "dev-secret-change-me")
      .update(value)
      .digest("base64url");
    expect(parseSessionToken(`${value}.${sig}`)).toBeNull();
  });

  it("embeds the session version so revocation checks can compare it", () => {
    const token = createSessionToken(user, 7);
    expect(parseSessionToken(token)?.sv).toBe(7);
  });
});
