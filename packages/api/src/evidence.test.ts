import { describe, expect, it } from "vitest";

import { deriveEvidence, friendlyFactName, type DeriveEvidenceArgs } from "./evidence";

function args(overrides: Partial<DeriveEvidenceArgs> = {}): DeriveEvidenceArgs {
  return {
    packets: [
      { id: "A-1", effortProvenance: "story_points", profileProvenance: "default" },
      { id: "A-2", effortProvenance: "story_points", profileProvenance: "default" },
      { id: "A-3", effortProvenance: "declared", profileProvenance: "default" },
      { id: "A-4", effortProvenance: "story_points", profileProvenance: "default" },
    ],
    policy: { reviewCapacityDeclared: true },
    sensitivity: [],
    completenessScore: 0.9,
    missingFacts: [],
    calibrationAssumptions: [
      {
        text: "Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate.",
        provenance: "configured_assumption",
      },
    ],
    ...overrides,
  };
}

describe("deriveEvidence", () => {
  it("is grounded when estimates exist, capacity is declared, and completeness is high", () => {
    const evidence = deriveEvidence(args());
    expect(evidence.standing).toBe("grounded");
    expect(evidence.effortSources).toEqual({ declared: 1, storyPoints: 3, defaulted: 0, unknown: 0 });
    expect(evidence.calibration).toEqual({
      calibrated: false,
      loggedOutcomes: 0,
      appliedFactor: null,
      parameterVersion: null,
      sampleCount: null,
    });
    expect(evidence.basis).toContain("forecasts not yet calibrated (0 logged outcomes)");
  });

  it("goes provisional when more than 10% of items have defaulted effort, and names them", () => {
    const evidence = deriveEvidence(
      args({
        packets: [
          { id: "B-1", effortProvenance: "default", profileProvenance: "default" },
          { id: "B-2", effortProvenance: "default", profileProvenance: "default" },
          { id: "B-3", effortProvenance: "story_points", profileProvenance: "default" },
          { id: "B-4", effortProvenance: "story_points", profileProvenance: "default" },
        ],
      }),
    );
    expect(evidence.standing).toBe("provisional");
    expect(evidence.confirmBeforeApproval[0]).toContain("Estimate the 2 unestimated items");
    expect(evidence.confirmBeforeApproval[0]).toContain("B-1, B-2");
  });

  it("goes provisional when review capacity is undeclared, with a specific confirmation", () => {
    const evidence = deriveEvidence(args({ policy: { reviewCapacityDeclared: false } }));
    expect(evidence.standing).toBe("provisional");
    expect(evidence.reviewCapacityDeclared).toBe(false);
    expect(evidence.confirmBeforeApproval.some((c) => c.includes("review capacity"))).toBe(true);
  });

  it("goes provisional on low completeness and surfaces missing facts in friendly words", () => {
    const evidence = deriveEvidence(
      args({ completenessScore: 0.4, missingFacts: ["team.resourceProfiles", "org.budgets"] }),
    );
    expect(evidence.standing).toBe("provisional");
    expect(evidence.confirmBeforeApproval[0]).toContain("team resource profiles");
    expect(evidence.confirmBeforeApproval.join(" ")).not.toContain("org.budgets");
    expect(evidence.confirmBeforeApproval.join(" ")).toContain("budgets");
  });

  it("caps confirmations at three, most material first", () => {
    const evidence = deriveEvidence(
      args({
        packets: [{ id: "C-1", effortProvenance: "default", profileProvenance: "default" }],
        policy: { reviewCapacityDeclared: false },
        completenessScore: 0.3,
        missingFacts: ["org.goals", "org.priorities", "org.budgets", "org.deadlines"],
      }),
    );
    expect(evidence.confirmBeforeApproval).toHaveLength(3);
    expect(evidence.confirmBeforeApproval[0]).toContain("Estimate the 1 unestimated item");
    expect(evidence.confirmBeforeApproval[1]).toContain("review capacity");
  });

  it("reports robustness from sensitivity rows", () => {
    const holds = deriveEvidence(
      args({
        sensitivity: [
          {
            variable: "effort_estimates",
            description: "Work-packet effort estimates",
            flipMultiplier: null,
            maxCostImpactPct: 1,
            maxDurationImpactPct: 1,
          },
        ] as DeriveEvidenceArgs["sensitivity"],
      }),
    );
    expect(holds.robustness).toBe("holds");

    const flips = deriveEvidence(
      args({
        sensitivity: [
          {
            variable: "effort_estimates",
            description: "Work-packet effort estimates.",
            flipMultiplier: 0.5,
            maxCostImpactPct: 1,
            maxDurationImpactPct: 1,
          },
        ] as DeriveEvidenceArgs["sensitivity"],
      }),
    );
    expect(flips.robustness).toBe("flips");
    expect(flips.flipSummary).toBe("Work-packet effort estimates flips the recommendation at ×0.50");

    expect(deriveEvidence(args({ sensitivity: [] })).robustness).toBe("unknown");
  });

  it("detects calibration only from the effort-correction label, not other history facts", () => {
    const evidence = deriveEvidence(
      args({
        calibrationAssumptions: [
          {
            text: "Effort correction 1.12x calibrated from 5 logged outcome(s) (median of actual vs. predicted delivery hours).",
            provenance: "historical_measurement",
          },
        ],
      }),
    );
    expect(evidence.calibration.calibrated).toBe(true);
    expect(evidence.basis).toContain("forecasts calibrated from logged outcomes");

    // A rework rate taken from company history is a context fact, not
    // predicted-vs-actual calibration.
    const historyOnly = deriveEvidence(
      args({
        calibrationAssumptions: [
          { text: "Rework probability 0.14 taken from company history.", provenance: "historical_measurement" },
          {
            text: "Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate.",
            provenance: "configured_assumption",
          },
        ],
      }),
    );
    expect(historyOnly.calibration.calibrated).toBe(false);
    expect(historyOnly.basis).toContain("forecasts not yet calibrated (0 logged outcomes)");
  });

  it("treats packets stored before effort provenance existed as unknown, not defaulted", () => {
    const evidence = deriveEvidence(
      args({ packets: [{ id: "old-1" }, { id: "old-2" }] as DeriveEvidenceArgs["packets"] }),
    );
    expect(evidence.effortSources.unknown).toBe(2);
    expect(evidence.effortSources.defaulted).toBe(0);
    expect(evidence.standing).toBe("grounded");
  });
});

describe("friendlyFactName", () => {
  it("maps every weighted fact path and degrades gracefully", () => {
    expect(friendlyFactName("work.items")).toBe("backlog work items");
    expect(friendlyFactName("team.reviewCapacity")).toBe("weekly review capacity");
    expect(friendlyFactName("something.new_path")).toBe("something new path");
  });
});
