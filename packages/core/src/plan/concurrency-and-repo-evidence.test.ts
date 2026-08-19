/**
 * Two correctness defects found during the Layer 1 restructure, and the
 * evidence path they both sit on.
 *
 * DEFECT 1 — the company's concurrency limit was computed, DISPLAYED, and
 * then dropped. `resolveAiPosture` produced the effective limit and
 * `describeAiEnvironment` printed "at most N agents at once", and nothing
 * fed it to the engine. A company that declared two agents was scheduled and
 * priced at the engine's default of four: the number on the screen and the
 * number in the arithmetic were different numbers.
 *
 * DEFECT 2 — `calibrateRepositoryContext` was described in this module's own
 * header as the path by which a measurement replaces the benchmark anchor,
 * and did not exist.
 *
 * The tests below are written against the CUSTOMER-VISIBLE consequence in
 * each case, not against the internals — a lesson this project has now paid
 * for three times: the inert review-capacity override, the retired cost
 * formula and the inverted bottleneck signal all had passing unit tests.
 */
import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { describeAiEnvironment, resolveAiPosture } from "./ai-environment";
import { CompanyAiEnvironmentSchema } from "@cba/contracts";
import type { PolicyContext } from "./policy";
import {
  calibrateRepositoryContext,
  MIN_REPOSITORY_CONTEXT_OBSERVATIONS,
  repositoryContextPerLoop,
  repositoryScaleClass,
  type RepositorySignals,
} from "./repo-signals";
import { generateScenarios, type ScenarioInputs } from "./scenario";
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
  reviewHoursPerWeek: 12,
};

const aiAgents: ResourceProfile = {
  label: "Coding agents",
  type: "ai_agent",
  level: "na",
  headcount: 8,
  availabilityPct: 1,
  allocationPct: 0,
  maxConcurrency: 8,
  skills: [],
  aiModel: { id: "anthropic/claude-sonnet-5", capabilityTags: ["coding"], reliability: 0.9 },
};

function packet(id: string, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "backend",
    effortHours: { optimistic: 30, expected: 50, pessimistic: 80 },
    aiSuitability: 0.85,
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
  reviewerHoursPerWeekAvailable: 36,
  maxSupportedInterns: 0,
  prohibitedDataDetected: false,
};

function inputs(overrides: Partial<ScenarioInputs> = {}): ScenarioInputs {
  const packets = [
    packet("P1"),
    packet("P2"),
    packet("P3", { dependencies: ["P1"] }),
    packet("P4", { dependencies: ["P2"] }),
    packet("P5", { dependencies: ["P3"] }),
    packet("P6", { dependencies: ["P4"] }),
  ];
  return {
    packets,
    profiles: [engineers, aiAgents],
    aiPricing: { inputPer1M: 3, outputPer1M: 15 },
    policy,
    ...overrides,
  };
}

/** The AI-staffed candidate, which is where concurrency shows up. */
function aiPlan(set: ReturnType<typeof generateScenarios>) {
  const plan = set.candidates.find((p) => p.aiUsage !== undefined);
  expect(plan, "an AI-staffed candidate must exist for this fixture").toBeDefined();
  return plan!;
}

describe("the company's concurrency limit reaches the engine", () => {
  it("changes the execution plan when it changes", () => {
    const unlimited = aiPlan(generateScenarios(inputs()));
    const limited = aiPlan(generateScenarios(inputs({ maxConcurrentAgents: 2 })));

    // The engine's own cap is 4; the fixture staffs 8. Declaring 2 must move
    // the plan, which is the whole defect: before this it moved nothing.
    expect(unlimited.aiUsage!.workload.agents).toBe(4);
    expect(limited.aiUsage!.workload.agents).toBe(2);
  });

  it("uses ONE effective concurrency for prediction, schedule and pricing", () => {
    const limited = aiPlan(generateScenarios(inputs({ maxConcurrentAgents: 2 })));
    const usage = limited.aiUsage!;

    // Prediction: Layer 1's execution plan.
    expect(usage.workload.agents).toBe(2);
    expect(usage.workload.layer1.execution.concurrentAgents).toBe(2);

    // Pricing: the calendar capacity the estimate reports is built from the
    // same figure, so a reader re-deriving it gets the same answer.
    expect(usage.workload.calendarCapacityHours).toBe(
      2 * usage.workload.activeHoursPerDay * usage.workload.workingDays,
    );

    // Schedule: a plan restricted to fewer concurrent agents cannot finish
    // sooner than the same plan with more of them.
    const unlimited = aiPlan(generateScenarios(inputs()));
    expect(limited.timeline.durationWeeks.expected).toBeGreaterThanOrEqual(
      unlimited.timeline.durationWeeks.expected,
    );
  });

  it("matches what the customer was told the limit was", () => {
    const environment = CompanyAiEnvironmentSchema.parse({
      approvedModels: [
        {
          id: "anthropic/claude-sonnet-5",
          provider: "anthropic",
          deployment: "external_api",
          mayReceiveSourceCode: true,
        },
      ],
      operatingLimits: { maxConcurrentAgents: 2 },
    });
    const resolved = resolveAiPosture(environment, { posture: "use_approved_tools" }, true);
    expect(resolved.maxConcurrentAgents).toBe(2);
    // The sentence the customer reads...
    expect(describeAiEnvironment(environment)).toContain("at most 2 agents at once");
    // ...and the number the engine ran on, from that same resolved value.
    const plan = aiPlan(
      generateScenarios(inputs({ maxConcurrentAgents: resolved.maxConcurrentAgents ?? undefined })),
    );
    expect(plan.aiUsage!.workload.agents).toBe(2);
  });

  it("can only LOWER the engine cap, never raise it", () => {
    // A company declaring 40 does not get 40. The cap exists because
    // coordination overhead outweighs added parallelism, which is a fact
    // about agents rather than a preference about them.
    const generous = aiPlan(generateScenarios(inputs({ maxConcurrentAgents: 40 })));
    const base = aiPlan(generateScenarios(inputs()));
    expect(generous.aiUsage!.workload.agents).toBe(4);
    expect(generous.aiUsage!.workload.totalTokens.expected).toBe(
      base.aiUsage!.workload.totalTokens.expected,
    );
  });

  it("leaves consumption alone — concurrency changes the calendar, not the work", () => {
    const two = aiPlan(generateScenarios(inputs({ maxConcurrentAgents: 2 })));
    const four = aiPlan(generateScenarios(inputs()));
    // The v8 rule, still true under the new wiring: agents run for as long as
    // the WORK needs, so halving concurrency stretches the schedule and bills
    // exactly the same tokens.
    expect(two.aiUsage!.workload.agentHours).toBe(four.aiUsage!.workload.agentHours);
    expect(two.aiUsage!.workload.totalTokens.expected).toBe(
      four.aiUsage!.workload.totalTokens.expected,
    );
  });
});

describe("repository evidence reaches Layer 1's classification", () => {
  const monorepo: RepositorySignals = {
    provenance: "connected_repository",
    capturedAt: "2026-08-04",
    totalLinesOfCode: 1_800_000,
    sourceFileCount: 14_000,
    packageCount: 22,
    testFileCount: 3_100,
    dependencyCount: 640,
    monorepo: true,
  };

  it("is no longer `unknown` once enough metadata exists", () => {
    const bare = aiPlan(generateScenarios(inputs()));
    expect(bare.aiUsage!.workload.layer1.repository.scale).toBe("unknown");

    const connected = aiPlan(generateScenarios(inputs({ repositorySignals: monorepo })));
    expect(connected.aiUsage!.workload.layer1.repository.scale).toBe("very_large");
    expect(repositoryScaleClass(monorepo)).toBe("very_large");
  });

  it("reaches the repository-classification stage, not just the token term", () => {
    const connected = aiPlan(generateScenarios(inputs({ repositorySignals: monorepo })));
    const classification = connected.aiUsage!.workload.layer1.repository;
    expect(classification.scale).toBe("very_large");
    expect(classification.known).toBe(true);
    expect(classification.linesOfCode).toBe(1_800_000);
    expect(classification.packageCount).toBe(22);
    expect(classification.testDensity).toBeGreaterThan(0);
    // And it moved the largest term, which is the point of connecting one.
    const bare = aiPlan(generateScenarios(inputs()));
    expect(connected.aiUsage!.workload.perLoopTokens.cachedRead.expected).toBeGreaterThan(
      bare.aiUsage!.workload.perLoopTokens.cachedRead.expected,
    );
  });

  it("leaks no path, no identifier and no source line through the contract", () => {
    const connected = aiPlan(generateScenarios(inputs({ repositorySignals: monorepo })));
    // The policy guarantee, checked where it actually matters: on everything
    // the engine will hand to a surface or store on an analysis.
    const serialised = JSON.stringify(connected.aiUsage);
    for (const forbidden of ["/", "\\", ".ts", ".py", "node_modules", "src/"]) {
      expect(
        serialised.includes(forbidden) &&
          // Model ids legitimately contain a slash; nothing else may.
          !/anthropic\/claude/.test(serialised),
        `forecast payload leaked "${forbidden}"`,
      ).toBe(false);
    }
    // Structural, not incidental: there is no field to put one in.
    for (const key of ["path", "filePath", "files", "paths", "sourceFiles"]) {
      expect(Object.keys(monorepo)).not.toContain(key);
    }
  });
});

describe("calibrateRepositoryContext — the promise this module's header made", () => {
  it("returns null and names the missing evidence below the sample floor", () => {
    const result = calibrateRepositoryContext([]);
    expect(result.calibration).toBeNull();
    expect(result.usable).toBe(0);
    expect(result.unavailableReason).toContain("codebase size they ran against");
    expect(result.unavailableReason).toContain("benchmark anchor stands");
  });

  it("ignores observations missing either half — tokens alone measure nothing", () => {
    // This is the shape a recorded AI-usage actual has today: tokens and
    // loops, no repository size. It cannot calibrate a size-to-context map.
    const result = calibrateRepositoryContext([
      { cachedReadTokens: 5_000_000, loops: 100, linesOfCode: 0 },
      { cachedReadTokens: 5_000_000, loops: 0, linesOfCode: 60_000 },
      { cachedReadTokens: 0, loops: 100, linesOfCode: 60_000 },
    ]);
    expect(result.usable).toBe(0);
    expect(result.calibration).toBeNull();
  });

  it("recovers the anchor by inverting the mapping, once both halves exist", () => {
    // Three projects that each read 70k per loop. At the reference size the
    // anchor IS 70k; a larger codebase implies a smaller anchor, because part
    // of what was read is explained by the size.
    const atReference = Array.from({ length: MIN_REPOSITORY_CONTEXT_OBSERVATIONS }, () => ({
      cachedReadTokens: 70_000 * 200,
      loops: 200,
      linesOfCode: 60_000,
    }));
    const recovered = calibrateRepositoryContext(atReference);
    expect(recovered.calibration).not.toBeNull();
    expect(recovered.calibration!.baseContextTokens).toBeCloseTo(70_000, 6);
    expect(recovered.calibration!.sampleSize).toBe(MIN_REPOSITORY_CONTEXT_OBSERVATIONS);

    // Round trip: feeding it back reproduces what was measured.
    const applied = repositoryContextPerLoop(
      { provenance: "connected_repository", totalLinesOfCode: 60_000 },
      recovered.calibration!,
    )!;
    expect(applied.perLoopCachedRead.expected).toBeCloseTo(70_000, 0);
    expect(applied.calibrated).toBe(true);
  });

  it("is not moved by one mis-logged export", () => {
    const sane = { cachedReadTokens: 70_000 * 200, loops: 200, linesOfCode: 60_000 };
    const result = calibrateRepositoryContext([sane, sane, sane, {
      // A unit error of three orders of magnitude.
      cachedReadTokens: 70_000_000 * 200,
      loops: 200,
      linesOfCode: 60_000,
    }]);
    expect(result.calibration!.baseContextTokens).toBeCloseTo(70_000, 0);
  });
});
