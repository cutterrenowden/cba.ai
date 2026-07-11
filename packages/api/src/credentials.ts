/**
 * Integration-credential encryption at rest (AES-256-GCM).
 *
 * Sealed format: "v1.<iv>.<authTag>.<ciphertext>" (base64 fields), stored
 * inside IntegrationConnection.credentialsJson. The key is derived from the
 * INTEGRATION_CREDENTIALS_KEY env secret; plaintext credentials never touch
 * the database, API responses, fixtures, or logs.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const SEAL_VERSION = "v1";

function encryptionKey(): Buffer {
  const secret = process.env.INTEGRATION_CREDENTIALS_KEY;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      "INTEGRATION_CREDENTIALS_KEY is not set (or is shorter than 16 characters). " +
        "Set it to a long random value before connecting integrations.",
    );
  }
  return createHash("sha256").update(secret).digest();
}

export function encryptCredentials(payload: Record<string, string>): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  return [
    SEAL_VERSION,
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    ciphertext.toString("base64"),
  ].join(".");
}

export function decryptCredentials(sealed: string): Record<string, string> {
  const [version, iv, tag, ciphertext] = sealed.split(".");
  if (version !== SEAL_VERSION || !iv || !tag || !ciphertext) {
    throw new Error("Stored credentials have an unrecognized sealed format.");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertext, "base64")),
    decipher.final(),
  ]);
  return JSON.parse(plaintext.toString("utf8")) as Record<string, string>;
}
