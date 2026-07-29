/**
 * Transactional email for authentication flows (password resets, teammate
 * invitations).
 *
 * Mirrors apps/marketing/src/lib/email.ts: provider-specific logic is
 * isolated here behind a provider-agnostic `EmailMessage`, sent with plain
 * fetch so the app carries no extra runtime dependency. Never logs API keys,
 * tokens, or message bodies.
 */

const RESEND_API_URL = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 15_000;

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailDeliveryError";
  }
}

export interface AuthEmailConfig {
  apiKey: string;
  from: string;
}

export function getAuthEmailConfig(
  env: NodeJS.ProcessEnv = process.env,
): AuthEmailConfig | null {
  const apiKey = env.RESEND_API_KEY;
  const from = env.AUTH_EMAIL_FROM;
  if (!apiKey || !from) return null;
  return { apiKey, from };
}

/**
 * Whether an unconfigured mailer may fall back to logging the reset or
 * invitation link to the server console.
 *
 * Two independent conditions must both hold, because a console-printed link
 * is a usable credential and NODE_ENV alone is not a reliable signal:
 *
 *  1. NODE_ENV is exactly `development` or `test` (the values Next.js uses
 *     for `next dev` and test runners). Production, staging, preview, unset,
 *     and typos all fail closed.
 *  2. APP_URL is absent or points at loopback. A preview or staging box
 *     running `next dev` still has NODE_ENV=development, so this second
 *     condition is what actually keeps links out of deployed logs.
 */
export function emailDevFallbackAllowed(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  if (env.NODE_ENV !== "development" && env.NODE_ENV !== "test") return false;
  return isLoopbackUrl(env.APP_URL);
}

function isLoopbackUrl(appUrl: string | undefined): boolean {
  if (!appUrl) return true;
  let hostname: string;
  try {
    hostname = new URL(appUrl).hostname.toLowerCase();
  } catch {
    // An unparseable APP_URL is treated as deployed: fail closed.
    return false;
  }
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1";
}

export async function sendEmail(
  message: EmailMessage,
  config: AuthEmailConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  let response: Response;
  try {
    response = await fetchImpl(RESEND_API_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
  } catch {
    throw new EmailDeliveryError("Email provider request failed.");
  }

  if (!response.ok) {
    // Deliberately omits the response body: provider errors can echo request
    // contents, and callers only need the status to act.
    throw new EmailDeliveryError(
      `Email provider returned HTTP ${response.status}.`,
    );
  }
}
