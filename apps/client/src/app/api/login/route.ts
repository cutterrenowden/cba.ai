import { attachSessionCookie, authenticate } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const user = await authenticate(email, password);
  const base = process.env.APP_URL ?? "http://localhost:3000";
  if (!user) {
    return NextResponse.redirect(new URL("/login?error=invalid", base), 303);
  }
  return attachSessionCookie(
    NextResponse.redirect(new URL("/dashboard", base), 303),
    user,
  );
}
