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
      "Commit a quarterly plan mixing engineers and AI agents — with review capacity and cost ranges computed, not guessed.",
  },
  {
    id: "eng-ops",
    persona: "Head of Eng Operations",
    value:
      "Keep the plan honest week to week: recompute when scope, capacity, or agent spend changes.",
  },
  {
    id: "hr-legal",
    persona: "HR / legal reviewer",
    value: "Trace staffing-sensitive recommendations back to facts and costs.",
  },
  {
    id: "pm-ops",
    persona: "PM / operations lead",
    value: "Compare whether work should move now, split, or wait.",
  },
  {
    id: "executive-sponsor",
    persona: "Executive sponsor",
    value: "Find where AI changes capacity without erasing governance.",
  },
];
