/**
 * Typed loader for the JSON fixtures shipped with this package.
 *
 * Fixtures live in packages/contracts/fixtures/*.json. Every fixture embeds
 * `schemaVersion` and must parse against its documented schema (enforced by
 * contracts.test.ts). Frontend code can use these as mock API responses
 * before the backend endpoints are available.
 *
 * This module uses node:fs and is intended for tests and server-side mocks.
 * Browser bundles should import fixture JSON files directly instead.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures");

export function listFixtures(): string[] {
  return readdirSync(fixturesDir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.replace(/\.json$/, ""))
    .sort();
}

export function loadFixture<T = unknown>(name: string): T {
  const path = join(fixturesDir, `${name}.json`);
  return JSON.parse(readFileSync(path, "utf8")) as T;
}
