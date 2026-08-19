// Render measurement for the analysis result page.
//
// Two things are measured, and the second is the one that matters:
//
//  1. VOLUME — visible word count and visible H2/H3 sections in the DEFAULT
//     (collapsed) view. No <details> are opened.
//  2. POSITION — the Y offset of each of the six facts a reader must get in
//     30 seconds, at 1440x900, plus whether each one is fully above the fold.
//     A section can be sixth in reading order and still be four thousand
//     pixels down; word count cannot see that, and this is what can.
//
// The probes are text regexes rather than test ids because the elements they
// target live in components this measurement does not own. Each probe keeps
// every label the fact has been rendered under, so the SAME script measures
// the page before and after a re-ordering pass. Reported Y is the top of the
// DEEPEST matching element (an ancestor whose text merely starts with the
// same words is not the sentence), taken at the smallest offset across all
// matches — the first place on the page a reader can see the fact.
import { chromium } from "@playwright/test";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3111";
const STATE = process.env.STORAGE_STATE ?? null;
const REUSE = process.env.AID ?? null;
const LABEL = process.env.LABEL ?? "measurement";
const VIEWPORT = { width: 1440, height: 900 };

const browser = await chromium.launch();
const ctx = await browser.newContext({
  baseURL: BASE,
  viewport: VIEWPORT,
  storageState: STATE && fs.existsSync(STATE) ? STATE : undefined,
});
const page = await ctx.newPage();
page.setDefaultTimeout(120000);

// --- ensure logged in ---
// The redirect to /login is issued by the server component, so it can land
// AFTER a first navigation reports a non-login URL; checking for the form
// itself rather than for the URL is what makes this reliable on a cold app.
await page.goto(BASE + "/planning/analyses", { waitUntil: "networkidle" });
if (await page.getByLabel(/password/i).count()) {
  await page.getByLabel(/email/i).fill("e2e-manager@acme.test");
  await page.getByLabel(/password/i).fill("e2e-password-123!");
  await page.getByRole("button", { name: /log in|sign in/i }).click();
  await page.waitForURL((u) => !/login/i.test(String(u)), { timeout: 60000 });
  await page.waitForLoadState("networkidle");
  if (STATE) await ctx.storageState({ path: STATE });
}

let analysisUrl;
if (REUSE) {
  analysisUrl = `${BASE}/planning/analyses/${REUSE}`;
} else {
  // --- create a representative structured analysis ---
  await page.goto(BASE + "/planning/analyses/new");
  await page.getByLabel("Goal").fill(`Pass-3 measurement run ${Date.now()}`);
  await page.getByRole("button", { name: "Structured items" }).click();

  const items = [
    { t: "Payments database schema", h: "40", l: "backend", d: "" },
    { t: "Payment processing API", h: "60", l: "backend", d: "Payments database schema" },
    { t: "Role-based access control", h: "30", l: "security, backend", d: "Payment processing API" },
    { t: "Checkout UI", h: "50", l: "frontend", d: "Payment processing API" },
    { t: "Marketing landing page", h: "24", l: "frontend", d: "" },
    { t: "Order history dashboard", h: "36", l: "frontend", d: "Payment processing API" },
    { t: "Load and integration tests", h: "28", l: "testing", d: "Checkout UI" },
  ];
  for (let i = 0; i < items.length; i++) {
    if (i > 0) await page.getByRole("button", { name: "Add work item" }).click();
    await page.locator(`#item-title-${i}`).fill(items[i].t);
    await page.locator(`#item-hours-${i}`).fill(items[i].h);
    await page.locator(`#item-labels-${i}`).fill(items[i].l);
    if (items[i].d) await page.locator(`#item-depends-${i}`).fill(items[i].d);
  }
  await page.getByLabel(/budget/i).fill("40000");
  await page.getByLabel(/deadline/i).fill("8");
  await page.getByLabel(/risk tolerance/i).selectOption("medium");
  await page.getByRole("button", { name: /generate scenarios/i }).click();
  await page.waitForURL((u) => /planning\/analyses\/(?!new)[a-z0-9-]+/i.test(String(u)), {
    timeout: 120000,
  });
  analysisUrl = page.url();
  console.log("ANALYSIS URL:", analysisUrl);
  console.log("AID:", analysisUrl.split("/").pop());
}

await page.goto(analysisUrl);
// Wait for the completed result (hero heading) — poll through "Analyzing".
for (let i = 0; i < 60; i++) {
  const done = await page
    .locator("h2", { hasText: /Recommended approach|Recommended plan/ })
    .count();
  if (done > 0) break;
  await page.waitForTimeout(2000);
  await page.reload();
}

// --- measure DEFAULT view: nothing expanded ---
const text = await page.innerText("body");
const words = text.split(/\s+/).filter(Boolean);

const sections = await page.evaluate(() => {
  const heads = [...document.querySelectorAll("h2, h3")];
  return heads
    // Default view only: exclude headings inside any closed <details>
    // (offsetParent alone misses Chromium's content-visibility rendering).
    .filter((h) => h.offsetParent !== null && !h.closest("details:not([open])"))
    .map((h) => `${h.tagName}: ${h.textContent.trim().replace(/\s+/g, " ").slice(0, 90)}`);
});

// --- measure POSITION: the six 30-second facts ---
//
// Each probe lists every label the fact has been rendered under, so one
// script measures both sides of a re-ordering pass without being edited
// between runs.
// `AI usage` is anchored at both ends: the AI section's own H2 is "AI usage
// and cost", and matching that would report the position of a heading that
// carries no figure.
const PROBES = [
  ["1 recommended plan", "^Recommended (approach|plan)\\b"],
  ["2 total cost vs budget", "^Total cost\\b"],
  ["3 duration vs deadline", "^Completion\\b"],
  ["4 expected AI usage + range", "^(AI usage$|Expected AI consumption\\b)"],
  ["5 main bottleneck", "^Main bottleneck\\b"],
  ["6 next action", "^Next action\\b"],
];

// What was ALREADY on the first screen before the re-ordering pass. Moving
// the six facts up must not push these off it — a fold measurement that only
// looks at what it set out to fix cannot see the regression it caused.
const KEPT = [
  ["what happens first", "^Start with:"],
  // The fact, not one component's copy of it: the header's AI-usage row and
  // the timeline's AI's-role line say the same thing in the same words, and
  // what matters is that a reader meets it without scrolling.
  ["where AI is used", "^(AI's role:|AI usage$)"],
  ["what stays human", "^Stays human:"],
  ["what is not delivered", "^Not delivered:"],
];

const measureProbes = (probes) =>
  page.evaluate(
    ({ probes, foldHeight }) => {
      const all = [...document.body.querySelectorAll("*")];
      return probes.map(([name, source]) => {
        const re = new RegExp(source);
        const matches = all.filter(
          (node) =>
            node.offsetParent !== null &&
            !node.closest("details:not([open])") &&
            re.test((node.textContent ?? "").replace(/\s+/g, " ").trim()),
        );
        // Deepest matches only: every ancestor of a matching sentence whose
        // text happens to START with it matches too, and the innermost node
        // is the sentence.
        const deepest = matches.filter(
          (node) => !matches.some((other) => other !== node && node.contains(other)),
        );
        if (deepest.length === 0) return { name, found: false };
        const scored = deepest.map((node) => {
          const rect = node.getBoundingClientRect();
          return {
            top: Math.round(rect.top + window.scrollY),
            bottom: Math.round(rect.bottom + window.scrollY),
            text: (node.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 120),
          };
        });
        scored.sort((a, b) => a.top - b.top);
        const first = scored[0];
        return {
          name,
          found: true,
          top: first.top,
          bottom: first.bottom,
          aboveFold: first.bottom <= foldHeight,
          topAboveFold: first.top < foldHeight,
          allTops: scored.map((entry) => entry.top),
          text: first.text,
        };
      });
    },
    { probes, foldHeight: VIEWPORT.height },
  );

const fold = await measureProbes(PROBES);
const kept = await measureProbes(KEPT);

const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);

function reportProbes(items) {
  for (const item of items) {
    if (!item.found) {
      console.log(`  ${item.name}: NOT FOUND`);
      continue;
    }
    console.log(
      `  ${item.name}: y=${item.top}–${item.bottom} ${
        item.aboveFold ? "ABOVE FOLD" : "below fold"
      } (stated at y=${item.allTops.join(", ")}) — "${item.text}"`,
    );
  }
}

console.log("===== " + LABEL + " =====");
console.log("FINAL URL:", page.url());
console.log(`VIEWPORT: ${VIEWPORT.width}x${VIEWPORT.height}`);
console.log("PAGE HEIGHT (px):", pageHeight);
console.log("VISIBLE WORD COUNT (default view):", words.length);
console.log("VISIBLE H2/H3 SECTION COUNT:", sections.length);
sections.forEach((s) => console.log("  ", s));
console.log("----- FOLD POSITION OF THE SIX 30-SECOND FACTS -----");
reportProbes(fold);
const aboveCount = fold.filter((f) => f.found && f.aboveFold).length;
console.log(`ABOVE THE FOLD: ${aboveCount} of ${fold.length}`);
console.log("----- AND WHAT WAS ALREADY THERE -----");
reportProbes(kept);
const keptAbove = kept.filter((f) => f.found && f.aboveFold).length;
console.log(`STILL ABOVE THE FOLD: ${keptAbove} of ${kept.length}`);
if (process.env.DUMP_TEXT) {
  console.log("----- DEFAULT-VIEW TEXT -----");
  console.log(text);
}
await browser.close();
