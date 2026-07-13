/**
 * Unauthenticated liveness/readiness endpoint (Railway healthcheck target).
 * Deliberately outside /api/v1: infra probe, not part of the product contract.
 * Exposes no secrets, connection details, stack traces, or customer data.
 */
import { prisma } from "@cba/db";
import { loadPricingTable } from "@cba/pricing";
import { NextResponse } from "next/server";

import { buildHealthReport, healthHttpStatus } from "@/lib/health";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const report = await buildHealthReport({
    pingDatabase: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
    loadPricing: () => loadPricingTable(),
    version:
      process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 12) ??
      process.env.APP_VERSION ??
      null,
  });
  return NextResponse.json(report, { status: healthHttpStatus(report) });
}
