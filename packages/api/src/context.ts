/**
 * Company-context service: pilot JSON import (validated against
 * ContextImportSchema), provenance-tagged storage, and reads. Structured
 * validation errors surface as VALIDATION_ERROR at the API boundary.
 */
import {
  buildCompanyContext,
  ContextImportSchema,
  type CompanyContext,
} from "@cba/contracts";
import { prisma } from "@cba/db";

import { writeAuditLog } from "./audit.js";
import { assertCan, type SessionUser } from "./rbac.js";

export async function importCompanyContext(
  user: SessionUser,
  rawImport: unknown,
  now = new Date(),
): Promise<CompanyContext> {
  assertCan(user, "manageAssumptions");

  // Throws ZodError with structured issues on invalid input.
  const parsed = ContextImportSchema.parse(rawImport);
  const context = buildCompanyContext(parsed, now.toISOString());

  await prisma.companyContext.upsert({
    where: { companyId: user.companyId },
    create: {
      companyId: user.companyId,
      schemaVersion: context.schemaVersion,
      sectionsJson: sections(context),
      factMetaJson: context.factMeta as object,
      completenessScore: context.completenessScore,
      missingFactsJson: context.missingFacts,
      contradictoryFactsJson: context.contradictoryFacts,
    },
    update: {
      schemaVersion: context.schemaVersion,
      sectionsJson: sections(context),
      factMetaJson: context.factMeta as object,
      completenessScore: context.completenessScore,
      missingFactsJson: context.missingFacts,
      contradictoryFactsJson: context.contradictoryFacts,
    },
  });

  // Append-only provenance log for every weighted fact in this import.
  for (const [path, meta] of Object.entries(context.factMeta)) {
    await prisma.contextFactLog.create({
      data: {
        companyId: user.companyId,
        path,
        valueJson: { status: meta.status } as object,
        provenance: meta.provenance,
        status: meta.status,
        confidence: meta.confidence,
      },
    });
  }

  // Resource profiles are queryable business data: mirrored relationally.
  await prisma.resourceProfile.deleteMany({ where: { companyId: user.companyId } });
  for (const profile of parsed.team.resourceProfiles) {
    await prisma.resourceProfile.create({
      data: {
        companyId: user.companyId,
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

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "context.imported",
    payload: {
      completenessScore: context.completenessScore,
      missingFacts: context.missingFacts,
      workItems: parsed.work.items.length,
      resourceProfiles: parsed.team.resourceProfiles.length,
    },
  });

  return context;
}

export async function getCompanyContext(user: SessionUser): Promise<CompanyContext | null> {
  assertCan(user, "viewRecommendations");
  const row = await prisma.companyContext.findUnique({ where: { companyId: user.companyId } });
  if (!row) return null;
  const stored = row.sectionsJson as {
    org: CompanyContext["org"];
    team: CompanyContext["team"];
    work: CompanyContext["work"];
    history: CompanyContext["history"];
  };
  return {
    schemaVersion: row.schemaVersion,
    org: stored.org,
    team: stored.team,
    work: stored.work,
    history: stored.history,
    factMeta: row.factMetaJson as CompanyContext["factMeta"],
    completenessScore: row.completenessScore,
    missingFacts: row.missingFactsJson as string[],
    contradictoryFacts: row.contradictoryFactsJson as string[],
    updatedAt: row.updatedAt.toISOString(),
  };
}

function sections(context: CompanyContext): object {
  return {
    org: context.org,
    team: context.team,
    work: context.work,
    history: context.history,
  } as object;
}
