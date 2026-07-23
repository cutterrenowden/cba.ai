import { importCompanyContext } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../_lib/handler";

/**
 * POST /api/v1/context/import - pilot JSON context import. Body must match
 * ContextImportSchema (see packages/contracts fixtures/
 * context-import-template.json for a worked example). Validation failures
 * return VALIDATION_ERROR with Zod issues. Auth: manageAssumptions.
 */
export const POST = withApi(async (request: NextRequest) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const context = await importCompanyContext(session.user, await request.json());
    return ok(context, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
});
