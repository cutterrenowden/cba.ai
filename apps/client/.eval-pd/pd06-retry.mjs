import { chromium } from "@playwright/test";
const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad/pd-state.json";
const id = process.argv[2];
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
for (let i = 0; i < 5; i++) {
  const t0 = Date.now();
  try {
    await page.goto(`${BASE}/planning/analyses/${id}`, { timeout: 150000 });
    const t = await page.innerText("body");
    console.log(`attempt ${i} ms=${Date.now() - t0} len=${t.length} head="${t.slice(0, 120).replace(/\n/g, " / ")}"`);
    if (t.length > 500 && !/Runtime Error|Jest worker/.test(t)) { console.log("OK"); break; }
  } catch (e) {
    console.log(`attempt ${i} ERR ${String(e).slice(0, 120)}`);
  }
  await page.waitForTimeout(3000);
}
await browser.close();
