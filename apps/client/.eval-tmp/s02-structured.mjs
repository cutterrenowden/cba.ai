import { chromium } from "@playwright/test";
import fs from "fs";
const BASE = "http://localhost:3111";
const SP = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad";
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL: BASE, storageState: SP + "/state-3111.json" });
page.setDefaultNavigationTimeout(180000); page.setDefaultTimeout(120000);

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
const t0 = Date.now();
await page.getByRole("button", { name: /generate scenarios/i }).click();
await page.waitForURL(u => /\/planning\/analyses\//.test(u.pathname) && !u.pathname.endsWith("/new"), { timeout: 180000 });
console.log("SUBMIT->RESULT ms:", Date.now() - t0);
console.log("URL:", page.url());
// wait for completion text
await page.waitForTimeout(3000);
for (let i = 0; i < 40; i++) {
  const t = await page.innerText("body");
  if (!/in progress|analyzing|working|generating/i.test(t.slice(0, 3000))) break;
  await page.waitForTimeout(3000);
  await page.reload();
}
console.log("TOTAL to visible-complete ms:", Date.now() - t0);
fs.writeFileSync(SP + "/s1-url.txt", page.url());

// DEFAULT VIEW TEXT excluding closed <details>
const visible = await page.evaluate(() => {
  const clone = document.body.cloneNode(true);
  clone.querySelectorAll("details").forEach(d => {
    if (!d.open) {
      const s = d.querySelector("summary");
      d.innerHTML = s ? "<summary>" + s.innerHTML + "</summary>" : "";
    }
  });
  document.body.appendChild(clone);
  const t = clone.innerText;
  clone.remove();
  return t;
});
fs.writeFileSync(SP + "/s1-default-view.txt", visible);
console.log("===== DEFAULT VIEW (closed details collapsed) =====");
console.log(visible);
console.log("===== WORD COUNT:", visible.split(/\s+/).filter(Boolean).length);

// list all details summaries
const dets = await page.$$eval("details", ds => ds.map(d => ({ open: d.open, summary: d.querySelector("summary")?.innerText })));
console.log("===== DETAILS =====");
console.log(JSON.stringify(dets, null, 1));
await browser.close();
