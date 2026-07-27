/**
 * Production configuration validation.
 *
 * `assertProductionEnv()` runs at server bootstrap (src/instrumentation.ts)
 * and hard-fails startup when required production configuration is missing or
 * unsafe. It never runs during `next build` (instrumentation registers on
 * server start only), so builds do not require live secrets.
 */

export const DEV_AUTH_SECRET = "dev-secret-change-me";
const MIN_AUTH_SECRET_LENGTH = 32;
const MIN_CREDENTIALS_KEY_LENGTH = 16;

export function collectProductionEnvIssues(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const issues: string[] = [];

  const authSecret = env.AUTH_SECRET;
  if (!authSecret) {
    issues.push(
      "AUTH_SECRET is not set. Generate a long random value (32+ characters).",
    );
  } else if (authSecret === DEV_AUTH_SECRET) {
    issues.push(
      "AUTH_SECRET is still the development default. Set a unique random value.",
    );
  } else if (authSecret.length < MIN_AUTH_SECRET_LENGTH) {
    issues.push(
      `AUTH_SECRET is shorter than ${MIN_AUTH_SECRET_LENGTH} characters. Use a longer random value.`,
    );
  }

  const credentialsKey = env.INTEGRATION_CREDENTIALS_KEY;
  if (!credentialsKey) {
    issues.push(
      "INTEGRATION_CREDENTIALS_KEY is not set. Required to encrypt integration credentials at rest.",
    );
  } else if (credentialsKey.trim().length < MIN_CREDENTIALS_KEY_LENGTH) {
    issues.push(
      `INTEGRATION_CREDENTIALS_KEY is shorter than ${MIN_CREDENTIALS_KEY_LENGTH} characters. Use a longer random value.`,
    );
  }

  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    issues.push("DATABASE_URL is not set. A PostgreSQL connection string is required.");
  } else if (databaseUrl.startsWith("file:")) {
    issues.push(
      "DATABASE_URL points at a SQLite file; PostgreSQL is required (SQLite was retired in Phase 2).",
    );
  }

  const appUrl = env.APP_URL;
  if (!appUrl) {
    issues.push(
      "APP_URL is not set. Set it to the deployed base URL (used for redirects and links).",
    );
  } else if (!/^https?:\/\//.test(appUrl)) {
    issues.push("APP_URL must be an absolute http(s) URL.");
  }

  // Password resets and teammate invitations are only deliverable by email.
  // Failing at startup surfaces the gap to whoever is deploying, rather than
  // to a locked-out customer who never receives their reset link.
  if (!env.RESEND_API_KEY) {
    issues.push(
      "RESEND_API_KEY is not set. Required to send password-reset and invitation emails.",
    );
  }
  if (!env.AUTH_EMAIL_FROM) {
    issues.push(
      "AUTH_EMAIL_FROM is not set. Required as the sender for password-reset and invitation emails.",
    );
  }

  return issues;
}

/**
 * Hard-fails in production when configuration is missing or unsafe.
 * No-op outside production so local development keeps working.
 */
export function assertProductionEnv(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV !== "production") {
    return;
  }
  const issues = collectProductionEnvIssues(env);
  if (issues.length > 0) {
    throw new Error(
      "Refusing to start with unsafe production configuration:\n- " +
        issues.join("\n- "),
    );
  }
}

/**
 * Returns the session-signing secret. In production a missing, default, or
 * short AUTH_SECRET throws instead of silently signing with a known value.
 */
export function getAuthSecret(env: NodeJS.ProcessEnv = process.env): string {
  const secret = env.AUTH_SECRET;
  if (env.NODE_ENV === "production") {
    if (
      !secret ||
      secret === DEV_AUTH_SECRET ||
      secret.length < MIN_AUTH_SECRET_LENGTH
    ) {
      throw new Error(
        "AUTH_SECRET is missing or unsafe in production. Set a unique random value (32+ characters).",
      );
    }
    return secret;
  }
  return secret ?? DEV_AUTH_SECRET;
}
