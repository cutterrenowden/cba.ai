// Paste-backlog run on :3111 fixture — check policy rerouting disclosure on hybrid/AI plans
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);

await page.goto(`${BASE}/planning/analyses/new`);
await page.getByLabel("Goal").fill(`EVAL planning-engine-reviewer paste-fixture ${Date.now()}`);
// paste tab is default; find the textarea
const ta = page.locator("textarea");
await ta.first().fill(`Build payments platform.
1. Payments database schema - 40h backend
2. Payment processing API - 60h backend, depends on schema
3. Role-based access control - 30h security
4. Checkout UI - 50h frontend
5. Marketing landing page - 24h frontend`);
await page.getByLabel(/budget/i).fill("40000");
await page.getByLabel(/deadline/i).fill("6");
const t0 = Date.now();
await page.getByRole("button", { name: /generate scenarios/i }).click();

// watch progress UI
let lastProgress = "";
for (let s = 0; s < 60; s++) {
  await page.waitForTimeout(3000);
  const url = page.url();
  if (!/analyses\/new/.test(url)) { console.log("navigated at t+", ((Date.now() - t0) / 1000).toFixed(0), "s ->", url); break; }
  const body = await page.innerText("body");
  const prog = body.split("\n").filter(l => /normaliz|profil|scenario|progress|running|comput|starting|queue|step|%/i.test(l)).slice(0, 6).join(" | ");
  if (prog !== lastProgress) { console.log(`t+${((Date.now() - t0) / 1000).toFixed(0)}s:`, prog.slice(0, 300)); lastProgress = prog; }
}
await page.waitForTimeout(3000);
for (let r = 0; r < 6; r++) {
  const n = await page.evaluate(() => { let k = 0; document.querySelectorAll("details:not([open])").forEach(d => { d.open = true; k++; }); return k; });
  if (n === 0) break;
  await page.waitForTimeout(300);
}
const body = await page.innerText("body");
console.log("BODY LENGTH:", body.length);
console.log(body);
await browser.close();
