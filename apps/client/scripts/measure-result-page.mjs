// Pass-3 render measurement: create a structured analysis on the :3111
// fixture app, then measure the DEFAULT (collapsed) result view — visible
// word count + visible H2/H3 sections. No <details> are opened.
import { chromium } from "@playwright/test";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3111";
const STATE = process.env.STORAGE_STATE ?? null;
const REUSE = process.env.AID ?? null;

const browser = await chromium.launch();
const ctx = await browser.newContext({
  baseURL: BASE,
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

console.log("FINAL URL:", page.url());
console.log("VISIBLE WORD COUNT (default view):", words.length);
console.log("VISIBLE H2/H3 SECTION COUNT:", sections.length);
sections.forEach((s) => console.log("  ", s));
console.log("----- DEFAULT-VIEW TEXT -----");
console.log(text);
await browser.close();
