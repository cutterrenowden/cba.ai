import { afterEach, describe, expect, it, vi } from "vitest";

import {
  appBaseUrl,
  buildInvitationEmail,
  buildPasswordResetEmail,
  deliverAuthEmail,
  invitationUrl,
  passwordResetUrl,
} from "./auth-emails";
import {
  EmailDeliveryError,
  emailDevFallbackAllowed,
  getAuthEmailConfig,
} from "./email";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/**
 * `NodeJS.ProcessEnv` is augmented to require NODE_ENV, so partial fixtures
 * are built through here rather than cast at every call site.
 */
function env(overrides: Record<string, string | undefined>): NodeJS.ProcessEnv {
  return overrides as unknown as NodeJS.ProcessEnv;
}

describe("getAuthEmailConfig", () => {
  it("requires both the key and the sender", () => {
    expect(getAuthEmailConfig(env({ RESEND_API_KEY: "k" }))).toBeNull();
    expect(getAuthEmailConfig(env({ AUTH_EMAIL_FROM: "a@b.c" }))).toBeNull();
    expect(
      getAuthEmailConfig(env({ RESEND_API_KEY: "k", AUTH_EMAIL_FROM: "a@b.c" })),
    ).toEqual({ apiKey: "k", from: "a@b.c" });
  });
});

describe("emailDevFallbackAllowed", () => {
  it("permits the console fallback on a local development or test box", () => {
    expect(emailDevFallbackAllowed({ NODE_ENV: "development" })).toBe(true);
    expect(emailDevFallbackAllowed({ NODE_ENV: "test" })).toBe(true);
    expect(
      emailDevFallbackAllowed({
        NODE_ENV: "development",
        APP_URL: "http://localhost:3000",
      }),
    ).toBe(true);
    expect(
      emailDevFallbackAllowed({ NODE_ENV: "test", APP_URL: "http://127.0.0.1:3000" }),
    ).toBe(true);
  });

  it("fails closed for production, staging, and anything unrecognized", () => {
    expect(emailDevFallbackAllowed({ NODE_ENV: "production" })).toBe(false);
    // "staging" is outside the NODE_ENV union but reaches us at runtime.
    expect(emailDevFallbackAllowed(env({ NODE_ENV: "staging" }))).toBe(false);
    expect(emailDevFallbackAllowed(env({}))).toBe(false);
  });

  it("never prints links on a deployed host, even under NODE_ENV=development", () => {
    // A preview or staging box running `next dev` still reports development,
    // so APP_URL is what actually keeps live links out of deployed logs.
    expect(
      emailDevFallbackAllowed({
        NODE_ENV: "development",
        APP_URL: "https://preview-abc123.example.com",
      }),
    ).toBe(false);
    expect(
      emailDevFallbackAllowed({
        NODE_ENV: "development",
        APP_URL: "https://app.example.com",
      }),
    ).toBe(false);
  });

  it("treats an unparseable APP_URL as deployed", () => {
    expect(
      emailDevFallbackAllowed({ NODE_ENV: "development", APP_URL: "not a url" }),
    ).toBe(false);
  });
});

describe("link building", () => {
  it("strips trailing slashes from the configured base URL", () => {
    expect(appBaseUrl(env({ APP_URL: "https://app.example.com//" }))).toBe(
      "https://app.example.com",
    );
  });

  it("url-encodes the token so it survives the query string", () => {
    const token = "abc+def/ghi=";
    const url = passwordResetUrl(token, "https://app.example.com");
    expect(url).toBe(
      "https://app.example.com/reset-password?token=abc%2Bdef%2Fghi%3D",
    );
    expect(new URL(url).searchParams.get("token")).toBe(token);
  });

  it("points invitations at the accept page", () => {
    expect(invitationUrl("tok", "https://app.example.com")).toBe(
      "https://app.example.com/accept-invitation?token=tok",
    );
  });
});

describe("message bodies", () => {
  it("includes the reset link and does not imply the account exists to others", () => {
    const message = buildPasswordResetEmail({
      to: "user@example.com",
      name: "Ada",
      url: "https://app.example.com/reset-password?token=tok",
    });
    expect(message.to).toBe("user@example.com");
    expect(message.text).toContain("https://app.example.com/reset-password?token=tok");
    expect(message.text).toContain("60 minutes");
    expect(message.text).toContain("you can ignore this email");
  });

  it("names the inviter and company in the invitation", () => {
    const message = buildInvitationEmail({
      to: "new@example.com",
      name: "Grace",
      companyName: "Acme Pilot Co",
      invitedByName: "Ada Admin",
      url: "https://app.example.com/accept-invitation?token=tok",
    });
    expect(message.subject).toBe("Ada Admin invited you to ARCHITECT");
    expect(message.text).toContain("Acme Pilot Co");
    expect(message.text).toContain("7 days");
    expect(message.text).toContain(
      "https://app.example.com/accept-invitation?token=tok",
    );
  });
});

describe("deliverAuthEmail", () => {
  const message = { to: "user@example.com", subject: "s", text: "t" };

  it("logs the link instead of sending when unconfigured on a local dev box", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("APP_URL", "http://localhost:3000");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("AUTH_EMAIL_FROM", "");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});

    await expect(
      deliverAuthEmail("password_reset", message, "http://localhost:3000/reset?token=tok"),
    ).resolves.toBeUndefined();

    expect(info).toHaveBeenCalledWith(
      expect.stringContaining("http://localhost:3000/reset?token=tok"),
    );
  });

  it("throws rather than silently dropping the email when unconfigured in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_URL", "https://app.example.com");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("AUTH_EMAIL_FROM", "");
    vi.spyOn(console, "info").mockImplementation(() => {});

    await expect(
      deliverAuthEmail("invitation", message, "https://app.example.com/accept?token=tok"),
    ).rejects.toBeInstanceOf(EmailDeliveryError);
  });

  it("refuses to print a link on a deployed host running in development mode", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("APP_URL", "https://preview-abc123.example.com");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("AUTH_EMAIL_FROM", "");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});

    await expect(
      deliverAuthEmail(
        "password_reset",
        message,
        "https://preview-abc123.example.com/reset?token=secret",
      ),
    ).rejects.toBeInstanceOf(EmailDeliveryError);

    expect(info.mock.calls.flat().join(" ")).not.toContain("secret");
  });

  it("never writes the link to the structured log line when configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RESEND_API_KEY", "re_key");
    vi.stubEnv("AUTH_EMAIL_FROM", "a@b.c");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 200 }),
    );

    await deliverAuthEmail("invitation", message, "https://app/accept?token=secret");

    const logged = info.mock.calls.flat().join(" ");
    expect(logged).not.toContain("secret");
    expect(logged).toContain("invitation");
  });
});
