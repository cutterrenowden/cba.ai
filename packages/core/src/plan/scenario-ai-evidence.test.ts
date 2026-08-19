/**
 * End-to-end wiring: does what a workspace configures actually reach the
 * forecast, and does what it has NOT configured stay honestly absent?
 *
 * Two of the three findings in the baseline were about exactly this kind of
 * gap — a value that existed in a contract, was consumed by an engine, and was
 * never passed between them. `inferAiWorkload` tests prove the mechanism;
 * these prove the plumbing, from `ScenarioInputs` through to the published
 * plan.
 */
import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import type { PolicyContext } from "./policy";
import { generateScenarios, type ScenarioInputs } from "./scenario";
import type { RepositorySignals } from "./repo-signals";
import type { WorkPacket } from "./types";

const engineers: ResourceProfile = {
  label: "Senior engineers",
  type: "engineer",
  level: "senior",
  headcount: 3,
  availabilityPct: 0.8,
  allocationPct: 0.5,
  maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: ["typescript"],
  mentorHoursPerWeek: 4,
  reviewHoursPerWeek: 8,
};

const aiAgents: ResourceProfile = {
  label: "Coding agents",
  type: "ai_agent",
  level: "na",
  headcount: 4,
  availabilityPct: 1,
  allocationPct: 0,
  maxConcurrency: 4,
  skills: [],
  aiModel: { id: "anthropic/claude-sonnet-5", capabilityTags: ["coding"], reliability: 0.9 },
};

function packet(id: string, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "backend",
    effortHours: { optimistic: 20, expected: 40, pessimistic: 70 },
    aiSuitability: 0.8,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
    ...overrides,
  };
}

const policy: PolicyContext = {
  riskTolerance: "medium",
  allowAiOnSecuritySensitive: false,
  budgetUsd: null,
  deadlineWeeks: null,
  mentorHoursPerWeekAvailable: 6.4,
  reviewerHoursPerWeekAvailable: 24,
  maxSupportedInterns: 0,
  prohibitedDataDetected: false,
};

function inputs(overrides: Partial<ScenarioInputs> = {}): ScenarioInputs {
  return {
    packets: [
      packet("P1"),
      packet("P2"),
      packet("P3", { dependencies: ["P1"] }),
      packet("P4", { dependencies: ["P2"] }),
      packet("P5", { dependencies: ["P3"] }),
      packet("P6", { dependencies: ["P4"] }),
    ],
    profiles: [engineers, aiAgents],
    aiPricing: { inputPer1M: 3, outputPer1M: 15 },
    policy,
    ...overrides,
  };
}

/** The AI-heaviest plan that carries a usage estimate. */
function aiPlan(set: ReturnType<typeof generateScenarios>) {
  const plan = set.candidates.find((p) => p.aiUsage !== undefined);
  expect(plan).toBeDefined();
  return plan!;
}

describe("phases reach the AI estimate from the same partition as the timeline", () => {
  it("gives the forecast a phase breakdown that sums to its own headline", () => {
    const plan = aiPlan(generateScenarios(inputs()));
    const usage = plan.aiUsage!;
    expect(usage.workload.phases.length).toBeGreaterThan(0);

    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      const summed = usage.workload.phases.reduce((t, p) => t + p.totalTokens[band], 0);
      expect(summed).toBeCloseTo(usage.workload.totalTokens[band], 3);
    }
    const hours = usage.workload.phases.reduce((t, p) => t + p.agentHours, 0);
    expect(hours).toBeCloseTo(usage.workload.agentHours, 9);
  });

  it("describes the SAME phases the customer's timeline shows", () => {
    const plan = aiPlan(generateScenarios(inputs()));
    // One partition, one set of phases — the two surfaces cannot name
    // different phases for the same plan because they share a function.
    expect(plan.aiUsage!.workload.phases).toHaveLength(plan.phases.length);
    plan.aiUsage!.workload.phases.forEach((aiPhase, index) => {
      expect(aiPhase.startWeek).toBeCloseTo(plan.phases[index].startWeek, 9);
      expect(aiPhase.finishWeek).toBeCloseTo(plan.phases[index].finishWeek, 9);
    });
  });
});

describe("repository scale reaches the forecast when a workspace has it", () => {
  const monorepo: RepositorySignals = {
    provenance: "connected_repository",
    capturedAt: "2026-08-03",
    totalLinesOfCode: 3_000_000,
    packageCount: 25,
    sourceFileCount: 22_000,
  };
  const service: RepositorySignals = {
    provenance: "connected_repository",
    capturedAt: "2026-08-03",
    totalLinesOfCode: 9_000,
    packageCount: 1,
    sourceFileCount: 90,
  };

  it("makes the same backlog cost more in a large codebase than a small one", () => {
    // The defect this closes, at the level a customer would notice: before
    // this, these two produced byte-identical forecasts.
    const big = aiPlan(generateScenarios(inputs({ repositorySignals: monorepo })));
    const small = aiPlan(generateScenarios(inputs({ repositorySignals: service })));

    expect(big.aiUsage!.workload.totalTokens.expected).toBeGreaterThan(
      small.aiUsage!.workload.totalTokens.expected,
    );
    expect(big.aiUsage!.cost.providerTotal.expected).toBeGreaterThan(
      small.aiUsage!.cost.providerTotal.expected,
    );
    expect(big.aiUsage!.workload.repository.scale).toBe("very_large");
    expect(small.aiUsage!.workload.repository.scale).toBe("small");
  });

  it("does not change how long agents RUN — a bigger codebase makes each loop heavier, not longer", () => {
    const big = aiPlan(generateScenarios(inputs({ repositorySignals: monorepo })));
    const small = aiPlan(generateScenarios(inputs({ repositorySignals: service })));
    expect(big.aiUsage!.workload.agentHours).toBe(small.aiUsage!.workload.agentHours);
    expect(big.aiUsage!.workload.loops).toBe(small.aiUsage!.workload.loops);
  });

  it("turns the repository check from permanently unavailable into one that runs", () => {
    const connected = aiPlan(generateScenarios(inputs({ repositorySignals: monorepo })));
    const check = connected.aiUsage!.validation.scaleChecks.find(
      (c) => c.method === "repository_scale",
    )!;
    expect(check.status).toBe("passed");
    expect(check.independentOfEffortEstimate).toBe(true);
  });
});

describe("what a bare workspace is told", () => {
  it("marks repository scale unavailable rather than assuming a size", () => {
    const bare = aiPlan(generateScenarios(inputs()));
    const usage = bare.aiUsage!;
    expect(usage.workload.repository.sizedTheContext).toBe(false);
    expect(usage.workload.repository.scale).toBe("unknown");
    expect(usage.workload.repository.basis).toContain("flat benchmark");

    const check = usage.validation.scaleChecks.find((c) => c.method === "repository_scale")!;
    expect(check.status).toBe("unavailable");
  });

  it("emits a complete, internally consistent driver set on every plan", () => {
    const bare = aiPlan(generateScenarios(inputs()));
    expect(bare.aiUsage!.workload.driverProblems).toEqual([]);
    expect(bare.aiUsage!.workload.driverSet.length).toBeGreaterThan(10);
    // Nothing claims to be about this company when nothing about this
    // company was measured.
    const companySpecific = bare.aiUsage!.workload.driverSet.filter((d) => d.companySpecific);
    for (const driver of companySpecific) {
      expect(["customer_input", "workspace_configuration"]).toContain(driver.origin);
    }
  });

  it("reports how many independent routes could run, without overstating it", () => {
    const bare = aiPlan(generateScenarios(inputs()));
    const topDown = bare.aiUsage!.validation.topDown;
    // On a workspace with no repository and nothing recorded, exactly one
    // route can produce a band. Saying "validated" here would be the lie the
    // whole ledger exists to prevent.
    expect(topDown.independentRouteCount).toBe(1);
    expect(topDown.routes.filter((r) => r.status === "unavailable").length).toBeGreaterThan(1);
  });
});
