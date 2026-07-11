import { exportAnalysisReport, ExportReportRequestSchema } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../../_lib/handler";

/**
 * POST /api/v1/analyses/:id/export — export the decision-support report
 * (markdown or json; empty body defaults to markdown). Returns CONFLICT with
 * details.reason "review_required" while required human review is
 * unresolved. Auth: exportReports.
 */
export const POST = withApi(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const { id } = await params;
    const body = ExportReportRequestSchema.parse(await request.json().catch(() => ({})));
    const report = await exportAnalysisReport(session.user, id, body.format);
    return ok(report, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});
