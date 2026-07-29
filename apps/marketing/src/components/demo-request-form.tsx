"use client";

import Link from "next/link";
import Script from "next/script";
import { useState } from "react";
import { Button } from "@/components/marketing/button";
import { Card } from "@/components/marketing/card";

/**
 * Public reCAPTCHA v3 site key, inlined at build time. Only the SITE key is
 * ever exposed to the browser; verification uses the server-side secret.
 * When unset (local dev), the form submits without a token and the server
 * skips verification outside production.
 */
const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "";

/**
 * Duplicated (not imported) from src/lib/demo-request.ts RECAPTCHA_ACTION so
 * the server-only module (and zod) stays out of the client bundle.
 */
const RECAPTCHA_ACTION = "demo_request";

declare global {
  interface Window {
    grecaptcha?: {
      ready(callback: () => void): void;
      execute(siteKey: string, options: { action: string }): Promise<string>;
    };
  }
}

const GENERIC_ERROR =
  "Something went wrong while submitting your request. Retry in a moment.";

async function getRecaptchaToken(): Promise<string> {
  if (!RECAPTCHA_SITE_KEY) return "";
  const grecaptcha = window.grecaptcha;
  if (!grecaptcha) {
    throw new Error("recaptcha_not_loaded");
  }
  await new Promise<void>((resolve) => grecaptcha.ready(resolve));
  return grecaptcha.execute(RECAPTCHA_SITE_KEY, { action: RECAPTCHA_ACTION });
}

export function DemoRequestForm() {
  const [status, setStatus] = useState<"idle" | "submitting" | "success">(
    "idle",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return; // no duplicate submits while pending

    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("submitting");
    setErrorMessage(null);

    try {
      let recaptchaToken: string;
      try {
        recaptchaToken = await getRecaptchaToken();
      } catch {
        setErrorMessage(
          "We could not verify this submission. Reload the page and retry.",
        );
        setStatus("idle");
        return;
      }

      const response = await fetch("/api/demo-request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          company: String(data.get("company") ?? ""),
          role: String(data.get("role") ?? "") || undefined,
          notes: String(data.get("notes") ?? ""),
          website: String(data.get("website") ?? ""),
          recaptchaToken,
        }),
      });

      if (response.ok) {
        setStatus("success");
        return;
      }

      let message = GENERIC_ERROR;
      try {
        const body = (await response.json()) as {
          error?: { message?: string };
        };
        if (body.error?.message) message = body.error.message;
      } catch {
        // keep the generic message
      }
      setErrorMessage(message);
      setStatus("idle");
    } catch {
      setErrorMessage(GENERIC_ERROR);
      setStatus("idle");
    }
  }

  if (status === "success") {
    return (
      <Card>
        <div role="status" aria-live="polite">
          <p className="font-sans text-label-caps uppercase tracking-widest text-gold">
            Submitted
          </p>
          <h2 className="mt-2 font-display text-headline-md text-on-surface">
            Request received
          </h2>
          <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
            Thanks — we got your demo request and will follow up shortly.
            Meanwhile, you can explore the{" "}
            <Link
              href="/sample-analysis"
              className="font-semibold text-gold underline underline-offset-4 hover:text-on-surface"
            >
              sample analysis
            </Link>
            .
          </p>
        </div>
      </Card>
    );
  }

  const submitting = status === "submitting";

  return (
    <Card>
      {RECAPTCHA_SITE_KEY ? (
        <Script
          src={`https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}`}
          strategy="afterInteractive"
        />
      ) : null}
      <form onSubmit={onSubmit} aria-busy={submitting}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="name" className="mb-1 block font-sans text-body-sm">
              Name
            </label>
            <input
              id="name"
              name="name"
              autoComplete="name"
              required
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="email" className="mb-1 block font-sans text-body-sm">
              Work email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="input-field"
            />
          </div>
          <div>
            <label
              htmlFor="company"
              className="mb-1 block font-sans text-body-sm"
            >
              Company
            </label>
            <input
              id="company"
              name="company"
              autoComplete="organization"
              required
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="role" className="mb-1 block font-sans text-body-sm">
              Role
            </label>
            <select
              id="role"
              name="role"
              className="input-field"
              defaultValue="vp_engineering"
            >
              <option value="vp_engineering">
                VP Engineering / engineering leader
              </option>
              <option value="cto">CTO</option>
              <option value="eng_ops">Engineering operations / PMO</option>
              <option value="finance">CFO / finance partner</option>
              <option value="founder">Founder / CEO</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="notes" className="mb-1 block font-sans text-body-sm">
              What do you want to evaluate?
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={4}
              className="input-field"
              placeholder="Example: we froze hiring and doubled AI-tool spend — we want to know what our review capacity can absorb and what the quarter really costs."
            />
          </div>
          {/* Honeypot: hidden from people (and screen readers), filled by bots. */}
          <div aria-hidden="true" className="hidden">
            <label htmlFor="website">Leave this field empty</label>
            <input
              id="website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
        </div>
        {errorMessage ? (
          <p
            role="alert"
            className="mt-4 border border-outline-variant bg-surface-container-low px-3 py-2 font-sans text-body-sm text-on-surface"
          >
            {errorMessage}
          </p>
        ) : null}
        <Button type="submit" className="mt-4" disabled={submitting}>
          {submitting ? "Submitting..." : "Request demo"}
        </Button>
        <p aria-live="polite" className="sr-only">
          {submitting ? "Submitting your demo request." : ""}
        </p>
        {RECAPTCHA_SITE_KEY ? (
          <p className="mt-3 font-sans text-body-sm text-on-surface-variant">
            This form is protected by reCAPTCHA.
          </p>
        ) : null}
      </form>
    </Card>
  );
}
