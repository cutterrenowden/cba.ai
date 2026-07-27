/**
 * Weekly model-pricing freshness policy.
 *
 * The pricing agent is scheduled for Mondays 06:00 UTC
 * (`.github/workflows/docs-agents.yml`, cron `0 6 * * 1`). Pricing therefore
 * stays current *between* successful scheduled runs: it only becomes overdue
 * once a scheduled run - plus a grace period covering the agent's PR review
 * and deploy round trip - has passed without producing a newer snapshot.
 *
 * This module is deliberately pure (no filesystem, no contracts dependency) so
 * the API layer and the web app share one interpretation instead of each
 * re-deriving dates.
 */

export const PRICING_UPDATE_SCHEDULE = {
  /** Day of week the pricing agent runs, 0 = Sunday. */
  weekdayUtc: 1,
  /** Hour of day (UTC) the pricing agent runs. */
  hourUtc: 6,
  /**
   * How long a scheduled run may be late before its absence counts as a missed
   * update. The agent lands pricing through a reviewed PR, so same-day
   * lateness is expected and must not surface as a warning.
   */
  graceHours: 48,
} as const;

/**
 * Authoritative pricing states. Mutually exclusive by construction: a caller
 * gets exactly one, so pricing can never read as both current and overdue.
 */
export type PricingStatus = "current" | "overdue" | "failed" | "unavailable";

const HOUR_MS = 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * HOUR_MS;

/** The most recent scheduled pricing run at or before `now`. */
export function lastScheduledPricingUpdate(now: Date): Date {
  const scheduled = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      PRICING_UPDATE_SCHEDULE.hourUtc,
      0,
      0,
      0,
    ),
  );
  const daysSinceWeekday =
    (scheduled.getUTCDay() - PRICING_UPDATE_SCHEDULE.weekdayUtc + 7) % 7;
  scheduled.setUTCDate(scheduled.getUTCDate() - daysSinceWeekday);
  if (scheduled.getTime() > now.getTime()) {
    scheduled.setUTCDate(scheduled.getUTCDate() - 7);
  }
  return scheduled;
}

/** The instant after which a missing scheduled run is treated as overdue. */
export function pricingOverdueAfter(now: Date): Date {
  return new Date(
    lastScheduledPricingUpdate(now).getTime() +
      PRICING_UPDATE_SCHEDULE.graceHours * HOUR_MS,
  );
}

/**
 * True when the expected weekly update has not landed and its grace period has
 * elapsed. While still inside the grace window the previous scheduled run is
 * the one that must be satisfied, so a late Monday job does not warn.
 */
export function isPricingUpdateOverdue(fetchedAt: string, now: Date): boolean {
  const fetchedMs = Date.parse(fetchedAt);
  if (Number.isNaN(fetchedMs)) return true;

  const scheduledMs = lastScheduledPricingUpdate(now).getTime();
  const requiredSinceMs =
    now.getTime() < scheduledMs + PRICING_UPDATE_SCHEDULE.graceHours * HOUR_MS
      ? scheduledMs - WEEK_MS
      : scheduledMs;

  return fetchedMs < requiredSinceMs;
}
