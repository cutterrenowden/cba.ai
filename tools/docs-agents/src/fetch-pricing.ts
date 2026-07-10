/**
 * Standalone CLI: fetch the normalized pricing snapshot and write it to
 * data/pricing-snapshot.json (pass --print to also dump the prompt rendering).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { fetchPricingSnapshot, renderSnapshotForPrompt } from "./pricing.js";

const outFile = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "pricing-snapshot.json");

const snapshot = await fetchPricingSnapshot();
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify(snapshot, null, 2) + "\n");

const counts = Object.entries(snapshot.providers)
  .map(([provider, models]) => `${provider}: ${models.length}`)
  .join(", ");
console.log(`Wrote ${outFile}`);
console.log(`Models per provider: ${counts}; popular: ${snapshot.popular.length}`);

if (process.argv.includes("--print")) {
  console.log("\n" + renderSnapshotForPrompt(snapshot));
}
