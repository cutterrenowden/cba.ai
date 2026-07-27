// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The action module is server-only (next/cache, next/headers via requireUser),
// so it is mocked; these tests cover the client state machine around it.
const recheckPricingStatusAction = vi.fn();
vi.mock("@/lib/pricing-actions", () => ({
  recheckPricingStatusAction: () => recheckPricingStatusAction(),
}));

import { PricingStatusNotice } from "./pricing-status-notice";

describe("PricingStatusNotice", () => {
  beforeEach(() => {
    recheckPricingStatusAction.mockReset();
    // The pending button renders a Spinner, which reads prefers-reduced-motion.
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders nothing while pricing is current", () => {
    const { container } = render(
      <PricingStatusNotice status="current" fetchedAt="2026-07-20T06:05:00.000Z" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the overdue warning with a check action", () => {
    render(<PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />);

    expect(screen.getByRole("heading", { name: "Needs attention" })).toBeInTheDocument();
    expect(screen.getByText("Pricing update overdue")).toBeInTheDocument();
    expect(
      screen.getByText(
        "The scheduled pricing update has not completed. Refresh before relying on final cost estimates.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /check for updates/i })).toBeEnabled();
  });

  it("offers Retry for unavailable pricing", () => {
    render(<PricingStatusNotice status="unavailable" fetchedAt={null} />);

    expect(screen.getByText("Pricing data unavailable")).toBeInTheDocument();
    expect(
      screen.getByText("Model pricing could not be loaded. Cost estimates may be incomplete."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^retry$/i })).toBeInTheDocument();
  });

  it("offers Retry for a failed pricing update", () => {
    render(<PricingStatusNotice status="failed" fetchedAt="2026-07-06T06:05:00.000Z" />);

    expect(screen.getByText("Pricing update failed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^retry$/i })).toBeInTheDocument();
  });

  it("discards a stale check result when the server re-renders with new state", async () => {
    const user = userEvent.setup();
    recheckPricingStatusAction.mockResolvedValue({ ok: false });

    const { rerender } = render(
      <PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />,
    );
    await user.click(screen.getByRole("button", { name: /check for updates/i }));
    expect(await screen.findByText("Pricing update failed")).toBeInTheDocument();

    rerender(<PricingStatusNotice status="current" fetchedAt="2026-07-27T06:05:00.000Z" />);
    expect(screen.queryByText("Pricing update failed")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("disables the action and announces progress while checking", async () => {
    const user = userEvent.setup();
    let resolve: (value: unknown) => void = () => {};
    recheckPricingStatusAction.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      }),
    );

    render(<PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />);
    await user.click(screen.getByRole("button", { name: /check for updates/i }));

    const button = await screen.findByRole("button", { name: /checking/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    // The warning stays visible for the whole request.
    expect(screen.getByText("Pricing update overdue")).toBeInTheDocument();

    resolve({ ok: true, status: "current", fetchedAt: "2026-07-27T06:05:00.000Z" });
    await waitFor(() => expect(screen.queryByText("Pricing update overdue")).not.toBeInTheDocument());
  });

  it("clears the warning only after the server confirms current pricing", async () => {
    const user = userEvent.setup();
    recheckPricingStatusAction.mockResolvedValue({
      ok: true,
      status: "current",
      fetchedAt: "2026-07-27T06:05:00.000Z",
    });

    render(<PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />);
    await user.click(screen.getByRole("button", { name: /check for updates/i }));

    expect(await screen.findByText("Pricing current")).toBeInTheDocument();
    expect(screen.getByText("Model pricing was updated Jul 27, 2026.")).toBeInTheDocument();
    expect(screen.queryByText("Pricing update overdue")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps the warning and shows an inline error when the check fails", async () => {
    const user = userEvent.setup();
    recheckPricingStatusAction.mockResolvedValue({ ok: false });

    render(<PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />);
    await user.click(screen.getByRole("button", { name: /check for updates/i }));

    expect(await screen.findByText("Pricing could not be refreshed. Try again.")).toBeInTheDocument();
    expect(screen.getByText("Pricing update failed")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Needs attention" })).toBeInTheDocument();
  });

  it("keeps the warning when the server still reports a non-current state", async () => {
    const user = userEvent.setup();
    recheckPricingStatusAction.mockResolvedValue({
      ok: true,
      status: "overdue",
      fetchedAt: "2026-07-06T06:05:00.000Z",
    });

    render(<PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />);
    await user.click(screen.getByRole("button", { name: /check for updates/i }));

    expect(await screen.findByText("Pricing could not be refreshed. Try again.")).toBeInTheDocument();
    expect(screen.getByText("Pricing update overdue")).toBeInTheDocument();
  });

  it("announces status changes politely rather than as an alert", () => {
    render(<PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />);

    expect(screen.getByText("Pricing update overdue").closest("[aria-live]")).toHaveAttribute(
      "aria-live",
      "polite",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
