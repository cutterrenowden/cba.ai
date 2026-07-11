/**
 * Cross-tenant isolation tests (closes the blueprint's "tenant isolation
 * tests" requirement). Two seeded tenants; every service must scope reads
 * and writes to the caller's companyId from the session - an attacker with
 * a valid session in tenant B must never see or affect tenant A data.
 */
import { loadFixture } from "@cba/contracts";
import { prisma } from "@cba/db";
import type { PricingResult } from "@cba/pricing";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { importCompanyContext, getCompanyContext } from "./context";
import { IntegrationNotConnectedError, connectJira, getJiraCredentials, listIntegrationStatuses } from "./jira";
import { listExternalWorkItems, syncJira } from "./jira-sync";
import { createPlanningAnalysis, getPlanningAnalysis, listPlanningAnalyses, recomputePlanningAnalysis } from "./planning";
import type { SessionUser } from "./rbac";

const pricing: PricingResult = {
  available: true,
  fetchedAt: "2026-07-10T00:00:00.000Z",
  source: "test",
  staleAfterDays: 14,
  isStale: false,
  models: [],
};

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

const jiraFetch = vi.fn(async (url: string | URL | Request) => {
  const path = new URL(String(url)).pathname;
  if (path === "/rest/api/3/myself") return jsonResponse({ accountId: "svc-1" });
  if (path === "/rest/api/3/search/jql") {
    return jsonResponse({
      issues: [
        {
          id: "1",
          key: "TEN-1",
          fields: {
            summary: "Tenant A secret roadmap item",
            description: null,
            labels: [],
            status: { name: "To Do" },
            issuetype: { name: "Story" },
            updated: "2026-07-10T09:00:00.000+0000",
            issuelinks: [],
            customfield_10016: 2,
          },
        },
      ],
      isLast: true,
    });
  }
  throw new Error(`unexpected path ${path}`);
}) as unknown as typeof fetch;

interface Tenant {
  companyId: string;
  admin: SessionUser;
}

async function seedTenant(label: string): Promise<Tenant> {
  const company = await prisma.company.create({
    data: { name: `Isolation ${label} ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  const dbUser = await prisma.user.create({
    data: {
      companyId: company.id,
      email: `iso-${label}-${Date.now()}@test.local`,
      name: label,
      passwordHash: "x",
      role: "admin",
    },
  });
  return {
    companyId: company.id,
    admin: { id: dbUser.id, email: dbUser.email, name: label, role: "admin", companyId: company.id },
  };
}

async function cleanupTenant(companyId: string) {
  await prisma.planningAnalysis.deleteMany({ where: { companyId } });
  await prisma.recommendation.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.analysisRun.deleteMany({ where: { companyId } });
  await prisma.externalWorkItem.deleteMany({ where: { companyId } });
  await prisma.integrationSyncRun.deleteMany({ where: { companyId } });
  await prisma.integrationConnection.deleteMany({ where: { companyId } });
  await prisma.llmUsageEvent.deleteMany({ where: { companyId } });
  await prisma.contextFactLog.deleteMany({ where: { companyId } });
  await prisma.companyContext.deleteMany({ where: { companyId } });
  await prisma.resourceProfile.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
}

let tenantA: Tenant;
let tenantB: Tenant;
let tenantAAnalysisId: string;

beforeAll(async () => {
  process.env.INTEGRATION_CREDENTIALS_KEY = "test-only-key-with-enough-length";
  tenantA = await seedTenant("A");
  tenantB = await seedTenant("B");

  // Tenant A gets full data: context, Jira connection, synced items, analysis.
  await importCompanyContext(tenantA.admin, loadFixture("context-import-template"));
  await connectJira(
    tenantA.admin,
    { baseUrl: "https://tenant-a.atlassian.net", email: "svc@a.test", apiToken: "tenant-a-token" },
    { fetchImpl: jiraFetch },
  );
  await syncJira(tenantA.admin, {}, { fetchImpl: jiraFetch });
  const analysis = await createPlanningAnalysis(
    tenantA.admin,
    { goal: "Tenant A plan", workItemSource: { provider: "github_jira" }, constraints: { budgetUsd: null, deadlineWeeks: null } },
    { pricing },
  );
  tenantAAnalysisId = analysis.id;
});

afterAll(async () => {
  delete process.env.INTEGRATION_CREDENTIALS_KEY;
  await cleanupTenant(tenantA.companyId);
  await cleanupTenant(tenantB.companyId);
  await prisma.$disconnect();
});

describe("tenant isolation: Jira integration", () => {
  it("tenant B cannot see tenant A's connection status", async () => {
    const statuses = await listIntegrationStatuses(tenantB.admin);
    const jira = statuses.find((status) => status.provider === "github_jira");
    // B has only the seed-less default: no connected Jira.
    expect(jira?.status ?? "disconnected").not.toBe("connected");
    expect(JSON.stringify(statuses)).not.toContain("tenant-a.atlassian.net");
  });

  it("tenant B cannot read tenant A's credentials", async () => {
    await expect(getJiraCredentials(tenantB.companyId)).rejects.toBeInstanceOf(
      IntegrationNotConnectedError,
    );
  });

  it("tenant B cannot sync or list tenant A's work items", async () => {
    await expect(syncJira(tenantB.admin, {})).rejects.toBeInstanceOf(IntegrationNotConnectedError);
    const items = await listExternalWorkItems(tenantB.admin);
    expect(items).toEqual([]);
  });

  it("tenant B cannot start an analysis from tenant A's synced items", async () => {
    await expect(
      createPlanningAnalysis(
        tenantB.admin,
        { goal: "Steal A's backlog", workItemSource: { provider: "github_jira" }, constraints: { budgetUsd: null, deadlineWeeks: null } },
        { pricing },
      ),
    ).rejects.toBeInstanceOf(IntegrationNotConnectedError);
  });
});

describe("tenant isolation: planning and context", () => {
  it("tenant B cannot read tenant A's analysis by id", async () => {
    expect(await getPlanningAnalysis(tenantB.admin, tenantAAnalysisId)).toBeNull();
  });

  it("tenant B cannot recompute tenant A's analysis", async () => {
    await expect(
      recomputePlanningAnalysis(tenantB.admin, tenantAAnalysisId, { effortMultiplier: 2 }, { pricing }),
    ).rejects.toThrow(/NotFound/);
  });

  it("tenant B's analysis list excludes tenant A's analyses", async () => {
    const list = await listPlanningAnalyses(tenantB.admin);
    expect(list.find((row) => row.id === tenantAAnalysisId)).toBeUndefined();
  });

  it("tenant B has no access to tenant A's context", async () => {
    const context = await getCompanyContext(tenantB.admin);
    // Either empty/null context or one that carries no tenant A facts.
    expect(JSON.stringify(context ?? {})).not.toContain("Tenant A");
  });
});

describe("tenant isolation: storage invariants", () => {
  it("external work items are keyed per company (same key can exist in both tenants)", async () => {
    // Connect and sync the same issue key for tenant B; must not collide.
    await connectJira(
      tenantB.admin,
      { baseUrl: "https://tenant-b.atlassian.net", email: "svc@b.test", apiToken: "tenant-b-token" },
      { fetchImpl: jiraFetch },
    );
    await syncJira(tenantB.admin, {}, { fetchImpl: jiraFetch });

    const itemsA = await listExternalWorkItems(tenantA.admin);
    const itemsB = await listExternalWorkItems(tenantB.admin);
    expect(itemsA.map((item) => item.externalKey)).toContain("TEN-1");
    expect(itemsB.map((item) => item.externalKey)).toContain("TEN-1");

    const rows = await prisma.externalWorkItem.findMany({ where: { externalKey: "TEN-1" } });
    const companies = new Set(rows.map((row) => row.companyId));
    expect(companies.has(tenantA.companyId)).toBe(true);
    expect(companies.has(tenantB.companyId)).toBe(true);
  });

  it("sync runs are scoped per company", async () => {
    const runsB = await prisma.integrationSyncRun.findMany({ where: { companyId: tenantB.companyId } });
    expect(runsB.length).toBeGreaterThan(0);
    const crossRuns = await prisma.integrationSyncRun.findMany({
      where: { companyId: tenantB.companyId, connection: { companyId: tenantA.companyId } },
    });
    expect(crossRuns).toEqual([]);
  });
});
