/**
 * THE PUBLIC-DATA REGISTRY, AND WHAT STANDS BETWEEN IT AND BEING USED.
 *
 *   pnpm --filter @cba/evals run public-data:report
 *
 * Prints every registered source with its licence state, its evidence tier,
 * what it publishes field by field, why nothing may be imported from it yet,
 * and the exact documents somebody has to read to change that.
 *
 * The report exists because "we researched public agent data" is a claim, and
 * a list of URLs with a verification state beside each one is a fact.
 */
import {
  PUBLIC_DATA_FIELDS,
  sourceImportBlockers,
  type PublicDataField,
} from "@cba/contracts";

import {
  PUBLIC_DATA_SOURCES,
  VERIFIED_ON,
  registryStatus,
  verificationStepsFor,
} from "../src/public-data/index";

function main(): void {
  const status = registryStatus();

  process.stdout.write(
    [
      "",
      "=".repeat(78),
      "PUBLIC SOFTWARE-AGENT RUN DATA — SOURCE REGISTRY",
      "=".repeat(78),
      `  sources: ${status.sourceCount}    verified: ${status.verifiedCount}    importable: ${status.importableCount}    blocked: ${status.blockedCount}`,
      `  verified against primary artifacts on ${VERIFIED_ON}`,
      "",
      `  ${status.claim}`,
      "",
    ].join("\n"),
  );

  for (const source of PUBLIC_DATA_SOURCES) {
    process.stdout.write(`\n${"-".repeat(78)}\n${source.name}  [${source.id}]\n${"-".repeat(78)}\n`);
    process.stdout.write(`  url:        ${source.url}\n`);
    if (source.paperUrl) process.stdout.write(`  paper:      ${source.paperUrl}\n`);
    process.stdout.write(
      `  licence:    ${source.license.identifier} (${source.license.verification}); permits reuse: ${
        source.license.permitsReuse === null ? "UNKNOWN" : source.license.permitsReuse
      }\n`,
    );
    process.stdout.write(`  framework:  ${source.agentFramework}\n`);
    process.stdout.write(`  tier:       ${source.evidenceTier}\n`);
    process.stdout.write(`  adapter:    ${source.adapterStatus}\n`);

    const perTask = PUBLIC_DATA_FIELDS.filter(
      (field: PublicDataField) => source.fieldAvailability[field] === "per_task",
    );
    const aggregate = PUBLIC_DATA_FIELDS.filter(
      (field: PublicDataField) => source.fieldAvailability[field] === "aggregate_only",
    );
    const unknown = PUBLIC_DATA_FIELDS.filter(
      (field: PublicDataField) => source.fieldAvailability[field] === "unknown",
    );
    process.stdout.write(`  per task:   ${perTask.join(", ") || "(none)"}\n`);
    if (aggregate.length > 0) {
      process.stdout.write(
        `  AGGREGATE ONLY (never a per-task label): ${aggregate.join(", ")}\n`,
      );
    }
    if (unknown.length > 0) process.stdout.write(`  unknown:    ${unknown.join(", ")}\n`);

    process.stdout.write("  blocked because:\n");
    for (const reason of sourceImportBlockers(source)) {
      process.stdout.write(`    - ${reason}\n`);
    }
    if (source.adapterBlockedReason) {
      process.stdout.write(`    - ${source.adapterBlockedReason}\n`);
    }

    const steps = verificationStepsFor(source.id);
    if (steps.length > 0) {
      process.stdout.write("  read:\n");
      for (const step of steps) {
        process.stdout.write(`    ${step.url}\n      -> ${step.finding}\n`);
      }
    }
  }

  process.stdout.write(
    [
      "",
      "=".repeat(78),
      `  Every licence and every field claim above was read from the artifact on`,
      `  ${VERIFIED_ON}. Re-read before relying on it: dataset cards are revised,`,
      "  repositories are restructured, and one of the URLs above already stopped",
      "  resolving between the registry being written and being verified.",
      "",
    ].join("\n"),
  );
}

main();
