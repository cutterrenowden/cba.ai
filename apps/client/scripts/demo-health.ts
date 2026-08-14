/** Read-only pre-recording health probe: server up, demo flag active
 * (prefill rendered), pre-connect state intact. Never mutates anything. */
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const LOG = join(__dirname, "..", ".demo-shots", "health.log");

async function main() {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto("http://localhost:3000/login");
  await p.fill('input[type="email"]', "admin@meridian.test");
  await p.fill('input[type="password"]', "meridian-demo-2026");
  await p.click('button[type="submit"]');
  await p.waitForLoadState("networkidle");
  await p.goto("http://localhost:3000/planning/integrations");
  await p.waitForLoadState("networkidle");
  const prefill = await p.locator("#baseUrl").inputValue().catch(() => "(no form)");
  const connectVisible = await p
    .getByRole("button", { name: /^connect/i })
    .first()
    .isVisible()
    .catch(() => false);
  writeFileSync(LOG, `prefill: ${prefill} | connect visible: ${connectVisible}\n`);
  await b.close();
}
main().catch((error) => {
  writeFileSync(LOG, `FAILED ${error.message}\n`);
  process.exit(1);
});
