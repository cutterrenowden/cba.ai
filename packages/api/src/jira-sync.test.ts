/**
 * Jira sync tests against local Postgres with an injected fetch. Covers
 * create/update/unchanged upsert paths, sync-run records, failure recording,
 * and the not-connected guard.
 */
import { prisma } from "@cba/db";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { IntegrationNotConnectedError, connectJira } from "./jira";
import { listExternalWorkItems, syncJira } from "./jira-sync";
import type { SessionUser } from "./rbac";

const connectBody = {
  baseUrl: "https://acme-pilot.atlassian.net",
  email: "svc@acme.test",
  apiToken: "not-a-real-token",
};

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

function issue(key: string, summary: string, updated = "2026-07-10T09:00:00.000+0000") {
  return {
    id: key.replace(/\D/g, ""),
    key,
    fields: {
      summary,
      description: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: `Details for ${summary}` }] }],
      },
      labels: ["pilot"],
      status: { name: "To Do" },
      issuetype: { name: "Story" },
      priority: { name: "High" },
      updated,
      issuelinks: [],
      customfield_10016: 3,
    },
  };
}

/** Routes /myself to a fixed identity and /search/jql to the given issues. */
function jiraFetch(issues: unknown[]) {
  return vi.fn(async (url: string | URL | Request) => {
    const path = new URL(String(url)).pathname;
    if (path === "/rest/api/3/myself") return jsonResponse({ accountId: "svc-1" });
    if (path === "/rest/api/3/search/jql") return jsonResponse({ issues, isLast: true });
    throw new Error(`unexpected path ${path}`);
  }) as unknown as typeof fetch;
}

let companyId: string;
let admin: SessionUser;

beforeAll(async () => {
  process.env.INTEGRATION_CREDENTIALS_KEY = "test-only-key-with-enough-length";
  const company = await prisma.company.create({
    data: { name: `Jira Sync Co ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  companyId = company.id;
  const dbUser = await prisma.user.create({
    data: {
      companyId,
      email: `jira-sync-${Date.now()}@test.local`,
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
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
  await prisma.$disconnect();
});

describe("syncJira", () => {
  it("throws IntegrationNotConnectedError before any connection exists", async () => {
    await expect(syncJira(admin, { projectKey: "CBA" })).rejects.toBeInstanceOf(
      IntegrationNotConnectedError,
    );
  });

  it("first sync creates items and a succeeded sync run", async () => {
    await connectJira(admin, connectBody, { fetchImpl: jiraFetch([]) });

    const run = await syncJira(
      admin,
      { projectKey: "CBA" },
      { fetchImpl: jiraFetch([issue("CBA-1", "Build exporter"), issue("CBA-2", "Harden cookies")]) },
    );

    expect(run.status).toBe("succeeded");
    expect(run.itemsCreated).toBe(2);
    expect(run.itemsUpdated).toBe(0);
    expect(run.itemsUnchanged).toBe(0);
    expect(run.finishedAt).not.toBeNull();

    const items = await listExternalWorkItems(admin);
    expect(items.map((item) => item.externalKey).sort()).toEqual(["CBA-1", "CBA-2"]);
    expect(items[0].workItem.source).toBe("github_jira");
    expect(items[0].prohibitedDataFlagged).toBe(false);
  });

  it("re-sync with identical content reports unchanged; edits update in place", async () => {
    const unchangedRun = await syncJira(
      admin,
      { projectKey: "CBA" },
      { fetchImpl: jiraFetch([issue("CBA-1", "Build exporter"), issue("CBA-2", "Harden cookies")]) },
    );
    expect(unchangedRun.itemsUnchanged).toBe(2);
    expect(unchangedRun.itemsCreated).toBe(0);

    const editedRun = await syncJira(
      admin,
      { projectKey: "CBA" },
      {
        fetchImpl: jiraFetch([
          issue("CBA-1", "Build exporter v2", "2026-07-11T10:00:00.000+0000"),
          issue("CBA-2", "Harden cookies"),
        ]),
      },
    );
    expect(editedRun.itemsUpdated).toBe(1);
    expect(editedRun.itemsUnchanged).toBe(1);

    const items = await listExternalWorkItems(admin);
    expect(items.find((item) => item.externalKey === "CBA-1")?.title).toBe("Build exporter v2");
    // No duplicate rows on update.
    expect(items).toHaveLength(2);
  });

  it("records a failed sync run when Jira errors mid-pull", async () => {
    const failingFetch = vi.fn(async (url: string | URL | Request) => {
      const path = new URL(String(url)).pathname;
      if (path === "/rest/api/3/search/jql") return new Response("boom", { status: 503 });
      return jsonResponse({ accountId: "svc-1" });
    }) as unknown as typeof fetch;

    await expect(syncJira(admin, {}, { fetchImpl: failingFetch })).rejects.toThrow();

    const failed = await prisma.integrationSyncRun.findFirst({
      where: { companyId, status: "failed" },
      orderBy: { startedAt: "desc" },
    });
    expect(failed).not.toBeNull();
    expect(failed!.errorMessage).toContain("unavailable");
  });

  it("audits counts only - no issue titles in the audit payload", async () => {
    const audit = await prisma.auditLog.findFirst({
      where: { companyId, eventType: "integration.sync_completed" },
      orderBy: { createdAt: "desc" },
    });
    expect(audit).not.toBeNull();
    const payload = JSON.stringify(audit!.eventPayload);
    expect(payload).not.toContain("Build exporter");
    expect(payload).not.toContain("Harden cookies");
  });
});
