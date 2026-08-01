// Scenario 1: structured run, security item + depends-on chain, tight deadline+budget
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);

await page.goto(BASE + "/planning/analyses/new");
await page.getByLabel("Goal").fill(`EVAL planning-engine-reviewer structured sec-chain ${Date.now()}`);
await page.getByRole("button", { name: "Structured items" }).click();

const items = [
  { t: "Payments database schema", h: "40", l: "backend", d: "" },
  { t: "Payment processing API", h: "60", l: "backend", d: "Payments database schema" },
  { t: "Role-based access control", h: "30", l: "security, backend", d: "Payment processing API" },
  { t: "Checkout UI", h: "50", l: "frontend", d: "Payment processing API" },
  { t: "Marketing landing page", h: "24", l: "frontend", d: "" },
];
for (let i = 0; i < items.length; i++) {
  if (i > 0) await page.getByRole("button", { name: "Add work item" }).click();
  await page.locator(`#item-title-${i}`).fill(items[i].t);
  await page.locator(`#item-hours-${i}`).fill(items[i].h);
  await page.locator(`#item-labels-${i}`).fill(items[i].l);
  if (items[i].d) await page.locator(`#item-depends-${i}`).fill(items[i].d);
}
await page.getByLabel(/budget/i).fill("40000");
await page.getByLabel(/deadline/i).fill("6");
await page.getByLabel(/risk tolerance/i).selectOption("medium");

const t0 = Date.now();
await page.getByRole("button", { name: /generate scenarios/i }).click();
await page.waitForURL(u => /planning\/analyses\/(?!new)[a-z0-9-]+/i.test(String(u)), { timeout: 120000 });
console.log("ANALYSIS URL:", page.url(), "reached in", Date.now() - t0, "ms");
// wait for results to render (structured should be fast)
await page.waitForTimeout(4000);

// expand every <details>
for (let round = 0; round < 5; round++) {
  const closed = page.locator("details:not([open]) > summary");
  const n = await closed.count();
  if (n === 0) break;
  for (let i = 0; i < n; i++) {
    try { await closed.nth(0).click({ timeout: 3000 }); } catch {}
    await page.waitForTimeout(150);
  }
}
await page.waitForTimeout(500);

console.log("----- FULL PAGE TEXT (all details expanded) -----");
console.log(await page.innerText("body"));
console.log("----- END -----");
console.log("FINAL URL:", page.url());
await browser.close();
