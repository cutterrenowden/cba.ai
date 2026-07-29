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
      "Commit a quarterly plan mixing engineers, contractors, and AI agents — with the absorption ceiling and cost ranges computed, not guessed.",
  },
  {
    id: "eng-ops",
    persona: "Head of Engineering Operations",
    value:
      "Keep the plan honest week to week: recompute instantly when scope, capacity, or agent spend changes.",
  },
  {
    id: "finance-partner",
    persona: "CFO / Finance partner",
    value:
      "See the math behind headcount and AI budget asks: auditable assumptions, ranges, and policy checks in one brief.",
  },
  {
    id: "reviewer",
    persona: "Plan reviewer",
    value:
      "Approve, reject, or override staffing-affecting plans with the full audit trail attached.",
  },
];
