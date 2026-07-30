/**
 * Concurrency regressions from the overnight reliability audit: identical
 * in-flight LLM calls must never 500 on the cache-upsert race, and two
 * concurrent Jira syncs of the same project must both succeed.
 */
import { createLlmClient } from "@cba/ai";
import { prisma } from "@cba/db";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { connectJira } from "./jira";
import { syncJira } from "./jira-sync";
import type { SessionUser } from "./rbac";
import { meteredComplete } from "./usage";

let companyId: string;
let admin: SessionUser;

beforeAll(async () => {
  process.env.INTEGRATION_CREDENTIALS_KEY = "test-only-key-with-enough-length";
  const company = await prisma.company.create({
    data: { name: `Concurrency Co ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  companyId = company.id;
  const dbUser = await prisma.user.create({
    data: {
      companyId,
      email: `concurrency-${Date.now()}@test.local`,
      name: "Admin",
      passwordHash: "x",
      role: "admin",
    },
  });
  admin = { id: dbUser.id, email: dbUser.email, name: "Admin", role: "admin", companyId };
});

afterAll(async () => {
  delete process.env.INTEGRATION_CREDENTIALS_KEY;
  await prisma.externalWorkItem.deleteMany({ where: { companyId } });
  await prisma.integrationSyncRun.deleteMany({ where: { companyId } });
  await prisma.integrationConnection.deleteMany({ where: { companyId } });
  await prisma.llmAnalysisCache.deleteMany({ where: { companyId } });
  await prisma.llmUsageEvent.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
  await prisma.$disconnect();
});

describe("concurrent identical metered calls", () => {
  it("all resolve; the cache-upsert race never surfaces as an error", async () => {
    const client = createLlmClient(
      { mode: "managed", provider: "mock", model: "mock-model", credentialsRef: "none" },
      { mockResponder: () => JSON.stringify({ answer: "ok" }) },
    );
    const request = {
      system: "You are a test agent.",
      user: "Concurrent identical request",
      schema: z.object({ answer: z.string() }),
    };

    const results = await Promise.allSettled(
      Array.from({ length: 4 }, () =>
        meteredComplete({ companyId, agentName: "ConcurrencyProbeAgent", client, request }),
      ),
    );

    expect(results.map((r) => r.status)).toEqual(["fulfilled", "fulfilled", "fulfilled", "fulfilled"]);
    // Exactly one cache row landed for the identical input.
    const cacheRows = await prisma.llmAnalysisCache.count({
      where: { companyId, agentName: "ConcurrencyProbeAgent" },
    });
    expect(cacheRows).toBe(1);
    // A later identical call is served from cache at $0.
    const again = await meteredComplete({ companyId, agentName: "ConcurrencyProbeAgent", client, request });
    expect(again.cached).toBe(true);
    expect(again.costUsd).toBe(0);
  });
});

describe("concurrent Jira syncs", () => {
  it("both syncs succeed and the items are stored once", async () => {
    const issues = [
      {
        id: "1",
        key: "CONC-1",
        fields: {
          summary: "Export rows",
          description: null,
          labels: [],
          status: { name: "To Do" },
          issuetype: { name: "Task" },
          priority: { name: "Medium" },
          updated: "2026-07-10T09:00:00.000+0000",
          issuelinks: [],
          customfield_10016: 3,
        },
      },
      {
        id: "2",
        key: "CONC-2",
        fields: {
          summary: "Filter rows",
          description: null,
          labels: [],
          status: { name: "To Do" },
          issuetype: { name: "Task" },
          priority: { name: "Medium" },
          updated: "2026-07-10T10:00:00.000+0000",
          issuelinks: [],
          customfield_10016: 2,
        },
      },
    ];
    const jiraFetch = vi.fn(async (url: string | URL | Request) => {
      const path = new URL(String(url)).pathname;
      const body = path === "/rest/api/3/myself" ? { accountId: "svc-1" } : { issues, isLast: true };
      return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
    }) as unknown as typeof fetch;

    await connectJira(
      admin,
      { baseUrl: "https://concurrency.atlassian.net", email: "svc@test.local", apiToken: "not-a-real-token" },
      { fetchImpl: jiraFetch },
    );

    const outcomes = await Promise.allSettled([
      syncJira(admin, { projectKey: "CONC" }, { fetchImpl: jiraFetch }),
      syncJira(admin, { projectKey: "CONC" }, { fetchImpl: jiraFetch }),
    ]);
    expect(outcomes.map((o) => o.status)).toEqual(["fulfilled", "fulfilled"]);

    const stored = await prisma.externalWorkItem.findMany({ where: { companyId } });
    expect(stored.map((i) => i.externalKey).sort()).toEqual(["CONC-1", "CONC-2"]);
  });
});
