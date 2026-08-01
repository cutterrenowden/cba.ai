// Back-to-backlog prefill, browser Back, and delete flow on a disposable what-if version
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const KEEP = "cms9speea0017sf88mrjea8st";   // original structured analysis
const DISPOSABLE = "cms9tgjna008bsf88ih99tg0u"; // s02-retry duplicate — safe to delete
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.setDefaultTimeout(60000);

// 1. Back to backlog from the kept analysis
await page.goto(`${BASE}/planning/analyses/${KEEP}`);
await page.waitForTimeout(1500);
await page.getByRole("link", { name: /back to backlog/i }).click();
await page.waitForTimeout(2500);
console.log("back-to-backlog URL:", page.url());
const nb = await page.innerText("body");
console.log("goal field value:", await page.locator("#goal").inputValue().catch(() => "(no #goal)"));
const t0 = await page.locator("#item-title-0").inputValue().catch(() => "(none)");
const t2 = await page.locator("#item-title-2").inputValue().catch(() => "(none)");
const d2 = await page.locator("#item-depends-2").inputValue().catch(() => "(none)");
const l2 = await page.locator("#item-labels-2").inputValue().catch(() => "(none)");
console.log("item0 title:", t0, "| item2 title:", t2, "| item2 labels:", l2, "| item2 depends:", d2);
console.log("budget:", await page.locator("#budgetUsd").inputValue().catch(() => "?"), "deadline:", await page.locator("#deadlineWeeks").inputValue().catch(() => "?"));
console.log("prefill banner lines:", nb.split("\n").filter(l => /prefill|loaded from|based on|from analysis|editing/i.test(l)).slice(0, 4).join(" | "));

// 2. browser Back returns to analysis
await page.goBack();
await page.waitForTimeout(2000);
console.log("after goBack URL:", page.url());
console.log("page has RECOMMENDED PLAN:", /RECOMMENDED PLAN/.test(await page.innerText("body")));

// 3. delete the disposable analysis
await page.goto(`${BASE}/planning/analyses/${DISPOSABLE}`);
await page.waitForTimeout(2000);
page.once("dialog", async d => { console.log("native dialog:", d.type(), d.message().slice(0, 200)); await d.accept(); });
await page.getByRole("button", { name: /delete analysis/i }).click();
await page.waitForTimeout(1500);
// maybe an in-page confirm appears
const confirmBtn = page.getByRole("button", { name: /confirm|yes, delete|delete permanently|delete anyway/i });
if (await confirmBtn.count()) {
  console.log("in-page confirm found:", await confirmBtn.first().textContent());
  await confirmBtn.first().click();
}
await page.waitForTimeout(3000);
console.log("after delete URL:", page.url());
const after = await page.innerText("body");
console.log("after-delete banner:", after.split("\n").filter(l => /delet|removed|gone/i.test(l)).slice(0, 5).join(" | "));

// 4. revisit deleted URL directly
await page.goto(`${BASE}/planning/analyses/${DISPOSABLE}`);
await page.waitForTimeout(2000);
console.log("revisit deleted URL:", page.url());
console.log((await page.innerText("body")).slice(0, 900));
await browser.close();
