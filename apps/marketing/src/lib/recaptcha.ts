/**
 * Server-side Google reCAPTCHA v3 verification.
 *
 * The secret key never leaves the server, and tokens are never logged.
 * Verification fails closed: any network error, non-OK response, or
 * mismatched action/hostname/score rejects the submission.
 */

const SITEVERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";
const VERIFY_TIMEOUT_MS = 10_000;

/** Google's recommended default threshold for v3 scores. */
export const RECAPTCHA_MIN_SCORE = 0.5;

export interface RecaptchaVerdict {
  ok: boolean;
  /** Short machine-readable reason for rejection. Never contains the token. */
  reason?:
    | "missing_token"
    | "not_successful"
    | "wrong_action"
    | "low_score"
    | "wrong_hostname"
    | "unavailable";
}

interface SiteVerifyResponse {
  success?: boolean;
  score?: number;
  action?: string;
  hostname?: string;
  "error-codes"?: string[];
}

export interface VerifyRecaptchaOptions {
  token: string;
  secretKey: string;
  /** Expected v3 action (set client-side in grecaptcha.execute). */
  expectedAction: string;
  /** Hostnames the token may have been generated on (compared case-insensitively). */
  allowedHostnames: string[];
  remoteIp?: string;
  minScore?: number;
  fetchImpl?: typeof fetch;
}

export async function verifyRecaptchaToken(
  options: VerifyRecaptchaOptions,
): Promise<RecaptchaVerdict> {
  const {
    token,
    secretKey,
    expectedAction,
    allowedHostnames,
    remoteIp,
    minScore = RECAPTCHA_MIN_SCORE,
    fetchImpl = fetch,
  } = options;

  if (!token) {
    return { ok: false, reason: "missing_token" };
  }

  const params = new URLSearchParams({ secret: secretKey, response: token });
  if (remoteIp && remoteIp !== "unknown") {
    params.set("remoteip", remoteIp);
  }

  let body: SiteVerifyResponse;
  try {
    const response = await fetchImpl(SITEVERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });
    if (!response.ok) {
      return { ok: false, reason: "unavailable" };
    }
    body = (await response.json()) as SiteVerifyResponse;
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  if (body.success !== true) {
    return { ok: false, reason: "not_successful" };
  }
  if (body.action !== expectedAction) {
    return { ok: false, reason: "wrong_action" };
  }
  if (typeof body.score !== "number" || body.score < minScore) {
    return { ok: false, reason: "low_score" };
  }

  const hostname = body.hostname?.toLowerCase() ?? "";
  const allowed = allowedHostnames.map((h) => h.toLowerCase());
  if (!hostname || !allowed.includes(hostname)) {
    return { ok: false, reason: "wrong_hostname" };
  }

  return { ok: true };
}
