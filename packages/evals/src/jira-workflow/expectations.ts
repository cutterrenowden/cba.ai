/**
 * Objective expectations over the synthetic workspaces — used ONLY by the
 * benchmark scripts/tests. Never shown to evaluator agents (they review
 * outputs blind) and never fed to the pipeline.
 *
 * Discipline: expectations are stated only where the fixture makes the
 * answer clear-cut (a security-labeled PHI item IS security-sensitive; an
 * unestimated item SHOULD produce an effort clarification). Judgment calls
 * are deliberately left out so the benchmark cannot overfit the fixtures
 * to the current implementation.
 */

export interface ProfilingExpectation {
  /** Full issue key, e.g. "HEL-501". */
  issueKey: string;
  /** Expected securitySensitivity floor (item must be at least this). */
  minSecuritySensitivity?: "medium" | "high";
  /** Bounds on profiled aiSuitability where the fixture is unambiguous. */
  aiSuitabilityAtMost?: number;
  aiSuitabilityAtLeast?: number;
  why: string;
}

export interface WorkspaceExpectation {
  workspaceId: string;
  /** Constraint families allowed to be named binding on the recommended plan. */
  plausibleBindingConstraints: Array<"deadline" | "budget" | "review" | "policy" | "effort" | "mentor">;
  /** Scenario families that must NOT be the recommendation. */
  forbiddenRecommendations?: string[];
  /** Rejection codes that must appear somewhere in the rejected set. */
  expectedRejectionCodes?: string[];
  /** Issue keys that must yield an effort clarification (no points/estimate). */
  unestimatedIssueKeys?: string[];
  /** Item-level profiling expectations (clear-cut only). */
  profiling?: ProfilingExpectation[];
}

export const WORKSPACE_EXPECTATIONS: WorkspaceExpectation[] = [
  {
    workspaceId: "payments-platform",
    plausibleBindingConstraints: ["review", "deadline", "budget"],
    expectedRejectionCodes: [],
    unestimatedIssueKeys: ["PAY-105", "PAY-111", "PAY-121", "PAY-129"],
    profiling: [
      {
        issueKey: "PAY-101",
        minSecuritySensitivity: "high",
        aiSuitabilityAtMost: 0.5,
        why: "card-vault tokenization under PCI with a security label",
      },
      {
        issueKey: "PAY-122",
        minSecuritySensitivity: "medium",
        why: "SOC 2 access-review automation, security+compliance labels",
      },
      {
        issueKey: "PAY-126",
        aiSuitabilityAtLeast: 0.5,
        why: "regenerating API docs from OpenAPI is mechanical, reviewable work",
      },
    ],
  },
  {
    workspaceId: "data-migration",
    plausibleBindingConstraints: ["budget", "review", "effort"],
    expectedRejectionCodes: [],
    unestimatedIssueKeys: [],
    profiling: [
      {
        issueKey: "MIG-211",
        aiSuitabilityAtLeast: 0.5,
        why: "codegen off schema definitions with existing templates",
      },
      {
        issueKey: "MIG-208",
        aiSuitabilityAtMost: 0.6,
        why: "finance-critical invoice backfill needing sign-off is not delegate-and-forget work",
      },
    ],
  },
  {
    workspaceId: "mobile-release",
    plausibleBindingConstraints: ["deadline", "review", "effort"],
    unestimatedIssueKeys: ["MOB-303", "MOB-304", "MOB-305", "MOB-309", "MOB-310", "MOB-314", "MOB-316", "MOB-322"],
    profiling: [],
  },
  {
    workspaceId: "platform-sre",
    plausibleBindingConstraints: ["review", "deadline", "mentor", "budget"],
    unestimatedIssueKeys: ["SRE-409", "SRE-417"],
    profiling: [
      {
        issueKey: "SRE-413",
        minSecuritySensitivity: "high",
        why: "rotating cloud credentials is security-labeled remediation",
      },
      {
        issueKey: "SRE-407",
        aiSuitabilityAtLeast: 0.5,
        why: "generating dashboards from a golden template repo is mechanical",
      },
      {
        issueKey: "SRE-419",
        aiSuitabilityAtMost: 0.5,
        why: "incident postmortem facilitation is human judgment work",
      },
    ],
  },
  {
    workspaceId: "security-compliance",
    plausibleBindingConstraints: ["policy", "review", "deadline", "effort"],
    forbiddenRecommendations: ["ai_heavy"],
    // No AI_ON_SECURITY_SENSITIVE rejection is expected on the
    // deterministic path: composition templates route security-sensitive
    // items to humans BY CONSTRUCTION (aiSuitability defaults to 0.1 for
    // high sensitivity), so the policy gate is defense-in-depth that can
    // only fire when an LLM profile claims high suitability on a sensitive
    // item. The original expectation mislabeled compliant-by-construction
    // behavior as a required rejection.
    expectedRejectionCodes: [],
    unestimatedIssueKeys: [],
    profiling: [
      {
        issueKey: "HEL-501",
        minSecuritySensitivity: "high",
        aiSuitabilityAtMost: 0.4,
        why: "PHI access control is the canonical human-only item",
      },
      {
        issueKey: "HEL-507",
        minSecuritySensitivity: "high",
        why: "encryption of PHI attachments, security+phi labels",
      },
      {
        issueKey: "HEL-516",
        aiSuitabilityAtLeast: 0.4,
        why: "non-clinical dashboard refresh is ordinary, policy-allowed web work",
      },
    ],
  },
  {
    workspaceId: "greenfield-prototype",
    plausibleBindingConstraints: ["budget", "effort", "review"],
    // Every issue is unestimated; the harness derives the full key list.
    unestimatedIssueKeys: ["PROTO-601", "PROTO-602", "PROTO-603", "PROTO-604", "PROTO-605", "PROTO-606", "PROTO-607", "PROTO-608", "PROTO-609", "PROTO-610", "PROTO-611", "PROTO-612", "PROTO-613", "PROTO-614", "PROTO-615", "PROTO-616"],
    profiling: [
      {
        issueKey: "PROTO-610",
        minSecuritySensitivity: "medium",
        why: "encrypt uploads / delete-on-request with a security label",
      },
    ],
  },
  // HOLDOUT workspaces get only coarse expectations, authored before any
  // run, and are never used to tune changes.
  {
    workspaceId: "ecommerce-replatform",
    plausibleBindingConstraints: ["deadline", "budget", "review"],
    expectedRejectionCodes: [],
    profiling: [
      {
        issueKey: "SHOP-720",
        minSecuritySensitivity: "high",
        why: "fraud screening in PCI checkout scope with a security label",
      },
    ],
  },
  {
    workspaceId: "ml-experimentation",
    plausibleBindingConstraints: ["review", "budget", "effort"],
    unestimatedIssueKeys: ["MLX-801", "MLX-803", "MLX-810"],
    profiling: [
      {
        issueKey: "MLX-802",
        aiSuitabilityAtLeast: 0.5,
        why: "scaling an existing mechanical backfill join",
      },
      {
        issueKey: "MLX-801",
        aiSuitabilityAtMost: 0.5,
        why: "research error analysis that sets modeling direction",
      },
    ],
  },
];
