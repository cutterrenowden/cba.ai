export type UseCase = {
  id: string;
  persona: string;
  value: string;
};

export const USE_CASES: UseCase[] = [
  {
    id: "engineering-manager",
    persona: "Engineering manager",
    value: "See cost, risk, and review load before assigning platform work.",
  },
  {
    id: "finance-analyst",
    persona: "Finance analyst",
    value: "Trace recommendations back to auditable cost assumptions.",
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
