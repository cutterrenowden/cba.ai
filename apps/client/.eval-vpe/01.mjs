import { chromium } from "@playwright/test";
const BASE = "http://localhost:3111";
const SS = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad/vpe/state.json";

const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 1000 } });
const page = await ctx.newPage();

const t0 = Date.now();
await page.goto(BASE + "/login");
await page.getByLabel(/email/i).fill("e2e-manager@acme.test");
await page.getByLabel(/password/i).fill("e2e-password-123!");
await page.getByRole("button", { name: /sign in|log in/i }).click();
await page.waitForURL(/dashboard/, { timeout: 60000 });
console.log("login+dashboard ms:", Date.now() - t0);
await ctx.storageState({ path: SS });

console.log("--- DASHBOARD ---");
console.log(await page.innerText("body"));

const t1 = Date.now();
await page.goto(BASE + "/planning/analyses/new");
await page.waitForLoadState("networkidle");
console.log("new-analysis cold ms:", Date.now() - t1);
console.log("--- NEW ANALYSIS (default tab) ---");
console.log(await page.innerText("body"));

// structured tab
await page.getByRole("button", { name: "Structured items" }).click();
await page.waitForTimeout(500);
console.log("--- NEW ANALYSIS (structured tab) ---");
console.log(await page.innerText("body"));

// dump form control ids/labels
const controls = await page.evaluate(() => {
  return Array.from(document.querySelectorAll("input,select,textarea,button")).map(el => ({
    tag: el.tagName, type: el.type || "", id: el.id || "", name: el.name || "",
    label: (el.labels && el.labels[0] ? el.labels[0].innerText : "") || el.getAttribute("aria-label") || "",
    text: el.tagName === "BUTTON" ? el.innerText.slice(0, 60) : "",
    options: el.tagName === "SELECT" ? Array.from(el.options).map(o => o.value + "|" + o.text) : undefined,
  }));
});
console.log("--- CONTROLS ---");
console.log(JSON.stringify(controls, null, 1));

await browser.close();
