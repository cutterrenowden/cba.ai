// Answer planning questions on the paste-fixture analysis, then update analysis
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const ID = "cms9sw0ng003psf88pajjc692";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.setDefaultTimeout(60000);

await page.goto(`${BASE}/planning/analyses/${ID}`);
await page.waitForTimeout(2000);

// Q1: hours for Build dashboard UI -> 48, save
const hoursInput = page.getByLabel(/build dashboard ui/i).first();
await hoursInput.fill("48");
await page.getByRole("button", { name: /^save answer$/i }).first().click();
await page.waitForTimeout(1500);

// Q2: dependency question — choose Yes then save (second save button)
// Find the radio/button labeled Yes within the first dependency question
const yes = page.getByRole("radio", { name: /^yes$/i }).first();
if (await yes.count()) {
  await yes.check();
} else {
  await page.getByText(/^Yes$/).first().click();
}
await page.getByRole("button", { name: /^save answer$/i }).first().click();
await page.waitForTimeout(1500);

// dump the questions section state (chips)
let body = await page.innerText("body");
const qStart = body.indexOf("Planning questions");
const qEnd = body.indexOf("Compare plans");
console.log("----- QUESTIONS SECTION AFTER SAVES -----");
console.log(body.slice(qStart, qEnd));

// Update analysis with these answers
await page.getByRole("button", { name: /update analysis with these answers/i }).click();
try {
  await page.waitForURL(u => String(u).includes("/planning/analyses/") && !String(u).includes(ID), { timeout: 90000 });
  console.log("NEW VERSION URL:", page.url());
} catch {
  console.log("no navigation; url:", page.url());
}
await page.waitForTimeout(3000);
body = await page.innerText("body");
console.log("----- NEW VERSION: hero + questions + uncertain (first 6500) -----");
console.log(body.slice(0, 6500));
await browser.close();
