import { loadPricingTable } from "@cba/api";

import { ok, requireSession, toErrorResponse, withApi } from "../../_lib/handler";

/**
 * GET /api/v1/pricing/models - current AI model pricing with freshness
 * metadata. Degrades to { available: false } rather than failing.
 * Auth: any authenticated user.
 */
export const GET = withApi(async () => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const pricing = loadPricingTable();
    if (!pricing.available) {
      return ok({ available: false, fetchedAt: null, isStale: true, models: [] });
    }
    return ok({
      available: true,
      fetchedAt: pricing.fetchedAt,
      isStale: pricing.isStale,
      models: pricing.models,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
});
