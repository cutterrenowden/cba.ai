/**
 * Regenerates derived fixtures from the schemas' own pure functions so
 * fixtures are guaranteed to match real behavior. Hand-authored seed
 * fixtures (e.g. context-import-template.json, error-*.json) are inputs and
 * are never overwritten.
 *
 * Run: pnpm --filter @cba/contracts fixtures:regen
 * Review the git diff after running.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildCompanyContext,
  ContextImportSchema,
  type CompanyContext,
} from "../src/context.js";
import { SCHEMA_VERSION } from "../src/version.js";

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures");

/** Fixed timestamp keeps regeneration deterministic. */
const FIXED_NOW = "2026-07-10T00:00:00.000Z";

function readFixture<T>(name: string): T {
  return JSON.parse(readFileSync(join(fixturesDir, `${name}.json`), "utf8")) as T;
}

function writeFixture(name: string, value: unknown): void {
  writeFileSync(join(fixturesDir, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
  console.log(`wrote ${name}.json`);
}

// context-complete: the full import template converted to stored shape.
const importTemplate = ContextImportSchema.parse(readFixture("context-import-template"));
const complete = buildCompanyContext(importTemplate, FIXED_NOW);
writeFixture("context-complete", complete);

// context-missing-fields: a sparse pilot import (work items only).
const sparseImport = ContextImportSchema.parse({
  schemaVersion: SCHEMA_VERSION,
  work: {
    items: [
      {
        title: "Migrate report exports to the new PDF service",
        description: "Replace wkhtmltopdf with the managed rendering service.",
        securitySensitivity: "low",
      },
    ],
  },
});
writeFixture("context-missing-fields", buildCompanyContext(sparseImport, FIXED_NOW));

// context-contradictory: complete context where mentor capacity conflicts
// between a company-provided value and an integration-imported one. Both
// values are kept; the engine will use the more conservative for math.
const contradictory: CompanyContext = structuredClone(complete);
contradictory.factMeta["team.mentorCapacity"] = {
  provenance: "company_provided",
  status: "contradictory",
  confidence: 0.5,
  asOf: FIXED_NOW,
  contradictions: [
    { valueJson: "8", source: "context import 2026-07-10" },
    { valueJson: "3", source: "hris sync 2026-07-09" },
  ],
};
contradictory.contradictoryFacts = ["team.mentorCapacity"];
writeFixture("context-contradictory", contradictory);
