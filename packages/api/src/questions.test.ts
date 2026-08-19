/**
 * Question-triage unit tests: the flat clarification firehose (210 on the
 * rescue baseline) must come out as a short, deduplicated, materiality-
 * ranked, answerable list — deterministically.
 */
import { describe, expect, it } from "vitest";

import {
  buildPlanningQuestions,
  isLowValueGap,
  overridesFromAnswers,
  type QuestionSignals,
} from "./questions";

function emptySignals(): QuestionSignals {
  return {
    missingEstimates: [],
    profilerGaps: [],
    dependencyHints: [],
    normalizerClarifications: [],
    missingContextFacts: [],
    reviewCapacityUndeclared: false,
  externalDependencies: [],
  };
}

describe("buildPlanningQuestions", () => {
  it("collapses N missing estimates into ONE hours_per_item question at top priority", () => {
    const signals = emptySignals();
    signals.missingEstimates = [
      { key: "ITEM-1", title: "Dashboard shell" },
      { key: "ITEM-2", title: "KPI cards" },
      { key: "ITEM-3", title: "Cohort view" },
    ];
    const questions = buildPlanningQuestions(signals);
    const estimates = questions.filter((q) => q.kind === "estimates");
    expect(estimates).toHaveLength(1);
    expect(estimates[0].id).toBe("estimates");
    expect(estimates[0].answerType).toBe("hours_per_item");
    expect(estimates[0].relatedItems).toHaveLength(3);
    expect(estimates[0].currentAssumption).toContain("32");
    // Highest priority of any question kind.
    expect(questions[0].id).toBe("estimates");
  });

  it("asks for review capacity once when undeclared, as hours_per_week", () => {
    const signals = emptySignals();
    signals.reviewCapacityUndeclared = true;
    const questions = buildPlanningQuestions(signals);
    const capacity = questions.filter((q) => q.kind === "review_capacity");
    expect(capacity).toHaveLength(1);
    expect(capacity[0].answerType).toBe("hours_per_week");
    expect(capacity[0].impact).toContain("feasibility");
  });

  it("groups a shared gap family across items into one question", () => {
    const signals = emptySignals();
    for (let i = 1; i <= 5; i += 1) {
      signals.profilerGaps.push({
        key: `ITEM-${i}`,
        title: `Item ${i}`,
        gap: "No acceptance criteria defined",
      });
    }
    const questions = buildPlanningQuestions(signals);
    const grouped = questions.filter((q) => q.kind === "item_gap");
    expect(grouped).toHaveLength(1);
    expect(grouped[0].id).toBe("gap-acceptance-criteria");
    expect(grouped[0].relatedItems).toHaveLength(5);
  });

  it("drops implementation-preference gaps entirely", () => {
    const lowValue = [
      "Which charting library should be used?",
      "Preferred CSV delimiter",
      "Documentation style preference",
    ];
    for (const gap of lowValue) expect(isLowValueGap(gap), gap).toBe(true);

    const signals = emptySignals();
    signals.profilerGaps = lowValue.map((gap, i) => ({
      key: `ITEM-${i + 1}`,
      title: `Item ${i + 1}`,
      gap,
    }));
    expect(buildPlanningQuestions(signals)).toHaveLength(0);
  });

  it("keeps an unfamiliar material gap as its own question and groups identical text", () => {
    const signals = emptySignals();
    signals.profilerGaps = [
      { key: "ITEM-1", title: "Item 1", gap: "The rollout owner is not identified." },
      { key: "ITEM-2", title: "Item 2", gap: "Budget owner for this item is not named." },
      { key: "ITEM-3", title: "Item 3", gap: "Budget owner for this item is not named." },
    ];
    const questions = buildPlanningQuestions(signals);
    const gaps = questions.filter((q) => q.kind === "item_gap");
    expect(gaps).toHaveLength(2);
    const budgetOwner = gaps.find((q) => q.question.includes("Budget owner"));
    expect(budgetOwner?.relatedItems).toHaveLength(2);
    // Larger group ranks first among plain gaps.
    expect(gaps[0]).toBe(budgetOwner);
  });

  it("emits deduplicated confirm_dependency questions with the dependency payload", () => {
    const signals = emptySignals();
    signals.dependencyHints = [
      { key: "ITEM-2", title: "Alerting", dependsOn: "Churn model API" },
      { key: "ITEM-2", title: "Alerting", dependsOn: "Churn model API" },
      { key: "ITEM-3", title: "Exports", dependsOn: "Warehouse tables" },
    ];
    const questions = buildPlanningQuestions(signals);
    const deps = questions.filter((q) => q.kind === "dependency");
    expect(deps).toHaveLength(2);
    expect(deps[0].answerType).toBe("confirm_dependency");
    expect(deps[0].dependency).toEqual({ itemKey: "ITEM-2", dependsOnKey: "Churn model API" });
    expect(deps[0].recommendedDefault).toBeDefined();
  });

  it("orders by materiality and is deterministic", () => {
    const signals = emptySignals();
    signals.missingEstimates = [{ key: "ITEM-1", title: "A" }];
    signals.reviewCapacityUndeclared = true;
    signals.normalizerClarifications = ["Which quarter does the deadline refer to?"];
    signals.dependencyHints = [{ key: "ITEM-1", title: "A", dependsOn: "B" }];
    signals.profilerGaps = [
      { key: "ITEM-1", title: "A", gap: "The rollout owner is not identified." },
    ];
    signals.missingContextFacts = ["team.reviewCapacity"];

    const first = buildPlanningQuestions(signals);
    const second = buildPlanningQuestions(signals);
    expect(second).toEqual(first);

    const kindsInOrder = first.map((q) => q.kind);
    expect(kindsInOrder).toEqual([
      "estimates",
      "review_capacity",
      "normalizer",
      "dependency",
      "context_fact",
      "item_gap",
    ]);
    // Priorities strictly non-increasing.
    for (let i = 1; i < first.length; i += 1) {
      expect(first[i].priority).toBeLessThanOrEqual(first[i - 1].priority);
    }
  });
});

describe("overridesFromAnswers", () => {
  const questions = buildPlanningQuestions({
    ...({
      missingEstimates: [
        { key: "ITEM-1", title: "A" },
        { key: "ITEM-2", title: "B" },
      ],
      profilerGaps: [],
      dependencyHints: [{ key: "ITEM-2", title: "B", dependsOn: "ITEM-1" }],
      normalizerClarifications: [],
      missingContextFacts: [],
      reviewCapacityUndeclared: true,
    } satisfies QuestionSignals),
  });
  const depQuestion = questions.find((q) => q.kind === "dependency")!;

  it("maps per-item hour answers, rejecting unknown keys and invalid numbers", () => {
    const overrides = overridesFromAnswers(questions, [
      {
        questionId: "estimates",
        response: "answered",
        itemValues: { "ITEM-1": 48, "ITEM-2": Number.NaN, "ITEM-999": 10 },
      },
    ]);
    expect(overrides.itemEffortHours).toEqual({ "ITEM-1": 48 });
  });

  it("maps the review-capacity numeric answer", () => {
    const overrides = overridesFromAnswers(questions, [
      { questionId: "review-capacity", response: "answered", value: 12 },
    ]);
    expect(overrides.reviewCapacityHoursPerWeek).toBe(12);
  });

  it("maps only CONFIRMED dependencies", () => {
    const confirmed = overridesFromAnswers(questions, [
      { questionId: depQuestion.id, response: "answered", confirmed: true },
    ]);
    expect(confirmed.addDependencies).toEqual([{ itemKey: "ITEM-2", dependsOnKey: "ITEM-1" }]);

    const denied = overridesFromAnswers(questions, [
      { questionId: depQuestion.id, response: "answered", confirmed: false },
    ]);
    expect(denied.addDependencies).toBeUndefined();
  });

  it("use_default / unknown / unrecognized ids change nothing", () => {
    const overrides = overridesFromAnswers(questions, [
      { questionId: "estimates", response: "use_default" },
      { questionId: "review-capacity", response: "unknown" },
      { questionId: "nonexistent", response: "answered", value: 5 },
    ]);
    expect(overrides).toEqual({});
  });
});
