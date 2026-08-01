/**
 * Review API service tests: queue contents, decision lifecycle, RBAC, and
 * cross-tenant isolation. Uses the real local PostgreSQL database.
 */
import { loadFixture } from "@cba/contracts";
import { prisma } from "@cba/db";
import type { PricingResult } from "@cba/pricing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { importCompanyContext } from "./context";
import { createPlanningAnalysis } from "./planning";
import type { SessionUser } from "./rbac";
import { listPendingReviews, submitAnalysisReview } from "./review-api";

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
  manager: SessionUser;
}

async function seedTenant(label: string): Promise<Tenant> {
  const company = await prisma.company.create({
    data: { name: `ReviewApi ${label} ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  const mkUser = async (role: "admin" | "manager") => {
    const dbUser = await prisma.user.create({
      data: {
        companyId: company.id,
        email: `review-${label}-${role}-${Date.now()}@test.local`,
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
  return { companyId: company.id, admin: await mkUser("admin"), manager: await mkUser("manager") };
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
      goal: "Review lifecycle test plan",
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

describe("listPendingReviews", () => {
  it("lists the pending recommendation with its analysis id and goal", async () => {
    const { reviews } = await listPendingReviews(tenantA.admin);
    const entry = reviews.find((r) => r.analysisId === analysisId);
    expect(entry).toBeDefined();
    expect(entry).toMatchObject({
      goal: "Review lifecycle test plan",
      requiresHumanReview: true,
      reviewStatus: "pending",
    });
    expect(entry?.recommendationId).toBeTruthy();
    // Queue rows carry evidence standing (the honest replacement for the
    // uncalibrated confidence decimal) derived from the stored analysis.
    expect(entry?.evidenceStanding === "grounded" || entry?.evidenceStanding === "provisional").toBe(true);
    expect(Array.isArray(entry?.confirmBeforeApproval)).toBe(true);
    expect(entry!.confirmBeforeApproval!.length).toBeLessThanOrEqual(3);
  });

  it("is tenant-scoped: tenant B sees an empty queue", async () => {
    const { reviews } = await listPendingReviews(tenantB.admin);
    expect(reviews.find((r) => r.analysisId === analysisId)).toBeUndefined();
  });
});

describe("submitAnalysisReview", () => {
  it("tenant B cannot review tenant A's analysis", async () => {
    await expect(
      submitAnalysisReview(tenantB.admin, analysisId, {
        decision: "approve",
        reasonCode: "capacity_confirmed",
        reason: "Attempted cross-tenant approval",
      }),
    ).rejects.toThrow(/NotFound/);
  });

  it("rejects roles without reviewRecommendations permission", async () => {
    await expect(
      submitAnalysisReview(tenantA.manager, analysisId, {
        decision: "approve",
        reasonCode: "capacity_confirmed",
        reason: "Manager should not be able to review",
      }),
    ).rejects.toThrow(/Forbidden/);
  });

  it("approve records the decision, flips reviewStatus, and clears the queue", async () => {
    const response = await submitAnalysisReview(tenantA.admin, analysisId, {
      decision: "approve",
      reasonCode: "capacity_confirmed",
      reason: "Mentor and reviewer capacity verified for this quarter.",
    });
    expect(response).toMatchObject({
      analysisId,
      decision: "approve",
      reviewStatus: "approved",
      reasonCode: "capacity_confirmed",
    });
    expect(response.decisionId).toBeTruthy();

    const { reviews } = await listPendingReviews(tenantA.admin);
    expect(reviews.find((r) => r.analysisId === analysisId)).toBeUndefined();

    const audit = await prisma.auditLog.findFirst({
      where: { companyId: tenantA.companyId, eventType: "review.decision", targetId: response.decisionId },
    });
    expect(audit).not.toBeNull();
  });

  it("unknown analysis id is NotFound", async () => {
    await expect(
      submitAnalysisReview(tenantA.admin, "nonexistent-id", {
        decision: "approve",
        reasonCode: "x",
        reason: "y",
      }),
    ).rejects.toThrow(/NotFound/);
  });
});
