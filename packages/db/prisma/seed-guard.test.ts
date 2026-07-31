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

  it("refuses when DATABASE_URL points at a non-local host", () => {
    expect(() =>
      assertSeedAllowed({
        DATABASE_URL: "postgresql://cba:secret@pilot-db.up.railway.app:5432/cba",
      }),
    ).toThrowError(/non-local host "pilot-db\.up\.railway\.app"/);
  });

  it("allows a non-local DATABASE_URL only via explicit SEED_ALLOW_REMOTE=yes", () => {
    expect(() =>
      assertSeedAllowed({
        DATABASE_URL: "postgresql://cba:secret@pilot-db.up.railway.app:5432/cba",
        SEED_ALLOW_REMOTE: "yes",
      }),
    ).not.toThrow();
    expect(() =>
      assertSeedAllowed({
        DATABASE_URL: "postgresql://cba:secret@pilot-db.up.railway.app:5432/cba",
        SEED_ALLOW_REMOTE: "true",
      }),
    ).toThrowError(/non-local host/);
    // SEED_ALLOW_DESTRUCTIVE only waives environment markers, not the
    // remote-host check.
    expect(() =>
      assertSeedAllowed({
        DATABASE_URL: "postgresql://cba:secret@pilot-db.up.railway.app:5432/cba",
        SEED_ALLOW_DESTRUCTIVE: "yes",
      }),
    ).toThrowError(/non-local host/);
  });

  it("allows local DATABASE_URL hosts", () => {
    // The docker-compose default.
    expect(() =>
      assertSeedAllowed({ DATABASE_URL: "postgresql://cba:cba@localhost:5432/cba" }),
    ).not.toThrow();
    expect(() =>
      assertSeedAllowed({
        DATABASE_URL: "postgresql://cba:cba@localhost:5432/cba?schema=public",
      }),
    ).not.toThrow();
    expect(() =>
      assertSeedAllowed({ DATABASE_URL: "postgresql://cba:cba@127.0.0.1:5432/cba" }),
    ).not.toThrow();
    expect(() =>
      assertSeedAllowed({ DATABASE_URL: "postgresql://cba:cba@[::1]:5432/cba" }),
    ).not.toThrow();
    expect(() =>
      assertSeedAllowed({
        DATABASE_URL: "postgresql://cba:cba@host.docker.internal:5432/cba",
      }),
    ).not.toThrow();
  });

  it("refuses a malformed DATABASE_URL (fails closed)", () => {
    expect(() => assertSeedAllowed({ DATABASE_URL: "not a url" })).toThrowError(
      /not a parseable URL/,
    );
  });
});
