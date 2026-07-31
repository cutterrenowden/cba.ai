/**
 * Resets ONLY the permanent synthetic smoke-test tenant (safe for staging).
 *
 * The tenant is identified by the fixed synthetic company name below; every
 * delete is scoped to that single company id. Other tenants and the rest of
 * the database are never touched — this is the sanctioned alternative to the
 * destructive demo seed for deployed environments.
 *
 * Usage (DATABASE_URL pointing at the target environment):
 *   SMOKE_PASSWORD=<stable secret> npx pnpm --filter @cba/db smoke:reset
 *
 * Recreates: company, "Synthetic QA" department, admin user
 * (SMOKE_EMAIL, default smoke-admin@synthetic.invalid) with SMOKE_PASSWORD,
 * default admin settings, and a conservative UsagePolicy.
 */
import { createHash } from "node:crypto";

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

export const SMOKE_COMPANY_NAME = "CBA Smoke Tenant (synthetic)";
const SMOKE_EMAIL = process.env.SMOKE_EMAIL ?? "smoke-admin@synthetic.invalid";
const SMOKE_PASSWORD = process.env.SMOKE_PASSWORD;

const prisma = new PrismaClient();

async function deleteTenantData(companyId: string): Promise<void> {
  // Children before parents; every filter is scoped to this company only.
  await prisma.contextFactLog.deleteMany({ where: { companyId } });
  await prisma.companyContext.deleteMany({ where: { companyId } });
  await prisma.resourceProfile.deleteMany({ where: { companyId } });
  await prisma.integrationEvent.deleteMany({ where: { connection: { companyId } } });
  await prisma.integrationSyncRun.deleteMany({ where: { companyId } });
  await prisma.externalWorkItem.deleteMany({ where: { companyId } });
  await prisma.integrationConnection.deleteMany({ where: { companyId } });
  await prisma.reportExport.deleteMany({ where: { recommendation: { analysisRun: { companyId } } } });
  await prisma.reviewDecision.deleteMany({ where: { recommendation: { analysisRun: { companyId } } } });
  await prisma.calibrationParameter.deleteMany({ where: { companyId } });
  await prisma.outcomeRecord.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.planningAnalysis.deleteMany({ where: { companyId } });
  await prisma.recommendation.deleteMany({ where: { analysisRun: { companyId } } });
  await prisma.analysisRun.deleteMany({ where: { companyId } });
  await prisma.llmAnalysisCache.deleteMany({ where: { companyId } });
  await prisma.llmUsageEvent.deleteMany({ where: { companyId } });
  await prisma.task.deleteMany({ where: { companyId } });
  await prisma.project.deleteMany({ where: { companyId } });
  await prisma.internshipProgram.deleteMany({ where: { companyId } });
  await prisma.costAssumption.deleteMany({ where: { companyId } });
  await prisma.promptVersion.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.usagePolicy.deleteMany({ where: { companyId } });
  await prisma.adminSettings.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.department.deleteMany({ where: { companyId } });
  await prisma.company.delete({ where: { id: companyId } });
}

async function main() {
  if (!SMOKE_PASSWORD || SMOKE_PASSWORD.length < 12) {
    console.error("reset-smoke-tenant: set SMOKE_PASSWORD (12+ chars) for the smoke admin.");
    process.exit(1);
  }

  // Safety: only ever operate on the exact synthetic company name, and
  // refuse ambiguity if somehow more than one exists.
  const existing = await prisma.company.findMany({ where: { name: SMOKE_COMPANY_NAME } });
  if (existing.length > 1) {
    console.error(`reset-smoke-tenant: ${existing.length} companies named "${SMOKE_COMPANY_NAME}"; refusing.`);
    process.exit(1);
  }
  if (existing[0]) {
    console.log(`Deleting existing smoke tenant ${existing[0].id} (synthetic data only)...`);
    await deleteTenantData(existing[0].id);
  }

  const otherUser = await prisma.user.findUnique({ where: { email: SMOKE_EMAIL } });
  if (otherUser) {
    console.error(`reset-smoke-tenant: ${SMOKE_EMAIL} exists outside the smoke tenant; refusing.`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(SMOKE_PASSWORD, 10);
  const company = await prisma.$transaction(async (tx) => {
    const created = await tx.company.create({
      data: { name: SMOKE_COMPANY_NAME, jurisdictionPolicy: { US: true } as object },
    });
    const department = await tx.department.create({
      data: { companyId: created.id, name: "Synthetic QA" },
    });
    await tx.user.create({
      data: {
        companyId: created.id,
        departmentId: department.id,
        email: SMOKE_EMAIL,
        name: "Smoke Admin (synthetic)",
        passwordHash,
        role: "admin",
      },
    });
    await tx.adminSettings.create({
      data: {
        companyId: created.id,
        scoringWeights: {
          cost: 0.25,
          speed: 0.15,
          quality: 0.2,
          risk: 0.2,
          strategic: 0.1,
          learning: 0.05,
          confidence: 0.05,
        },
        providerAllowlist: ["anthropic", "mock"],
        confidenceReviewThreshold: 0.7,
        deadlineMissPolicyThreshold: 0.85,
        strategicOffsetCap: 50_000,
      },
    });
    await tx.usagePolicy.create({
      data: {
        companyId: created.id,
        monthlyIncludedUsd: 2,
        hardCapUsd: 5,
        ratePerMinute: 5,
        overagesEnabled: true,
      },
    });
    const eventPayload = {
      eventType: "company.smoke_tenant_reset",
      at: new Date().toISOString(),
    };
    await tx.auditLog.create({
      data: {
        companyId: created.id,
        actorId: null,
        eventType: "company.smoke_tenant_reset",
        targetId: created.id,
        payloadHash: createHash("sha256").update(JSON.stringify(eventPayload)).digest("hex"),
        eventPayload,
      },
    });
    return created;
  });

  console.log(`Smoke tenant ready: ${company.name} (${company.id})`);
  console.log(`  Admin: ${SMOKE_EMAIL} (password from SMOKE_PASSWORD)`);
  console.log("  Usage policy: warn $2/mo, hard cap $5/mo, 5 LLM calls/min");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
