import { describe, expect, it } from "vitest";

import {
  buildConfirmationEmail,
  buildInternalNotificationEmail,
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

describe("email builders", () => {
  const request = DemoRequestSchema.parse(validInput);
  const submittedAt = new Date("2026-07-23T12:00:00.000Z");

  it("builds the internal notification with all details and reply-to", () => {
    const email = buildInternalNotificationEmail({
      request,
      from: "demo@architect.example",
      to: "sales@architect.example",
      submittedAt,
    });
    expect(email.to).toEqual(["sales@architect.example"]);
    expect(email.from).toBe("demo@architect.example");
    expect(email.replyTo).toBe("jane.doe@corp.com");
    expect(email.subject).toBe("Demo request: Jane Doe (Corp Inc)");
    expect(email.text).toContain("Name: Jane Doe");
    expect(email.text).toContain("Email: jane.doe@corp.com");
    expect(email.text).toContain("Company: Corp Inc");
    expect(email.text).toContain("Role: Finance analyst");
    expect(email.text).toContain("Submitted: 2026-07-23T12:00:00.000Z");
    expect(email.text).toContain("Compare AI vs engineer routes.");
  });

  it("marks missing role and notes in the internal notification", () => {
    const minimal = DemoRequestSchema.parse({
      name: "Jane",
      email: "jane@corp.com",
      company: "Corp",
    });
    const email = buildInternalNotificationEmail({
      request: minimal,
      from: "demo@architect.example",
      to: "sales@architect.example",
      submittedAt,
    });
    expect(email.text).toContain("Role: Not specified");
    expect(email.text).toContain("(not provided)");
  });

  it("builds the requester confirmation addressed to the requester", () => {
    const email = buildConfirmationEmail({
      request,
      from: "demo@architect.example",
    });
    expect(email.to).toEqual(["jane.doe@corp.com"]);
    expect(email.replyTo).toBeUndefined();
    expect(email.subject).toBe("We received your ARCHITECT demo request");
    expect(email.text).toContain("Hi Jane Doe,");
    expect(email.text).toContain("received your request");
  });
});

describe("roleLabel", () => {
  it("maps known roles and handles absence", () => {
    expect(roleLabel("hr_legal")).toBe("HR / legal reviewer");
    expect(roleLabel(undefined)).toBe("Not specified");
  });
});
