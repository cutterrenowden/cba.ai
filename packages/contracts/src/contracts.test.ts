import { describe, expect, it } from "vitest";

import { ApiErrorResponseSchema } from "./errors.js";
import { listFixtures, loadFixture } from "./fixtures.js";
import { SCHEMA_VERSION } from "./version.js";

describe("fixtures", () => {
  it("every fixture embeds the current schema version", () => {
    for (const name of listFixtures()) {
      const fixture = loadFixture<{ schemaVersion?: string }>(name);
      expect(fixture.schemaVersion, `${name} missing schemaVersion`).toBe(SCHEMA_VERSION);
    }
  });

  it("error fixtures parse against the error envelope", () => {
    const errorFixtures = listFixtures().filter((name) => name.startsWith("error-"));
    expect(errorFixtures.length).toBeGreaterThan(0);
    for (const name of errorFixtures) {
      const parsed = ApiErrorResponseSchema.safeParse(loadFixture(name));
      expect(parsed.success, `${name}: ${JSON.stringify(parsed.success ? "" : parsed.error.issues)}`).toBe(true);
    }
  });

  it("no fixture contains secret-looking content", () => {
    const patterns = [/sk-[A-Za-z0-9]/, /xoxb-/, /ATATT/, /ghp_[A-Za-z0-9]/, /-----BEGIN/];
    for (const name of listFixtures()) {
      const raw = JSON.stringify(loadFixture(name));
      for (const pattern of patterns) {
        expect(pattern.test(raw), `${name} matches ${pattern}`).toBe(false);
      }
    }
  });
});
