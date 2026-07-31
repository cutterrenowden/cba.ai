import { describe, expect, it } from "vitest";

import {
  buildDemoRequestConfirmationEmail,
  buildDemoRequestEmail,
  DemoRequestSchema,
  roleLabel,
} from "./demo-request";

const FROM = "no-reply@mail.architectai.pro";
const TEAM_INBOX = "architectai.support@gmail.com";

const validInput = {
  name: "  Jane Doe  ",
  email: "  Jane.Doe@Corp.COM ",
  company: " Corp Inc ",
  role: "finance",
  notes: "  Compare AI vs engineer routes.  ",
  website: "",
  recaptchaToken: "tok",
};

describe("DemoRequestSchema", () => {
  it("accepts a valid submission and normalizes fields", () => {
    const parsed = DemoRequestSchema.parse(validInput);
    expect(parsed.name).toBe("Jane Doe");
    expect(parsed.email).toBe("jane.doe@corp.com");
    expect(parsed.company).toBe("Corp Inc");
    expect(parsed.role).toBe("finance");
    expect(parsed.notes).toBe("Compare AI vs engineer routes.");
  });

  it("defaults optional notes, website, and recaptchaToken", () => {
    const parsed = DemoRequestSchema.parse({
      name: "Jane",
      email: "jane@corp.com",
      company: "Corp",
    });
    expect(parsed.notes).toBe("");
    expect(parsed.website).toBe("");
    expect(parsed.recaptchaToken).toBe("");
    expect(parsed.role).toBeUndefined();
  });

  it.each([
    ["missing name", { ...validInput, name: "   " }],
    ["missing email", { ...validInput, email: "" }],
    ["invalid email", { ...validInput, email: "not-an-email" }],
    ["missing company", { ...validInput, company: "" }],
    ["unknown role", { ...validInput, role: "ceo-of-everything" }],
    ["oversized notes", { ...validInput, notes: "x".repeat(5001) }],
  ])("rejects %s", (_label, input) => {
    expect(DemoRequestSchema.safeParse(input).success).toBe(false);
  });
});

describe("buildDemoRequestEmail", () => {
  const request = DemoRequestSchema.parse(validInput);
  const submittedAt = new Date("2026-07-23T12:00:00.000Z");

  it("sends to the team inbox with reply-to set to the work email", () => {
    const email = buildDemoRequestEmail({
      request,
      from: FROM,
      to: TEAM_INBOX,
      submittedAt,
    });
    expect(email.to).toEqual([TEAM_INBOX]);
    expect(email.from).toBe(FROM);
    expect(email.replyTo).toBe("jane.doe@corp.com");
    expect(email.bcc).toBeUndefined();
    expect(email.subject).toBe("Demo request: Jane Doe (Corp Inc)");
    expect(email.text).toContain("Name: Jane Doe");
    expect(email.text).toContain("Email: jane.doe@corp.com");
    expect(email.text).toContain("Company: Corp Inc");
    expect(email.text).toContain("Role: CFO / finance partner");
    expect(email.text).toContain("Submitted: 2026-07-23T12:00:00.000Z");
    expect(email.text).toContain("Compare AI vs engineer routes.");
    expect(email.text).toContain("Reply directly to this email to reach jane.doe@corp.com.");
  });

  it("marks missing role and notes", () => {
    const minimal = DemoRequestSchema.parse({
      name: "Jane",
      email: "jane@corp.com",
      company: "Corp",
    });
    const email = buildDemoRequestEmail({
      request: minimal,
      from: FROM,
      to: TEAM_INBOX,
      submittedAt,
    });
    expect(email.text).toContain("Role: Not specified");
    expect(email.text).toContain("(not provided)");
    expect(email.html).toContain("Not specified");
  });

  it("escapes submitted values in the HTML body", () => {
    const hostile = DemoRequestSchema.parse({
      name: "Jane",
      email: "jane@corp.com",
      company: "<script>alert(1)</script>",
      notes: "line one\nline two",
    });
    const email = buildDemoRequestEmail({
      request: hostile,
      from: FROM,
      to: TEAM_INBOX,
      submittedAt,
    });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.html).toContain("line one<br />line two");
  });
});

describe("buildDemoRequestConfirmationEmail", () => {
  const request = DemoRequestSchema.parse(validInput);

  it("goes to the requester with replies routed back to the team", () => {
    const email = buildDemoRequestConfirmationEmail({
      request,
      from: FROM,
      replyTo: TEAM_INBOX,
    });
    expect(email.to).toEqual(["jane.doe@corp.com"]);
    expect(email.from).toBe(FROM);
    expect(email.replyTo).toBe(TEAM_INBOX);
    expect(email.subject).toBe("We got your ARCHITECT demo request");
    expect(email.bcc).toBeUndefined();
  });

  it("blind-copies the team inbox when one is given", () => {
    const email = buildDemoRequestConfirmationEmail({
      request,
      from: FROM,
      replyTo: TEAM_INBOX,
      bcc: TEAM_INBOX,
    });
    expect(email.bcc).toEqual([TEAM_INBOX]);
    // The requester's own headers must not expose the internal address.
    expect(email.to).toEqual(["jane.doe@corp.com"]);
  });

  it("greets by first name and names the company in both bodies", () => {
    const email = buildDemoRequestConfirmationEmail({
      request,
      from: FROM,
      replyTo: TEAM_INBOX,
    });
    expect(email.text).toContain("Hi Jane,");
    expect(email.text).toContain("Corp Inc");
    expect(email.text).toContain("https://www.architectai.pro/sample-analysis");
    expect(email.html).toContain("Hi Jane,");
    expect(email.html).toContain("Corp Inc");
  });

  it("never echoes the submitted notes back to the requester", () => {
    const email = buildDemoRequestConfirmationEmail({
      request,
      from: FROM,
      replyTo: TEAM_INBOX,
    });
    expect(email.text).not.toContain("Compare AI vs engineer routes.");
    expect(email.html).not.toContain("Compare AI vs engineer routes.");
  });
});

describe("roleLabel", () => {
  it("maps known roles and handles absence", () => {
    expect(roleLabel("vp_engineering")).toBe(
      "VP Engineering / engineering leader",
    );
    expect(roleLabel(undefined)).toBe("Not specified");
  });
});
