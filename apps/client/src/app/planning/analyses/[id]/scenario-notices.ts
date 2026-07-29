import type { PublicExecutionPlan } from "@cba/contracts";

const CAPACITY_WAIT_WARNING = /resource wait|reviewer-bound|resource contention/i;

export function isCapacityWaitWarning(warning: string): boolean {
  return CAPACITY_WAIT_WARNING.test(warning);
}

export function capacityWaitNotice(plan: PublicExecutionPlan): string | undefined {
  const matchingWarning = plan.warnings.find(isCapacityWaitWarning);
  if (matchingWarning) {
    return "Some of this timeline includes capacity wait time in addition to task dependencies.";
  }

  if (plan.schedule.some((entry) => entry.waitedForResources)) {
    return "This plan includes capacity wait time caused by competing resource demand.";
  }

  return undefined;
}
