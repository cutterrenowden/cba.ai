import { chromium } from "@playwright/test";
import fs from "fs";
const BASE = "http://localhost:3111";
const SP = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad";
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL: BASE, storageState: SP + "/state-3111.json" });
page.setDefaultNavigationTimeout(180000); page.setDefaultTimeout(120000);
page.on("console", m => console.log("CONSOLE:", m.type(), m.text().slice(0,300)));
page.on("pageerror", e => console.log("PAGEERROR:", String(e).slice(0,300)));
page.on("requestfailed", r => console.log("REQFAIL:", r.url().slice(0,150), r.failure()?.errorText));

const GOAL = `PLANENGINE structured secchain ${Date.now()}`;
await page.goto(BASE + "/planning/analyses/new");
await page.getByLabel("Goal").fill(GOAL);
await page.getByRole("button", { name: "Structured items" }).click();
const items = [
  ["Design customer data model", "40", "backend, data", ""],
  ["Build ingestion API", "80", "backend, api", "Design customer data model"],
  ["Implement SSO and encrypted credential storage", "60", "security, auth", "Build ingestion API"],
  ["Build reporting dashboard UI", "70", "frontend", "Implement SSO and encrypted credential storage"],
  ["Write customer onboarding docs", "24", "docs", ""],
];
for (let i = 0; i < items.length; i++) {
  if (i > 0) await page.getByRole("button", { name: "Add work item" }).click();
  await page.locator(`#item-title-${i}`).fill(items[i][0]);
  await page.locator(`#item-hours-${i}`).fill(items[i][1]);
  await page.locator(`#item-labels-${i}`).fill(items[i][2]);
  if (items[i][3]) await page.locator(`#item-depends-${i}`).fill(items[i][3]);
}
await page.locator("#budgetUsd").fill("60000");
await page.locator("#deadlineWeeks").fill("6");
await page.locator("#riskTolerance").selectOption({ label: "Medium" });
console.log("GOAL:", GOAL);
const t0 = Date.now();
await page.getByRole("button", { name: /generate scenarios/i }).click();
for (let i = 0; i < 12; i++) {
  await page.waitForTimeout(5000);
  console.log(`t=${Date.now()-t0}ms url=${page.url()}`);
  const t = await page.innerText("body");
  const tail = t.split("\n").filter(l => l.trim()).slice(-12).join(" | ");
  console.log("  tail:", tail.slice(0, 400));
  if (!page.url().endsWith("/new")) break;
}
fs.writeFileSync(SP + "/s1-url.txt", page.url());
console.log("FINAL URL:", page.url());
console.log(await page.innerText("body"));
await browser.close();
