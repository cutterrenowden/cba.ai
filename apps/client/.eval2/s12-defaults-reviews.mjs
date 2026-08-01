// Default open/closed state of sections + review queue
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const ID = "cms9speea0017sf88mrjea8st";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.setDefaultTimeout(60000);

await page.goto(`${BASE}/planning/analyses/${ID}`);
await page.waitForTimeout(2500);
const states = await page.$$eval("details", ds => ds.map(d => {
  const s = d.querySelector("summary");
  return `${d.open ? "OPEN " : "closed"} :: ${(s ? s.textContent : "(no summary)").trim().replace(/\s+/g, " ").slice(0, 90)}`;
}));
console.log("----- DETAILS DEFAULT STATES (structured analysis) -----");
console.log(states.join("\n"));

await page.goto(`${BASE}/planning/reviews`);
await page.waitForTimeout(2500);
console.log("\n----- REVIEW QUEUE -----");
console.log((await page.innerText("body")).slice(0, 3500));
await browser.close();
