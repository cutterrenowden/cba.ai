/** Create the demo analysis via the real HTTP API and log to a FILE. */
import { chromium } from "@playwright/test";
import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = "http://localhost:3000";
const LOG = join(__dirname, "..", ".demo-shots", "drive-analyze.log");
const log = (line: string) => appendFileSync(LOG, line + "\n");

async function main() {
  writeFileSync(LOG, "");
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(`${BASE}/login`);
  await p.fill('input[type="email"]', "admin@meridian.test");
  await p.fill('input[type="password"]', "meridian-demo-2026");
  await p.click('button[type="submit"]');
  await p.waitForLoadState("networkidle");

  const keys = Array.from({ length: 24 }, (_, i) => `MER-${i + 1}`);
  const created = await p.request.post(`${BASE}/api/v1/analyses`, {
    data: {
      goal: "Q4 Platform Modernization - retire the legacy monolith before the holiday freeze.",
      workItemSource: { provider: "jira", externalKeys: keys },
      constraints: { budgetUsd: 90_000, deadlineWeeks: 22, riskTolerance: "low" },
    },
  });
  const text = await created.text();
  log(`create: ${created.status()} ${text.slice(0, 400)}`);
  const id = JSON.parse(text)?.data?.id;
  if (!id) throw new Error("no id");

  for (let i = 0; i < 60; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const got = await p.request.get(`${BASE}/api/v1/analyses/${id}`);
    const analysis = (await got.json()).data;
    if (analysis.status !== "running") {
      log(`final: ${analysis.status} recommended: ${analysis.scenarioSet?.recommendedPlanId}`);
      for (const candidate of analysis.scenarioSet?.candidates ?? []) {
        const marker = candidate.id === analysis.scenarioSet.recommendedPlanId ? "*" : " ";
        log(` ${marker} ${candidate.id} $${Math.round(candidate.cost.total.expected)} ${candidate.durationWeeks.expected}w`);
      }
      log(`analysisId: ${id}`);
      break;
    }
    if (i === 59) log("TIMEOUT still running");
  }
  await b.close();
}
main().catch((error) => { log(`FAILED: ${error.message}`); process.exit(1); });
