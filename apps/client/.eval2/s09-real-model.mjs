// ONE real-model submission on :3007 — sensitive raises item + ordinary items
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3007";
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL: BASE });
page.setDefaultTimeout(120000);

await page.goto(BASE + "/login");
await page.getByLabel(/email/i).fill("e2e-manager@acme.test");
await page.getByLabel(/password/i).fill("e2e-password-123!");
await Promise.all([
  page.waitForURL(u => !String(u).includes("/login"), { timeout: 120000 }),
  page.getByRole("button", { name: /sign in|log in/i }).click(),
]);
console.log("logged in:", page.url());

await page.goto(BASE + "/planning/analyses/new");
await page.getByLabel("Goal").fill(`EVAL planning-engine-reviewer REAL sensitivity ${Date.now()}`);
await page.locator("textarea").first().fill(`Q3 internal tools upgrade.
1. Compensation review tool: implement the annual raise calculation module that processes employee salary data and proposes raise amounts for every engineer - 40h
2. Refresh the marketing site FAQ page copy with the new support hours - 8h
3. Build CSV export for the reporting dashboard - 24h
4. Migrate the CI pipeline to the new build runners - 32h
5. Add dark mode to the internal admin UI - 16h`);
await page.getByLabel(/budget/i).fill("30000");
await page.getByLabel(/deadline/i).fill("8");
const t0 = Date.now();
await page.getByRole("button", { name: /generate scenarios/i }).click();
await page.waitForURL(u => /planning\/analyses\/(?!new)[a-z0-9-]+/i.test(String(u)), { timeout: 120000 });
const runUrl = page.url();
console.log("run URL:", runUrl, "at t+", ((Date.now() - t0) / 1000).toFixed(1), "s");

// mid-run refresh test at ~20s
await page.waitForTimeout(20000);
await page.reload();
await page.waitForTimeout(3000);
const afterReload = await page.innerText("body");
console.log("----- AFTER MID-RUN RELOAD (progress preserved?) -----");
console.log(afterReload.slice(0, 1600));

// poll until done (progress gone / results present) up to 6 min
let done = false;
for (let s = 0; s < 120; s++) {
  await page.waitForTimeout(3000);
  const body = await page.innerText("body");
  if (/RECOMMENDED PLAN/i.test(body)) { done = true; break; }
  if (/failed|error occurred|interrupted/i.test(body) && !/retry available/i.test(body)) {
    console.log("possible failure state at t+", ((Date.now() - t0) / 1000).toFixed(0), "s");
  }
}
console.log("done:", done, "elapsed", ((Date.now() - t0) / 1000).toFixed(0), "s");
await page.reload();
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
