import { describe, expect, it } from "vitest";

import { assertSeedAllowed } from "./seed-guard";

describe("assertSeedAllowed", () => {
  it("allows plain local development environments", () => {
    expect(() => assertSeedAllowed({})).not.toThrow();
    expect(() => assertSeedAllowed({ NODE_ENV: "development" })).not.toThrow();
    expect(() => assertSeedAllowed({ NODE_ENV: "test" })).not.toThrow();
  });

  it("refuses when NODE_ENV is production", () => {
    expect(() => assertSeedAllowed({ NODE_ENV: "production" })).toThrowError(
      /Refusing to run the destructive demo seed/,
    );
  });

  it("refuses when a Railway environment is detected", () => {
    expect(() =>
      assertSeedAllowed({ RAILWAY_ENVIRONMENT_NAME: "staging" }),
    ).toThrowError(/Railway environment detected/);
    expect(() =>
      assertSeedAllowed({ RAILWAY_PROJECT_ID: "some-project" }),
    ).toThrowError(/Railway environment detected/);
  });

  it("refuses when APP_ENV is staging or production", () => {
    expect(() => assertSeedAllowed({ APP_ENV: "staging" })).toThrowError(
      /APP_ENV="staging"/,
    );
    expect(() => assertSeedAllowed({ APP_ENV: "production" })).toThrowError(
      /APP_ENV="production"/,
    );
  });

  it("allows override only via explicit SEED_ALLOW_DESTRUCTIVE=yes", () => {
    expect(() =>
      assertSeedAllowed({
        NODE_ENV: "production",
        SEED_ALLOW_DESTRUCTIVE: "yes",
      }),
    ).not.toThrow();
    expect(() =>
      assertSeedAllowed({
        NODE_ENV: "production",
        SEED_ALLOW_DESTRUCTIVE: "true",
      }),
    ).toThrowError(/Refusing to run the destructive demo seed/);
  });
});
