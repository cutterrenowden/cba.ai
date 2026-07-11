import { describe, expect, it } from "vitest";

import { FIXTURE_SCHEMAS } from "./fixture-schemas";
import { listFixtures, loadFixture } from "./fixtures";
import { SCHEMA_VERSION } from "./version";

describe("fixtures", () => {
  it("every fixture embeds the current schema version", () => {
    for (const name of listFixtures()) {
      const fixture = loadFixture<{ schemaVersion?: string }>(name);
      expect(fixture.schemaVersion, `${name} missing schemaVersion`).toBe(SCHEMA_VERSION);
    }
  });

  it("every fixture is registered and parses against its schema", () => {
    for (const name of listFixtures()) {
      const schema = FIXTURE_SCHEMAS[name];
      expect(schema, `${name} is not registered in FIXTURE_SCHEMAS`).toBeDefined();
      const parsed = schema.safeParse(loadFixture(name));
      expect(
        parsed.success,
        `${name}: ${JSON.stringify(parsed.success ? "" : parsed.error.issues.slice(0, 3))}`,
      ).toBe(true);
    }
  });

  it("every registered fixture exists on disk", () => {
    const onDisk = new Set(listFixtures());
    for (const name of Object.keys(FIXTURE_SCHEMAS)) {
      expect(onDisk.has(name), `${name} registered but missing from fixtures/`).toBe(true);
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
