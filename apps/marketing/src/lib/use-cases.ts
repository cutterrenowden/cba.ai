export type UseCase = {
  id: string;
  persona: string;
  title: string;
  summary: string;
  outcomes: string[];
  notFor: string;
};

export const USE_CASES: UseCase[] = [
  {
    id: "engineering-manager",
    persona: "Engineering manager",
    title: "Software tasks with realistic supervision burden",
    summary:
      "Compare intern, employee, contractor, AI, and hybrid options for engineering work while accounting for code review, mentoring, and ramp-up — not just hourly rates.",
    outcomes: [
      "See supervision and review hours as first-class costs",
      "Compare hybrid intern + AI against employee-only delivery",
      "Surface deadline and quality risk before assignment",
    ],
    notFor:
      "Selecting or ranking individual candidates, or auto-assigning people without review.",
  },
  {
    id: "finance-analyst",
    persona: "Finance analyst",
    title: "Transparent ROI, break-even, and assumptions",
    summary:
      "Inspect expected total cost, net value, ROI, and break-even points with versioned assumptions finance can audit and update.",
    outcomes: [
      "Trace every total back to rates, hours, and risk components",
      "Run sensitivity on wages, supervision, and AI review burden",
      "Export reports with assumptions and confidence attached",
    ],
    notFor: "Guaranteeing savings or replacing finance policy judgment.",
  },
  {
    id: "hr-legal",
    persona: "HR / legal reviewer",
    title: "Human review, auditability, and protected-data safeguards",
    summary:
      "Keep employment-affecting outputs behind human review, with audit logs and explicit prohibitions on protected characteristics and candidate ranking.",
    outcomes: [
      "Require rationale for approve, reject, override, or request-info",
      "Block or flag prohibited data patterns at intake",
      "Review immutable audit events for material actions",
    ],
    notFor:
      "Automated hiring decisions, candidate rejection, or legal compliance certification.",
  },
  {
    id: "pm-ops",
    persona: "PM / operations lead",
    title: "Project decomposition and delivery tradeoffs",
    summary:
      "Break projects into subtasks, compare staffing mixes, and understand dependency and deadline pressure across options.",
    outcomes: [
      "Model project-level economics from structured inputs",
      "Compare speed, quality, and risk across options",
      "Identify when deferral or do-not-perform is more rational",
    ],
    notFor: "Replacing project governance or auto-scheduling people.",
  },
  {
    id: "executive-sponsor",
    persona: "Executive sponsor",
    title: "Internship program economics",
    summary:
      "Evaluate whether a department internship program is economically and strategically worthwhile, including supervision capacity and talent-pipeline offsets — as program economics, not candidate selection.",
    outcomes: [
      "Estimate program cost with supervision and training included",
      "Separate cash costs from explicit strategic offsets",
      "See sensitivity when supervision or task value changes",
    ],
    notFor: "Choosing which applicants to hire or ranking interns.",
  },
];
