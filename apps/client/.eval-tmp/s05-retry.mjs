import { chromium } from "@playwright/test";
const BASE = "http://localhost:3111";
const SP = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad";
const ID = process.env.EVAL_ID;
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL: BASE, storageState: SP + "/state-3111.json" });
page.setDefaultNavigationTimeout(180000);
for (let i = 0; i < 5; i++) {
  const t0 = Date.now();
  const r = await page.goto(`${BASE}/planning/analyses/${ID}`, { waitUntil: "domcontentloaded" });
  const txt = (await page.innerText("body")).replace(/\s+/g, " ").slice(0, 400);
  console.log(`attempt ${i+1}: HTTP ${r?.status()} ${Date.now()-t0}ms :: ${txt}`);
  await page.waitForTimeout(2500);
}
// also list page
const t1 = Date.now();
const r2 = await page.goto(BASE + "/planning/analyses", { waitUntil: "domcontentloaded" });
console.log("LIST HTTP", r2?.status(), Date.now()-t1);
const body = await page.innerText("body");
console.log(body.split("\n").slice(0, 60).join("\n"));
await browser.close();
