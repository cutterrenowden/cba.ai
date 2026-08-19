import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { attachSessionCookie, authenticate } from "@/lib/auth";
import { isCrossOriginRequest } from "@/lib/request-origin";
import {
  loginIpRateLimiter,
  loginIpRateLimitKey,
  loginRateLimiter,
  loginRateLimitKey,
} from "@/lib/rate-limit";

import { rateLimitedResponse } from "../v1/_lib/handler";
import { logApiRequest } from "../v1/_lib/logger";

export async function POST(request: Request) {
  const requestId = randomUUID();
  const startedAt = Date.now();

  // Login CSRF / session-fixation guard. Unlike /api/v1/* this route accepts a
  // form POST (so it cannot require application/json), so it must reject
  // cross-site submissions itself: a cross-origin auto-submitting form would
  // otherwise install the ATTACKER's session in the victim's browser, silently
  // capturing everything the victim then enters (backlogs, Jira, exports).
  if (isCrossOriginRequest(request)) {
    const response = NextResponse.json(
      { error: "Cross-origin login requests are not allowed." },
      { status: 403 },
    );
    response.headers.set("x-request-id", requestId);
    logApiRequest({
      requestId,
      method: "POST",
      path: "/api/login",
      status: 403,
      durationMs: Date.now() - startedAt,
      errorCode: "FORBIDDEN",
    });
    return response;
  }

  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const base = process.env.APP_URL ?? "http://localhost:3000";

  const log = (status: number, fields: { userId?: string; companyId?: string; errorCode?: string } = {}) =>
    // Metadata only - never the email/password.
    logApiRequest({
      requestId,
      method: "POST",
      path: "/api/login",
      status,
      durationMs: Date.now() - startedAt,
      ...fields,
    });

  const rateKey = loginRateLimitKey(request, email);
  const ipKey = loginIpRateLimitKey(request);
  const rateStatus = loginRateLimiter.status(rateKey);
  const ipStatus = loginIpRateLimiter.status(ipKey);
  if (rateStatus.limited || ipStatus.limited) {
    const retryAfter = Math.max(
      rateStatus.retryAfterSeconds,
      ipStatus.retryAfterSeconds,
    );
    const response = rateLimitedResponse(retryAfter);
    response.headers.set("x-request-id", requestId);
    log(429, { errorCode: "RATE_LIMITED" });
    return response;
  }

  // Record the attempt BEFORE the expensive bcrypt compare so a burst of
  // concurrent requests cannot all slip through the window between status()
  // and record() (TOCTOU). A successful login clears the per-account bucket
  // below, so only failures ultimately accumulate against it.
  loginRateLimiter.record(rateKey);
  loginIpRateLimiter.record(ipKey);

  const authenticated = await authenticate(email, password);
  if (!authenticated) {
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
