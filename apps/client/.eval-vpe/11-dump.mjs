import { chromium } from "@playwright/test";
import fs from "node:fs";
const BASE = "http://localhost:3111";
const SS = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval-vpe/state.json";
const OUT = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval-vpe/out";
const url = process.argv[2];
const tag = process.argv[3] || "dump";

const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 1200 }, storageState: SS });
const page = await ctx.newPage();
const t = Date.now();
await page.goto(url, { timeout: 300000 });
await page.waitForTimeout(3000);
console.log("load ms:", Date.now() - t);

// full visible text
const full = await page.innerText("body");
fs.writeFileSync(`${OUT}/${tag}-full.txt`, full, "utf8");

// default-view text: exclude content inside CLOSED <details>
const dflt = await page.evaluate(() => {
  const clone = document.body.cloneNode(true);
  clone.querySelectorAll("details").forEach(d => {
    if (!d.hasAttribute("open")) {
      const s = d.querySelector("summary");
      d.innerHTML = s ? s.outerHTML : "";
    }
  });
  // strip hidden elements
  return clone.innerText;
});
fs.writeFileSync(`${OUT}/${tag}-default.txt`, dflt, "utf8");

const detailsInfo = await page.evaluate(() =>
  Array.from(document.querySelectorAll("details")).map(d => ({
    open: d.hasAttribute("open"),
    summary: (d.querySelector("summary")?.innerText || "").slice(0, 120),
    words: (d.innerText || "").split(/\s+/).filter(Boolean).length,
  }))
);
fs.writeFileSync(`${OUT}/${tag}-details.json`, JSON.stringify(detailsInfo, null, 1), "utf8");

await page.screenshot({ path: `${OUT}/${tag}.png`, fullPage: true });
console.log("FULL words:", full.split(/\s+/).filter(Boolean).length);
console.log("DEFAULT words:", dflt.split(/\s+/).filter(Boolean).length);
console.log("details:", JSON.stringify(detailsInfo, null, 1));
console.log("===== DEFAULT VIEW TEXT =====");
console.log(dflt);
await browser.close();
