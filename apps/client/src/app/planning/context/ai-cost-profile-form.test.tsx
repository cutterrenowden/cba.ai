// @vitest-environment jsdom
/**
 * The AI estimate on every analysis tells the customer to enter rates "in
 * the AI cost profile" and links to /planning/context. This is that
 * surface; these tests hold it to the two things that make it honest —
 * every field optional, and every derivation shown before it is overridden.
 */
import "@testing-library/jest-dom/vitest";
import type { AiCostProfile } from "@cba/contracts";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// The real action module imports server-only code (next/headers via
// requireUser, next/cache). This test targets the client-side render only.
vi.mock("./actions", () => ({
  saveAiCostProfileAction: vi.fn(async (state: unknown) => state),
}));

import { AiCostProfileForm } from "./ai-cost-profile-form";

afterEach(cleanup);

const PROFILE: AiCostProfile = {
  source: "customer_input",
  rates: { inputPer1M: 2.55, outputPer1M: 12.75 },
  discountPct: 0.15,
  subscriptionMonthlyUsd: 4000,
  subscriptionAttributionPct: 0.25,
  committedSpend: true,
};

const FIELDS = [
  "Input tokens — $ per million",
  "Output tokens — $ per million",
  "Cache reads — $ per million",
  "Cache writes — $ per million",
  "Enterprise discount (%)",
  "Internal inference — $ per agent-hour",
  "AI subscription — $ per month",
  "Share of that subscription one project carries (%)",
];

describe("AiCostProfileForm", () => {
  it("offers every field of the cost profile, and requires none of them", () => {
    render(<AiCostProfileForm />);

    for (const label of FIELDS) {
      const field = screen.getByLabelText(label);
      expect(field, `${label} is missing`).toBeInTheDocument();
      expect(field, `${label} must not be required`).not.toBeRequired();
      expect((field as HTMLInputElement).value).toBe("");
    }
    expect(
      screen.getByLabelText(
        "Provider tokens are already covered by a committed-spend agreement",
      ),
    ).not.toBeChecked();
    expect(screen.getByRole("button", { name: /save ai cost rates/i })).toBeInTheDocument();
  });

  it("shows the stored profile, percentages back in the units a person types", () => {
    render(<AiCostProfileForm profile={PROFILE} />);

    expect(screen.getByLabelText("Input tokens — $ per million")).toHaveValue(2.55);
    expect(screen.getByLabelText("Output tokens — $ per million")).toHaveValue(12.75);
    expect(screen.getByLabelText("Enterprise discount (%)")).toHaveValue(15);
    expect(screen.getByLabelText("AI subscription — $ per month")).toHaveValue(4000);
    expect(
      screen.getByLabelText("Share of that subscription one project carries (%)"),
    ).toHaveValue(25);
    expect(
      screen.getByLabelText(
        "Provider tokens are already covered by a committed-spend agreement",
      ),
    ).toBeChecked();
  });

  it("names the derived cache rates, in dollars, from whatever input rate is typed", async () => {
    const user = userEvent.setup();
    render(<AiCostProfileForm />);

    // No input rate yet: the derivation is still stated, and so is the
    // published-price fallback behind it.
    expect(
      screen.getByText(
        /Blank uses 10% of the input rate\. With no input rate above either, the provider's published price for the model on the plan is used\./,
      ),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Input tokens — $ per million"), "3");

    expect(
      screen.getByText(/Blank uses 10% of your input rate — \$0\.30 per million\./),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Blank uses 125% of your input rate — \$3\.75 per million\./),
    ).toBeInTheDocument();
  });

  it("says plainly that clearing the form removes the profile rather than storing zeros", () => {
    render(<AiCostProfileForm profile={PROFILE} />);

    expect(
      screen.getByText(
        /Clearing every field above removes the profile entirely and returns every figure to published list prices — a blank profile is never treated as rates you supplied\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /anything you leave blank falls back to the provider's published price for the model on the plan/,
      ),
    ).toBeInTheDocument();
  });

  it("stays in plain language for an engineering leader", () => {
    render(<AiCostProfileForm profile={PROFILE} />);

    const text = document.body.textContent?.toLowerCase() ?? "";
    for (const term of [
      "evidence standing",
      "packet",
      "plan shape",
      "composition template",
      "binder",
      "validation ledger",
      "ratio check",
      "scale check",
      "inference factor",
      "execution envelope",
      "effort multiplier",
      "uncertainty spread",
      "recompute lineage",
      "burn",
      "aicostprofile",
    ]) {
      expect(text, `internal vocabulary "${term}" is visible`).not.toContain(term);
    }
  });
});
