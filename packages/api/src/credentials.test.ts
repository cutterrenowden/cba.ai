import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { decryptCredentials, encryptCredentials } from "./credentials";

const payload = {
  baseUrl: "https://acme-pilot.atlassian.net",
  email: "svc@acme.test",
  apiToken: "not-a-real-token",
};

describe("credential encryption (AES-256-GCM)", () => {
  beforeEach(() => {
    process.env.INTEGRATION_CREDENTIALS_KEY = "test-only-key-with-enough-length";
  });
  afterEach(() => {
    delete process.env.INTEGRATION_CREDENTIALS_KEY;
  });

  it("round-trips credentials", () => {
    const sealed = encryptCredentials(payload);
    expect(decryptCredentials(sealed)).toEqual(payload);
  });

  it("never stores plaintext in the sealed value", () => {
    const sealed = encryptCredentials(payload);
    expect(sealed).not.toContain("not-a-real-token");
    expect(sealed).not.toContain("acme-pilot");
    expect(sealed.startsWith("v1.")).toBe(true);
  });

  it("uses a fresh IV per seal (identical payloads differ)", () => {
    expect(encryptCredentials(payload)).not.toBe(encryptCredentials(payload));
  });

  it("fails to decrypt with a different key", () => {
    const sealed = encryptCredentials(payload);
    process.env.INTEGRATION_CREDENTIALS_KEY = "a-completely-different-key-value";
    expect(() => decryptCredentials(sealed)).toThrow();
  });

  it("rejects tampered ciphertext (GCM auth)", () => {
    const sealed = encryptCredentials(payload);
    const parts = sealed.split(".");
    const corrupted = Buffer.from(parts[3], "base64");
    corrupted[0] ^= 0xff;
    parts[3] = corrupted.toString("base64");
    expect(() => decryptCredentials(parts.join("."))).toThrow();
  });

  it("throws a setup hint when the key env var is missing", () => {
    delete process.env.INTEGRATION_CREDENTIALS_KEY;
    expect(() => encryptCredentials(payload)).toThrow(/INTEGRATION_CREDENTIALS_KEY/);
  });
});
