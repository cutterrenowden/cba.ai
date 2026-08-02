import { chromium } from "@playwright/test";
const BASE = "http://localhost:3111";
const SS = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval-vpe/state.json";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 1000 }, storageState: SS });
const page = await ctx.newPage();

for (const path of ["/planning/capacity", "/settings", "/planning"]) {
  try {
    const t = Date.now();
    await page.goto(BASE + path, { timeout: 180000 });
    await page.waitForLoadState("domcontentloaded");
    console.log(`=== ${path} (${Date.now() - t}ms) url=${page.url()} ===`);
    console.log((await page.innerText("body")).slice(0, 4000));
  } catch (e) { console.log(`=== ${path} ERROR ${e.message.slice(0,200)}`); }
}
await browser.close();
