import { chromium } from "@playwright/test";
import { join } from "node:path";

async function main() {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto("http://localhost:3000/login");
  await p.fill('input[type="email"]', "manager@meridian.test");
  await p.fill('input[type="password"]', "meridian-demo-2026");
  await p.click('button[type="submit"]');
  await p.waitForLoadState("networkidle");
  await p.goto("http://localhost:3000/planning/analyses/cmss5rzbc000fsfrwipujujia");
  await p.waitForLoadState("networkidle");
  const strip = p.getByTestId("execution-approaches");
  await strip.scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  await p.screenshot({ path: join(__dirname, "..", ".demo-shots", "09-approaches.png") });
  console.log("strip visible:", await strip.isVisible());
  await b.close();
}
main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
