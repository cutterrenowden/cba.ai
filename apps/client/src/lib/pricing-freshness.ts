import type { PricingModelsResponse } from "@cba/contracts";
import { isPricingUpdateOverdue, type PricingStatus } from "@cba/pricing";

export type { PricingStatus } from "@cba/pricing";

/**
 * Single interpretation of `GET /api/v1/pricing/models` shared by the
 * dashboard and the analysis page, so the two can never disagree.
 *
 * `failed` is never produced here: the pricing API exposes no record of a
 * failed update (see the freshness notes in `pricing-actions.ts`), so that
 * state is only reached when a user-initiated re-check errors while previously
 * loaded pricing is still on screen.
 */
export function pricingStatus(
  pricing: PricingModelsResponse | null | undefined,
  now: Date = new Date(),
): PricingStatus {
  if (!pricing || !pricing.available || pricing.fetchedAt === null) return "unavailable";
  // `isStale` is the backend's own 14-day guard; the weekly schedule is
  // stricter, but honouring both keeps the API authoritative.
  if (pricing.isStale) return "overdue";
  return isPricingUpdateOverdue(pricing.fetchedAt, now) ? "overdue" : "current";
}

/** The confirmed update timestamp, or null when the server did not supply one. */
export function pricingFetchedAt(
  pricing: PricingModelsResponse | null | undefined,
): string | null {
  return pricing?.available ? pricing.fetchedAt : null;
}
