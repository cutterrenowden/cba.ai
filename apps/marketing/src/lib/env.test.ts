import { describe, expect, it } from "vitest";

import {
  assertProductionEnv,
  collectProductionEnvIssues,
  getDemoRequestEnv,
} from "./env";

const completeEnv = {
  NODE_ENV: "production",
  RESEND_API_KEY: "re_key",
  DEMO_REQUEST_FROM_EMAIL: "onboarding@resend.dev",
  DEMO_REQUEST_TO_EMAIL: "architectai.support@gmail.com",
  RECAPTCHA_SECRET_KEY: "secret",
  NEXT_PUBLIC_RECAPTCHA_SITE_KEY: "site",
} as NodeJS.ProcessEnv;

describe("collectProductionEnvIssues", () => {
  it("returns no issues when everything is configured", () => {
    expect(collectProductionEnvIssues(completeEnv)).toEqual([]);
  });

  it("reports each missing variable", () => {
    const issues = collectProductionEnvIssues({} as NodeJS.ProcessEnv);
    expect(issues.join("\n")).toContain("RESEND_API_KEY");
    expect(issues.join("\n")).toContain("DEMO_REQUEST_FROM_EMAIL");
    expect(issues.join("\n")).toContain("DEMO_REQUEST_TO_EMAIL");
    expect(issues.join("\n")).toContain("RECAPTCHA_SECRET_KEY");
    expect(issues.join("\n")).toContain("NEXT_PUBLIC_RECAPTCHA_SITE_KEY");
  });

  it("rejects malformed email addresses", () => {
    const issues = collectProductionEnvIssues({
      ...completeEnv,
      DEMO_REQUEST_FROM_EMAIL: "not-an-email",
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain("DEMO_REQUEST_FROM_EMAIL");
  });
});

describe("assertProductionEnv", () => {
  it("throws in production when configuration is missing", () => {
    expect(() =>
      assertProductionEnv({ NODE_ENV: "production" } as NodeJS.ProcessEnv),
    ).toThrowError(/Refusing to start/);
  });

  it("passes in production when fully configured", () => {
    expect(() =>
      assertProductionEnv({
        ...completeEnv,
        NODE_ENV: "production",
      } as NodeJS.ProcessEnv),
    ).not.toThrow();
  });

  it("is a no-op outside production", () => {
    expect(() =>
      assertProductionEnv({ NODE_ENV: "development" } as NodeJS.ProcessEnv),
    ).not.toThrow();
  });
});

describe("getDemoRequestEnv", () => {
  it("maps variables and treats empty strings as unset", () => {
    expect(
      getDemoRequestEnv({
        ...completeEnv,
        RECAPTCHA_SECRET_KEY: "",
      } as NodeJS.ProcessEnv),
    ).toEqual({
      resendApiKey: "re_key",
      fromEmail: "onboarding@resend.dev",
      toEmail: "architectai.support@gmail.com",
      recaptchaSecretKey: undefined,
    });
  });
});
