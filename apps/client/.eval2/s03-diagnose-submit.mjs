// Diagnose structured submit: watch page text + network after clicking Generate
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);

page.on("console", m => { if (m.type() === "error") console.log("[console.error]", m.text().slice(0, 300)); });
page.on("requestfailed", r => console.log("[requestfailed]", r.method(), r.url(), r.failure()?.errorText));
page.on("response", async r => {
  if (r.status() >= 400) console.log("[http", r.status() + "]", r.request().method(), r.url());
});

// First: check analyses list for my earlier submissions
await page.goto(BASE + "/planning/analyses");
await page.waitForTimeout(2000);
const listText = await page.innerText("body");
console.log("----- ANALYSES LIST (first 3000 chars) -----");
console.log(listText.slice(0, 3000));

// Now submit again and watch
await page.goto(BASE + "/planning/analyses/new");
await page.getByLabel("Goal").fill(`EVAL planning-engine-reviewer diag ${Date.now()}`);
await page.getByRole("button", { name: "Structured items" }).click();
const items = [
  { t: "Payments database schema", h: "40", l: "backend", d: "" },
  { t: "Payment processing API", h: "60", l: "backend", d: "Payments database schema" },
  { t: "Role-based access control", h: "30", l: "security, backend", d: "Payment processing API" },
  { t: "Checkout UI", h: "50", l: "frontend", d: "Payment processing API" },
  { t: "Marketing landing page", h: "24", l: "frontend", d: "" },
];
for (let i = 0; i < items.length; i++) {
  if (i > 0) await page.getByRole("button", { name: "Add work item" }).click();
  await page.locator(`#item-title-${i}`).fill(items[i].t);
  await page.locator(`#item-hours-${i}`).fill(items[i].h);
  await page.locator(`#item-labels-${i}`).fill(items[i].l);
  if (items[i].d) await page.locator(`#item-depends-${i}`).fill(items[i].d);
}
await page.getByLabel(/budget/i).fill("40000");
await page.getByLabel(/deadline/i).fill("6");
await page.getByLabel(/risk tolerance/i).selectOption("medium");
await page.getByRole("button", { name: /generate scenarios/i }).click();

for (let s = 0; s < 12; s++) {
  await page.waitForTimeout(5000);
  const url = page.url();
  const body = await page.innerText("body");
  // print any status-ish line
  const interesting = body.split("\n").filter(l =>
    /starting|progress|error|fail|analyz|normaliz|profil|comput|queue|wait/i.test(l)).slice(0, 8);
  console.log(`t+${(s + 1) * 5}s url=${url}`);
  console.log("   ", interesting.join(" | ").slice(0, 400));
  if (!/analyses\/new/.test(url)) break;
}
console.log("FINAL URL:", page.url());
console.log("----- FINAL BODY (first 4000) -----");
console.log((await page.innerText("body")).slice(0, 4000));
await browser.close();
