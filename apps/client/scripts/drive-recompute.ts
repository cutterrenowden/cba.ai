/** Recompute the latest analysis at a lower budget; log to a file. */
import { chromium } from "@playwright/test";
import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { prisma } from "@cba/db";

const BASE = "http://localhost:3000";
const LOG = join(__dirname, "..", ".demo-shots", "recompute.log");
const BUDGET = Number(process.env.DEMO_RECOMPUTE_BUDGET ?? 45_000);

async function main() {
  writeFileSync(LOG, "");
  const row = await prisma.planningAnalysis.findFirst({
    where: { parentId: null },
    orderBy: { createdAt: "desc" },
  });
  await prisma.$disconnect();
  if (!row) throw new Error("no analysis");

  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(`${BASE}/login`);
  await p.fill('input[type="email"]', "admin@meridian.test");
  await p.fill('input[type="password"]', "meridian-demo-2026");
  await p.click('button[type="submit"]');
  await p.waitForLoadState("networkidle");
  const response = await p.request.post(`${BASE}/api/v1/analyses/${row.id}/recompute`, {
    data: { overrides: { budgetUsd: BUDGET } },
  });
  const analysis = (await response.json()).data;
  appendFileSync(LOG, `status ${response.status()} recommended: ${analysis?.scenarioSet?.recommendedPlanId}\n`);
  for (const candidate of analysis?.scenarioSet?.candidates ?? []) {
    const marker = candidate.id === analysis.scenarioSet.recommendedPlanId ? "*" : " ";
    appendFileSync(LOG, ` ${marker} ${candidate.id} $${Math.round(candidate.cost.total.expected)} ${candidate.durationWeeks.expected}w\n`);
  }
  await b.close();
}
main().catch((error) => { appendFileSync(LOG, `FAILED ${error.message}\n`); process.exit(1); });
