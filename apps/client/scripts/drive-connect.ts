/** Drive the demo Jira connect + sync through the real HTTP routes as admin. */
import { chromium } from "@playwright/test";
import { join } from "node:path";

const BASE = "http://localhost:3000";

async function main() {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/login`);
  await p.fill('input[type="email"]', "admin@meridian.test");
  await p.fill('input[type="password"]', process.env.SEED_DEMO_PASSWORD ?? "meridian-demo-2026");
  await p.click('button[type="submit"]');
  await p.waitForLoadState("networkidle");

  const connect = await p.request.post(`${BASE}/api/v1/integrations/jira/connect`, {
    data: {
      baseUrl: "https://meridian-demo.atlassian.net",
      email: "planning-bot@meridian.example",
      apiToken: "demo-mode-token",
    },
  });
  console.log("connect:", connect.status(), (await connect.text()).slice(0, 220));

  const sync = await p.request.post(`${BASE}/api/v1/integrations/jira/sync`, {
    data: { maxItems: 50 },
  });
  console.log("sync:", sync.status(), (await sync.text()).slice(0, 300));

  const items = await p.request.get(`${BASE}/api/v1/work-items`);
  const parsed = (await items.json()) as { items?: Array<{ externalKey: string; estimatedHours?: unknown; dependencies?: unknown }> };
  const list = parsed.items ?? (parsed as unknown as Array<unknown>);
  console.log("work items:", Array.isArray(list) ? list.length : JSON.stringify(parsed).slice(0, 200));
  if (Array.isArray(list) && list.length > 0) {
    console.log("sample:", JSON.stringify(list[0]).slice(0, 300));
  }

  await p.goto(`${BASE}/planning/integrations`);
  await p.waitForLoadState("networkidle");
  await p.screenshot({ path: join(__dirname, "..", ".demo-shots", "10-connected.png") });
  await b.close();
}
main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
