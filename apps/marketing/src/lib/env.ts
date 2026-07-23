/**
 * Production configuration validation for the marketing app.
 *
 * `assertProductionEnv()` runs at server bootstrap (src/instrumentation.ts)
 * and hard-fails startup when required production configuration is missing.
 * It never runs during `next build` (instrumentation registers on server
 * start only), so builds do not require live secrets.
 *
 * Mirrors the pattern in apps/client/src/lib/env.ts.
 */

/** Server-side configuration for the demo-request workflow. */
export interface DemoRequestEnv {
  /** Resend API key. Absent in local dev = email sending is skipped. */
  resendApiKey: string | undefined;
  /** Verified sender address for both emails. */
  fromEmail: string | undefined;
  /** Internal inbox that receives demo-request notifications. */
  toEmail: string | undefined;
  /** reCAPTCHA v3 secret. Absent in local dev = verification is skipped. */
  recaptchaSecretKey: string | undefined;
}

export function getDemoRequestEnv(
  env: NodeJS.ProcessEnv = process.env,
): DemoRequestEnv {
  return {
    resendApiKey: env.RESEND_API_KEY || undefined,
    fromEmail: env.DEMO_REQUEST_FROM_EMAIL || undefined,
    toEmail: env.DEMO_REQUEST_TO_EMAIL || undefined,
    recaptchaSecretKey: env.RECAPTCHA_SECRET_KEY || undefined,
  };
}

const EMAIL_LIKE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function collectProductionEnvIssues(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const issues: string[] = [];

  if (!env.RESEND_API_KEY) {
    issues.push(
      "RESEND_API_KEY is not set. Required to send demo-request emails.",
    );
  }

  if (!env.DEMO_REQUEST_FROM_EMAIL) {
    issues.push(
      "DEMO_REQUEST_FROM_EMAIL is not set. Set it to a sender address on a domain verified with the email provider.",
    );
  } else if (!EMAIL_LIKE.test(env.DEMO_REQUEST_FROM_EMAIL)) {
    issues.push("DEMO_REQUEST_FROM_EMAIL is not a valid email address.");
  }

  if (!env.DEMO_REQUEST_TO_EMAIL) {
    issues.push(
      "DEMO_REQUEST_TO_EMAIL is not set. Set it to the internal inbox that receives demo requests.",
    );
  } else if (!EMAIL_LIKE.test(env.DEMO_REQUEST_TO_EMAIL)) {
    issues.push("DEMO_REQUEST_TO_EMAIL is not a valid email address.");
  }

  if (!env.RECAPTCHA_SECRET_KEY) {
    issues.push(
      "RECAPTCHA_SECRET_KEY is not set. Required to verify demo-request submissions.",
    );
  }

  if (!env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY) {
    issues.push(
      "NEXT_PUBLIC_RECAPTCHA_SITE_KEY is not set. Required so the demo-request form can obtain reCAPTCHA tokens.",
    );
  }

  return issues;
}

/**
 * Hard-fails in production when configuration is missing.
 * No-op outside production so local development keeps working
 * (without keys, captcha verification and email sending are skipped).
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
