import type { CreateAnalysisRequest } from "@cba/contracts";

/**
 * The "Load demo project" sample: a realistic agency-shaped client-portal
 * rebuild sized so the scenario cards visibly diverge on cost and duration,
 * with deliberate policy tripwires (high-security auth, high-blast-radius
 * billing) so rejected plans appear with readable reasons. Deterministic:
 * structured items never touch the LLM.
 *
 * Server-only: `@cba/contracts` type import is safe anywhere, but this
 * module is only imported by the "use server" dashboard action.
 */

type DemoItem = NonNullable<CreateAnalysisRequest["workItems"]>[number];

function item(
  title: string,
  hours: { optimistic: number; expected: number; pessimistic: number },
  labels: string[],
  extra: Partial<DemoItem> = {},
): DemoItem {
  return {
    title,
    description: "",
    acceptanceCriteria: [],
    labels,
    dependencies: [],
    blockers: [],
    securitySensitivity: "none",
    source: "demo",
    estimatedHours: hours,
    ...extra,
  };
}

export const DEMO_ANALYSIS_REQUEST: CreateAnalysisRequest = {
  goal: "Demo: deliver the client portal rebuild in 12 weeks",
  workItems: [
    item(
      "Auth and session management on the new identity service",
      { optimistic: 40, expected: 64, pessimistic: 104 },
      ["backend", "security"],
      { securitySensitivity: "high", blastRadius: "high" },
    ),
    item(
      "Tenant onboarding, roles, and permissions",
      { optimistic: 32, expected: 48, pessimistic: 80 },
      ["backend"],
      { securitySensitivity: "medium" },
    ),
    item(
      "Dashboard widget grid with saved layouts",
      { optimistic: 48, expected: 72, pessimistic: 120 },
      ["frontend"],
    ),
    item(
      "Usage-report exports (CSV/PDF)",
      { optimistic: 16, expected: 28, pessimistic: 48 },
      ["backend", "reports"],
    ),
    item(
      "Billing integration with the legacy SOAP service",
      { optimistic: 40, expected: 60, pessimistic: 110 },
      ["backend"],
      { blastRadius: "high" },
    ),
    item(
      "Notification center (email and in-app)",
      { optimistic: 24, expected: 36, pessimistic: 60 },
      ["frontend", "backend"],
    ),
    item(
      "Design-system component migration",
      { optimistic: 32, expected: 48, pessimistic: 72 },
      ["frontend"],
    ),
    item(
      "Test-suite hardening and end-to-end coverage",
      { optimistic: 24, expected: 40, pessimistic: 64 },
      ["testing"],
    ),
    item(
      "Docs and onboarding guides",
      { optimistic: 12, expected: 20, pessimistic: 32 },
      ["docs"],
    ),
  ],
  constraints: {
    budgetUsd: 250_000,
    deadlineWeeks: 12,
    riskTolerance: "medium",
  },
};
