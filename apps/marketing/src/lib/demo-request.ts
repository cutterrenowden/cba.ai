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

/** Public site origin, used for the links inside the confirmation email. */
const SITE_URL = "https://www.architectai.pro";

/** Gold accent from the marketing palette (see apps/marketing/STYLE.md). */
const GOLD = "#D4AF37";
const INK = "#131313";
const MUTED = "#5a5a5a";
const FONT_STACK =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

/** Escapes submitted values before they are interpolated into HTML bodies. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Escapes a value and preserves its line breaks as markup. */
function escapeHtmlMultiline(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}

function htmlDocument(body: string): string {
  return [
    `<div style="font-family:${FONT_STACK};font-size:15px;line-height:1.6;color:${INK};max-width:560px;">`,
    body,
    "</div>",
  ].join("");
}

function detailRows(rows: [label: string, value: string][]): string {
  const cells = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 20px 4px 0;color:${MUTED};white-space:nowrap;vertical-align:top;">${escapeHtml(label)}</td>` +
        `<td style="padding:4px 0;font-weight:600;vertical-align:top;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px;">${cells}</table>`;
}

/**
 * Demo-request notification to the team inbox.
 * The form work email is reply-to (and in the body) so a reply reaches the
 * requester directly.
 */
export function buildDemoRequestEmail(args: {
  request: DemoRequest;
  from: string;
  to: string;
  submittedAt: Date;
}): EmailMessage {
  const { request, from, to, submittedAt } = args;
  const notes = request.notes || "(not provided)";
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
    notes,
    "",
    `Reply directly to this email to reach ${request.email}.`,
  ];
  const html = htmlDocument(
    [
      `<p style="margin:0 0 20px;color:${MUTED};">New demo request from the marketing site.</p>`,
      detailRows([
        ["Name", request.name],
        ["Email", request.email],
        ["Company", request.company],
        ["Role", roleLabel(request.role)],
        ["Submitted", submittedAt.toISOString()],
      ]),
      `<p style="margin:24px 0 8px;font-weight:600;">What they want to evaluate</p>`,
      `<div style="border-left:3px solid ${GOLD};padding-left:14px;color:${INK};">${escapeHtmlMultiline(notes)}</div>`,
      `<p style="margin:24px 0 0;color:${MUTED};">Reply directly to this email to reach ` +
        `<a href="mailto:${escapeHtml(request.email)}" style="color:${INK};">${escapeHtml(request.email)}</a>.</p>`,
    ].join(""),
  );
  return {
    from,
    to: [to],
    replyTo: request.email,
    subject: `Demo request: ${request.name} (${request.company})`,
    text: lines.join("\n"),
    html,
  };
}

/** First word of the submitted name, for the confirmation greeting. */
function firstName(name: string): string {
  return name.split(/\s+/)[0] || name;
}

/**
 * Auto-confirmation to the person who submitted the form. Sent from the
 * no-reply sender with reply-to pointing at the team inbox, so a reply lands
 * with a human. Requires a Resend-verified sending domain: the sandbox sender
 * can only deliver to the Resend account address.
 *
 * `bcc` (the team inbox) receives the exact copy the requester got, which is
 * why it is blind: the requester must never see an internal address in their
 * headers.
 */
export function buildDemoRequestConfirmationEmail(args: {
  request: DemoRequest;
  from: string;
  replyTo: string;
  bcc?: string;
}): EmailMessage {
  const { request, from, replyTo, bcc } = args;
  const steps: [string, string][] = [
    [
      "Context review",
      "We define the planning question your team needs answered — deadline, budget, capacity, or all three.",
    ],
    [
      "Workflow walkthrough",
      "We rank staffing scenarios on a realistic backlog with policy gates and review controls visible.",
    ],
    [
      "Pilot fit",
      "We discuss integrations, boundaries, and deployment requirements.",
    ],
  ];

  const text = [
    `Hi ${firstName(request.name)},`,
    "",
    `Thanks for requesting a demo of ARCHITECT. We have your request for ${request.company} and will follow up shortly to find a time.`,
    "",
    "What the walkthrough covers:",
    ...steps.map(([title, body], index) => `${index + 1}. ${title} — ${body}`),
    "",
    `If you would like a preview before we talk, the sample analysis runs in the browser: ${SITE_URL}/sample-analysis`,
    "",
    "Just reply to this email if you want to add context or change who should join.",
    "",
    "— The ARCHITECT team",
  ].join("\n");

  const html = htmlDocument(
    [
      `<p style="margin:0 0 16px;">Hi ${escapeHtml(firstName(request.name))},</p>`,
      `<p style="margin:0 0 16px;">Thanks for requesting a demo of ARCHITECT. We have your request for ` +
        `<strong>${escapeHtml(request.company)}</strong> and will follow up shortly to find a time.</p>`,
      `<p style="margin:24px 0 8px;font-weight:600;">What the walkthrough covers</p>`,
      `<ol style="margin:0 0 24px;padding-left:20px;">` +
        steps
          .map(
            ([title, body]) =>
              `<li style="margin-bottom:10px;"><strong>${escapeHtml(title)}</strong><br /><span style="color:${MUTED};">${escapeHtml(body)}</span></li>`,
          )
          .join("") +
        `</ol>`,
      `<p style="margin:0 0 16px;">Want a preview before we talk? The ` +
        `<a href="${SITE_URL}/sample-analysis" style="color:${INK};border-bottom:2px solid ${GOLD};text-decoration:none;">sample analysis</a>` +
        ` runs in the browser, no setup required.</p>`,
      `<p style="margin:0 0 24px;color:${MUTED};">Just reply to this email if you want to add context or change who should join.</p>`,
      `<p style="margin:0;">— The ARCHITECT team</p>`,
    ].join(""),
  );

  return {
    from,
    to: [request.email],
    ...(bcc ? { bcc: [bcc] } : {}),
    replyTo,
    subject: "We got your ARCHITECT demo request",
    text,
    html,
  };
}
