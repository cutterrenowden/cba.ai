/**
 * Pure formatting tests for the decision-brief renderer (no database).
 * Guards the export acceptance criteria: goal title, approver attribution,
 * formatted currency, recommended-option-first ranking, per-bucket cost
 * table, grouped assumptions, and zero fenced JSON blocks.
 */
import { loadFixture, type AnalysisResponse } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { groupAssumptions } from "./assumption-presentation";
import {
  allocateWholeDollars,
  deadlineRiskSentence,
  describeOverrides,
  renderDecisionBrief,
  type DecisionBriefInput,
} from "./report-brief";

const fixture = loadFixture<{ data: AnalysisResponse }>("analysis-approved").data;

function briefInput(overrides: Partial<DecisionBriefInput> = {}): DecisionBriefInput {
  return {
    goal: fixture.goal,
    analysisId: fixture.id,
    analysisCreatedAt: "2026-07-22T10:00:00.000Z",
    exportedAt: "2026-07-29T12:00:00.000Z",
    exportedBy: { name: "Morgan Manager", email: "manager@acme.test" },
    overallConfidence: 0.73,
    completenessScore: 1,
    reviewStatus: "approved",
    scenarioSet: fixture.scenarioSet,
    sensitivity: fixture.sensitivity,
    assumptions: fixture.assumptions,
    warnings: fixture.warnings,
    decisions: [
      {
        decision: "approve",
        reasonCode: "capacity_confirmed",
        reason: "Reviewer rotation confirmed for the fall window.",
        selectedOption: null,
        reviewerName: "Riley Reviewer",
        createdAt: "2026-07-29T11:00:00.000Z",
      },
    ],
    parentId: null,
    parentGoal: null,
    overrides: null,
    ...overrides,
  };
}

describe("renderDecisionBrief", () => {
  const brief = renderDecisionBrief(briefInput());

  it("titles the brief with the analysis goal", () => {
    expect(brief.startsWith(`# ${fixture.goal}`)).toBe(true);
  });

  it("attributes the decision: approver name, date, and reason code", () => {
    expect(brief).toContain("Riley Reviewer");
    expect(brief).toContain("capacity_confirmed");
    expect(brief).toContain("Jul 29, 2026");
    expect(brief).toContain("Reviewer rotation confirmed");
  });

  it("names the exporter", () => {
    expect(brief).toContain("Morgan Manager (manager@acme.test)");
  });

  it("contains no fenced raw-JSON blocks", () => {
    expect(brief).not.toContain("```");
  });

  it("formats every dollar amount with thousands separators", () => {
    const unformatted = brief.match(/\$\d{5,}/g);
    expect(unformatted).toBeNull();
    const trailingCents = brief.match(/\$[\d,]+\.\d{2}/g);
    expect(trailingCents).toBeNull();
    expect(brief).toMatch(/\$\d{1,3}(,\d{3})+/);
  });

  it("lists the recommended option first and states the ranking criterion", () => {
    const rankedSection = brief.split("## Ranked options")[1] ?? "";
    expect(rankedSection).toContain("Recommended first");
    expect(rankedSection).toContain("risk tolerance");
    const firstRow = rankedSection.split("\n").find((line) => line.startsWith("| 1"));
    expect(firstRow).toContain("(recommended)");
  });

  it("leads with the decision: plan, key reason, primary tradeoff, next action", () => {
    const decisionSection = brief.split("## Decision")[1]?.split("##")[0] ?? "";
    expect(brief.indexOf("## Decision")).toBeLessThan(brief.indexOf("## Ranked options"));
    expect(decisionSection).toContain("Why this plan:");
    expect(decisionSection).toContain("Primary tradeoff:");
    expect(decisionSection).toContain("Next action:");
    // Provenance metadata stays available, after the decision content.
    expect(brief.indexOf("## Provenance")).toBeGreaterThan(brief.indexOf("## Ranked options"));
  });

  it("cost-breakdown buckets sum exactly to the displayed total (to the dollar)", () => {
    const section = brief.split("## Cost breakdown")[1]?.split("##")[0] ?? "";
    const rows = section
      .split("\n")
      .filter((line) => line.startsWith("| ") && line.includes("$") && !line.includes("**"));
    expect(rows.length).toBe(8);
    const expectedColumn = rows.map((line) => {
      const cells = line.split("|").map((cell) => cell.trim());
      return Number(cells[3].replace(/[$,]/g, ""));
    });
    const totalLine = section.split("\n").find((line) => line.includes("**Total**")) ?? "";
    const total = Number((totalLine.split("|")[3] ?? "").replace(/[*$,\s]/g, ""));
    expect(expectedColumn.reduce((sum, value) => sum + value, 0)).toBe(total);
  });

  it("includes a per-bucket cost table for the recommended option", () => {
    expect(brief).toContain("## Cost breakdown");
    for (const label of [
      "Engineering labor",
      "AI usage (tokens)",
      "Mentoring time",
      "Reviewer time",
      "QA time",
      "Security review",
      "Coordination overhead",
      "Rework",
    ]) {
      expect(brief).toContain(label);
    }
    // Raw engine keys must not leak.
    expect(brief).not.toContain("securityReview");
  });

  it("presents no probability-like confidence decimals; the gating index is labeled a heuristic", () => {
    // The old "Overall confidence 0.73 (Moderate)" / "Plan confidence"
    // presentation read as calibrated probability. The number survives
    // only in Provenance, explicitly labeled as an uncalibrated heuristic.
    expect(brief).not.toContain("Overall confidence");
    expect(brief).not.toContain("Plan confidence");
    expect(brief).toContain("Internal review-gating index");
    expect(brief).toContain("not a calibrated probability");
    expect(brief).toContain("Inputs completeness");
  });

  it("renders the evidence basis and provisional confirmations when supplied", () => {
    const provisional = renderDecisionBrief(
      briefInput({
        decisions: [],
        evidence: {
          standing: "provisional",
          basis:
            "Estimates for 8 items: 4 from story points, 4 defaulted; heuristic task profiles; forecasts not yet calibrated (0 logged outcomes).",
          effortSources: { declared: 0, storyPoints: 4, defaulted: 4, unknown: 0 },
          profileSources: { llmInferred: 0, declared: 0, defaulted: 8 },
          calibration: { calibrated: false, loggedOutcomes: 0 },
          reviewCapacityDeclared: true,
          robustness: "holds",
          flipSummary: null,
          confirmBeforeApproval: ["Estimate the 4 unestimated items (p1, p2, p3 and 1 more)."],
        },
      }),
    );
    expect(provisional).toContain("Provisional — see the confirmations below.");
    expect(provisional).toContain("Evidence: Estimates for 8 items");
    expect(provisional).toContain("holds across the tested sensitivity range");
    expect(provisional).toContain("Next action: confirm before approval —");
    expect(provisional).toContain("- Estimate the 4 unestimated items");
  });

  it("keeps provisional confirmations visible even after a decision is recorded", () => {
    const approvedProvisional = renderDecisionBrief(
      briefInput({
        evidence: {
          standing: "provisional",
          basis: "Estimates for 8 items: 4 from story points, 4 defaulted; heuristic task profiles; forecasts not yet calibrated (0 logged outcomes).",
          effortSources: { declared: 0, storyPoints: 4, defaulted: 4, unknown: 0 },
          profileSources: { llmInferred: 0, declared: 0, defaulted: 8 },
          calibration: { calibrated: false, loggedOutcomes: 0 },
          reviewCapacityDeclared: true,
          robustness: "holds",
          flipSummary: null,
          confirmBeforeApproval: ["Estimate the 4 unestimated items (p1, p2, p3 and 1 more)."],
        },
      }),
    );
    // briefInput's default fixture carries an approval decision; the
    // provisional list must still render (no approved-yet-provisional
    // contradiction).
    expect(approvedProvisional).toContain("Still provisional — confirm before relying on these numbers:");
    expect(approvedProvisional).toContain("- Estimate the 4 unestimated items");
  });

  it("presents risk as a band, never a bare decimal, in the ranked table", () => {
    const rankedSection = brief.split("## Ranked options")[1]?.split("##")[0] ?? "";
    const riskCells = rankedSection
      .split("\n")
      .filter((line) => line.startsWith("| "))
      .slice(2);
    expect(riskCells.length).toBeGreaterThan(0);
    for (const line of riskCells) {
      expect(line).toMatch(/\| (Low|Moderate|High) \|$/);
    }
  });

  it("uses scenario display names, not snake_case identifiers", () => {
    const rankedSection = brief.split("## Ranked options")[1]?.split("##")[0] ?? "";
    expect(rankedSection).not.toMatch(/[a-z]+_[a-z]+@/);
  });

  it("states version lineage for originals and recomputes", () => {
    expect(brief).toContain("original analysis (no recompute overrides)");

    const recomputed = renderDecisionBrief(
      briefInput({
        parentId: "parent-1",
        parentGoal: "Ship portal v2 before the fall conference",
        overrides: { reviewerCapacityMultiplier: 1.5 },
      }),
    );
    expect(recomputed).toContain("recomputed from");
    expect(recomputed).toContain("Reviewer capacity ×1.5");

    const blankReplay = renderDecisionBrief(
      briefInput({ parentId: "parent-1", parentGoal: null, overrides: {} }),
    );
    expect(blankReplay).toContain("no overrides (identical-input replay)");
  });

  it("states when no decision has been recorded yet", () => {
    const undecided = renderDecisionBrief(briefInput({ decisions: [], reviewStatus: "not_required" }));
    expect(undecided).toContain("Next action: review and approve, reject, or override");
    expect(undecided).toContain("review status: not_required");
  });

  it("flags a recommended plan whose pessimistic duration exceeds the deadline (BL-51)", () => {
    const recommended = fixture.scenarioSet.candidates.find(
      (plan) => plan.id === fixture.scenarioSet.recommendedPlanId,
    );
    expect(recommended).toBeDefined();
    // A deadline between expected and pessimistic → the note must appear.
    const deadline =
      ((recommended as NonNullable<typeof recommended>).durationWeeks.expected +
        (recommended as NonNullable<typeof recommended>).durationWeeks.pessimistic) /
      2;
    const flagged = renderDecisionBrief(briefInput({ deadlineWeeks: deadline }));
    expect(flagged).toContain("Deadline risk:");
    expect(flagged).toContain("pessimistic duration");

    // No deadline, or a deadline the whole range fits → no note.
    expect(renderDecisionBrief(briefInput({ deadlineWeeks: null }))).not.toContain("Deadline risk:");
    expect(renderDecisionBrief(briefInput({ deadlineWeeks: 10_000 }))).not.toContain(
      "Deadline risk:",
    );
  });
});

describe("deadlineRiskSentence", () => {
  const duration = { optimistic: 5.89, expected: 11.78, pessimistic: 17.98 };

  it("returns null when there is no deadline", () => {
    expect(deadlineRiskSentence(null, duration)).toBeNull();
    expect(deadlineRiskSentence(undefined, duration)).toBeNull();
  });

  it("returns null when the whole range fits the deadline", () => {
    expect(deadlineRiskSentence(18, duration)).toBeNull();
    expect(deadlineRiskSentence(17.98, duration)).toBeNull();
  });

  it("states the pessimistic-vs-deadline relationship when only the tail misses", () => {
    expect(deadlineRiskSentence(16, duration)).toBe(
      "Deadline risk: expected duration 11.78w meets the 16-week deadline; pessimistic duration 17.98w exceeds it by 1.98 weeks.",
    );
  });

  it("states the expected-vs-deadline relationship when even expected misses", () => {
    expect(deadlineRiskSentence(10, duration)).toBe(
      "Deadline risk: expected duration 11.78w exceeds the 10-week deadline by 1.78 weeks.",
    );
  });
});

describe("allocateWholeDollars", () => {
  it("keeps each bucket within $1 of its raw value while summing to the rounded total", () => {
    const values = [0, 59.9, 0, 5151.6, 0, 0, 32.4, 1298.6];
    const total = values.reduce((sum, value) => sum + value, 0); // 6542.5
    const allocated = allocateWholeDollars(values, total);
    expect(allocated.reduce((sum, value) => sum + value, 0)).toBe(Math.round(total));
    allocated.forEach((value, index) => {
      expect(Math.abs(value - values[index])).toBeLessThanOrEqual(1);
    });
  });

  it("passes through exact integers unchanged", () => {
    expect(allocateWholeDollars([100, 200, 300], 600)).toEqual([100, 200, 300]);
  });
});

describe("describeOverrides", () => {
  it("humanizes every override kind", () => {
    expect(
      describeOverrides({
        reviewerCapacityMultiplier: 1.5,
        scopePct: 0.7,
        budgetUsd: 250000,
        deadlineWeeks: 12,
        riskTolerance: "high",
        aiToolingAvailable: false,
      }),
    ).toEqual([
      "Reviewer capacity ×1.5",
      "Scope 70%",
      "Budget $250,000",
      "Deadline 12 weeks",
      "Risk tolerance high",
      "AI tooling unavailable",
    ]);
  });

  it("returns an empty list for null or empty overrides", () => {
    expect(describeOverrides(null)).toEqual([]);
    expect(describeOverrides({})).toEqual([]);
  });
});

describe("groupAssumptions", () => {
  it("collapses identical assumption lines with a count", () => {
    const grouped = groupAssumptions([
      { text: "AI cost per hour: 30k in / 15k out tokens", provenance: "calculated" },
      { text: "AI cost per hour: 30k in / 15k out tokens", provenance: "calculated" },
      { text: "Missing context fact: org.deadline", provenance: "configured_assumption" },
    ]);
    expect(grouped).toHaveLength(2);
    expect(grouped[0]).toMatchObject({ count: 2 });
    expect(grouped[1]).toMatchObject({ count: 1 });
  });
});
