/**
 * SYNTHETIC workspace (HOLDOUT — do not tune against this file): an ML
 * platform team whose backlog mixes research spikes (inherently
 * unestimable, low AI-delegability judgment work) with pipeline/boilerplate
 * engineering (high AI suitability). A different engineering function from
 * the product-web workspaces; profiling nuance is the surface under test.
 *
 * Holdout discipline: only run after changes are finalized on the dev set.
 */
import type { AuthoredWorkspace } from "../authoring";

export const mlExperimentation: AuthoredWorkspace = {
  id: "ml-experimentation",
  set: "holdout",
  name: "Vantage Freight — ETA model platform",
  projectKey: "MLX",
  challenge:
    "research-vs-engineering profiling nuance; sparse estimates; review capacity mid-tier; no hard deadline but an exec OKR date",
  issues: [
    {
      key: 801,
      summary: "ETA model v4: error analysis on cold-chain lanes",
      body: ["v3 underperforms on refrigerated lanes by 18% MAE. Slice the error surface by lane, carrier, and season before we commit to a modeling direction."],
      issueType: "Spike",
      priority: "Highest",
      epic: "ETA v4",
    },
    { key: 802, summary: "Feature backfill: weather joins for 2 years of shipments", body: ["Mechanical backfill against the archived NOAA grids; the join logic exists, needs scaling and verification."], points: 8, epic: "ETA v4" },
    { key: 803, summary: "Try gradient-boosted quantile heads vs the current point estimate", issueType: "Spike", blockedBy: [801], epic: "ETA v4" },
    { key: 804, summary: "Training pipeline: migrate to the workflow orchestrator", body: ["Port the 9-step training DAG from cron scripts to the orchestrator with retries and artifact lineage."], points: 13, epic: "Platform" },
    { key: 805, summary: "Feature store: online/offline parity tests", points: 8, epic: "Platform" },
    { key: 806, summary: "Model registry: promote/rollback workflow with approvals", points: 8, epic: "Platform" },
    { key: 807, summary: "Drift monitoring: input distribution alerts", points: 5, blockedBy: [805], epic: "Platform" },
    { key: 808, summary: "Shadow deployment harness for v4 candidates", points: 8, blockedBy: [806], epic: "ETA v4" },
    { key: 809, summary: "Evaluation harness: lane-stratified metrics with confidence intervals", body: ["Deterministic eval runs keyed by dataset hash; report card per candidate model."], points: 8, epic: "ETA v4" },
    { key: 810, summary: "Label quality: audit late-delivery ground truth", issueType: "Spike", body: ["Ops suspects depot scans inflate lateness on weekend arrivals. Quantify before v4 trains on it."], epic: "ETA v4" },
    { key: 811, summary: "Serving: p99 latency budget for the batch scoring API", points: 5, epic: "Platform" },
    { key: 812, summary: "Notebook-to-pipeline conversion for the pricing experiment", points: 5 },
    { key: 813, summary: "Data contracts with the ingestion team for carrier events", points: 5 },
    { key: 814, summary: "GPU spend report and quota alerts", points: 3, labels: ["infra"] },
    { key: 815, summary: "Deprecate the v2 model endpoints (3 internal consumers)", points: 3 },
    { key: 816, summary: "Experiment tracking hygiene: enforce run metadata", points: 3, priority: "Low" },
    { key: 817, summary: "Customer-facing ETA confidence bands in the tracking UI", body: ["Product wants P10/P90 bands surfaced. Depends on the quantile-head spike proving out."], points: 8, blockedBy: [803] },
    { key: 818, summary: "Retraining cadence policy and automation", points: 5, blockedBy: [804, 807] },
  ],
  context: {
    schemaVersion: "1.0",
    org: {
      goals: ["Cut ETA MAE 15% on priority lanes by the Q1 business review"],
      priorities: ["ETA v4", "Platform reliability"],
      okrs: [
        {
          objective: "ETAs customers can plan around",
          keyResults: ["MAE -15% on priority lanes", "P10/P90 bands live for top 20 customers"],
        },
      ],
      budgets: [{ label: "ML platform quarter budget", amountUsd: 240_000 }],
      deadlines: [{ label: "Q1 business review", date: "2027-01-15" }],
      riskTolerance: "medium",
      securityPolicies: [],
      privacyPolicies: [],
      complianceRequirements: [],
      aiUsagePolicy: {
        allowedUseCases: ["pipeline code with human review", "test generation", "notebook conversion"],
        forbiddenDataClasses: ["customer shipment PII"],
        allowRatesInPrompts: false,
      },
      techStack: ["Python", "PyTorch", "Airflow", "BigQuery", "Kubernetes"],
      domainNotes: ["Research direction decisions stay with the applied-science pair."],
    },
    team: {
      resourceProfiles: [
        {
          label: "Applied scientists",
          type: "domain_specialist",
          level: "senior",
          headcount: 2,
          availabilityPct: 0.9,
          allocationPct: 0.1,
          maxConcurrency: 2,
          hourlyCostUsd: { optimistic: 110, expected: 128, pessimistic: 150 },
          skills: ["python", "ml", "statistics"],
          reviewHoursPerWeek: 4,
        },
        {
          label: "ML platform engineers",
          type: "engineer",
          level: "senior",
          headcount: 2,
          availabilityPct: 0.85,
          allocationPct: 0.15,
          maxConcurrency: 2,
          hourlyCostUsd: { optimistic: 100, expected: 118, pessimistic: 138 },
          skills: ["python", "kubernetes", "airflow"],
          reviewHoursPerWeek: 5,
          mentorHoursPerWeek: 2,
        },
        {
          label: "Data engineers",
          type: "engineer",
          level: "mid",
          headcount: 3,
          availabilityPct: 0.9,
          allocationPct: 0.2,
          maxConcurrency: 2,
          hourlyCostUsd: { optimistic: 75, expected: 88, pessimistic: 102 },
          skills: ["python", "sql", "airflow"],
        },
        {
          label: "AI coding agents",
          type: "ai_agent",
          level: "na",
          headcount: 5,
          availabilityPct: 1,
          allocationPct: 0,
          maxConcurrency: 4,
          skills: [],
          aiModel: { id: "anthropic/claude-sonnet-5", capabilityTags: ["code", "python"], reliability: 0.84 },
        },
      ],
      hiringConstraints: ["One data-engineer req open but frozen"],
      reviewCapacityHoursPerWeek: 13,
      mentorCapacityHoursPerWeek: 2,
    },
    work: { initiatives: [{ name: "ETA v4", description: "Next ETA model generation plus the platform to ship it safely." }], items: [] },
    history: {
      velocityPerWeek: 19,
      cycleTimeHoursByCategory: {
        research: { optimistic: 20, expected: 60, pessimistic: 160 },
        pipeline: { optimistic: 16, expected: 32, pessimistic: 64 },
      },
      reworkRate: 0.2,
      previousOutcomes: [],
    },
  },
  request: {
    goal: "Have v4 candidates in shadow with the platform pieces landed before the Q1 review.",
    constraints: { budgetUsd: 240_000, deadlineWeeks: null, riskTolerance: "medium" },
  },
};
