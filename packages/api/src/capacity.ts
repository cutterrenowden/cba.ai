/**
 * Standalone capacity report over the organization's resource profiles and
 * synced backlog. Role-level aggregates only; always flagged
 * requiresHumanReview. Fully deterministic - no LLM involvement.
 */
import { ResourceProfileSchema, WorkItemInputSchema, type CapacityReportResponse } from "@cba/contracts";
import { computeCapacityReport, withDeclaredReviewHours } from "@cba/core";
import { prisma } from "@cba/db";

import { toWorkPacket, type Clarification } from "./packets";
import { assertCan, type SessionUser } from "./rbac";

const DEFAULT_HORIZON_WEEKS = 12;

export interface CapacityReportOptions {
  /**
   * Report against THIS declared review capacity instead of the workspace
   * profiles' own aggregate — the figure a specific analysis version was
   * evaluated at (`analysis.capacityContext.reviewerHoursPerWeekAvailable`).
   *
   * The board is projection-first: opened from an analysis it describes what
   * that plan would do to this team, and measuring the plan's review load
   * against a review budget the version had already overridden told customers
   * they were 232% over a budget they themselves raised (evaluator panel,
   * both reviewers). The split across profiles is the engine's own
   * (`withDeclaredReviewHours`), so the board's per-person budgets are the
   * ones the schedule actually spent.
   */
  reviewHoursPerWeekAvailable?: number;
}

export async function getCapacityReport(
  user: SessionUser,
  options: CapacityReportOptions = {},
): Promise<CapacityReportResponse> {
  assertCan(user, "viewRecommendations");

  const rows = await prisma.resourceProfile.findMany({
    where: { companyId: user.companyId },
    orderBy: { label: "asc" },
  });

  const declaredProfiles = rows.map((row) =>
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

  const override = options.reviewHoursPerWeekAvailable;
  const profiles =
    override !== undefined && Number.isFinite(override) && override >= 0
      ? withDeclaredReviewHours(declaredProfiles, override)
      : declaredProfiles;

  // The synced backlog grounds the absorption ceiling and intern-suitable
  // volume. Items are already normalized (WorkItemInput) at sync time;
  // parse defensively and skip rows that no longer match the contract.
  const workItemRows = await prisma.externalWorkItem.findMany({
    where: { companyId: user.companyId },
    orderBy: { externalKey: "asc" },
  });
  const clarifications: Clarification[] = []; // effort-default questions are not surfaced here
  const packets = workItemRows.flatMap((row) => {
    const parsed = WorkItemInputSchema.safeParse(row.normalizedJson);
    if (!parsed.success) return [];
    return [toWorkPacket({ ...parsed.data, externalKey: row.externalKey }, clarifications)];
  });

  const report = computeCapacityReport({
    profiles,
    plans: [],
    packets,
    horizonWeeks: DEFAULT_HORIZON_WEEKS,
  });

  return report as CapacityReportResponse;
}
