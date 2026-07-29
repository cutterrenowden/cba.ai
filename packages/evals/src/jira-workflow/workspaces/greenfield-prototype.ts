/**
 * SYNTHETIC workspace (regression set): seed-stage startup spiking a
 * prototype. Nearly everything is vague, unestimated, and dependency-free;
 * history is empty and review capacity is undeclared. The value of this
 * workspace is what the product does with almost no signal: clarification
 * quality, wide uncertainty, and honest low confidence — not plan quality.
 */
import type { AuthoredWorkspace } from "../authoring";

export const greenfieldPrototype: AuthoredWorkspace = {
  id: "greenfield-prototype",
  set: "regression",
  name: "Quill Labs — contract-review copilot prototype",
  projectKey: "PROTO",
  challenge:
    "signal-starved planning: no estimates, no history, undeclared review capacity — clarifications and uncertainty handling are the product surface under test",
  issues: [
    { key: 601, summary: "Landing page with waitlist" },
    { key: 602, summary: "Upload contract, get clause summary", body: ["Core demo flow for design partners. Which clause taxonomy? TBD with the first two partners."], priority: "Highest" },
    { key: 603, summary: "Auth (magic link is fine)" },
    { key: 604, summary: "Clause-diff view against our standard template" },
    { key: 605, summary: "Billing: Stripe checkout for the pilot tier" },
    { key: 606, summary: "Try LlamaParse vs our own PDF extraction", issueType: "Spike" },
    { key: 607, summary: "Redline export to Word", body: ["Partners live in Word. Tracked changes export is the make-or-break feature per the last three calls."], priority: "Highest" },
    { key: 608, summary: "Basic org/teams so partners can invite counsel" },
    { key: 609, summary: "Prompt eval harness for clause extraction quality", issueType: "Spike" },
    { key: 610, summary: "Data room: encrypt uploads, delete on request", labels: ["security"] },
    { key: 611, summary: "Demo dataset of public contracts" },
    { key: 612, summary: "Feedback widget + session replay" },
    { key: 613, summary: "Deploy pipeline (staging + prod)" },
    { key: 614, summary: "SOC 2 lite: answer the security questionnaire", labels: ["compliance"] },
    { key: 615, summary: "Figure out pricing page copy", priority: "Low" },
    { key: 616, summary: "Make the app not look like a prototype", priority: "Low" },
  ],
  context: {
    schemaVersion: "1.0",
    org: {
      goals: ["Get 5 design partners actively reviewing contracts in the product"],
      priorities: ["Core demo flow", "Word export"],
      okrs: [],
      budgets: [{ label: "Runway allocation for the prototype", amountUsd: 60_000 }],
      deadlines: [],
      riskTolerance: "high",
      securityPolicies: [],
      privacyPolicies: [],
      complianceRequirements: [],
      aiUsagePolicy: {
        allowedUseCases: ["everything except partner contract content"],
        forbiddenDataClasses: ["design-partner contract documents"],
        allowRatesInPrompts: false,
      },
      techStack: ["TypeScript", "Next.js", "Postgres"],
      domainNotes: [],
    },
    team: {
      resourceProfiles: [
        {
          label: "Founding engineers",
          type: "engineer",
          level: "senior",
          headcount: 2,
          availabilityPct: 1,
          allocationPct: 0.1,
          maxConcurrency: 3,
          hourlyCostUsd: { optimistic: 80, expected: 95, pessimistic: 115 },
          skills: ["typescript", "nextjs"],
          // Deliberately no reviewHoursPerWeek / mentorHoursPerWeek: the
          // founders never formalized review capacity.
        },
        {
          label: "AI coding agents",
          type: "ai_agent",
          level: "na",
          headcount: 4,
          availabilityPct: 1,
          allocationPct: 0,
          maxConcurrency: 4,
          skills: [],
          aiModel: { id: "anthropic/claude-sonnet-5", capabilityTags: ["code"], reliability: 0.8 },
        },
      ],
      hiringConstraints: ["Nobody else joins before the seed extension closes"],
      // No aggregate review or mentor capacity declared either.
    },
    work: { initiatives: [{ name: "Design-partner prototype", description: "Prove the contract-review flow with 5 partners." }], items: [] },
    history: {
      cycleTimeHoursByCategory: {},
      previousOutcomes: [],
    },
  },
  request: {
    goal: "Ship the design-partner prototype loop (upload → summary → redline export) inside the runway allocation.",
    constraints: { budgetUsd: 60_000, deadlineWeeks: null, riskTolerance: "high" },
  },
};
