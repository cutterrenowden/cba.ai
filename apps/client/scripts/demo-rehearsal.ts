/**
 * FULL RECORDING REHEARSAL: click the entire golden path in a real browser
 * from a fresh seed, screenshotting every beat. Logs to a file (stdout
 * pipes are unreliable in this environment).
 *
 *   1. login (admin)                 -> 20-login.png
 *   2. integrations, prefilled form  -> 21-connect-form.png
 *   3. Connect Jira (one click)      -> 22-connected.png
 *   4. Sync (imports 24)             -> 23-synced.png
 *   5. composer, From Jira tab       -> 24-composer-jira.png
 *   6. select all 24, constraints    -> 25-composer-ready.png
 *   7. Analyze                       -> 26-analyzing.png (progress state)
 *   8. results                       -> 27-results-hero.png, 28-approaches.png
 *   9. edit budget -> 45000          -> 29-edit-budget.png
 *  10. recompute                     -> 30-recomputed.png
 */
import { chromium } from "@playwright/test";
import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = "http://localhost:3000";
const DIR = join(__dirname, "..", ".demo-shots");
const LOG = join(DIR, "rehearsal.log");
const log = (line: string) => appendFileSync(LOG, `${line}\n`);

async function main() {
  writeFileSync(LOG, "");
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const shot = async (name: string) => {
    await page.waitForTimeout(350);
    await page.screenshot({ path: join(DIR, `${name}.png`) });
    log(`${name} @ ${page.url()}`);
  };

  await page.goto(`${BASE}/login`);
  await page.fill('input[type="email"]', "admin@meridian.test");
  await page.fill('input[type="password"]', "meridian-demo-2026");
  await shot("20-login");
  await page.click('button[type="submit"]');
  await page.waitForLoadState("networkidle");

  // The golden path ENTERS through the dashboard project card.
  await page.goto(`${BASE}/dashboard`);
  await page.waitForLoadState("networkidle");
  await shot("20b-dashboard-card");
  await page.getByRole("link", { name: /^connect jira$/i }).first().click();
  await page.waitForLoadState("networkidle");
  await shot("21-connect-form");
  await page.getByRole("button", { name: /^connect/i }).first().click();
  await page.waitForLoadState("networkidle");
  await shot("22-connected");

  const syncButton = page.getByRole("button", { name: /sync/i }).first();
  await syncButton.click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
  await shot("23-synced");

  await page.goto(`${BASE}/planning/analyses/new`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /from jira/i }).first().click();
  await page.waitForTimeout(500);
  await shot("24-composer-jira");

  const selectAll = page.getByRole("button", { name: /select all/i }).or(page.getByLabel(/select all/i));
  if (await selectAll.count()) {
    await selectAll.first().click();
  } else {
    for (const box of await page.locator('input[type="checkbox"]').all()) {
      if (!(await box.isChecked())) await box.check();
    }
  }
  const goal = page.locator('textarea[name="goal"], input[name="goal"]').first();
  if (await goal.count()) {
    await goal.fill("Q4 Platform Modernization - retire the legacy monolith before the holiday freeze.");
  }
  const budget = page.locator('input[name="budgetUsd"]').first();
  if (await budget.count()) await budget.fill("90000");
  const deadline = page.locator('input[name="deadlineWeeks"]').first();
  if (await deadline.count()) await deadline.fill("22");
  await shot("25-composer-ready");

  await page.getByRole("button", { name: /generate scenarios/i }).first().click();
  await page.waitForTimeout(900);
  await shot("26-analyzing");
  await page.waitForURL(/\/planning\/analyses\/(?!new)[a-z0-9]+/i, { timeout: 60_000 });
  // Wait for the completed view (the hero renders "Recommended").
  await page.getByText(/recommended/i).first().waitFor({ timeout: 90_000 });
  await page.waitForLoadState("networkidle");
  await shot("27-results-hero");
  const strip = page.getByTestId("execution-approaches");
  if (await strip.count()) {
    await strip.scrollIntoViewIfNeeded();
    await shot("28-approaches");
  } else {
    log("WARN: approaches strip missing");
  }

  // Edit inputs (the PRIMARY panel): budget -> 45,000, then recompute.
  const editBudget = page.locator("#edit-budget");
  await editBudget.scrollIntoViewIfNeeded();
  await editBudget.fill("45000");
  await shot("29-edit-budget");
  const panel = page.locator("form", { has: editBudget }).first();
  await panel.getByRole("button", { name: /recompute|update|apply/i }).first().click();
  await page.waitForURL(/recomputed=1/, { timeout: 90_000 });
  await page.getByText(/recommended/i).first().waitFor({ timeout: 90_000 });
  await page.waitForLoadState("networkidle");
  await shot("30-recomputed");

  await b.close();
  log("REHEARSAL COMPLETE");
}
main().catch((error) => { log(`FAILED: ${error.message}`); process.exit(1); });
