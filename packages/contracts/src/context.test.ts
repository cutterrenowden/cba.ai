import { describe, expect, it } from "vitest";

import { TripletSchema } from "./common.js";
import {
  buildCompanyContext,
  COMPLETENESS_WEIGHTS,
  CompanyContextSchema,
  ContextImportSchema,
} from "./context.js";
import { loadFixture } from "./fixtures.js";
import { ResourceProfileSchema } from "./resources.js";
import { SCHEMA_VERSION } from "./version.js";

const NOW = "2026-07-10T00:00:00.000Z";

describe("TripletSchema", () => {
  it("rejects out-of-order triplets", () => {
    expect(TripletSchema.safeParse({ optimistic: 5, expected: 3, pessimistic: 8 }).success).toBe(false);
    expect(TripletSchema.safeParse({ optimistic: 1, expected: 3, pessimistic: 8 }).success).toBe(true);
  });
});

describe("ResourceProfileSchema", () => {
  it("has no field that could name a person", () => {
    const keys = Object.keys(ResourceProfileSchema.shape);
    for (const forbidden of ["name", "email", "person", "employee"]) {
      expect(keys).not.toContain(forbidden);
    }
  });
});

describe("ContextImportSchema", () => {
  it("parses the pilot import template fixture", () => {
    const parsed = ContextImportSchema.safeParse(loadFixture("context-import-template"));
    expect(parsed.success, JSON.stringify(!parsed.success && parsed.error.issues)).toBe(true);
  });

  it("returns structured issues for invalid imports", () => {
    const parsed = ContextImportSchema.safeParse({
      schemaVersion: SCHEMA_VERSION,
      work: { items: [{ description: "missing title" }] },
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(parsed.error.issues[0].path).toContain("title");
  });
});

describe("buildCompanyContext", () => {
  it("completeness weights sum to 1", () => {
    const total = Object.values(COMPLETENESS_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(Math.round(total * 1000) / 1000).toBe(1);
  });

  it("full import scores 1.0 with no missing facts", () => {
    const full = ContextImportSchema.parse(loadFixture("context-import-template"));
    const context = buildCompanyContext(full, NOW);
    expect(context.completenessScore).toBe(1);
    expect(context.missingFacts).toEqual([]);
    expect(context.factMeta["org.goals"].status).toBe("present");
    expect(context.factMeta["org.goals"].provenance).toBe("company_provided");
    expect(CompanyContextSchema.safeParse(context).success).toBe(true);
  });

  it("sparse import lowers completeness deterministically and lists missing facts", () => {
    const sparse = ContextImportSchema.parse({
      schemaVersion: SCHEMA_VERSION,
      work: { items: [{ title: "One task" }] },
    });
    const context = buildCompanyContext(sparse, NOW);
    expect(context.completenessScore).toBe(COMPLETENESS_WEIGHTS["work.items"]);
    expect(context.missingFacts).toContain("org.goals");
    expect(context.missingFacts).toContain("team.resourceProfiles");
    expect(context.factMeta["org.goals"].status).toBe("missing");
    // Missing is never treated as fact: confidence 0.
    expect(context.factMeta["org.goals"].confidence).toBe(0);
  });

  it("is deterministic: same input produces identical JSON", () => {
    const full = ContextImportSchema.parse(loadFixture("context-import-template"));
    const a = JSON.stringify(buildCompanyContext(full, NOW));
    const b = JSON.stringify(buildCompanyContext(full, NOW));
    expect(a).toBe(b);
  });
});

describe("stored context fixtures", () => {
  it("context-complete parses and matches regeneration", () => {
    const fixture = loadFixture("context-complete");
    expect(CompanyContextSchema.safeParse(fixture).success).toBe(true);
    const regenerated = buildCompanyContext(
      ContextImportSchema.parse(loadFixture("context-import-template")),
      NOW,
    );
    expect(fixture).toEqual(JSON.parse(JSON.stringify(regenerated)));
  });

  it("context-missing-fields parses with lowered completeness", () => {
    const fixture = loadFixture<{ completenessScore: number; missingFacts: string[] }>("context-missing-fields");
    expect(CompanyContextSchema.safeParse(fixture).success).toBe(true);
    expect(fixture.completenessScore).toBeLessThan(1);
    expect(fixture.missingFacts.length).toBeGreaterThan(0);
  });

  it("context-contradictory keeps both conflicting values", () => {
    const fixture = loadFixture<{
      contradictoryFacts: string[];
      factMeta: Record<string, { status: string; contradictions?: unknown[] }>;
    }>("context-contradictory");
    expect(CompanyContextSchema.safeParse(fixture).success).toBe(true);
    expect(fixture.contradictoryFacts).toContain("team.mentorCapacity");
    const meta = fixture.factMeta["team.mentorCapacity"];
    expect(meta.status).toBe("contradictory");
    expect(meta.contradictions).toHaveLength(2);
  });
});
