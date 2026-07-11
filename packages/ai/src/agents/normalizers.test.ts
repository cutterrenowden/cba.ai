import { describe, expect, it } from "vitest";

import { createLlmClient } from "../llm/client.js";
import type { LlmDeploymentConfig } from "../llm/deployment.js";
import { LlmValidationError } from "../llm/errors.js";
import { findDependencyCycles, runBacklogNormalizer } from "./backlog-normalizer.js";
import { runContextNormalizer } from "./context-normalizer.js";
import { runTaskProfiler } from "./task-profiler.js";

const mockConfig: LlmDeploymentConfig = {
  mode: "managed",
  provider: "mock",
  model: "mock-model",
  credentialsRef: "none",
};

function clientReturning(payload: unknown) {
  return createLlmClient(mockConfig, { mockResponder: () => JSON.stringify(payload) });
}

describe("runBacklogNormalizer", () => {
  const validResponse = {
    items: [
      { title: "Set up auth", description: "OIDC login", dependencies: [] },
      { externalKey: "APP-2", title: "Build dashboard", description: "", dependencies: ["ITEM-1"] },
    ],
    duplicates: [{ keptTitle: "Set up auth", droppedTitle: "Auth setup", reason: "same scope" }],
    clarifications: ["Which identity provider?"],
    confidence: 0.8,
  };

  it("normalizes a pasted backlog with stable keys and metadata", async () => {
    const output = await runBacklogNormalizer(clientReturning(validResponse), "raw backlog text");
    expect(output.result.items).toHaveLength(2);
    expect(output.result.items[0].externalKey).toBe("ITEM-1");
    expect(output.result.items[1].externalKey).toBe("APP-2");
    expect(output.result.duplicates).toHaveLength(1);
    expect(output.result.clarifications).toContain("Which identity provider?");
    expect(output.meta.agent_name).toBe("BacklogNormalizerAgent");
    expect(output.meta.prompt_version).toBe("planning-v1");
    expect(output.result.dependencyCycles).toEqual([]);
  });

  it("flags prohibited data deterministically regardless of LLM output", async () => {
    const response = {
      ...validResponse,
      items: [{ title: "Filter candidates by age and gender", description: "", dependencies: [] }],
    };
    const output = await runBacklogNormalizer(clientReturning(response), "raw");
    expect(output.meta.requires_human_review).toBe(true);
    expect(output.meta.warnings.length).toBeGreaterThan(0);
  });

  it("detects dependency cycles in code, not via the LLM", async () => {
    const response = {
      ...validResponse,
      items: [
        { externalKey: "A", title: "A", description: "", dependencies: ["B"] },
        { externalKey: "B", title: "B", description: "", dependencies: ["A"] },
      ],
    };
    const output = await runBacklogNormalizer(clientReturning(response), "raw");
    expect(output.result.dependencyCycles).toHaveLength(1);
    expect(output.meta.warnings.join(" ")).toContain("cycle");
  });

  it("surfaces garbage LLM output as a typed error, never a crash or a guess", async () => {
    const client = createLlmClient(mockConfig, { mockResponder: () => "totally not json" });
    await expect(runBacklogNormalizer(client, "raw")).rejects.toBeInstanceOf(LlmValidationError);
  });
});

describe("findDependencyCycles", () => {
  it("returns empty for a DAG", () => {
    const items = [
      { externalKey: "A", title: "A", description: "", acceptanceCriteria: [], labels: [], dependencies: [], blockers: [], securitySensitivity: "none" as const, source: "manual" },
      { externalKey: "B", title: "B", description: "", acceptanceCriteria: [], labels: [], dependencies: ["A"], blockers: [], securitySensitivity: "none" as const, source: "manual" },
    ];
    expect(findDependencyCycles(items)).toEqual([]);
  });
});

describe("runContextNormalizer", () => {
  it("keeps only proposable paths and reports dropped ones", async () => {
    const client = clientReturning({
      facts: [
        { path: "org.goals", value: ["Ship v2"], evidence: ["we must ship v2"] },
        { path: "org.salaries", value: [100], evidence: ["salary list"] },
      ],
      inferences: [
        { path: "org.riskTolerance", value: "low", rationale: "regulated industry", confidence: 0.7 },
      ],
      clarifications: [],
      confidence: 0.75,
    });
    const output = await runContextNormalizer(client, "notes");
    expect(output.facts.map((f) => f.path)).toEqual(["org.goals"]);
    expect(output.inferences.map((i) => i.path)).toEqual(["org.riskTolerance"]);
    expect(output.result.droppedProposals).toContain("org.salaries");
    expect(output.meta.warnings.join(" ")).toContain("org.salaries");
  });
});

describe("runTaskProfiler", () => {
  const item = {
    externalKey: "SEC-1",
    title: "Rotate signing keys",
    description: "Rotate the JWT signing keys",
    acceptanceCriteria: [],
    labels: ["security"],
    dependencies: [],
    blockers: [],
    securitySensitivity: "medium" as const,
    source: "manual",
  };

  it("raises but never lowers declared security sensitivity", async () => {
    const raise = await runTaskProfiler(
      clientReturning({
        category: "security",
        requiredSkills: ["crypto"],
        aiSuitability: 0.2,
        aiSuitabilityRationale: "High-risk manual work",
        complexity: 0.7,
        ambiguity: 0.3,
        securitySensitivityGuess: "high",
        confidence: 0.8,
      }),
      item,
    );
    expect(raise.result.securitySensitivity).toBe("high");
    expect(raise.meta.warnings.join(" ")).toContain("raised");

    const lower = await runTaskProfiler(
      clientReturning({
        category: "security",
        requiredSkills: [],
        aiSuitability: 0.9,
        aiSuitabilityRationale: "Simple",
        complexity: 0.2,
        ambiguity: 0.1,
        securitySensitivityGuess: "none",
        confidence: 0.9,
      }),
      item,
    );
    expect(lower.result.securitySensitivity).toBe("medium");
  });
});
