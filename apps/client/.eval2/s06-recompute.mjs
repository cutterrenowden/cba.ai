// Recompute with deadline 8 via Edit inputs; verify linked version and updated numbers
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const ID = "cms9speea0017sf88mrjea8st";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.setDefaultTimeout(90000);

await page.goto(`${BASE}/planning/analyses/${ID}`);
await page.waitForTimeout(2000);
await page.evaluate(() => document.querySelectorAll("details:not([open])").forEach(d => { d.open = true; }));

await page.locator("#edit-deadline").fill("8");
const t0 = Date.now();
await page.getByRole("button", { name: /recompute with these changes/i }).click();
// wait for navigation to a new analysis id or in-place update
let newUrl = "";
try {
  await page.waitForURL(u => String(u).includes("/planning/analyses/") && !String(u).includes(ID), { timeout: 60000 });
  newUrl = page.url();
} catch {
  newUrl = page.url() + " (no navigation)";
}
console.log("RECOMPUTE result URL:", newUrl, "after", Date.now() - t0, "ms");
await page.waitForTimeout(2500);
await page.evaluate(() => document.querySelectorAll("details:not([open])").forEach(d => { d.open = true; }));
await page.waitForTimeout(400);

const body = await page.innerText("body");
console.log("----- NEW VERSION PAGE (first 7000) -----");
console.log(body.slice(0, 7000));
console.log("----- lines mentioning version/linked/previous/deadline -----");
console.log(body.split("\n").filter(l => /version|linked|previous|deadline|derived|earlier/i.test(l)).join("\n"));
await browser.close();
