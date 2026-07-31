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

    expect(
      await screen.findByText(/The pricing check failed — the pricing data could not be re-read/),
    ).toBeInTheDocument();
    expect(screen.getByText("Pricing update failed")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Needs attention" })).toBeInTheDocument();
  });

  it("reports an honest no-newer outcome when the check succeeds but nothing changed (audit BL-19)", async () => {
    const user = userEvent.setup();
    recheckPricingStatusAction.mockResolvedValue({
      ok: true,
      status: "overdue",
      fetchedAt: "2026-07-06T06:05:00.000Z",
    });

    render(<PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />);
    await user.click(screen.getByRole("button", { name: /check for updates/i }));

    // The completed check is NOT dressed up as a failure: the outcome
    // names the snapshot still in use.
    expect(
      await screen.findByText(
        "Checked — no newer pricing has completed. Estimates still use the Jul 6, 2026 snapshot.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/pricing check failed/i)).not.toBeInTheDocument();
    expect(screen.getByText("Pricing update overdue")).toBeInTheDocument();
  });

  it("shows a humanized snapshot age, never a raw ISO timestamp (audit BL-19)", () => {
    render(<PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />);

    expect(screen.getByText(/fetched Jul 6, 2026 — \d+ days? ago/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
  });

  it("renders an optional materiality note", () => {
    render(
      <PricingStatusNotice
        status="overdue"
        fetchedAt="2026-07-06T06:05:00.000Z"
        materialityNote="Estimated impact of stale pricing on this analysis's totals: under 1%."
      />,
    );
    expect(
      screen.getByText(/Estimated impact of stale pricing on this analysis's totals: under 1%/),
    ).toBeInTheDocument();
  });

  it("renders the quiet current state when showWhenCurrent is set", () => {
    render(
      <PricingStatusNotice
        status="current"
        fetchedAt="2026-07-27T06:05:00.000Z"
        showWhenCurrent
      />,
    );
    // One quiet line — no heading, icon, or button (information-overload
    // pass): a box announcing "everything is fine" competed with warnings.
    expect(screen.getByText("Model pricing was updated Jul 27, 2026.")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps static copy out of the live region; only check outcomes are announced (audit BL-13)", async () => {
    const user = userEvent.setup();
    recheckPricingStatusAction.mockResolvedValue({ ok: false });

    const { container } = render(
      <PricingStatusNotice status="overdue" fetchedAt="2026-07-06T06:05:00.000Z" />,
    );

    const liveRegion = container.querySelector("[aria-live]");
    expect(liveRegion).not.toBeNull();
    // The static warning copy is NOT inside the live region…
    expect(screen.getByText("Pricing update overdue").closest("[aria-live]")).toBeNull();
    // …but the async outcome lands there.
    await user.click(screen.getByRole("button", { name: /check for updates/i }));
    await waitFor(() =>
      expect(liveRegion?.textContent).toMatch(/pricing check failed/i),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
