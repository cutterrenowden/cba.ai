/**
 * Standalone capacity report over the organization's resource profiles.
 * Role-level aggregates only; always flagged requiresHumanReview.
 */
import { ResourceProfileSchema, type CapacityReportResponse } from "@cba/contracts";
import { computeCapacityReport } from "@cba/core";
import { prisma } from "@cba/db";

import { assertCan, type SessionUser } from "./rbac";

const DEFAULT_HORIZON_WEEKS = 12;

export async function getCapacityReport(user: SessionUser): Promise<CapacityReportResponse> {
  assertCan(user, "viewRecommendations");

  const rows = await prisma.resourceProfile.findMany({
    where: { companyId: user.companyId },
    orderBy: { label: "asc" },
  });

  const profiles = rows.map((row) =>
    ResourceProfileSchema.parse({
      id: row.id,
      label: row.label,
      type: row.resourceType,
      level: row.roleLevel,
      headcount: row.headcount,
      availabilityPct: row.availabilityPct,
      allocationPct: row.allocationPct,
      maxConcurrency: row.maxConcurrency,
      hourlyCostUsd:
        row.hourlyCostBaseUsd !== null
          ? {
              optimistic: row.hourlyCostLowUsd ?? row.hourlyCostBaseUsd,
              expected: row.hourlyCostBaseUsd,
              pessimistic: row.hourlyCostHighUsd ?? row.hourlyCostBaseUsd,
            }
          : undefined,
      skills: row.skillsJson as string[],
      mentorHoursPerWeek: row.mentorHoursPerWeek ?? undefined,
      reviewHoursPerWeek: row.reviewHoursPerWeek ?? undefined,
      aiModel: (row.aiModelJson as never) ?? undefined,
    }),
  );

  const report = computeCapacityReport({
    profiles,
    plans: [],
    horizonWeeks: DEFAULT_HORIZON_WEEKS,
  });

  return report as CapacityReportResponse;
}
