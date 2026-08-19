/**
 * Deterministic scripted LLM responses for KEYLESS deployments running
 * browser-level tests (env LLM_MOCK_FIXTURES="planning"). Never active
 * when a real provider key is configured — deploymentConfigFromEnv only
 * selects the mock provider without ANTHROPIC_API_KEY, and this module
 * only scripts the mock. The fixture backlog exercises the full pasted
 * path: normalization, per-item profiling, an unestimated item (drives
 * the estimates question), a gap family, and a dependency hint.
 */
import { createLlmClient, type LlmClient, type LlmDeploymentConfig, type MockResponder } from "@cba/ai";

const NORMALIZER_FIXTURE = {
  items: [
    {
      title: "Set up analytics data pipeline",
      description: "Nightly ETL from the events stream into the warehouse.",
      acceptanceCriteria: [],
      labels: ["backend", "data"],
      dependencies: [],
      blockers: [],
      estimatedHours: { optimistic: 30, expected: 40, pessimistic: 64 },
      securitySensitivity: "none",
      priority: "high",
    },
    {
      title: "Build dashboard UI",
      description: "KPI cards and usage charts.",
      acceptanceCriteria: [],
      labels: ["frontend"],
      dependencies: [],
      blockers: [],
      securitySensitivity: "none",
    },
    {
      title: "Role-based access control",
      description: "Admins see all accounts; CSMs see their own book.",
      acceptanceCriteria: [],
      labels: ["backend", "security"],
      dependencies: [],
      blockers: [],
      estimatedHours: { optimistic: 24, expected: 32, pessimistic: 56 },
      securitySensitivity: "medium",
    },
  ],
  duplicates: [],
  clarifications: ["Which quarter is the target launch window?"],
  facts: [],
  inferences: [],
  confidence: 0.82,
};

const PROFILER_FIXTURE = {
  category: "backend",
  requiredSkills: ["typescript"],
  aiSuitability: 0.6,
  aiSuitabilityRationale: "Well-specified implementation work with clear boundaries.",
  reviewIntensity: 0.4,
  complexity: 0.5,
  ambiguity: 0.4,
  securitySensitivityGuess: "none",
  evidence: ["title"],
  missingInformation: ["No acceptance criteria defined"],
  dependencyHints: ["Set up analytics data pipeline"],
  confidence: 0.7,
};

const fixtureResponder: MockResponder = ({ user }) => {
  if (user.includes("Normalize the following raw backlog")) {
    return JSON.stringify(NORMALIZER_FIXTURE);
  }
  // Profiler: the pipeline item never hints a dependency on itself being
  // useful — keep hints only for the UI item so exactly one confirm
  // question appears.
  if (user.includes("Set up analytics data pipeline")) {
    return JSON.stringify({ ...PROFILER_FIXTURE, dependencyHints: [] });
  }
  return JSON.stringify(PROFILER_FIXTURE);
};

/** LLM client for the planning routes, scripted when fixtures are enabled. */
export function buildPlanningLlmClient(config: LlmDeploymentConfig): LlmClient {
  if (config.provider === "mock" && process.env.LLM_MOCK_FIXTURES === "planning") {
    return createLlmClient(config, { mockResponder: fixtureResponder });
  }
  return createLlmClient(config);
}
