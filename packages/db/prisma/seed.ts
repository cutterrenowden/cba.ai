import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { buildCompanyContext, ContextImportSchema, loadFixture } from "@cba/contracts";

import { assertSeedAllowed } from "./seed-guard";

// Destructive-reset protection: local development only (see seed-guard.ts).
assertSeedAllowed();

const prisma = new PrismaClient();

function hashPayload(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

/**
 * Freshen the demo pricing snapshot's `fetchedAt` (audit BL-19): the
 * snapshot is fixed demo pricing data, but its recorded fetch date decays,
 * so an untouched checkout eventually opens every demo session with a
 * "Pricing update overdue" alarm. Re-dating it to the most recent
 * scheduled weekly run (Mondays 06:00 UTC — the schedule in
 * packages/pricing/src/freshness.ts) at seed time keeps a freshly seeded
 * demo workspace reading "Pricing current" (age <= 7 days) without
 * touching any price. Only the fetchedAt line is rewritten, so the file
 * stays byte-identical otherwise. Local-dev only (seed-guard above).
 */
function freshenPricingSnapshotDate(): void {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
  const snapshotPath =
    process.env.PRICING_SNAPSHOT_PATH ??
    resolve(repoRoot, "tools", "docs-agents", "data", "pricing-snapshot.json");

  // Most recent Monday 06:00 UTC at or before now (mirrors
  // lastScheduledPricingUpdate in @cba/pricing, which @cba/db cannot
  // depend on without a workspace cycle).
  const now = new Date();
  const scheduled = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 6, 0, 0, 0),
  );
  const daysSinceMonday = (scheduled.getUTCDay() - 1 + 7) % 7;
  scheduled.setUTCDate(scheduled.getUTCDate() - daysSinceMonday);
  if (scheduled.getTime() > now.getTime()) scheduled.setUTCDate(scheduled.getUTCDate() - 7);

  try {
    const raw = readFileSync(snapshotPath, "utf8");
    const updated = raw.replace(
      /"fetchedAt":\s*"[^"]*"/,
      `"fetchedAt": "${scheduled.toISOString()}"`,
    );
    if (updated === raw) {
      console.log(`Pricing snapshot date already ${scheduled.toISOString()} (${snapshotPath}).`);
      return;
    }
    writeFileSync(snapshotPath, updated, "utf8");
    console.log(`Pricing snapshot fetchedAt -> ${scheduled.toISOString()} (${snapshotPath}).`);
  } catch (err) {
    // Best-effort: a missing snapshot only means the app reports pricing
    // unavailable, exactly as before this step existed.
    console.warn(`Could not freshen pricing snapshot at ${snapshotPath}:`, err);
  }
}

async function main() {
  freshenPricingSnapshotDate();

  await prisma.contextFactLog.deleteMany();
  await prisma.companyContext.deleteMany();
  await prisma.resourceProfile.deleteMany();
  // Planning-era tables must go before their parents (AnalysisRun,
  // IntegrationConnection, Company) or the FK constraints abort the reset.
  await prisma.llmAnalysisCache.deleteMany();
  await prisma.llmUsageEvent.deleteMany();
  await prisma.usagePolicy.deleteMany();
  await prisma.planningAnalysis.deleteMany();
  await prisma.externalWorkItem.deleteMany();
  await prisma.integrationSyncRun.deleteMany();
  await prisma.integrationEvent.deleteMany();
  await prisma.integrationConnection.deleteMany();
  await prisma.reportExport.deleteMany();
  await prisma.reviewDecision.deleteMany();
  await prisma.calibrationParameter.deleteMany();
  await prisma.outcomeRecord.deleteMany();
  await prisma.recommendation.deleteMany();
  await prisma.analysisRun.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.internshipProgram.deleteMany();
  await prisma.costAssumption.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.promptVersion.deleteMany();
  await prisma.adminSettings.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();
  await prisma.company.deleteMany();

  const company = await prisma.company.create({
    data: {
      name: "Meridian Web Co.",
      jurisdictionPolicy: { US: true, "US-CA": true } as object,
    },
  });

  const engineering = await prisma.department.create({
    data: { companyId: company.id, name: "Engineering" },
  });

  // Demo credential: SEED_DEMO_PASSWORD when explicitly configured, else a
  // random per-seed value printed once below. Never a fixed string: a
  // shared well-known password trips browser breached-password warnings
  // and leaks into docs and screenshots.
  const demoPassword = process.env.SEED_DEMO_PASSWORD ?? randomBytes(12).toString("base64url");
  const demoPasswordSource = process.env.SEED_DEMO_PASSWORD
    ? "from SEED_DEMO_PASSWORD"
    : "generated for this seed";
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const [admin] = await Promise.all([
    prisma.user.create({
      data: {
        companyId: company.id,
        departmentId: engineering.id,
        email: "admin@meridian.test",
        name: "Ada Admin",
        passwordHash,
        role: Role.admin,
      },
    }),
    prisma.user.create({
      data: {
        companyId: company.id,
        departmentId: engineering.id,
        email: "manager@meridian.test",
        name: "Morgan Manager",
        passwordHash,
        role: Role.manager,
      },
    }),
    prisma.user.create({
      data: {
        companyId: company.id,
        departmentId: engineering.id,
        email: "finance@meridian.test",
        name: "Finley Finance",
        passwordHash,
        role: Role.finance_analyst,
      },
    }),
    prisma.user.create({
      data: {
        companyId: company.id,
        departmentId: engineering.id,
        email: "reviewer@meridian.test",
        name: "Riley Reviewer",
        passwordHash,
        role: Role.reviewer,
      },
    }),
  ]);

  await prisma.adminSettings.create({
    data: {
      companyId: company.id,
      scoringWeights: {
        cost: 0.25,
        speed: 0.15,
        quality: 0.2,
        risk: 0.2,
        strategic: 0.1,
        learning: 0.05,
        confidence: 0.05,
      },
      providerAllowlist: ["mock"],
      confidenceReviewThreshold: 0.7,
      deadlineMissPolicyThreshold: 0.85,
      strategicOffsetCap: 50_000,
    },
  });

  // Provenance-tagged planning context from the shared contracts template,
  // so local dev matches the fixture the frontend builds against.
  const contextImport = ContextImportSchema.parse(loadFixture("meridian-context"));
  const storedContext = buildCompanyContext(contextImport, new Date().toISOString());

  await prisma.companyContext.create({
    data: {
      companyId: company.id,
      schemaVersion: storedContext.schemaVersion,
      sectionsJson: {
        org: storedContext.org,
        team: storedContext.team,
        work: storedContext.work,
        history: storedContext.history,
      } as object,
      factMetaJson: storedContext.factMeta as object,
      completenessScore: storedContext.completenessScore,
      missingFactsJson: storedContext.missingFacts,
      contradictoryFactsJson: storedContext.contradictoryFacts,
    },
  });

  for (const [path, meta] of Object.entries(storedContext.factMeta)) {
    await prisma.contextFactLog.create({
      data: {
        companyId: company.id,
        path,
        valueJson: { status: meta.status } as object,
        provenance: meta.provenance,
        status: meta.status,
        confidence: meta.confidence,
      },
    });
  }

  for (const profile of contextImport.team.resourceProfiles) {
    await prisma.resourceProfile.create({
      data: {
        companyId: company.id,
        label: profile.label,
        resourceType: profile.type,
        roleLevel: profile.level,
        headcount: profile.headcount,
        availabilityPct: profile.availabilityPct,
        allocationPct: profile.allocationPct,
        maxConcurrency: profile.maxConcurrency,
        hourlyCostLowUsd: profile.hourlyCostUsd?.optimistic,
        hourlyCostBaseUsd: profile.hourlyCostUsd?.expected,
        hourlyCostHighUsd: profile.hourlyCostUsd?.pessimistic,
        skillsJson: profile.skills,
        mentorHoursPerWeek: profile.mentorHoursPerWeek,
        reviewHoursPerWeek: profile.reviewHoursPerWeek,
        aiModelJson: profile.aiModel ?? undefined,
      },
    });
  }

  // Demo backlog as synced work items (shared `demo-backlog` fixture, also
  // used by the dashboard's "Load demo project"), so the capacity board's
  // absorption ceiling and the work-items list are populated out of the box.
  // The anchoring Jira connection stays "disconnected": no credentials exist.
  const demoBacklog = loadFixture("meridian-backlog") as {
    data: { items: Array<{ externalKey: string; title: string } & Record<string, unknown>> };
  };
  const demoConnection = await prisma.integrationConnection.create({
    data: {
      companyId: company.id,
      provider: "jira",
      status: "disconnected",
      scopes: [] as string[],
      dataCategories: ["seeded demo backlog"],
      notificationConfig: {},
    },
  });
  for (const workItem of demoBacklog.data.items) {
    await prisma.externalWorkItem.create({
      data: {
        companyId: company.id,
        connectionId: demoConnection.id,
        provider: "jira",
        externalKey: workItem.externalKey,
        title: workItem.title,
        status: "todo",
        contentHash: hashPayload(workItem),
        normalizedJson: workItem as object,
        rawJson: { seeded: true } as object,
      },
    });
  }

  const seededEvent = {
    eventType: "company.seeded",
    targetId: company.id,
    actorId: admin.id,
    companyId: company.id,
  };
  await prisma.auditLog.create({
    data: {
      companyId: company.id,
      actorId: admin.id,
      eventType: seededEvent.eventType,
      targetId: seededEvent.targetId,
      payloadHash: hashPayload(seededEvent),
      eventPayload: seededEvent,
    },
  });

  console.log("Seeded company:", company.name);
  console.log(
    `Users (password ${demoPasswordSource}: ${process.env.SEED_DEMO_PASSWORD ? "<your configured value>" : demoPassword}):`,
  );
  console.log("- admin@meridian.test (admin)");
  console.log("- manager@meridian.test (manager)");
  console.log("- finance@meridian.test (finance_analyst)");
  console.log("- reviewer@meridian.test (reviewer)");
  console.log(
    "Next: sign in as manager@meridian.test and use 'Load demo project' on the dashboard.",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
