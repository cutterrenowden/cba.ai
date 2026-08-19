/** Probe: a missing-analysis GET must return JSON, never an HTML page. */
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const LOG = join(__dirname, "..", ".demo-shots", "api-check.log");

async function main() {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto("http://localhost:3000/login");
  await p.fill('input[type="email"]', "admin@meridian.test");
  await p.fill('input[type="password"]', "meridian-demo-2026");
  await p.click('button[type="submit"]');
  await p.waitForLoadState("networkidle");
  const response = await p.request.get(
    "http://localhost:3000/api/v1/analyses/cmss94eee00afsfowlskd7djk",
  );
  const text = await response.text();
  writeFileSync(LOG, `status ${response.status()} | body: ${text.slice(0, 200)}\n`);
  await b.close();
}
main().catch((error) => {
  writeFileSync(LOG, `FAILED ${error.message}\n`);
  process.exit(1);
});
