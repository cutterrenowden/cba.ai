import { describe, expect, it } from "vitest";

import { computeAccuracyReport, standingFor, type AccuracySample } from "./accuracy";

function delivered(overrides: Partial<AccuracySample> = {}): AccuracySample {
  return {
    analysisId: "an-1",
    goal: "Ship the thing",
    loggedAt: "2026-07-30T00:00:00.000Z",
    status: "delivered",
    executedPlanId: "balanced@1",
    appliedEffortCorrection: null,
    predictedEffortHours: { optimistic: 80, expected: 100, pessimistic: 140 },
    predictedCostUsd: { optimistic: 8000, expected: 10000, pessimistic: 14000 },
    predictedOrchestrationShare: 0.12,
    effortProrated: false,
    costComparable: true,
    actualTimeHours: 120,
    actualCostUsd: 11000,
    actualSupervisionHours: null,
    actualUnplannedHours: null,
    deadlineMet: true,
    ...overrides,
  };
}

describe("computeAccuracyReport", () => {
  it("compares against the forecast as made, with coverage counts", () => {
    const report = computeAccuracyReport([delivered()]);
    expect(report.rows[0].effortRatio).toBeCloseTo(1.2, 2);
    expect(report.rows[0].costRatio).toBeCloseTo(1.1, 2);
    expect(report.rows[0].withinEffortRange).toBe(true);
    expect(report.effort?.coverageInside).toBe(1);
    expect(report.standing).toBe("early_evidence");
  });

  it("excludes abandoned outcomes from ratios but counts and discloses them", () => {
    const report = computeAccuracyReport([
      delivered(),
      delivered({ analysisId: "an-2", status: "abandoned" }),
    ]);
    expect(report.totals.abandoned).toBe(1);
    expect(report.effort?.n).toBe(1);
    const abandonedRow = report.rows.find((r) => r.analysisId === "an-2");
    expect(abandonedRow?.effortRatio).toBeNull();
    expect(abandonedRow?.notes.some((n) => n.includes("Abandoned"))).toBe(true);
    expect(report.statements.some((s) => s.includes("1 abandoned"))).toBe(true);
  });

  it("excludes unprorated partial deliveries instead of guessing", () => {
    const report = computeAccuracyReport([
      delivered({ status: "partially_delivered", effortProrated: false }),
    ]);
    expect(report.rows[0].effortRatio).toBeNull();
    expect(report.rows[0].notes.some((n) => n.includes("not comparable"))).toBe(true);
    expect(report.effort).toBeNull();
  });

  it("prorated partials compare effort but never cost", () => {
    const report = computeAccuracyReport([
      delivered({
        status: "partially_delivered",
        effortProrated: true,
        costComparable: false,
        predictedCostUsd: null,
      }),
    ]);
    expect(report.rows[0].effortRatio).not.toBeNull();
    expect(report.rows[0].costRatio).toBeNull();
    expect(report.rows[0].notes.some((n) => n.includes("prorated"))).toBe(true);
  });

  it("subtracts unplanned hours from the effort ratio and says so", () => {
    const report = computeAccuracyReport([delivered({ actualUnplannedHours: 20 })]);
    expect(report.rows[0].effortRatio).toBeCloseTo(1.0, 2);
    expect(report.rows[0].notes.some((n) => n.includes("unplanned"))).toBe(true);
  });

  it("missing supervision hours yield null, never zero", () => {
    const report = computeAccuracyReport([delivered()]);
    expect(report.rows[0].supervisionShareObserved).toBeNull();
    expect(report.supervision).toBeNull();
  });

  it("reports supervision share against the orchestration assumption when logged", () => {
    const report = computeAccuracyReport([
      delivered({ actualSupervisionHours: 24 }),
    ]);
    expect(report.rows[0].supervisionShareObserved).toBeCloseTo(0.2, 2);
    expect(report.supervision?.medianPredictedShare).toBeCloseTo(0.12, 2);
  });

  it("lists individual ratios at small n and withholds percentages below 20", () => {
    const report = computeAccuracyReport([
      delivered(),
      delivered({ analysisId: "an-2", actualTimeHours: 110 }),
      delivered({ analysisId: "an-3", actualTimeHours: 150 }),
    ]);
    const stmt = report.statements.find((s) => s.startsWith("Delivery hours"));
    expect(stmt).toContain("1.2x");
    expect(stmt).not.toContain("%");
    expect(report.statements.some((s) => s.includes("cannot support a coverage percentage"))).toBe(
      true,
    );
  });

  it("standing thresholds follow the audited state model", () => {
    expect(standingFor(0)).toBe("no_evidence");
    expect(standingFor(2)).toBe("early_evidence");
    expect(standingFor(4)).toBe("observed");
    expect(standingFor(9)).toBe("provisional");
    expect(standingFor(10)).toBe("established");
  });
});
