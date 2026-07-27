import { describe, expect, it } from "vitest";

import {
  assertProductionEnv,
  collectProductionEnvIssues,
  DEV_AUTH_SECRET,
  getAuthSecret,
} from "./env";

const SAFE_PROD_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: "production",
  AUTH_SECRET: "a".repeat(48),
  INTEGRATION_CREDENTIALS_KEY: "b".repeat(32),
  DATABASE_URL: "postgresql://cba:cba@db.internal:5432/cba?schema=public",
  APP_URL: "https://app.example.com",
  RESEND_API_KEY: "re_test_key",
  AUTH_EMAIL_FROM: "ARCHITECT <no-reply@example.com>",
};

describe("assertProductionEnv", () => {
  it("passes with a complete, safe production configuration", () => {
    expect(() => assertProductionEnv(SAFE_PROD_ENV)).not.toThrow();
  });

  it("is a no-op outside production", () => {
    expect(() =>
      assertProductionEnv({ NODE_ENV: "development" }),
    ).not.toThrow();
    expect(() => assertProductionEnv({ NODE_ENV: "test" })).not.toThrow();
  });

  it("fails production startup when AUTH_SECRET is missing", () => {
    expect(() =>
      assertProductionEnv({ ...SAFE_PROD_ENV, AUTH_SECRET: undefined }),
    ).toThrowError(/AUTH_SECRET is not set/);
  });

  it("fails production startup when AUTH_SECRET is the dev default", () => {
    expect(() =>
      assertProductionEnv({ ...SAFE_PROD_ENV, AUTH_SECRET: DEV_AUTH_SECRET }),
    ).toThrowError(/development default/);
  });

  it("fails production startup when AUTH_SECRET is too short", () => {
    expect(() =>
      assertProductionEnv({ ...SAFE_PROD_ENV, AUTH_SECRET: "short" }),
    ).toThrowError(/shorter than 32/);
  });

  it("fails production startup when INTEGRATION_CREDENTIALS_KEY is missing or short", () => {
    expect(() =>
      assertProductionEnv({
        ...SAFE_PROD_ENV,
        INTEGRATION_CREDENTIALS_KEY: undefined,
      }),
    ).toThrowError(/INTEGRATION_CREDENTIALS_KEY is not set/);
    expect(() =>
      assertProductionEnv({
        ...SAFE_PROD_ENV,
        INTEGRATION_CREDENTIALS_KEY: "tiny",
      }),
    ).toThrowError(/shorter than 16/);
  });

  it("fails production startup when DATABASE_URL is missing or SQLite", () => {
    expect(() =>
      assertProductionEnv({ ...SAFE_PROD_ENV, DATABASE_URL: undefined }),
    ).toThrowError(/DATABASE_URL is not set/);
    expect(() =>
      assertProductionEnv({ ...SAFE_PROD_ENV, DATABASE_URL: "file:./dev.db" }),
    ).toThrowError(/SQLite/);
  });

  it("fails production startup when APP_URL is missing or relative", () => {
    expect(() =>
      assertProductionEnv({ ...SAFE_PROD_ENV, APP_URL: undefined }),
    ).toThrowError(/APP_URL is not set/);
    expect(() =>
      assertProductionEnv({ ...SAFE_PROD_ENV, APP_URL: "app.example.com" }),
    ).toThrowError(/absolute http/);
  });

  it("fails production startup when the auth mailer is unconfigured", () => {
    expect(() =>
      assertProductionEnv({ ...SAFE_PROD_ENV, RESEND_API_KEY: undefined }),
    ).toThrowError(/RESEND_API_KEY is not set/);
    expect(() =>
      assertProductionEnv({ ...SAFE_PROD_ENV, AUTH_EMAIL_FROM: undefined }),
    ).toThrowError(/AUTH_EMAIL_FROM is not set/);
  });

  it("reports all issues at once", () => {
    const issues = collectProductionEnvIssues({ NODE_ENV: "production" });
    expect(issues.length).toBeGreaterThanOrEqual(4);
  });
});

describe("getAuthSecret", () => {
  it("returns the configured secret", () => {
    expect(getAuthSecret(SAFE_PROD_ENV)).toBe(SAFE_PROD_ENV.AUTH_SECRET);
  });

  it("falls back to the dev default only outside production", () => {
    expect(getAuthSecret({ NODE_ENV: "development" })).toBe(DEV_AUTH_SECRET);
    expect(getAuthSecret({ NODE_ENV: "test" })).toBe(DEV_AUTH_SECRET);
  });

  it("throws in production when the secret is missing, default, or short", () => {
    expect(() => getAuthSecret({ NODE_ENV: "production" })).toThrowError(
      /missing or unsafe/,
    );
    expect(() =>
      getAuthSecret({ NODE_ENV: "production", AUTH_SECRET: DEV_AUTH_SECRET }),
    ).toThrowError(/missing or unsafe/);
    expect(() =>
      getAuthSecret({ NODE_ENV: "production", AUTH_SECRET: "short" }),
    ).toThrowError(/missing or unsafe/);
  });
});
