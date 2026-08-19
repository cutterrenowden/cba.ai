/**
 * YC-demo walkthrough: drive the golden path in a real browser and
 * screenshot every state into .demo-shots/ (gitignored build aid).
 *
 *   pnpm --filter @cba/client exec tsx scripts/demo-walkthrough.ts
 *
 * Assumes the dev server on :3000 and the Meridian seed.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.DEMO_BASE_URL ?? "http://localhost:3000";
const SHOTS = join(__dirname, "..", ".demo-shots");
const EMAIL = "manager@meridian.test";
const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "meridian-demo-2026";

async function main() {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const shot = async (name: string) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: false });
    console.log("shot:", name, "|", page.url());
  };

  await page.goto(`${BASE}/login`);
  await shot("01-login");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForLoadState("networkidle");
  await shot("02-dashboard");

  // Integrations page (the Connect Jira surface)
  await page.goto(`${BASE}/planning/integrations`);
  await page.waitForLoadState("networkidle");
  await shot("03-integrations");

  // Composer
  await page.goto(`${BASE}/planning/analyses/new`);
  await page.waitForLoadState("networkidle");
  await shot("04-composer");

  // Analyses list
  await page.goto(`${BASE}/planning/analyses`);
  await page.waitForLoadState("networkidle");
  await shot("05-analyses-list");

  // Most recent analysis detail (the verify-demo runs created some)
  const hrefs = await page.$$eval('a[href*="/planning/analyses/"]', (els) =>
    els.map((el) => el.getAttribute("href") ?? ""),
  );
  const detail = hrefs.find((h) => h && !h.endsWith("/new") && !h.endsWith("/analyses"));
  if (detail) {
    await page.goto(`${BASE}${detail}`);
    await page.waitForLoadState("networkidle");
    await shot("06-results-top");
    await page.mouse.wheel(0, 1200);
    await shot("07-results-compare");
    await page.mouse.wheel(0, 1400);
    await shot("08-results-lower");
  }

  await browser.close();
  console.log("done ->", SHOTS);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
