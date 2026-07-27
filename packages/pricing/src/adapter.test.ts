import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { findModel, loadPricingTable } from "./adapter";

function writeSnapshot(contents: string): string {
  const dir = mkdtempSync(join(tmpdir(), "pricing-"));
  const path = join(dir, "snapshot.json");
  writeFileSync(path, contents);
  return path;
}

const validSnapshot = {
  fetchedAt: "2026-07-10T04:05:00.557Z",
  source: "https://openrouter.ai/api/v1/models",
  providers: {
    Anthropic: [
      {
        id: "anthropic/claude-sonnet-5",
        name: "Anthropic: Claude Sonnet 5",
        inputPer1M: 3,
        outputPer1M: 15,
        contextLength: 1000000,
        created: 1783590000,
      },
    ],
  },
};

describe("loadPricingTable", () => {
  it("loads and flattens a valid snapshot", () => {
    const path = writeSnapshot(JSON.stringify(validSnapshot));
    const result = loadPricingTable({ snapshotPath: path, now: new Date("2026-07-11T00:00:00Z") });
    expect(result.available).toBe(true);
    if (!result.available) return;
    expect(result.isStale).toBe(false);
    expect(result.models).toHaveLength(1);
    expect(result.models[0]).toMatchObject({
      id: "anthropic/claude-sonnet-5",
      provider: "Anthropic",
      inputPer1M: 3,
      outputPer1M: 15,
    });
  });

  it("marks the table stale past staleAfterDays", () => {
    const path = writeSnapshot(JSON.stringify(validSnapshot));
    const result = loadPricingTable({
      snapshotPath: path,
      staleAfterDays: 14,
      now: new Date("2026-08-10T00:00:00Z"),
    });
    expect(result.available).toBe(true);
    if (!result.available) return;
    expect(result.isStale).toBe(true);
  });

  it("degrades gracefully when the file is missing", () => {
    const result = loadPricingTable({ snapshotPath: join(tmpdir(), "does-not-exist.json") });
    expect(result.available).toBe(false);
    if (result.available) return;
    expect(result.reason).toContain("not readable");
  });

  it("degrades gracefully on malformed JSON", () => {
    const path = writeSnapshot("{not json");
    const result = loadPricingTable({ snapshotPath: path });
    expect(result.available).toBe(false);
  });

  it("degrades gracefully on schema-invalid content", () => {
    const path = writeSnapshot(JSON.stringify({ fetchedAt: "x", source: "y", providers: { A: [{ id: 1 }] } }));
    const result = loadPricingTable({ snapshotPath: path });
    expect(result.available).toBe(false);
    if (result.available) return;
    expect(result.reason).toContain("failed validation");
  });

  it("reads the real repo snapshot by default", () => {
    const result = loadPricingTable();
    expect(result.available).toBe(true);
    if (!result.available) return;
    expect(result.models.length).toBeGreaterThan(0);
  });

  it("resolves the snapshot from PRICING_SNAPSHOT_PATH (H4 regression)", () => {
    // Deployed images point PRICING_SNAPSHOT_PATH at the copied snapshot;
    // the env var must win over the repo-relative default path.
    const path = writeSnapshot(JSON.stringify(validSnapshot));
    const previous = process.env.PRICING_SNAPSHOT_PATH;
    process.env.PRICING_SNAPSHOT_PATH = path;
    try {
      const result = loadPricingTable({ now: new Date("2026-07-11T00:00:00Z") });
      expect(result.available).toBe(true);
      if (!result.available) return;
      expect(result.models).toHaveLength(1);
      expect(result.models[0]?.id).toBe("anthropic/claude-sonnet-5");
    } finally {
      if (previous === undefined) delete process.env.PRICING_SNAPSHOT_PATH;
      else process.env.PRICING_SNAPSHOT_PATH = previous;
    }
  });
});

describe("findModel", () => {
  it("finds by id and returns null when unavailable", () => {
    const path = writeSnapshot(JSON.stringify(validSnapshot));
    const table = loadPricingTable({ snapshotPath: path });
    expect(findModel(table, "anthropic/claude-sonnet-5")?.provider).toBe("Anthropic");
    expect(findModel(table, "nope/nope")).toBeNull();
    expect(findModel({ available: false, reason: "x" }, "anthropic/claude-sonnet-5")).toBeNull();
  });
});
