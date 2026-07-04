import {
  DEFAULT_RATE_ASSUMPTIONS,
  type RateAssumptions,
} from "@cba/core";
import { prisma } from "@cba/db";

export async function loadRateAssumptions(
  companyId: string,
): Promise<RateAssumptions> {
  const rows = await prisma.costAssumption.findMany({
    where: { companyId },
    orderBy: [{ key: "asc" }, { version: "desc" }],
  });

  const latest = new Map<string, number>();
  for (const row of rows) {
    if (!latest.has(row.key)) {
      latest.set(row.key, row.baseValue);
    }
  }

  return {
    internHourlyWage:
      latest.get("intern_hourly_wage") ??
      DEFAULT_RATE_ASSUMPTIONS.internHourlyWage,
    payrollBurdenRate:
      latest.get("payroll_burden_rate") ??
      DEFAULT_RATE_ASSUMPTIONS.payrollBurdenRate,
    supervisorHourlyCost:
      latest.get("supervisor_hourly_cost") ??
      DEFAULT_RATE_ASSUMPTIONS.supervisorHourlyCost,
    employeeHourlyCost:
      latest.get("employee_hourly_cost") ??
      DEFAULT_RATE_ASSUMPTIONS.employeeHourlyCost,
    contractorHourlyRate:
      latest.get("contractor_hourly_rate") ??
      DEFAULT_RATE_ASSUMPTIONS.contractorHourlyRate,
    reviewerHourlyCost:
      latest.get("reviewer_hourly_cost") ??
      DEFAULT_RATE_ASSUMPTIONS.reviewerHourlyCost,
    aiBlendedUsageCost:
      latest.get("ai_blended_usage_cost") ??
      DEFAULT_RATE_ASSUMPTIONS.aiBlendedUsageCost,
    strategicOffsetCap: DEFAULT_RATE_ASSUMPTIONS.strategicOffsetCap,
  };
}
