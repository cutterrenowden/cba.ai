/**
 * Demo-request submission: validation schema, normalization, and the
 * content of the two emails (internal notification + requester confirmation).
 * Kept separate from the route handler so it is unit-testable and
 * provider-agnostic.
 */
import { z } from "zod";

import type { EmailMessage } from "./email";

/** reCAPTCHA v3 action shared by the form (execute) and the server (verify). */
export const RECAPTCHA_ACTION = "demo_request";

/** Matches the <select> options in the demo-request form. */
export const DEMO_REQUEST_ROLES = [
  "manager",
  "finance",
  "hr_legal",
  "pm",
  "executive",
  "other",
] as const;

const ROLE_LABELS: Record<(typeof DEMO_REQUEST_ROLES)[number], string> = {
  manager: "Engineering / people manager",
  finance: "Finance analyst",
  hr_legal: "HR / legal reviewer",
  pm: "PM / operations",
  executive: "Executive sponsor",
  other: "Other",
};

export const DemoRequestSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(200),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid work email.")
    .max(320),
  company: z.string().trim().min(1, "Company is required.").max(200),
  role: z.enum(DEMO_REQUEST_ROLES).optional(),
  notes: z.string().trim().max(5000).optional().default(""),
  /**
   * Honeypot: hidden field that humans never fill in. Validated here only
   * for type; the route silently drops submissions where it is non-empty.
   */
  website: z.string().max(500).optional().default(""),
  /** reCAPTCHA v3 token. Required by the route whenever captcha is configured. */
  recaptchaToken: z.string().max(5000).optional().default(""),
});

export type DemoRequest = z.infer<typeof DemoRequestSchema>;

export function roleLabel(role: DemoRequest["role"]): string {
  return role ? ROLE_LABELS[role] : "Not specified";
}

/** Internal notification sent to the demo-request inbox. */
export function buildInternalNotificationEmail(args: {
  request: DemoRequest;
  from: string;
  to: string;
  submittedAt: Date;
}): EmailMessage {
  const { request, from, to, submittedAt } = args;
  const lines = [
    "New demo request from the marketing site.",
    "",
    `Name: ${request.name}`,
    `Email: ${request.email}`,
    `Company: ${request.company}`,
    `Role: ${roleLabel(request.role)}`,
    `Submitted: ${submittedAt.toISOString()}`,
    "",
    "What they want to evaluate:",
    request.notes || "(not provided)",
  ];
  return {
    from,
    to: [to],
    replyTo: request.email,
    subject: `Demo request: ${request.name} (${request.company})`,
    text: lines.join("\n"),
  };
}

/** Confirmation sent back to the requester. */
export function buildConfirmationEmail(args: {
  request: DemoRequest;
  from: string;
}): EmailMessage {
  const { request, from } = args;
  const lines = [
    `Hi ${request.name},`,
    "",
    "Thanks for requesting an ARCHITECT demo. Our team has received your request and will follow up shortly.",
    "",
    "What happens next:",
    "1. Context review - we define the routing questions your team needs answered.",
    "2. Workflow walkthrough - we compare AI, human, and hybrid routes with review controls visible.",
    "3. Pilot fit - we discuss integrations, boundaries, and deployment requirements.",
    "",
    "- The ARCHITECT team",
  ];
  return {
    from,
    to: [request.email],
    subject: "We received your ARCHITECT demo request",
    text: lines.join("\n"),
  };
}
