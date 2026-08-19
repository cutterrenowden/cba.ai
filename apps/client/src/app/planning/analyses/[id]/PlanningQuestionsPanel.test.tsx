// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PlanningQuestion, QuestionAnswer, RecomputeOverrides } from "@cba/contracts";

// Server actions import next/cache & server-only modules; this test targets
// client-side rendering only, so both actions are mocked out.
vi.mock("./questions-actions", () => ({
  saveAnswersAction: vi.fn(async () => ({ ok: true })),
  updateAnalysisFromAnswersAction: vi.fn(async () => ({ ok: true })),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { PlanningQuestionsPanel } from "./PlanningQuestionsPanel";

const ESTIMATES_QUESTION: PlanningQuestion = {
  id: "estimates",
  kind: "estimates",
  question: "2 work items have no effort estimate. Roughly how many hours is each?",
  why: "Effort estimates drive cost and timeline directly.",
  currentAssumption: "Each unestimated item is assumed at 32 hours expected.",
  recommendedDefault: "Keep the 32-hour default range",
  impact: ["cost", "timeline"],
  priority: 100,
  relatedItems: [
    { key: "ITEM-1", title: "Auth service" },
    { key: "ITEM-2", title: "Billing sync" },
  ],
  answerType: "hours_per_item",
};

const CONTEXT_QUESTION: PlanningQuestion = {
  id: "norm-0",
  kind: "normalizer",
  question: "Which quarter is the target launch window?",
  why: "Reading the backlog left this ambiguous at the project level.",
  currentAssumption: "The most conservative reading of the backlog text is used.",
  impact: ["scope", "timeline"],
  priority: 50,
  relatedItems: [],
  answerType: "text",
};

function renderPanel(args: {
  answers?: QuestionAnswer[];
  overrides?: RecomputeOverrides | null;
  questions?: PlanningQuestion[];
}) {
  return render(
    <PlanningQuestionsPanel
      analysisId="fx-analysis"
      questions={args.questions ?? [ESTIMATES_QUESTION, CONTEXT_QUESTION]}
      answers={args.answers ?? []}
      canAnswer
      overrides={args.overrides ?? null}
    />,
  );
}

describe("PlanningQuestionsPanel answer-status chips", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("labels a computational answer carried by this version's overrides as applied", () => {
    renderPanel({
      answers: [{ questionId: "estimates", response: "answered", itemValues: { "ITEM-1": 24 } }],
      overrides: { itemEffortHours: { "ITEM-1": 24 }, answersApplied: 1 },
    });
    expect(screen.getByText("Applied to this analysis")).toBeInTheDocument();
  });

  it("labels a computational answer saved after computation as not yet applied", () => {
    renderPanel({
      answers: [{ questionId: "estimates", response: "answered", itemValues: { "ITEM-1": 24 } }],
      overrides: null,
    });
    expect(screen.getByText(/Not yet applied/)).toBeInTheDocument();
    expect(screen.queryByText("Applied to this analysis")).not.toBeInTheDocument();
  });

  it("labels a free-text answer recorded-only and explains the edit path once", () => {
    renderPanel({
      answers: [{ questionId: "norm-0", response: "answered", value: "Q3 2026" }],
      overrides: { itemEffortHours: { "ITEM-1": 24 } },
    });
    expect(screen.getByText("Recorded for context only")).toBeInTheDocument();
    expect(
      screen.getAllByText(/Free-text answers never change the numbers/),
    ).toHaveLength(1);
  });

  it("labels use-default answers as using the stated assumption", () => {
    renderPanel({
      answers: [{ questionId: "estimates", response: "use_default" }],
      overrides: null,
    });
    expect(screen.getByText("Using the stated assumption")).toBeInTheDocument();
  });

  it("groups questions into numbers and context sections", () => {
    renderPanel({});
    expect(screen.getByText("Questions that update the numbers")).toBeInTheDocument();
    expect(screen.getByText("Context questions (recorded for reviewers)")).toBeInTheDocument();
  });
});
