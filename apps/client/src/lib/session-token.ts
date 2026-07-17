/**
 * Stateless session-token encoding: HMAC-SHA256-signed payloads carrying an
 * absolute expiry (`exp`, epoch ms) and the user's session version (`sv`).
 *
 * Expiry is enforced server-side here — the cookie `maxAge` alone is only
 * advisory, since a captured token could otherwise be replayed forever.
 * Revocation is enforced in `auth.ts` by comparing `sv` against the user's
 * current `sessionVersion` in the database; bumping that column invalidates
 * every outstanding token for the user.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

import type { Role } from "@cba/db";

import { getAuthSecret } from "./env";

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type SessionTokenUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  companyId: string;
};

export type SessionTokenPayload = SessionTokenUser & {
  /** Absolute expiry, epoch milliseconds. */
  exp: number;
  /** User.sessionVersion at issue time; mismatch means revoked. */
  sv: number;
};

function sign(value: string): string {
  // getAuthSecret throws in production when AUTH_SECRET is missing/unsafe;
  // the dev fallback exists only outside production.
  const secret = getAuthSecret();
  const sig = createHmac("sha256", secret).update(value).digest("base64url");
  return `${value}.${sig}`;
}

function verifySignature(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx < 0) return null;
  const value = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = sign(value).slice(value.length + 1);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return value;
  } catch {
    return null;
  }
}

export function createSessionToken(
  user: SessionTokenUser,
  sessionVersion: number,
  now: number = Date.now(),
): string {
  const payload: SessionTokenPayload = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    companyId: user.companyId,
    exp: now + SESSION_TTL_MS,
    sv: sessionVersion,
  };
  return sign(Buffer.from(JSON.stringify(payload)).toString("base64url"));
}

/**
 * Verifies signature and expiry. Returns null for tampered, malformed,
 * legacy (no exp/sv), or expired tokens.
 */
export function parseSessionToken(
  token: string,
  now: number = Date.now(),
): SessionTokenPayload | null {
  const value = verifySignature(token);
  if (!value) return null;
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (typeof payload !== "object" || payload === null) return null;
  const candidate = payload as Partial<SessionTokenPayload>;
  if (
    typeof candidate.id !== "string" ||
    typeof candidate.email !== "string" ||
    typeof candidate.name !== "string" ||
    typeof candidate.role !== "string" ||
    typeof candidate.companyId !== "string" ||
    typeof candidate.exp !== "number" ||
    typeof candidate.sv !== "number"
  ) {
    return null;
  }
  if (candidate.exp <= now) return null;
  return candidate as SessionTokenPayload;
}
