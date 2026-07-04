import { clearSessionCookie } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function POST() {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return clearSessionCookie(
    NextResponse.redirect(new URL("/login", base), 303),
  );
}
