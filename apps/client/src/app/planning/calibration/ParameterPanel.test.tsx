// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CalibrationParameterView } from "@cba/contracts";

// The real action module imports server-only code (next/headers via
// requireUser, next/cache) that isn't runnable in a jsdom unit test; the
// actions are mocked out and never invoked.
vi.mock("./actions", () => ({
  proposeParameterAction: vi.fn(async (state: unknown) => state),
  decideParameterAction: vi.fn(async (state: unknown) => state),
}));

import { ParameterPanel } from "./ParameterPanel";

const APPROVED: CalibrationParameterView = {
  id: "param-1",
  key: "effort_correction_factor",
  baselineValue: 1,
  proposedValue: 1.2,
  appliedValue: 1.2,
  method: "median_ratio_v1",
  sampleCount: 6,
  status: "approved",
  version: 1,
  previousId: null,
  proposedAt: "2026-07-01T10:00:00.000Z",
  decidedAt: "2026-07-02T10:00:00.000Z",
  decidedBy: { name: "Ada Admin", email: "ada@example.com" },
  effectiveAt: "2026-07-02T10:00:00.000Z",
  evidence: {
    medianRatio: 1.2,
    clampApplied: false,
    signCounts: { above: 5, below: 1 },
    ratios: [1.2, 1.3, 1.1, 1.25, 1.2, 0.9],
  },
};

const PENDING: CalibrationParameterView = {
  ...APPROVED,
  id: "param-2",
  proposedValue: 1.25,
  appliedValue: null,
  status: "proposed",
  version: 2,
  decidedAt: null,
  decidedBy: null,
  effectiveAt: null,
  evidence: {
    medianRatio: 1.25,
    clampApplied: true,
    signCounts: { above: 6, below: 1 },
    ratios: [1.25, 1.3, 1.2, 1.4, 1.25, 1.1, 0.95],
  },
};

const CANDIDATE = {
  key: "effort_correction_factor",
  value: 1.25,
  sampleCount: 7,
  eligible: true,
  basis:
    "Median 1.25x across 7 comparable outcome(s); 6 of 7 on the same side of 1.0.",
};

function renderPanel(overrides: Partial<Parameters<typeof ParameterPanel>[0]> = {}) {
  return render(
    <ParameterPanel
      currentParameter={null}
      proposalCandidate={null}
      parameterHistory={[]}
      canPropose={false}
      canDecide={false}
      {...overrides}
    />,
  );
}

describe("ParameterPanel", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows the Propose button only to roles that can log outcomes", () => {
    const { unmount } = renderPanel({ proposalCandidate: CANDIDATE, canPropose: true });
    expect(screen.getByRole("button", { name: "Propose" })).toBeInTheDocument();
    unmount();

    renderPanel({ proposalCandidate: CANDIDATE, canPropose: false });
    expect(screen.queryByRole("button", { name: "Propose" })).not.toBeInTheDocument();
    // The basis sentence still explains the state to read-only roles.
    expect(screen.getByText(CANDIDATE.basis)).toBeInTheDocument();
  });

  it("offers no Propose button for an ineligible candidate, only its basis", () => {
    renderPanel({
      proposalCandidate: { ...CANDIDATE, eligible: false, basis: "Not yet proposable." },
      canPropose: true,
    });
    expect(screen.queryByRole("button", { name: "Propose" })).not.toBeInTheDocument();
    expect(screen.getByText("Not yet proposable.")).toBeInTheDocument();
  });

  it("gates Approve/Reject on the admin permission", () => {
    const { unmount } = renderPanel({ parameterHistory: [PENDING], canDecide: true });
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reject" })).toBeInTheDocument();
    // Rejection can carry an optional recorded reason.
    expect(screen.getByLabelText("Rejection reason (optional)")).toHaveAttribute(
      "name",
      "reason",
    );
    unmount();

    renderPanel({ parameterHistory: [PENDING], canDecide: false });
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reject" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Rejection reason (optional)")).not.toBeInTheDocument();
    expect(
      screen.getByText("Awaiting an admin decision. Nothing is applied until then."),
    ).toBeInTheDocument();
  });

  it("names the proposer when the record carries attribution, and stays silent on legacy rows", () => {
    const withProposer = {
      ...PENDING,
      proposedBy: { name: "Pat Proposer", email: "pat@example.com" },
    } as CalibrationParameterView;

    const { unmount } = renderPanel({ parameterHistory: [withProposer], canDecide: false });
    expect(screen.getByText(/proposed .+ by Pat Proposer\./)).toBeInTheDocument();
    // History rows carry the attribution too (table + stacked-card render).
    expect(screen.getAllByText("Pat Proposer").length).toBeGreaterThan(0);
    unmount();

    // Legacy rows (stored before the field existed) render no attribution.
    renderPanel({ parameterHistory: [PENDING], canDecide: false });
    expect(screen.queryByText(/by Pat Proposer/)).not.toBeInTheDocument();
    expect(screen.getByText(/logged outcome\(s\), proposed [^.]+\./)).toBeInTheDocument();
  });

  it("shows the pending proposal's evidence: median, sign counts, clamp", () => {
    renderPanel({ parameterHistory: [PENDING], canDecide: true });

    expect(
      screen.getByText(
        "Evidence: median ratio 1.25x; 6 outcome(s) over forecast, 1 under; the proposed value was clamped to the allowed correction range.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the applied parameter with approval attribution, and Rollback for admins only", () => {
    const { unmount } = renderPanel({
      currentParameter: APPROVED,
      parameterHistory: [APPROVED],
      canDecide: true,
    });
    expect(screen.getByText(/1\.20x — v1, computed from 6 logged outcome/)).toBeInTheDocument();
    expect(screen.getByText(/approved by Ada Admin/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Roll back" })).toBeInTheDocument();
    // Rollback can carry an optional recorded reason.
    expect(screen.getByLabelText("Rollback reason (optional)")).toHaveAttribute(
      "name",
      "reason",
    );
    unmount();

    renderPanel({ currentParameter: APPROVED, parameterHistory: [APPROVED], canDecide: false });
    expect(screen.queryByRole("button", { name: "Roll back" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Rollback reason (optional)")).not.toBeInTheDocument();
  });

  it("renders the history table with version, value, status, samples, decider", () => {
    renderPanel({ parameterHistory: [PENDING, APPROVED] });

    expect(screen.getAllByText("v2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Proposed").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Approved").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Ada Admin/).length).toBeGreaterThan(0);
  });
});
