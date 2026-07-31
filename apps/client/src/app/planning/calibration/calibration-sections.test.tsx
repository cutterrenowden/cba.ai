// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { AccuracyReportView } from "@cba/contracts";

import { AccuracySection, formatRatio, formatShare } from "./calibration-sections";

const REPORT: AccuracyReportView = {
  rows: [
    {
      analysisId: "a1",
      goal: "Ship the billing revamp",
      status: "delivered",
      loggedAt: "2026-07-01T10:00:00.000Z",
      effortRatio: 1.24,
      costRatio: 0.97,
      withinEffortRange: false,
      withinCostRange: true,
      supervisionShareObserved: 0.2,
      supervisionSharePredicted: 0.12,
      notes: ["unplanned hours excluded from the effort ratio"],
    },
    {
      analysisId: "a2",
      goal: "Abandoned spike",
      status: "abandoned",
      loggedAt: "2026-07-02T10:00:00.000Z",
      effortRatio: null,
      costRatio: null,
      withinEffortRange: null,
      withinCostRange: null,
      supervisionShareObserved: null,
      supervisionSharePredicted: null,
      notes: ["abandoned outcomes are counted but excluded from ratios"],
    },
  ],
  totals: { withOutcomes: 2, delivered: 1, partiallyDelivered: 0, abandoned: 1 },
  effort: {
    n: 1,
    medianRatio: 1.24,
    minRatio: 1.24,
    maxRatio: 1.24,
    above: 1,
    below: 0,
    coverageInside: 0,
    coverageN: 1,
  },
  cost: null,
  supervision: { n: 1, medianObservedShare: 0.2, medianPredictedShare: 0.12 },
  standing: "early_evidence",
  statements: [
    "2 outcome(s) logged across 2 analyses.",
    "1 delivered outcome(s) carry a comparable effort forecast.",
  ],
};

describe("AccuracySection", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders the counts-first statements verbatim", () => {
    render(<AccuracySection report={REPORT} analysesWithoutOutcome={3} />);

    for (const statement of REPORT.statements) {
      expect(screen.getByText(statement)).toBeInTheDocument();
    }
  });

  it("shows totals including the analyses with no logged outcome", () => {
    render(<AccuracySection report={REPORT} analysesWithoutOutcome={3} />);

    expect(screen.getByText("Logged outcomes")).toBeInTheDocument();
    expect(screen.getByText("3 analyses have no logged outcome.")).toBeInTheDocument();
  });

  it("renders per-analysis rows with ratios, range verdicts, and notes", () => {
    render(<AccuracySection report={REPORT} analysesWithoutOutcome={0} />);

    // Rendered twice (table at md+, stacked cards below md).
    expect(screen.getAllByText("Ship the billing revamp").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1.24x").length).toBeGreaterThan(0);
    expect(screen.getAllByText("0.97x").length).toBeGreaterThan(0);
    expect(screen.getAllByText("effort outside · cost in range").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText("unplanned hours excluded from the effort ratio").length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Abandoned").length).toBeGreaterThan(0);
  });

  it("shows the supervision share block when present, as plain shares", () => {
    render(<AccuracySection report={REPORT} analysesWithoutOutcome={0} />);

    expect(screen.getByText("AI supervision share")).toBeInTheDocument();
    expect(screen.getByText(/median observed share 0\.20/)).toBeInTheDocument();
    expect(screen.getByText(/0\.12 predicted/)).toBeInTheDocument();
  });

  it("omits the supervision block when no supervision hours were logged", () => {
    render(
      <AccuracySection
        report={{ ...REPORT, supervision: null }}
        analysesWithoutOutcome={0}
      />,
    );
    expect(screen.queryByText("AI supervision share")).not.toBeInTheDocument();
  });

  it("never renders confidence language or percentages in its own copy", () => {
    render(<AccuracySection report={REPORT} analysesWithoutOutcome={3} />);
    expect(document.body.textContent).not.toMatch(/confidence/i);
  });

  it("labels the 10+ standing modestly, never as flatly established", () => {
    render(
      <AccuracySection
        report={{ ...REPORT, standing: "established" }}
        analysesWithoutOutcome={0}
      />,
    );
    expect(
      screen.getByText(/Standing: Better-established \(10\+ outcomes\)\./),
    ).toBeInTheDocument();
  });

  it("renders cost diagnostics only when the optional factors are present", () => {
    const { unmount } = render(
      <AccuracySection
        report={REPORT}
        analysesWithoutOutcome={0}
        costBiasFactor={1.3}
        costResidualFactor={1.12}
      />,
    );
    expect(
      screen.getByText(
        /Cost diagnostics: observed cost bias 1\.30x \(shown for transparency, not applied\); actual costs deviate 1\.12x from what effort error explains — review configured rates and AI spend\./,
      ),
    ).toBeInTheDocument();
    unmount();

    // Bias without residual: the deviation clause is dropped, not zeroed.
    const second = render(
      <AccuracySection
        report={REPORT}
        analysesWithoutOutcome={0}
        costBiasFactor={1.3}
        costResidualFactor={null}
      />,
    );
    expect(
      screen.getByText(
        /Cost diagnostics: observed cost bias 1\.30x \(shown for transparency, not applied\)\./,
      ),
    ).toBeInTheDocument();
    second.unmount();

    // Absent fields (legacy overview): the line renders nothing at all.
    render(<AccuracySection report={REPORT} analysesWithoutOutcome={0} />);
    expect(screen.queryByText(/Cost diagnostics/)).not.toBeInTheDocument();
  });
});

describe("format helpers", () => {
  it("formats ratios as two-decimal multipliers and nulls as em dashes", () => {
    expect(formatRatio(1.239)).toBe("1.24x");
    expect(formatRatio(null)).toBe("—");
  });

  it("formats shares as plain two-decimal fractions", () => {
    expect(formatShare(0.2)).toBe("0.20");
    expect(formatShare(null)).toBe("—");
  });
});
