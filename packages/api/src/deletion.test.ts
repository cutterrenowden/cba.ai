/**
 * Deletion & retention tests against the local Postgres database.
 * Covers authorization, cross-tenant isolation, cascade completeness,
 * recompute-lineage handling, retention windows, and failure/rollback.
 */
import { prisma } from "@cba/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  AnalysisNotFoundError,
  deleteAnalysis,
  deleteWorkspace,
  DeletionConfirmationError,
  enforceRetentionForCompany,
} from "./deletion";
import type { SessionUser } from "./rbac";

const PASSWORD_HASH = "$2a$10$abcdefghijklmnopqrstuv"; // not verified except in workspace-delete tests

async function makeCompany(name: string): Promise<string> {
  const c = await prisma.company.create({
    data: { name, jurisdictionPolicy: { US: true } as object },
  });
  return c.id;
}

async function makeUser(
  companyId: string,
  role: "admin" | "manager" | "reviewer" | "finance_analyst",
  passwordHash = PASSWORD_HASH,
): Promise<SessionUser> {
  const u = await prisma.user.create({
    data: {
      companyId,
      email: `${role}-${companyId}-${Math.round(performance.now())}@t.local`,
      name: role,
      passwordHash,
      role,
    },
  });
  return { id: u.id, email: u.email, name: role, role, companyId };
}

/**
 * Seeds one analysis (AnalysisRun + PlanningAnalysis) with a full subtree:
 * Recommendation + ReviewDecision + ReportExport + OutcomeRecord. Optional
 * parentId links a recompute child; createdAt overrides the timestamp.
 */
async function seedAnalysis(
  companyId: string,
  userId: string,
  opts: { parentId?: string; createdAt?: Date } = {},
): Promise<{ analysisId: string; runId: string; recommendationId: string }> {
  const run = await prisma.analysisRun.create({
    data: {
      companyId,
      initiatedById: userId,
      mode: "project_level",
      status: "complete",
      modelVersions: {} as object,
      ...(opts.createdAt ? { createdAt: opts.createdAt } : {}),
    },
  });
  const rec = await prisma.recommendation.create({
    data: {
      analysisRunId: run.id,
      rankedOptionsJson: [] as object,
      sensitivityJson: [] as object,
      assumptionsJson: [] as object,
      warningsJson: [] as object,
      confidence: 0.5,
      explanation: "x",
      jsonSummary: {} as object,
    },
  });
  await prisma.reviewDecision.create({
    data: {
      recommendationId: rec.id,
      reviewerId: userId,
      decision: "approve",
      reasonCode: "ok",
      reason: "ok",
      previousSnapshot: {} as object,
    },
  });
  await prisma.reportExport.create({
    data: { recommendationId: rec.id, format: "markdown", content: "secret report body" },
  });
  await prisma.outcomeRecord.create({
    data: { companyId, analysisRunId: run.id, loggedById: userId, actualTimeHours: 10 },
  });
  const pa = await prisma.planningAnalysis.create({
    data: {
      companyId,
      initiatedById: userId,
      analysisRunId: run.id,
      parentId: opts.parentId,
      goal: "secret goal text",
      status: "complete",
      contextSnapshotJson: {} as object,
      normalizedInputsJson: {} as object,
      scenarioSetJson: {} as object,
      sensitivityJson: {} as object,
      clarificationsJson: {} as object,
      assumptionsJson: {} as object,
      warningsJson: {} as object,
      includedDataCategoriesJson: [] as object,
      llmMetaJson: {} as object,
      confidence: 0.5,
      completenessScore: 0.5,
      ...(opts.createdAt ? { createdAt: opts.createdAt } : {}),
    },
  });
  return { analysisId: pa.id, runId: run.id, recommendationId: rec.id };
}

async function cleanupCompany(companyId: string): Promise<void> {
  await prisma.reportExport.deleteMany({ where: { recommendation: { analysisRun: { companyId } } } });
  await prisma.reviewDecision.deleteMany({ where: { recommendation: { analysisRun: { companyId } } } });
  await prisma.outcomeRecord.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.planningAnalysis.deleteMany({ where: { companyId } });
  await prisma.recommendation.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.analysisRun.deleteMany({ where: { companyId } });
  await prisma.llmAnalysisCache.deleteMany({ where: { companyId } });
  await prisma.integrationEvent.deleteMany({ where: { connection: { companyId } } });
  await prisma.integrationSyncRun.deleteMany({ where: { companyId } });
  await prisma.externalWorkItem.deleteMany({ where: { companyId } });
  await prisma.integrationConnection.deleteMany({ where: { companyId } });
  await prisma.resourceProfile.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.adminSettings.deleteMany({ where: { companyId } });
  await prisma.usagePolicy.deleteMany({ where: { companyId } });
  await prisma.invitation.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
}

describe("deleteAnalysis", () => {
  let coA: string;
  let coB: string;
  let adminA: SessionUser;
  let reviewerA: SessionUser;

  beforeEach(async () => {
    coA = await makeCompany(`del-A ${Date.now()}-${Math.random()}`);
    coB = await makeCompany(`del-B ${Date.now()}-${Math.random()}`);
    adminA = await makeUser(coA, "admin");
    reviewerA = await makeUser(coA, "reviewer");
  });
  afterEach(async () => {
    await cleanupCompany(coA);
    await cleanupCompany(coB);
  });

  it("is denied to a role without deleteAnalyses (reviewer)", async () => {
    const { analysisId } = await seedAnalysis(coA, adminA.id);
    await expect(deleteAnalysis(reviewerA, analysisId)).rejects.toThrow(/Forbidden/);
    expect(await prisma.planningAnalysis.count({ where: { companyId: coA } })).toBe(1);
  });

  it("deletes the analysis and its entire subtree", async () => {
    const { analysisId, runId } = await seedAnalysis(coA, adminA.id);
    const result = await deleteAnalysis(adminA, analysisId);
    expect(result.analysesDeleted).toBe(1);
    expect(await prisma.planningAnalysis.count({ where: { id: analysisId } })).toBe(0);
    expect(await prisma.analysisRun.count({ where: { id: runId } })).toBe(0);
    expect(await prisma.recommendation.count({ where: { analysisRunId: runId } })).toBe(0);
    expect(await prisma.reviewDecision.count({ where: { recommendation: { analysisRunId: runId } } })).toBe(0);
    expect(await prisma.reportExport.count({ where: { recommendation: { analysisRunId: runId } } })).toBe(0);
    expect(await prisma.outcomeRecord.count({ where: { analysisRunId: runId } })).toBe(0);
    // Audit row records the deletion, counts only.
    const audit = await prisma.auditLog.findFirst({
      where: { companyId: coA, eventType: "analysis.deleted" },
    });
    expect(audit).not.toBeNull();
    expect(JSON.stringify(audit!.eventPayload)).not.toContain("secret goal");
  });

  it("deletes the whole recompute lineage when deleting the root", async () => {
    const root = await seedAnalysis(coA, adminA.id);
    const child = await seedAnalysis(coA, adminA.id, { parentId: root.analysisId });
    const grandchild = await seedAnalysis(coA, adminA.id, { parentId: child.analysisId });
    const result = await deleteAnalysis(adminA, root.analysisId);
    expect(result.analysesDeleted).toBe(3);
    expect(await prisma.planningAnalysis.count({ where: { companyId: coA } })).toBe(0);
    expect(
      await prisma.analysisRun.count({
        where: { id: { in: [root.runId, child.runId, grandchild.runId] } },
      }),
    ).toBe(0);
  });

  it("cannot delete another tenant's analysis (cross-tenant)", async () => {
    const otherAdmin = await makeUser(coB, "admin");
    const otherAnalysis = await seedAnalysis(coB, otherAdmin.id);
    await expect(deleteAnalysis(adminA, otherAnalysis.analysisId)).rejects.toBeInstanceOf(
      AnalysisNotFoundError,
    );
    // Tenant B's analysis is untouched.
    expect(await prisma.planningAnalysis.count({ where: { id: otherAnalysis.analysisId } })).toBe(1);
  });

  it("throws NotFound for an unknown id", async () => {
    await expect(deleteAnalysis(adminA, "does-not-exist")).rejects.toBeInstanceOf(
      AnalysisNotFoundError,
    );
  });
});

describe("deleteWorkspace", () => {
  const REAL_PASSWORD = "correct-horse-battery";
  let coA: string;
  let coB: string;
  let adminA: SessionUser;
  let managerA: SessionUser;
  let companyName: string;

  beforeEach(async () => {
    companyName = `ws-A ${Date.now()}-${Math.random()}`;
    coA = await makeCompany(companyName);
    coB = await makeCompany(`ws-B ${Date.now()}-${Math.random()}`);
    // Real bcrypt hash so password verification works.
    const bcrypt = (await import("bcryptjs")).default;
    const hash = await bcrypt.hash(REAL_PASSWORD, 4);
    adminA = await makeUser(coA, "admin", hash);
    managerA = await makeUser(coA, "manager", hash);
    // Populate a representative spread of company-owned rows.
    await seedAnalysis(coA, adminA.id);
    await prisma.adminSettings.create({
      data: { companyId: coA, scoringWeights: {} as object, providerAllowlist: [] as object },
    });
    await prisma.resourceProfile.create({
      data: {
        companyId: coA,
        label: "eng",
        resourceType: "human",
        roleLevel: "mid",
        headcount: 2,
        availabilityPct: 1,
        allocationPct: 1,
        skillsJson: [] as object,
      },
    });
    const conn = await prisma.integrationConnection.create({
      data: {
        companyId: coA,
        provider: "jira",
        status: "connected",
        scopes: [] as object,
        dataCategories: [] as object,
        credentialsJson: { encrypted: "sealed", site: "x.atlassian.net" },
      },
    });
    await prisma.externalWorkItem.create({
      data: {
        companyId: coA,
        connectionId: conn.id,
        provider: "jira",
        externalKey: "K-1",
        title: "t",
        status: "todo",
        contentHash: "h",
        normalizedJson: {} as object,
        rawJson: {} as object,
      },
    });
  });
  afterEach(async () => {
    await cleanupCompany(coA);
    await cleanupCompany(coB);
  });

  it("is denied to a non-admin", async () => {
    await expect(
      deleteWorkspace(managerA, { password: REAL_PASSWORD, confirmationName: companyName }),
    ).rejects.toThrow(/Forbidden/);
    expect(await prisma.company.count({ where: { id: coA } })).toBe(1);
  });

  it("rejects a wrong password and deletes nothing (failure path)", async () => {
    await expect(
      deleteWorkspace(adminA, { password: "wrong", confirmationName: companyName }),
    ).rejects.toBeInstanceOf(DeletionConfirmationError);
    expect(await prisma.company.count({ where: { id: coA } })).toBe(1);
    expect(await prisma.planningAnalysis.count({ where: { companyId: coA } })).toBe(1);
    expect(await prisma.integrationConnection.count({ where: { companyId: coA } })).toBe(1);
  });

  it("rejects a mismatched workspace name and deletes nothing", async () => {
    await expect(
      deleteWorkspace(adminA, { password: REAL_PASSWORD, confirmationName: "Wrong Name" }),
    ).rejects.toBeInstanceOf(DeletionConfirmationError);
    expect(await prisma.company.count({ where: { id: coA } })).toBe(1);
  });

  it("erases the entire workspace and leaves other tenants intact", async () => {
    // Seed tenant B so we can prove isolation.
    const adminB = await makeUser(coB, "admin");
    await seedAnalysis(coB, adminB.id);

    const result = await deleteWorkspace(adminA, {
      password: REAL_PASSWORD,
      confirmationName: companyName,
    });
    expect(result.deleted).toBe(true);

    // Everything for A is gone.
    expect(await prisma.company.count({ where: { id: coA } })).toBe(0);
    expect(await prisma.user.count({ where: { companyId: coA } })).toBe(0);
    expect(await prisma.planningAnalysis.count({ where: { companyId: coA } })).toBe(0);
    expect(await prisma.integrationConnection.count({ where: { companyId: coA } })).toBe(0);
    expect(await prisma.externalWorkItem.count({ where: { companyId: coA } })).toBe(0);
    expect(await prisma.adminSettings.count({ where: { companyId: coA } })).toBe(0);
    expect(await prisma.resourceProfile.count({ where: { companyId: coA } })).toBe(0);

    // Tenant B untouched.
    expect(await prisma.company.count({ where: { id: coB } })).toBe(1);
    expect(await prisma.planningAnalysis.count({ where: { companyId: coB } })).toBe(1);
  });
});

describe("enforceRetentionForCompany", () => {
  let co: string;
  let admin: SessionUser;
  const NOW = new Date("2026-07-31T00:00:00.000Z");
  const OLD = new Date("2015-01-01T00:00:00.000Z"); // ~11.5y before NOW (well past 2555 days)
  const RECENT = new Date("2026-07-01T00:00:00.000Z");

  beforeEach(async () => {
    co = await makeCompany(`ret ${Date.now()}-${Math.random()}`);
    admin = await makeUser(co, "admin");
  });
  afterEach(async () => {
    await cleanupCompany(co);
  });

  it("deletes analyses older than retentionDays, keeps recent ones", async () => {
    const old = await seedAnalysis(co, admin.id, { createdAt: OLD });
    const recent = await seedAnalysis(co, admin.id, { createdAt: RECENT });
    const result = await enforceRetentionForCompany(co, NOW);
    expect(result.analysesDeleted).toBe(1);
    expect(await prisma.planningAnalysis.count({ where: { id: old.analysisId } })).toBe(0);
    expect(await prisma.planningAnalysis.count({ where: { id: recent.analysisId } })).toBe(1);
  });

  it("keeps an old root when a recompute descendant is still recent (no dangling ref)", async () => {
    const oldRoot = await seedAnalysis(co, admin.id, { createdAt: OLD });
    const recentChild = await seedAnalysis(co, admin.id, {
      parentId: oldRoot.analysisId,
      createdAt: RECENT,
    });
    const result = await enforceRetentionForCompany(co, NOW);
    // Newest member of the lineage is recent, so nothing is deleted.
    expect(result.analysesDeleted).toBe(0);
    expect(await prisma.planningAnalysis.count({ where: { id: oldRoot.analysisId } })).toBe(1);
    expect(await prisma.planningAnalysis.count({ where: { id: recentChild.analysisId } })).toBe(1);
  });

  it("prunes old audit logs, sync runs, and cache entries", async () => {
    await prisma.auditLog.create({
      data: { companyId: co, eventType: "x", payloadHash: "h", eventPayload: {} as object, createdAt: OLD },
    });
    await prisma.auditLog.create({
      data: { companyId: co, eventType: "y", payloadHash: "h", eventPayload: {} as object, createdAt: RECENT },
    });
    const conn = await prisma.integrationConnection.create({
      data: { companyId: co, provider: "jira", status: "connected", scopes: [] as object, dataCategories: [] as object },
    });
    await prisma.integrationSyncRun.create({
      data: { companyId: co, connectionId: conn.id, status: "succeeded", startedAt: OLD },
    });
    await prisma.llmAnalysisCache.create({
      data: { companyId: co, agentName: "a", inputHash: "h1", model: "m", provider: "p", outputJson: {} as object, createdAt: OLD },
    });

    const result = await enforceRetentionForCompany(co, NOW);
    expect(result.auditLogsDeleted).toBe(1);
    expect(result.syncRunsDeleted).toBe(1);
    expect(result.cacheEntriesDeleted).toBe(1);
    expect(await prisma.auditLog.count({ where: { companyId: co } })).toBe(1); // recent kept
  });

  it("respects a shorter per-company retentionDays", async () => {
    await prisma.adminSettings.create({
      data: { companyId: co, scoringWeights: {} as object, providerAllowlist: [] as object, retentionDays: 30 },
    });
    // RECENT is 30 days before NOW; with a 30-day window it is exactly at/just past the cutoff.
    const old = await seedAnalysis(co, admin.id, { createdAt: new Date("2026-05-01T00:00:00.000Z") });
    const result = await enforceRetentionForCompany(co, NOW);
    expect(result.retentionDays).toBe(30);
    expect(result.analysesDeleted).toBe(1);
    expect(await prisma.planningAnalysis.count({ where: { id: old.analysisId } })).toBe(0);
  });
});
