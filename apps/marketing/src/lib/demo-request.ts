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
  "vp_engineering",
  "cto",
  "eng_ops",
  "finance",
  "founder",
  "other",
] as const;

const ROLE_LABELS: Record<(typeof DEMO_REQUEST_ROLES)[number], string> = {
  vp_engineering: "VP Engineering / engineering leader",
  cto: "CTO",
  eng_ops: "Engineering operations / PMO",
  finance: "CFO / finance partner",
  founder: "Founder / CEO",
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

/**
 * Demo-request notification to the team inbox.
 * The form work email is reply-to (and in the body) so you can reply to the
 * requester. Until a custom domain is verified in Resend, delivery must go
 * to the Resend account inbox only.
 */
export function buildDemoRequestEmail(args: {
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
    "",
    `Reply directly to this email to reach ${request.email}.`,
  ];
  return {
    from,
    to: [to],
    replyTo: request.email,
    subject: `Demo request: ${request.name} (${request.company})`,
    text: lines.join("\n"),
  };
}
