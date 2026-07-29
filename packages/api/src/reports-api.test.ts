/**
 * Report export API service tests: review gating, decision lifecycle, RBAC,
 * and cross-tenant isolation. Uses the real local PostgreSQL database.
 */
import { loadFixture } from "@cba/contracts";
import { prisma } from "@cba/db";
import type { PricingResult } from "@cba/pricing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { importCompanyContext } from "./context";
import { createPlanningAnalysis } from "./planning";
import type { SessionUser } from "./rbac";
import { submitAnalysisReview } from "./review-api";
import { exportAnalysisReport, listReports, ReviewRequiredError } from "./reports-api";

const pricing: PricingResult = {
  available: true,
  fetchedAt: "2026-07-10T00:00:00.000Z",
  source: "test",
  staleAfterDays: 14,
  isStale: false,
  models: [],
};

interface Tenant {
  companyId: string;
  admin: SessionUser;
  reviewer: SessionUser;
}

async function seedTenant(label: string): Promise<Tenant> {
  const company = await prisma.company.create({
    data: { name: `ReportsApi ${label} ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  const mkUser = async (role: "admin" | "reviewer") => {
    const dbUser = await prisma.user.create({
      data: {
        companyId: company.id,
        email: `reports-${label}-${role}-${Date.now()}@test.local`,
        name: `${label} ${role}`,
        passwordHash: "x",
        role,
      },
    });
    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role,
      companyId: company.id,
    } satisfies SessionUser;
  };
  return { companyId: company.id, admin: await mkUser("admin"), reviewer: await mkUser("reviewer") };
}

async function cleanupTenant(companyId: string) {
  await prisma.reviewDecision.deleteMany({ where: { recommendation: { analysisRun: { companyId } } } });
  await prisma.reportExport.deleteMany({ where: { recommendation: { analysisRun: { companyId } } } });
  await prisma.planningAnalysis.deleteMany({ where: { companyId } });
  await prisma.recommendation.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.analysisRun.deleteMany({ where: { companyId } });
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
let analysisId: string;

beforeAll(async () => {
  tenantA = await seedTenant("A");
  tenantB = await seedTenant("B");
  await importCompanyContext(tenantA.admin, loadFixture("context-import-template"));
  const template = loadFixture<{ work: { items: unknown[] } }>("context-import-template");
  const analysis = await createPlanningAnalysis(
    tenantA.admin,
    {
      goal: "Report export test plan",
      workItems: template.work.items as never,
      constraints: { budgetUsd: null, deadlineWeeks: null },
    },
    { pricing },
  );
  analysisId = analysis.id;
});

afterAll(async () => {
  await cleanupTenant(tenantA.companyId);
  await cleanupTenant(tenantB.companyId);
  await prisma.$disconnect();
});

describe("exportAnalysisReport", () => {
  it("is blocked with ReviewRequiredError while review is pending", async () => {
    await expect(
      exportAnalysisReport(tenantA.admin, analysisId, "markdown"),
    ).rejects.toBeInstanceOf(ReviewRequiredError);
  });

  it("tenant B cannot export tenant A's analysis", async () => {
    await expect(
      exportAnalysisReport(tenantB.admin, analysisId, "markdown"),
    ).rejects.toThrow(/NotFound/);
  });

  it("exports markdown and json after approval, with audit rows", async () => {
    await submitAnalysisReview(tenantA.admin, analysisId, {
      decision: "approve",
      reasonCode: "capacity_confirmed",
      reason: "Verified for export test.",
    });

    const markdown = await exportAnalysisReport(tenantA.admin, analysisId, "markdown");
    expect(markdown).toMatchObject({ analysisId, format: "markdown" });
    expect(markdown.content).toContain("Decision Support Report");
    expect(markdown.content).toContain("Decision support only");
    // Human-readable decision brief: goal-titled, decision-attributed,
    // exporter-named, no raw JSON fences (BL-05).
    expect(markdown.content.startsWith("# Report export test plan")).toBe(true);
    expect(markdown.content).toContain(tenantA.admin.name);
    expect(markdown.content).toContain("capacity_confirmed");
    expect(markdown.content).toContain("Verified for export test.");
    expect(markdown.content).not.toContain("```");
    expect(markdown.content).toContain("## Ranked options");
    expect(markdown.content).toContain("## Cost breakdown");

    const json = await exportAnalysisReport(tenantA.admin, analysisId, "json");
    expect(json.format).toBe("json");
    const parsed = JSON.parse(json.content) as { decision_support_only: boolean };
    expect(parsed.decision_support_only).toBe(true);

    const audit = await prisma.auditLog.findFirst({
      where: { companyId: tenantA.companyId, eventType: "report.exported", targetId: markdown.id },
    });
    expect(audit).not.toBeNull();
  });

  it("unknown analysis id is NotFound", async () => {
    await expect(
      exportAnalysisReport(tenantA.admin, "nonexistent-id", "markdown"),
    ).rejects.toThrow(/NotFound/);
  });
});

describe("listReports", () => {
  it("lists the company's exports newest first with analysis linkage", async () => {
    const { reports } = await listReports(tenantA.admin);
    expect(reports.length).toBeGreaterThanOrEqual(2);
    expect(reports.every((r) => r.analysisId === analysisId)).toBe(true);
    const timestamps = reports.map((r) => r.createdAt);
    expect([...timestamps].sort().reverse()).toEqual(timestamps);
  });

  it("serves human-readable export metadata: goal, recommended option, exporter (BL-06)", async () => {
    const { reports } = await listReports(tenantA.admin);
    for (const report of reports) {
      expect(report.goal).toBe("Report export test plan");
      expect(report.recommendedOption).not.toBeNull();
      expect(report.exportedBy).toEqual({
        name: tenantA.admin.name,
        email: tenantA.admin.email,
      });
      // The stored artifact itself is served with the row.
      expect(report.content.length).toBeGreaterThan(0);
    }
  });

  it("is tenant-scoped: tenant B sees no reports", async () => {
    const { reports } = await listReports(tenantB.admin);
    expect(reports).toEqual([]);
  });
});
