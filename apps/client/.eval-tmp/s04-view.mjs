import { chromium } from "@playwright/test";
import fs from "fs";
const BASE = process.env.EVAL_BASE ?? "http://localhost:3111";
const SP = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad";
const ID = process.env.EVAL_ID;
const TAG = process.env.EVAL_TAG ?? "s1";
const STATE = process.env.EVAL_STATE ?? SP + "/state-3111.json";
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL: BASE, storageState: STATE });
page.setDefaultNavigationTimeout(180000); page.setDefaultTimeout(120000);
page.on("console", m => { if (m.type()==="error") console.log("CONSOLE ERR:", m.text().slice(0,200)); });
const t0 = Date.now();
const resp = await page.goto(`${BASE}/planning/analyses/${ID}`);
console.log("HTTP:", resp?.status(), "nav ms:", Date.now()-t0);
await page.waitForTimeout(2000);

const cap = async () => page.evaluate(() => {
  const clone = document.body.cloneNode(true);
  clone.querySelectorAll("details").forEach(d => {
    if (!d.open) { const s = d.querySelector("summary"); d.innerHTML = s ? "<summary>"+s.innerHTML+"</summary>" : ""; }
  });
  document.body.appendChild(clone); const t = clone.innerText; clone.remove(); return t;
});
let visible = await cap();
if (/in progress|queued|starting the analysis|analyzing/i.test(visible)) {
  for (let i=0;i<40;i++){ await page.waitForTimeout(4000); await page.reload(); visible = await cap();
    if (!/in progress|queued|starting the analysis|analyzing/i.test(visible)) break; }
  console.log("waited-to-complete ms:", Date.now()-t0);
}
fs.writeFileSync(`${SP}/${TAG}-default-view.txt`, visible);
console.log("===== DEFAULT VIEW =====");
console.log(visible);
console.log("===== VISIBLE WORDS:", visible.split(/\s+/).filter(Boolean).length);
const dets = await page.$$eval("details", ds => ds.map(d => ({ open:d.open, summary:d.querySelector("summary")?.innerText?.slice(0,90) })));
console.log("===== DETAILS =====", JSON.stringify(dets,null,1));
// full text with everything expanded
await page.$$eval("details", ds => ds.forEach(d => d.open = true));
await page.waitForTimeout(800);
const full = await page.innerText("body");
fs.writeFileSync(`${SP}/${TAG}-full-view.txt`, full);
console.log("===== FULL WORDS:", full.split(/\s+/).filter(Boolean).length);
await browser.close();
