/**
 * Single-use tokens for password resets and invitations.
 *
 * The raw token is returned to the caller once, to be emailed. Only its
 * SHA-256 is persisted, so read access to the database cannot be replayed to
 * reset a password or accept an invitation. Lookups hash the presented token
 * and query by that hash, which keeps the comparison a constant-time index
 * lookup rather than a string compare over secrets.
 */
import { createHash, randomBytes } from "node:crypto";

/** 32 bytes of CSPRNG output, URL-safe so it can live in a link. */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
