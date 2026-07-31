/**
 * POST /api/demo-request - public endpoint behind the "Request a Demo" form.
 *
 * Flow: guards (origin, content type, rate limits) -> Zod validation ->
 * honeypot -> server-side reCAPTCHA verification -> team notification
 * email (reply-to = form work email) -> best-effort confirmation to the
 * requester (reply-to = team inbox).
 *
 * Responses are intentionally generic: no provider errors, tokens, or form
 * contents are echoed back or logged.
 */
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import {
  buildDemoRequestConfirmationEmail,
  buildDemoRequestEmail,
  DemoRequestSchema,
  RECAPTCHA_ACTION,
} from "@/lib/demo-request";
import { EmailDeliveryError, sendEmail } from "@/lib/email";
import { getDemoRequestEnv } from "@/lib/env";
import {
  clientIpFromRequest,
  demoRequestEmailRateLimiter,
  demoRequestIpRateLimiter,
} from "@/lib/rate-limit";
import { verifyRecaptchaToken } from "@/lib/recaptcha";

export const runtime = "nodejs";

interface ErrorBody {
  ok: false;
  error: { code: string; message: string };
}

function errorResponse(
  status: number,
  code: string,
  message: string,
): NextResponse<ErrorBody> {
  return NextResponse.json({ ok: false, error: { code, message } }, { status });
}

function successResponse(): NextResponse {
  return NextResponse.json({ ok: true });
}

/**
 * Missing captcha/email configuration is tolerated ONLY under the exact
 * NODE_ENV values Next.js uses for `next dev` and test runners. Any other
 * value (production, staging, unset, typos) fails closed, so a
 * misconfigured deployment can never silently skip verification or email.
 */
function devBypassAllowed(): boolean {
  return process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";
}

/**
 * Hostnames the reCAPTCHA token may have been minted on: the proxy-reported
 * original host (x-forwarded-host, set by Railway/Vercel edges) plus the
 * request URL's host. Ports stripped, lowercased.
 */
function allowedHostnamesFromRequest(request: Request): string[] {
  const hostnames = new Set<string>();
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  if (forwardedHost) {
    try {
      hostnames.add(new URL(`http://${forwardedHost}`).hostname.toLowerCase());
    } catch {
      // Malformed header - ignore it and rely on the request URL host.
    }
  }
  hostnames.add(new URL(request.url).hostname.toLowerCase());
  return [...hostnames];
}

/** Metadata-only log line; never bodies, emails, tokens, or secrets. */
function logOutcome(outcome: string, detail?: string): void {
  console.info(
    JSON.stringify({
      at: "demo-request",
      outcome,
      ...(detail ? { detail } : {}),
      time: new Date().toISOString(),
    }),
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    return await handleDemoRequest(request);
  } catch (err) {
    // Last-resort mapping; message only (no request contents in scope here).
    console.error(
      "[demo-request] unexpected error:",
      err instanceof Error ? err.message : "unknown",
    );
    return errorResponse(500, "INTERNAL", "Unexpected server error. Retry later.");
  }
}

async function handleDemoRequest(request: Request): Promise<NextResponse> {
  // Cross-origin and content-type guard (same defense as the client app's
  // mutation guard: HTML forms cannot send application/json).
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return errorResponse(403, "FORBIDDEN", "Cross-origin requests are not allowed.");
      }
    } catch {
      return errorResponse(403, "FORBIDDEN", "Invalid Origin header.");
    }
  }
  const contentType = request.headers.get("content-type");
  if (!contentType || !contentType.toLowerCase().includes("application/json")) {
    return errorResponse(
      400,
      "VALIDATION_ERROR",
      "Unsupported content type. Send application/json.",
    );
  }

  // Per-IP rate limit, recorded for every attempt (valid or not).
  const ip = clientIpFromRequest(request);
  const ipStatus = demoRequestIpRateLimiter.status(ip);
  if (ipStatus.limited) {
    logOutcome("rate_limited_ip");
    const response = errorResponse(
      429,
      "RATE_LIMITED",
      "Too many requests. Retry later.",
    );
    response.headers.set("retry-after", String(ipStatus.retryAfterSeconds));
    return response;
  }
  demoRequestIpRateLimiter.record(ip);

  // Validation.
  let parsed;
  try {
    parsed = DemoRequestSchema.parse(await request.json());
  } catch (err) {
    if (err instanceof ZodError) {
      const fields = [...new Set(err.issues.map((issue) => String(issue.path[0])))];
      logOutcome("validation_failed");
      return errorResponse(
        400,
        "VALIDATION_ERROR",
        `Check these fields and retry: ${fields.join(", ")}.`,
      );
    }
    return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON.");
  }

  // Honeypot: bots fill the hidden field. Pretend success, send nothing.
  if (parsed.website !== "") {
    logOutcome("honeypot_dropped");
    return successResponse();
  }

  // Per-email duplicate protection.
  const emailStatus = demoRequestEmailRateLimiter.status(parsed.email);
  if (emailStatus.limited) {
    logOutcome("rate_limited_email");
    const response = errorResponse(
      429,
      "RATE_LIMITED",
      "We already received recent requests for this email. Retry later.",
    );
    response.headers.set("retry-after", String(emailStatus.retryAfterSeconds));
    return response;
  }

  const env = getDemoRequestEnv();

  // reCAPTCHA: verified whenever a secret is configured (always, in
  // production - startup asserts it). Fails closed on any verification error
  // and on missing configuration unless NODE_ENV is exactly development/test.
  if (env.recaptchaSecretKey) {
    const verdict = await verifyRecaptchaToken({
      token: parsed.recaptchaToken,
      secretKey: env.recaptchaSecretKey,
      expectedAction: RECAPTCHA_ACTION,
      allowedHostnames: allowedHostnamesFromRequest(request),
      remoteIp: ip,
    });
    if (!verdict.ok) {
      logOutcome("recaptcha_rejected", verdict.reason);
      return errorResponse(
        400,
        "RECAPTCHA_FAILED",
        "We could not verify this submission. Reload the page and retry.",
      );
    }
  } else if (!devBypassAllowed()) {
    logOutcome("recaptcha_unconfigured");
    return errorResponse(500, "INTERNAL", "Unexpected server error. Retry later.");
  }

  // Emails. Only explicit development/test environments may skip sending so
  // the form stays locally testable; anything else fails closed.
  if (!env.resendApiKey || !env.fromEmail || !env.toEmail) {
    if (!devBypassAllowed()) {
      logOutcome("email_unconfigured");
      return errorResponse(500, "INTERNAL", "Unexpected server error. Retry later.");
    }
    demoRequestEmailRateLimiter.record(parsed.email);
    logOutcome("accepted_email_skipped");
    return successResponse();
  }

  const message = buildDemoRequestEmail({
    request: parsed,
    from: env.fromEmail,
    to: env.toEmail,
    submittedAt: new Date(),
  });
  try {
    await sendEmail(message, { apiKey: env.resendApiKey });
  } catch (err) {
    logOutcome(
      "email_failed",
      err instanceof EmailDeliveryError ? err.message : undefined,
    );
    return errorResponse(
      502,
      "EMAIL_FAILED",
      "We could not submit your request right now. Retry in a few minutes.",
    );
  }

  // Confirmation to the requester. Best effort: the team notification above
  // already succeeded, so a failure here must not tell the visitor their
  // request was lost. It fails when the sender domain is not verified with
  // Resend (the sandbox sender can only reach the Resend account address).
  try {
    await sendEmail(
      buildDemoRequestConfirmationEmail({
        request: parsed,
        from: env.fromEmail,
        replyTo: env.toEmail,
        bcc: env.toEmail,
      }),
      { apiKey: env.resendApiKey },
    );
  } catch (err) {
    logOutcome(
      "confirmation_failed",
      err instanceof EmailDeliveryError ? err.message : undefined,
    );
  }

  demoRequestEmailRateLimiter.record(parsed.email);
  logOutcome("accepted");
  return successResponse();
}
