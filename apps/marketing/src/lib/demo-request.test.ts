import { describe, expect, it } from "vitest";

import {
  buildDemoRequestEmail,
  DemoRequestSchema,
  roleLabel,
} from "./demo-request";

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
      from: "onboarding@resend.dev",
      to: "architectai.support@gmail.com",
      submittedAt,
    });
    expect(email.to).toEqual(["architectai.support@gmail.com"]);
    expect(email.from).toBe("onboarding@resend.dev");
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
      from: "onboarding@resend.dev",
      to: "architectai.support@gmail.com",
      submittedAt,
    });
    expect(email.text).toContain("Role: Not specified");
    expect(email.text).toContain("(not provided)");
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
