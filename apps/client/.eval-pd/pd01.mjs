import { chromium } from "@playwright/test";
const BASE = process.env.EVAL_BASE ?? "http://localhost:3111";
const STATE = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad/pd-state.json";

const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE });
const page = await ctx.newPage();

await page.goto(BASE + "/login");
await page.getByLabel(/email/i).fill("e2e-manager@acme.test");
await page.getByLabel(/password/i).fill("e2e-password-123!");
await page.getByRole("button", { name: /sign in|log in/i }).click();
await page.waitForURL(/dashboard/, { timeout: 60000 });
await ctx.storageState({ path: STATE });
console.log("logged in ->", page.url());

await page.goto(BASE + "/planning/analyses/new");
await page.waitForLoadState("networkidle");
console.log("----- NEW ANALYSIS PAGE TEXT -----");
console.log(await page.innerText("body"));
console.log("----- INPUTS -----");
const inputs = await page.locator("input, textarea, select, button").all();
for (const el of inputs) {
  const tag = await el.evaluate((n) => n.tagName);
  const id = await el.getAttribute("id");
  const name = await el.getAttribute("name");
  const type = await el.getAttribute("type");
  const txt = (await el.innerText().catch(() => "")).slice(0, 40).replace(/\n/g, " ");
  console.log(`${tag} id=${id} name=${name} type=${type} text="${txt}"`);
}
await browser.close();
