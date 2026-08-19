import { clearSessionCookie } from "@/lib/auth";
import { isCrossOriginRequest } from "@/lib/request-origin";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  // Reject cross-site forced logout (nuisance CSRF): a logout must originate
  // from our own pages, same guard as /api/login.
  if (isCrossOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin logout requests are not allowed." },
      { status: 403 },
    );
  }
  return clearSessionCookie(
    NextResponse.redirect(new URL("/login", base), 303),
  );
}
