import { chromium } from "@playwright/test";
const BASE = "http://localhost:3111";
const SS = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval-vpe/state.json";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 1000 }, storageState: SS });
const page = await ctx.newPage();
await page.goto(BASE + "/planning/analyses/new", { timeout: 300000, waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Structured items" }).click();
await page.waitForTimeout(500);
const info = await page.evaluate(() =>
  Array.from(document.querySelectorAll("input")).map(el => ({
    id: el.id, ph: el.placeholder, title: el.title, describedby: el.getAttribute("aria-describedby"),
  })).filter(x => x.id)
);
console.log(JSON.stringify(info, null, 1));
// helper text near depends
const helper = await page.evaluate(() => {
  const el = document.querySelector("#item-depends-0");
  let n = el; const out = [];
  for (let i = 0; i < 4 && n; i++) { n = n.parentElement; out.push(n.innerText.slice(0, 300)); }
  return out;
});
console.log(JSON.stringify(helper, null, 1));
// sample project fill to see conventions
await page.getByRole("button", { name: /fill with a sample project/i }).click();
await page.waitForTimeout(800);
const vals = await page.evaluate(() =>
  Array.from(document.querySelectorAll("input")).filter(e => e.id).map(e => e.id + " = " + e.value)
);
console.log(JSON.stringify(vals, null, 1));
console.log((await page.innerText("body")).slice(0, 3000));
await browser.close();
