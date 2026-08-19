"use server";

import type { AnalysisResponse } from "@cba/contracts";

import { dataSource } from "@/lib/planning-data-source";
import type { ApiResult } from "@/lib/planning-api";

/** Retry an errored/stalled analysis from its stored input. */
export async function retryAnalysisAction(
  analysisId: string,
): Promise<{ ok: boolean; message?: string }> {
  const result = await dataSource.retryAnalysis(analysisId);
  if (!result.ok) return { ok: false, message: result.error.message };
  return { ok: true };
}

/** Server-action read of one analysis (poller fetches directly; this is a fallback seam). */
export async function refreshAnalysisAction(
  analysisId: string,
): Promise<ApiResult<AnalysisResponse>> {
  return dataSource.getAnalysis(analysisId);
}
