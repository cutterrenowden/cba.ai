import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { attachSessionCookie, authenticate } from "@/lib/auth";
import { loginRateLimiter, loginRateLimitKey } from "@/lib/rate-limit";

import { rateLimitedResponse } from "../v1/_lib/handler";
import { logApiRequest } from "../v1/_lib/logger";

export async function POST(request: Request) {
  const requestId = randomUUID();
  const startedAt = Date.now();
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const base = process.env.APP_URL ?? "http://localhost:3000";

  const log = (status: number, fields: { userId?: string; companyId?: string; errorCode?: string } = {}) =>
    // Metadata only — never the email/password.
    logApiRequest({
      requestId,
      method: "POST",
      path: "/api/login",
      status,
      durationMs: Date.now() - startedAt,
      ...fields,
    });

  const rateKey = loginRateLimitKey(request, email);
  const rateStatus = loginRateLimiter.status(rateKey);
  if (rateStatus.limited) {
    const response = rateLimitedResponse(rateStatus.retryAfterSeconds);
    response.headers.set("x-request-id", requestId);
    log(429, { errorCode: "RATE_LIMITED" });
    return response;
  }

  const authenticated = await authenticate(email, password);
  if (!authenticated) {
    // Only failed attempts count toward the limit.
    loginRateLimiter.record(rateKey);
    const response = NextResponse.redirect(new URL("/login?error=invalid", base), 303);
    response.headers.set("x-request-id", requestId);
    log(401, { errorCode: "UNAUTHORIZED" });
    return response;
  }

  loginRateLimiter.reset(rateKey);
  const { user, sessionVersion } = authenticated;
  const response = attachSessionCookie(
    NextResponse.redirect(new URL("/dashboard", base), 303),
    user,
    sessionVersion,
  );
  response.headers.set("x-request-id", requestId);
  log(303, { userId: user.id, companyId: user.companyId });
  return response;
}
