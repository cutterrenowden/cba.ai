import { chromium } from "@playwright/test";
const BASE = "http://localhost:3111";
const SS = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval-vpe/state.json";

const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 1000 }, storageState: SS });
const page = await ctx.newPage();

const t1 = Date.now();
await page.goto(BASE + "/planning/analyses/new", { timeout: 180000 });
console.log("new-analysis (cold?) ms:", Date.now() - t1);
console.log("--- NEW ANALYSIS default ---");
console.log(await page.innerText("body"));

await page.getByRole("button", { name: "Structured items" }).click();
await page.waitForTimeout(600);
console.log("--- NEW ANALYSIS structured ---");
console.log(await page.innerText("body"));

const controls = await page.evaluate(() =>
  Array.from(document.querySelectorAll("input,select,textarea,button")).map(el => ({
    tag: el.tagName, type: el.type || "", id: el.id || "", name: el.name || "",
    label: (el.labels && el.labels[0] ? el.labels[0].innerText : "") || el.getAttribute("aria-label") || "",
    text: el.tagName === "BUTTON" ? el.innerText.slice(0, 60) : "",
    options: el.tagName === "SELECT" ? Array.from(el.options).map(o => o.value + "|" + o.text) : undefined,
  }))
);
console.log("--- CONTROLS ---");
console.log(JSON.stringify(controls, null, 1));

// warm reload timing
const t2 = Date.now();
await page.reload({ timeout: 120000 });
console.log("new-analysis warm reload ms:", Date.now() - t2);

await browser.close();
