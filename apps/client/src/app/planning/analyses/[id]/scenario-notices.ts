import type { PublicExecutionPlan } from "@cba/contracts";

const CAPACITY_WAIT_WARNING = /resource wait|reviewer-bound|resource contention/i;

/**
 * The engine's stored pricing-staleness warnings ("Model pricing snapshot
 * is stale (fetched 2026-07-10T…)…" / "Model pricing unavailable…"). The
 * analysis page filters these out of the warning list because the pricing
 * banner is the single home for that fact (audit BL-19) — the stored
 * warning both duplicates it and prints a raw ISO timestamp.
 */
const PRICING_STALENESS_WARNING = /^Model pricing (snapshot is stale|unavailable)/i;

export function isPricingStalenessWarning(warning: string): boolean {
  return PRICING_STALENESS_WARNING.test(warning);
}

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
