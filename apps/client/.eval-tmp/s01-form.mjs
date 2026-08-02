import { chromium } from "@playwright/test";
const BASE = process.env.EVAL_BASE ?? "http://localhost:3111";
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL: BASE });
await page.goto(BASE + "/login");
await page.getByLabel(/email/i).fill("e2e-manager@acme.test");
await page.getByLabel(/password/i).fill("e2e-password-123!");
await page.getByRole("button", { name: /sign in|log in/i }).click();
await page.waitForURL(/dashboard/, { timeout: 60000 });
await page.context().storageState({ path: "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad/state-3111.json" });
console.log("DASHBOARD URL:", page.url());
page.setDefaultNavigationTimeout(180000); page.setDefaultTimeout(120000); const t0=Date.now(); await page.goto(BASE + "/planning/analyses/new"); console.log("COLD nav ms:", Date.now()-t0);
await page.waitForLoadState("networkidle");
await page.getByRole("button", { name: "Structured items" }).click();
await page.waitForTimeout(500);
console.log("----- NEW ANALYSIS PAGE TEXT -----");
console.log(await page.innerText("body"));
console.log("----- FORM CONTROLS -----");
const ctrls = await page.$$eval("input,select,textarea,button", els => els.map(e => ({
  tag: e.tagName, type: e.type, id: e.id, name: e.name, ph: e.placeholder,
  label: (e.labels && e.labels[0] && e.labels[0].innerText) || e.getAttribute("aria-label") || e.innerText?.slice(0,40)
})));
console.log(JSON.stringify(ctrls, null, 1));
await browser.close();
