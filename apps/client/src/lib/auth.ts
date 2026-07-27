import { prisma, type Role } from "@cba/db";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextResponse } from "next/server";

import {
  createSessionToken,
  parseSessionToken,
  SESSION_TTL_MS,
} from "./session-token";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  companyId: string;
};

const COOKIE = "cba_session";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_MS / 1000,
};

export function attachSessionCookie(
  response: NextResponse,
  user: SessionUser,
  sessionVersion: number,
) {
  response.cookies.set(COOKIE, createSessionToken(user, sessionVersion), cookieOptions);
  return response;
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return response;
}

export async function createSession(user: SessionUser, sessionVersion: number) {
  const jar = await cookies();
  jar.set(COOKIE, createSessionToken(user, sessionVersion), cookieOptions);
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/**
 * Returns the session user for a signed, unexpired, unrevoked token.
 * Revocation: the token's `sv` must match the user's current
 * `sessionVersion` - bumping that column (e.g. on password change)
 * invalidates every outstanding session for the user.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const payload = parseSessionToken(token);
  if (!payload) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { sessionVersion: true },
  });
  if (!dbUser || dbUser.sessionVersion !== payload.sv) return null;

  return {
    id: payload.id,
    email: payload.email,
    name: payload.name,
    role: payload.role,
    companyId: payload.companyId,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Re-issues the session cookie from current database state. Used after a
 * user changes their own password: the password change bumps
 * `sessionVersion` (revoking every other session), and this keeps the
 * session that made the change signed in.
 */
export async function refreshSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return;
  const payload = parseSessionToken(token);
  if (!payload) return;
  const dbUser = await prisma.user.findUnique({ where: { id: payload.id } });
  if (!dbUser) return;
  await createSession(
    {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
      companyId: dbUser.companyId,
    },
    dbUser.sessionVersion,
  );
}

export async function authenticate(
  email: string,
  password: string,
): Promise<{ user: SessionUser; sessionVersion: number } | null> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      companyId: user.companyId,
    },
    sessionVersion: user.sessionVersion,
  };
}
