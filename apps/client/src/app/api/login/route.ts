import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { attachSessionCookie, authenticate } from "@/lib/auth";

import { logApiRequest } from "../v1/_lib/logger";

export async function POST(request: Request) {
  const requestId = randomUUID();
  const startedAt = Date.now();
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const user = await authenticate(email, password);
  const base = process.env.APP_URL ?? "http://localhost:3000";

  const response = user
    ? attachSessionCookie(
        NextResponse.redirect(new URL("/dashboard", base), 303),
        user,
      )
    : NextResponse.redirect(new URL("/login?error=invalid", base), 303);

  response.headers.set("x-request-id", requestId);
  // Metadata only — never the email/password. Failed logins log a warn line.
  logApiRequest({
    requestId,
    method: "POST",
    path: "/api/login",
    status: user ? 303 : 401,
    durationMs: Date.now() - startedAt,
    userId: user?.id,
    companyId: user?.companyId,
    errorCode: user ? undefined : "UNAUTHORIZED",
  });
  return response;
}
