// Dump full analysis page with all <details> expanded
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const ID = process.env.AID ?? "cms9speea0017sf88mrjea8st";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.setDefaultTimeout(60000);

await page.goto(`${BASE}/planning/analyses/${ID}`);
await page.waitForTimeout(3000);

// force-open all details via DOM (handles nested)
for (let round = 0; round < 6; round++) {
  const opened = await page.evaluate(() => {
    let n = 0;
    document.querySelectorAll("details:not([open])").forEach(d => { d.open = true; n++; });
    return n;
  });
  if (opened === 0) break;
  await page.waitForTimeout(400);
}
// also click any "show more"-ish buttons
const expandButtons = page.getByRole("button", { name: /advanced|details|show|expand|raw|how to read/i });
const nb = await expandButtons.count();
console.log("expandable buttons found:", nb);
for (let i = 0; i < nb; i++) {
  try {
    const name = await expandButtons.nth(i).textContent();
    await expandButtons.nth(i).click({ timeout: 2000 });
    console.log("clicked button:", (name || "").trim().slice(0, 60));
    await page.waitForTimeout(300);
  } catch {}
}
for (let round = 0; round < 4; round++) {
  const opened = await page.evaluate(() => {
    let n = 0;
    document.querySelectorAll("details:not([open])").forEach(d => { d.open = true; n++; });
    return n;
  });
  if (opened === 0) break;
  await page.waitForTimeout(300);
}
await page.waitForTimeout(500);

const body = await page.innerText("body");
console.log("BODY LENGTH:", body.length);
console.log("----- FULL PAGE TEXT -----");
console.log(body);
await browser.close();
