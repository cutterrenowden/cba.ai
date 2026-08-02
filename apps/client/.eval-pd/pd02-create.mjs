import { chromium } from "@playwright/test";
const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad/pd-state.json";

const KIND = process.argv[2] ?? "viable"; // viable | overtarget
const stamp = Date.now();
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();

await page.goto(BASE + "/planning/analyses/new", { timeout: 120000 });
const goal = KIND === "viable"
  ? `PD-VIABLE ${stamp} Launch customer self-serve billing portal`
  : `PD-OVER ${stamp} Rebuild the whole payments platform before Q4`;
await page.getByLabel("Goal").fill(goal);
await page.getByRole("button", { name: "Structured items" }).click();

const items = KIND === "viable"
  ? [
      ["Billing API endpoints", "120"],
      ["Self-serve portal UI", "90"],
      ["Invoice PDF generation", "60"],
      ["Payment provider integration", "80"],
      ["Access control for billing admins", "50"],
    ]
  : [
      ["Payments ledger rewrite", "900"],
      ["Card vault migration", "700"],
      ["Merchant onboarding flows", "620"],
      ["Fraud scoring service", "560"],
      ["Settlement and reconciliation engine", "800"],
      ["Compliance reporting exports", "420"],
      ["Customer-facing payments dashboard", "480"],
    ];

for (let i = 0; i < items.length; i++) {
  if (i > 0) await page.getByRole("button", { name: "Add work item" }).click();
  await page.locator(`#item-title-${i}`).fill(items[i][0]);
  await page.locator(`#item-hours-${i}`).fill(items[i][1]);
}

if (KIND === "viable") {
  await page.locator("#budgetUsd").fill("140000");
  await page.locator("#deadlineWeeks").fill("16");
} else {
  await page.locator("#budgetUsd").fill("120000");
  await page.locator("#deadlineWeeks").fill("8");
}
const t0 = Date.now();
await page.getByRole("button", { name: /generate scenarios/i }).click();
await page.waitForURL((u) => /\/planning\/analyses\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith("/new"), { timeout: 180000 });
console.log(KIND, "URL:", page.url(), "submit->url ms:", Date.now() - t0);

// wait for completion
for (let i = 0; i < 60; i++) {
  const txt = await page.innerText("body");
  if (!/in progress|analyzing|working|queued|Reading|progress/i.test(txt) || /Recommended|RECOMMEND/i.test(txt)) break;
  await page.waitForTimeout(2000);
}
console.log("settled ms:", Date.now() - t0);
console.log("FINAL URL:", page.url());
await browser.close();
