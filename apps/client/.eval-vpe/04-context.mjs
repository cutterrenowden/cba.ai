import { chromium } from "@playwright/test";
const BASE = "http://localhost:3111";
const SS = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval-vpe/state.json";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 1000 }, storageState: SS });
const page = await ctx.newPage();
await page.goto(BASE + "/settings", { timeout: 180000, waitUntil: "domcontentloaded" });
await page.getByRole("link", { name: /company context/i }).click();
await page.waitForLoadState("domcontentloaded", { timeout: 300000 });
await page.waitForTimeout(2000);
console.log("URL:", page.url());
console.log(await page.innerText("body"));
// expand details
const d = await page.locator("details").count();
console.log("details count:", d);
await browser.close();
