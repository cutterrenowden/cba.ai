import { chromium } from "@playwright/test";
import fs from "node:fs";
const BASE = "http://localhost:3111";
const SS = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval-vpe/state.json";
const OUT = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval-vpe/out";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 1200 }, storageState: SS });
const page = await ctx.newPage();

const GOAL = `VPE structured six ${Date.now()}`;
await page.goto(BASE + "/planning/analyses/new", { timeout: 300000, waitUntil: "domcontentloaded" });
for (let i = 0; i < 30; i++) {
  await page.getByRole("button", { name: "Structured items" }).click();
  await page.waitForTimeout(1000);
  if (await page.locator("#item-title-0").count()) break;
}
await page.getByLabel("Goal").fill(GOAL);
await page.waitForTimeout(400);
console.log("title0 present:", await page.locator("#item-title-0").count());

const items = [
  ["Design portal v2 information architecture", "40", "design", ""],
  ["Build customer portal API", "120", "backend,api", ""],
  ["Implement SSO and role-based access control", "80", "security,auth", ""],
  ["Build portal UI shell", "90", "frontend", "Build customer portal API"],
  ["Migrate legacy customer data", "60", "data,migration", ""],
  ["QA regression suite for portal v2", "50", "qa", "Build portal UI shell"],
];

for (let i = 0; i < items.length; i++) {
  if (i > 0) { await page.getByRole("button", { name: "Add work item" }).click(); await page.waitForTimeout(150); }
  const [t, h, l, d] = items[i];
  await page.locator(`#item-title-${i}`).fill(t);
  await page.locator(`#item-hours-${i}`).fill(h);
  await page.locator(`#item-labels-${i}`).fill(l);
  if (d) await page.locator(`#item-depends-${i}`).fill(d);
}
await page.locator("#budgetUsd").fill("250000");
await page.locator("#deadlineWeeks").fill("12");
await page.locator("#riskTolerance").selectOption("medium");

await page.screenshot({ path: OUT + "/s1-form.png", fullPage: true });

const t0 = Date.now();
await page.getByRole("button", { name: /generate scenarios/i }).click();
await page.waitForURL(/planning\/analyses\/[a-z0-9-]+/i, { timeout: 300000 });
console.log("nav to analysis ms:", Date.now() - t0, page.url());

// wait until result renders (poll for a stable completed signal)
let last = "";
for (let i = 0; i < 60; i++) {
  await page.waitForTimeout(2000);
  const txt = await page.innerText("body");
  if (/generating|in progress|working|analyzing|progress/i.test(txt) && !/recommend/i.test(txt)) { last = txt; continue; }
  last = txt;
  if (/recommend/i.test(txt)) break;
}
console.log("total ms to result:", Date.now() - t0);
fs.writeFileSync(OUT + "/s1-url.txt", page.url());
fs.writeFileSync(OUT + "/s1-full.txt", last, "utf8");
console.log("=== FULL BODY TEXT ===");
console.log(last);
await page.screenshot({ path: OUT + "/s1-result.png", fullPage: true });
await browser.close();
