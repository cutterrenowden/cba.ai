import { chromium } from "@playwright/test";
const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad/pd-state.json";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.on("console", (m) => console.log("[console]", m.type(), m.text().slice(0, 200)));
await page.goto(BASE + "/planning/analyses/new", { timeout: 120000 });
await page.getByRole("button", { name: "Structured items" }).click();
console.log("---- STRUCTURED TAB TEXT ----");
console.log(await page.innerText("body"));
console.log("---- FIELDS ----");
for (const el of await page.locator("input,select,textarea,button").all()) {
  const tag = await el.evaluate((n) => n.tagName);
  const id = await el.getAttribute("id");
  const type = await el.getAttribute("type");
  const req = await el.getAttribute("required");
  const txt = (await el.innerText().catch(() => "")).slice(0, 30).replace(/\n/g, " ");
  console.log(`${tag} id=${id} type=${type} required=${req} "${txt}"`);
}
await browser.close();
