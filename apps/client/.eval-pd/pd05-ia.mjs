import { chromium } from "@playwright/test";
import fs from "node:fs";
const BASE = "http://localhost:3111";
const STATE = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad/pd-state.json";
const OUT = "C:/Users/fenlei/AppData/Local/Temp/claude/C--Users-fenlei-Downloads-cba-cba-ai/c9cf8ef7-b84d-4334-a0c4-4acde495122d/scratchpad/";
const id = process.argv[2];
const tag = process.argv[3] ?? id;
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, storageState: STATE, viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const t0 = Date.now();
await page.goto(`${BASE}/planning/analyses/${id}`, { timeout: 120000 });
await page.waitForLoadState("networkidle");
console.log("load ms:", Date.now() - t0);

// wait for completion
for (let i = 0; i < 90; i++) {
  const t = await page.innerText("body");
  if (/RECOMMENDED|Recommended plan|recommend/i.test(t) && !/in progress|Analyzing|Queued/i.test(t)) break;
  await page.waitForTimeout(2000);
}

// full text
const full = await page.innerText("body");
fs.writeFileSync(OUT + `pd-${tag}-FULL.txt`, full);

// structure survey
const struct = await page.evaluate(() => {
  const heads = [...document.querySelectorAll("h1,h2,h3,h4,h5")].map((h) => ({
    tag: h.tagName,
    text: h.innerText.replace(/\s+/g, " ").trim().slice(0, 120),
    inClosedDetails: !!h.closest("details:not([open])"),
  }));
  const dets = [...document.querySelectorAll("details")].map((d) => ({
    open: d.hasAttribute("open"),
    summary: (d.querySelector("summary")?.innerText || "").replace(/\s+/g, " ").trim().slice(0, 140),
    innerWords: (d.innerText || "").trim().split(/\s+/).filter(Boolean).length,
  }));
  const ariaExp = [...document.querySelectorAll("[aria-expanded]")].map((e) => ({
    tag: e.tagName, expanded: e.getAttribute("aria-expanded"),
    text: (e.innerText || "").replace(/\s+/g, " ").trim().slice(0, 100),
  }));
  return { heads, dets, ariaExp };
});
fs.writeFileSync(OUT + `pd-${tag}-STRUCT.json`, JSON.stringify(struct, null, 2));

// default-view text: strip contents of CLOSED details (keep summary)
const dv = await page.evaluate(() => {
  document.querySelectorAll("details:not([open])").forEach((d) => {
    [...d.childNodes].forEach((n) => {
      if (!(n.nodeType === 1 && n.tagName === "SUMMARY")) n.remove();
    });
  });
  const main = document.querySelector("main") || document.body;
  return main.innerText;
});
fs.writeFileSync(OUT + `pd-${tag}-DEFAULT.txt`, dv);
const words = dv.trim().split(/\s+/).filter(Boolean).length;
console.log(`[${tag}] default-view words: ${words}`);
console.log(`[${tag}] headings: H1=${struct.heads.filter(h=>h.tag==="H1").length} H2=${struct.heads.filter(h=>h.tag==="H2").length} H3=${struct.heads.filter(h=>h.tag==="H3").length} H4=${struct.heads.filter(h=>h.tag==="H4").length}`);
console.log(`[${tag}] H2/H3 visible in default view: ${struct.heads.filter(h=>(h.tag==="H2"||h.tag==="H3")&&!h.inClosedDetails).length}`);
console.log(`[${tag}] details: ${struct.dets.length} (open ${struct.dets.filter(d=>d.open).length})`);

await page.reload({ timeout: 120000 });
await page.waitForLoadState("networkidle");
// first screen text (above the fold at 1440x900)
const fold = await page.evaluate(() => {
  const out = [];
  const walk = (node) => {
    if (node.nodeType === 3) {
      const t = node.textContent.trim();
      if (t) {
        const r = node.parentElement?.getBoundingClientRect();
        if (r && r.top < 900 && r.bottom > 0 && r.width > 0) out.push(t);
      }
      return;
    }
    if (node.nodeType !== 1) return;
    const st = getComputedStyle(node);
    if (st.display === "none" || st.visibility === "hidden") return;
    if (node.tagName === "DETAILS" && !node.hasAttribute("open")) {
      const s = node.querySelector("summary");
      if (s) walk(s);
      return;
    }
    node.childNodes.forEach(walk);
  };
  walk(document.querySelector("main") || document.body);
  return out.join(" | ");
});
fs.writeFileSync(OUT + `pd-${tag}-FOLD.txt`, fold);
await page.screenshot({ path: OUT + `pd-${tag}-fold.png` });
await page.screenshot({ path: OUT + `pd-${tag}-full.png`, fullPage: true });
console.log(`[${tag}] wrote files`);
await browser.close();
