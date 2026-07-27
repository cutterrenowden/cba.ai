"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import { pricingFetchedAt, pricingStatus, type PricingStatus } from "@/lib/pricing-freshness";

/**
 * Re-reads `GET /api/v1/pricing/models` and returns the state the *server*
 * derives, so a warning is only cleared once the authoritative response says
 * pricing is current.
 *
 * This does not trigger the weekly pricing agent. That agent runs as a
 * scheduled GitHub Actions workflow (`.github/workflows/docs-agents.yml`) and
 * the application exposes no endpoint to invoke it on demand, so the only
 * honest client-side action is to re-check whether a newer snapshot has
 * landed. See the final report for the backend fields this would need.
 */
export type PricingCheckResult =
  | { ok: true; status: PricingStatus; fetchedAt: string | null }
  | { ok: false };

export async function recheckPricingStatusAction(): Promise<PricingCheckResult> {
  await requireUser();

  const result = await dataSource.getPricingModels();
  if (!result.ok) return { ok: false };

  const status = pricingStatus(result.data);
  if (status === "current") {
    revalidatePath("/dashboard");
    revalidatePath("/planning/analyses", "layout");
  }

  return { ok: true, status, fetchedAt: pricingFetchedAt(result.data) };
}
