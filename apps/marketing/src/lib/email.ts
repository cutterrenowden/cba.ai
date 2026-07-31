/**
 * Email delivery via the Resend REST API (https://resend.com/docs/api-reference).
 *
 * Provider-specific logic is isolated to this module: the rest of the app
 * only sees the provider-agnostic `EmailMessage` shape and `sendEmail()`.
 * Swapping providers later means reimplementing `sendEmail()` only.
 *
 * Uses plain fetch instead of the Resend SDK so the marketing app carries no
 * extra runtime dependency. Never logs API keys or message bodies.
 */

const RESEND_API_URL = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 15_000;

/** Provider-agnostic email message. */
export interface EmailMessage {
  from: string;
  to: string[];
  bcc?: string[];
  replyTo?: string;
  subject: string;
  /** Always set: the plain-text alternative, and the whole message for text clients. */
  text: string;
  /** Optional rich alternative; recipients whose client blocks HTML see `text`. */
  html?: string;
}

export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailDeliveryError";
  }
}

export interface SendEmailOptions {
  apiKey: string;
  fetchImpl?: typeof fetch;
}

/** Sends one email. Throws EmailDeliveryError on any provider failure. */
export async function sendEmail(
  message: EmailMessage,
  options: SendEmailOptions,
): Promise<void> {
  const { apiKey, fetchImpl = fetch } = options;

  let response: Response;
  try {
    response = await fetchImpl(RESEND_API_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: message.from,
        to: message.to,
        ...(message.bcc && message.bcc.length > 0 ? { bcc: message.bcc } : {}),
        reply_to: message.replyTo,
        subject: message.subject,
        text: message.text,
        ...(message.html ? { html: message.html } : {}),
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
  } catch {
    throw new EmailDeliveryError("Email provider request failed.");
  }

  if (!response.ok) {
    // In development, surface the provider message so local setup issues
    // (sandbox recipient restrictions, bad keys) are diagnosable from logs.
    // Production keeps the status-only message to avoid leaking provider text.
    let detail = `Email provider returned HTTP ${response.status}.`;
    if (process.env.NODE_ENV === "development") {
      try {
        const body = (await response.json()) as { message?: string };
        if (typeof body.message === "string" && body.message.trim()) {
          detail = `${detail} ${body.message.trim()}`;
        }
      } catch {
        // ignore non-JSON error bodies
      }
    }
    throw new EmailDeliveryError(detail);
  }
}
