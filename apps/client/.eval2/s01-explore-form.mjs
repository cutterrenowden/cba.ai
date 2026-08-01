// Explore the New analysis structured form: what fields exist?
import { chromium } from "@playwright/test";

const BASE = process.env.EVAL_BASE ?? "http://localhost:3111";
const STATE = "C:/Users/fenlei/Downloads/cba/cba.ai/apps/client/.eval2/state-3111.json";
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL: BASE });
page.setDefaultTimeout(120000);

const t0 = Date.now();
await page.goto(BASE + "/login", { timeout: 120000 });
console.log("login page loaded in", Date.now() - t0, "ms");
await page.getByLabel(/email/i).fill("e2e-manager@acme.test");
await page.getByLabel(/password/i).fill("e2e-password-123!");
const t1 = Date.now();
await Promise.all([
  page.waitForURL(u => !String(u).includes("/login"), { timeout: 120000 }),
  page.getByRole("button", { name: /sign in|log in/i }).click(),
]);
console.log("post-login URL:", page.url(), "in", Date.now() - t1, "ms");
await page.context().storageState({ path: STATE });

const t2 = Date.now();
await page.goto(BASE + "/planning/analyses/new", { timeout: 120000 });
await page.getByRole("button", { name: "Structured items" }).click();
await page.waitForTimeout(500);
console.log("new-analysis page in", Date.now() - t2, "ms");

console.log("----- PAGE TEXT -----");
console.log(await page.innerText("body"));

console.log("----- FORM CONTROLS -----");
const controls = await page.$$eval("input, select, textarea, button", els =>
  els.map(e => {
    const label = e.labels && e.labels[0] ? e.labels[0].textContent.trim() : "";
    return `${e.tagName.toLowerCase()}#${e.id || "-"} [name=${e.getAttribute("name") || "-"}] [type=${e.getAttribute("type") || "-"}] label="${label}" text="${(e.textContent || "").trim().slice(0, 60)}" placeholder="${e.getAttribute("placeholder") || ""}"${e.tagName === "SELECT" ? " options=" + Array.from(e.options).map(o => o.value).join("|") : ""}`;
  }).join("\n")
);
console.log(controls);

await browser.close();
