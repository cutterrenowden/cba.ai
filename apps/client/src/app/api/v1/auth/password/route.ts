import { changeOwnPassword, ChangePasswordRequestSchema } from "@cba/api";
import type { NextRequest } from "next/server";

import { ok, requireSession, toErrorResponse, withApi } from "../../_lib/handler";

/**
 * POST /api/v1/auth/password — the authenticated user changes their own
 * password. Re-verifies the current password (UNAUTHORIZED on mismatch);
 * minimum length enforced by the contract schema. Auth: any session.
 */
export const POST = withApi(async (request: NextRequest) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  try {
    const body = ChangePasswordRequestSchema.parse(await request.json());
    await changeOwnPassword(session.user, body);
    return ok({ changed: true });
  } catch (err) {
    return toErrorResponse(err);
  }
});
