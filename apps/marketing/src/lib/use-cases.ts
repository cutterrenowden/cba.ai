export type UseCase = {
  id: string;
  persona: string;
  value: string;
};

export const USE_CASES: UseCase[] = [
  {
    id: "vp-engineering",
    persona: "VP Engineering / CTO",
    value:
      "Commit a quarterly plan mixing engineers and AI agents — with the absorption ceiling and cost ranges computed, not guessed.",
  },
  {
    id: "eng-ops",
    persona: "Head of Eng Operations",
    value:
      "Keep the plan honest week to week: recompute in seconds when scope, capacity, or agent spend changes.",
  },
  {
    id: "finance-partner",
    persona: "CFO / Finance partner",
    value:
      "See the math behind headcount and AI-budget asks: auditable assumptions, ranges, and policy checks in one brief.",
  },
  {
    id: "reviewer",
    persona: "Plan reviewer",
    value:
      "Approve, reject, or override staffing-affecting plans with the full audit trail attached.",
  },
  {
    id: "founder",
    persona: "Founder / CEO",
    value:
      "Answer the board's AI-efficiency question with a plan whose numbers can be defended line by line.",
  },
];
