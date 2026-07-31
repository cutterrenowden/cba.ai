/**
 * Retention enforcement runner.
 *
 * Deletes content older than each company's `AdminSettings.retentionDays`
 * (analyses + their subtrees, audit logs, sync runs, LLM cache). Safe to run
 * repeatedly; idempotent once data is within the window.
 *
 * Intended to be invoked on a schedule by deployment infrastructure (e.g. a
 * daily cron / scheduled job). It is NOT wired to any in-app timer — that is
 * deliberate infra work documented in the trust materials.
 *
 * Run (DATABASE_URL pointing at the target environment):
 *   pnpm --filter @cba/api retention:run
 */
import { prisma } from "@cba/db";

import { enforceRetentionAllCompanies } from "../src/deletion";

async function main(): Promise<void> {
  const results = await enforceRetentionAllCompanies();
  const totals = results.reduce(
    (acc, r) => ({
      analyses: acc.analyses + r.analysesDeleted,
      audit: acc.audit + r.auditLogsDeleted,
      sync: acc.sync + r.syncRunsDeleted,
      cache: acc.cache + r.cacheEntriesDeleted,
    }),
    { analyses: 0, audit: 0, sync: 0, cache: 0 },
  );
  console.info(
    JSON.stringify({
      at: "retention",
      companies: results.length,
      deleted: totals,
      time: new Date().toISOString(),
    }),
  );
}

main()
  .catch((err) => {
    console.error("[retention] failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
