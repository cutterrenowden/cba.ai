import { describe, expect, it, vi } from "vitest";

import { EmailDeliveryError, sendEmail, type EmailMessage } from "./email";

const message: EmailMessage = {
  from: "demo@example.com",
  to: ["sales@example.com"],
  replyTo: "requester@corp.com",
  subject: "Demo request: Jane (Corp)",
  text: "Details here.",
};

describe("sendEmail", () => {
  it("posts the message to the Resend API with the API key", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ id: "email_1" }), { status: 200 }),
    ) as unknown as typeof fetch;

    await sendEmail(message, { apiKey: "re_test_key", fetchImpl });

    const [url, init] = (fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect(init.headers.authorization).toBe("Bearer re_test_key");
    expect(JSON.parse(init.body)).toEqual({
      from: "demo@example.com",
      to: ["sales@example.com"],
      reply_to: "requester@corp.com",
      subject: "Demo request: Jane (Corp)",
      text: "Details here.",
    });
  });

  it("includes bcc when provided", async () => {
    const fetchImpl = vi.fn(
      async () => new Response("{}", { status: 200 }),
    ) as unknown as typeof fetch;

    await sendEmail(
      { ...message, bcc: ["demo@example.com"] },
      { apiKey: "re_test_key", fetchImpl },
    );

    const [, init] = (fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(JSON.parse(init.body).bcc).toEqual(["demo@example.com"]);
  });

  it("omits reply_to when not provided", async () => {
    const fetchImpl = vi.fn(
      async () => new Response("{}", { status: 200 }),
    ) as unknown as typeof fetch;
    const { replyTo: _replyTo, ...noReply } = message;

    await sendEmail(noReply, { apiKey: "re_test_key", fetchImpl });

    const [, init] = (fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(JSON.parse(init.body).reply_to).toBeUndefined();
  });

  it("throws EmailDeliveryError on a non-2xx provider response", async () => {
    const fetchImpl = vi.fn(
      async () => new Response("{}", { status: 422 }),
    ) as unknown as typeof fetch;

    await expect(
      sendEmail(message, { apiKey: "re_test_key", fetchImpl }),
    ).rejects.toThrowError(EmailDeliveryError);
  });

  it("throws EmailDeliveryError when the provider request fails", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("connection refused");
    }) as unknown as typeof fetch;

    await expect(
      sendEmail(message, { apiKey: "re_test_key", fetchImpl }),
    ).rejects.toThrowError(EmailDeliveryError);
  });
});
