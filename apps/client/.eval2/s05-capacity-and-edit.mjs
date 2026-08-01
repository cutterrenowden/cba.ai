// Capacity board (plain + projected) and edit-inputs prefill values
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const ID = "cms9speea0017sf88mrjea8st";
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE });
const page = await ctx.newPage();
page.setDefaultTimeout(60000);

async function openAll() {
  for (let r = 0; r < 5; r++) {
    const n = await page.evaluate(() => {
      let k = 0;
      document.querySelectorAll("details:not([open])").forEach(d => { d.open = true; k++; });
      return k;
    });
    if (n === 0) break;
    await page.waitForTimeout(300);
  }
}

// 1. find the capacity board link from the analysis page
await page.goto(`${BASE}/planning/analyses/${ID}`);
await page.waitForTimeout(2000);
await openAll();
const links = await page.$$eval("a", as => as.map(a => `${a.textContent.trim().slice(0, 50)} -> ${a.getAttribute("href")}`).filter(s => /capacity|board|backlog|queue|context/i.test(s)));
console.log("----- LINKS -----");
console.log(links.join("\n"));

// 2. edit-inputs prefill values
const inputVals = await page.$$eval("input, select", els => els.map(e => {
  const label = e.labels && e.labels[0] ? e.labels[0].textContent.trim() : "";
  const val = e.tagName === "SELECT" ? (e.selectedOptions[0]?.textContent.trim() ?? "") : e.value;
  return `${e.tagName.toLowerCase()}#${e.id || "-"} label="${label}" value="${val}"`;
}));
console.log("----- INPUT VALUES ON ANALYSIS PAGE -----");
console.log(inputVals.join("\n"));

// 3. capacity board projected
for (const url of [`/planning/capacity?analysis=${ID}`, `/planning/capacity`]) {
  await page.goto(BASE + url);
  await page.waitForTimeout(2500);
  await openAll();
  console.log(`\n===== CAPACITY BOARD ${url} =====`);
  console.log(await page.innerText("body"));
}
await browser.close();
