import { deleteWorkspace, DeleteAccountRequestSchema } from "@cba/api";
import type { NextRequest } from "next/server";

import { clearSessionCookie } from "@/lib/auth";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/**
 * DELETE /api/v1/account - permanently deletes the caller's entire workspace
 * (all company data, integration credentials, imported Jira data, analyses,
 * audit log) and the company record. Irreversible.
 *
 * Double-confirmed: body must include the caller's current password AND the
 * exact workspace name. Auth: deleteAccount (admin). On success the session
 * cookie is cleared, since the user's own account no longer exists.
 */
export const DELETE = withApi(async (request: NextRequest) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const body = DeleteAccountRequestSchema.parse(await request.json());
    const result = await deleteWorkspace(session.user, body);
    const response = ok(result);
    return clearSessionCookie(response);
  } catch (err) {
    return toErrorResponse(err);
  }
});
