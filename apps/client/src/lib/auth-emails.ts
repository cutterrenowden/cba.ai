/**
 * Message bodies and delivery for the two authentication emails.
 *
 * Delivery is centralised here so both callers get the same behaviour when
 * email is not configured: in development the link is logged to the server
 * console (so the flow stays testable without a provider account), and
 * anywhere else a missing configuration is an error rather than a silent
 * drop.
 */
import { INVITATION_TTL_DAYS, PASSWORD_RESET_TTL_MINUTES } from "@cba/contracts";

import {
  EmailDeliveryError,
  emailDevFallbackAllowed,
  getAuthEmailConfig,
  sendEmail,
  type EmailMessage,
} from "./email";

export function appBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  return env.APP_URL?.replace(/\/+$/, "") ?? "http://localhost:3000";
}

export function passwordResetUrl(token: string, baseUrl = appBaseUrl()): string {
  return `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;
}

export function invitationUrl(token: string, baseUrl = appBaseUrl()): string {
  return `${baseUrl}/accept-invitation?token=${encodeURIComponent(token)}`;
}

export function buildPasswordResetEmail(input: {
  to: string;
  name: string;
  url: string;
}): EmailMessage {
  return {
    to: input.to,
    subject: "Reset your ARCHITECT password",
    text: [
      `Hi ${input.name},`,
      "",
      "Use the link below to set a new ARCHITECT password. It stays valid for " +
        `${PASSWORD_RESET_TTL_MINUTES} minutes and can be used once.`,
      "",
      input.url,
      "",
      "If you did not request this, you can ignore this email. Your current password stays active.",
    ].join("\n"),
  };
}

export function buildInvitationEmail(input: {
  to: string;
  name: string;
  companyName: string;
  invitedByName: string;
  url: string;
}): EmailMessage {
  return {
    to: input.to,
    subject: `${input.invitedByName} invited you to ARCHITECT`,
    text: [
      `Hi ${input.name},`,
      "",
      `${input.invitedByName} invited you to join ${input.companyName} on ARCHITECT,`,
      "where teams compare AI, employee, and hybrid staffing plans for their backlog.",
      "",
      "Use the link below to choose a password and sign in. It stays valid for " +
        `${INVITATION_TTL_DAYS} days.`,
      "",
      input.url,
      "",
      "If you were not expecting this invitation, you can ignore this email.",
    ].join("\n"),
  };
}

/** Metadata-only log line; never addresses, tokens, or message bodies. */
function logOutcome(kind: string, outcome: string): void {
  console.info(
    JSON.stringify({ at: "auth-email", kind, outcome, time: new Date().toISOString() }),
  );
}

/**
 * Sends an authentication email. When no provider is configured and the
 * environment permits a fallback, the link is written to the server log
 * instead so local development works without a Resend account.
 */
export async function deliverAuthEmail(
  kind: "password_reset" | "invitation",
  message: EmailMessage,
  url: string,
): Promise<void> {
  const config = getAuthEmailConfig();

  if (!config) {
    if (!emailDevFallbackAllowed()) {
      logOutcome(kind, "unconfigured");
      throw new EmailDeliveryError("Email delivery is not configured.");
    }
    console.info(`[auth-email] ${kind} link (email not configured): ${url}`);
    return;
  }

  await sendEmail(message, config);
  logOutcome(kind, "sent");
}
