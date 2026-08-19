/**
 * The seven stages, tested ONE AT A TIME.
 *
 * That is the point of the restructure and so it is the point of this file:
 * before it, testing what Layer 1 thought about a repository meant running the
 * whole workload inference and reading a token total back out. Every test here
 * calls a single stage with a single input.
 *
 * The companion file, `layer1.invariance.test.ts`, is the other half: it pins
 * the stages against the finished workload so a change here cannot quietly
 * become a change to a published number.
 */
import { describe, expect, it } from "vitest";

import { DEFAULT_AI_USAGE_BENCHMARKS } from "../ai-usage";
import type { RepositorySignals } from "../repo-signals";
import type { Assignment, WorkPacket } from "../types";
import {
  aiAssignedPacketIds,
  assertLayer1Integrity,
  assertPipelineIntegrity,
  classifyAiSuitability,
  classifyProject,
  classifyRepository,
  classifyTaskType,
  deriveAgentIntensity,
  deriveEngineeringEffort,
  deriveTokenBurn,
  fact,
  isCompanySpecificProvenance,
  isMeasuredProvenance,
  LAYER1_PROVENANCE,
  LAYER1_STAGES,
  layer1ProvenanceForOrigin,
  meanComplexityBand,
  planAiExecution,
  pointRange,
  runLayer1Pipeline,
  weakerProvenance,
  type Layer1Fact,
} from "./index";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function packet(id: string, effortExpected: number, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "feature",
    effortHours: {
      optimistic: Math.round((effortExpected / 1.4) * 100) / 100,
      expected: effortExpected,
      pessimistic: Math.round(effortExpected * 1.4 * 100) / 100,
    },
    aiSuitability: 0.7,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
    ...overrides,
  };
}

const ai = (packetId: string, share = 1): Assignment => ({
  packetId,
  resourceRef: "ai",
  share,
  executionMode: "ai_generation",
});
const human = (packetId: string, share = 1): Assignment => ({
  packetId,
  resourceRef: "eng",
  share,
  executionMode: "human",
});

const SIGNALS: RepositorySignals = {
  provenance: "fixture",
  capturedAt: "2026-08-03",
  totalLinesOfCode: 600_000,
  sourceFileCount: 4_000,
  linesOfCodeByLanguage: { typescript: 400_000, python: 150_000, sql: 50_000 },
  packageCount: 12,
  deployableServiceCount: 4,
  monorepo: true,
  dependencyCount: 320,
  testFileCount: 1_600,
  testCoverage: 0.72,
  dependencyDepth: 5,
  changeSurfaceFileCount: 60,
};

function pipelineInputs(overrides: Record<string, unknown> = {}) {
  const packets = Array.from({ length: 8 }, (_, i) => packet(`p${i + 1}`, 50));
  return {
    templateId: "ai_heavy",
    packets,
    assignments: packets.map((p) => ai(p.id)),
    durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
    agentQuantity: 4,
    benchmarks: DEFAULT_AI_USAGE_BENCHMARKS,
    modelId: "anthropic/claude-sonnet-5",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// The provenance vocabulary and its guard
// ---------------------------------------------------------------------------

describe("provenance vocabulary", () => {
  it("derives companySpecific and measured from provenance, never by hand", () => {
    expect(LAYER1_PROVENANCE).toHaveLength(7);
    for (const provenance of LAYER1_PROVENANCE) {
      const f = fact({
        key: `k.${provenance}`,
        label: "x",
        unit: "",
        category: "x",
        provenance,
        source: "a source",
        basis: "a basis long enough to be a real explanation",
        ...(provenance === "company_history" ? { sampleSize: 4 } : {}),
        ...(provenance === "unavailable" ? { unavailableReason: "nothing exists" } : {}),
      });
      expect(f.companySpecific).toBe(isCompanySpecificProvenance(provenance));
      expect(f.measured).toBe(isMeasuredProvenance(provenance));
    }
    // A backlog estimate is company-specific and is NOT a measurement.
    expect(isCompanySpecificProvenance("customer_data")).toBe(true);
    expect(isMeasuredProvenance("customer_data")).toBe(false);
    // A benchmark is neither.
    expect(isCompanySpecificProvenance("benchmark")).toBe(false);
    expect(isMeasuredProvenance("benchmark")).toBe(false);
  });

  it("REJECTS a benchmark labelled company history, in both directions", () => {
    // A measurement with no sample behind it: exactly what a relabelled
    // benchmark looks like.
    const noSample: Layer1Fact = fact({
      key: "burn.rate",
      label: "Measured burn",
      unit: "tokens per agent-hour",
      range: pointRange(500_000),
      provenance: "company_history",
      source: "this company's recorded outcomes",
      basis: "a basis long enough to be a real explanation",
    });
    expect(assertLayer1Integrity([noSample]).join(" ")).toMatch(/names no sample size/);

    // ...and a benchmark quoting observations it never made.
    const fakeSample: Layer1Fact = fact({
      key: "burn.rate",
      label: "Benchmark burn",
      unit: "tokens per agent-hour",
      range: pointRange(500_000),
      provenance: "benchmark",
      source: "engine benchmark",
      basis: "a basis long enough to be a real explanation",
      sampleSize: 12,
    });
    expect(assertLayer1Integrity([fakeSample]).join(" ")).toMatch(/has no observations behind it/);

    // The same fact with its sample named passes.
    expect(
      assertLayer1Integrity([
        fact({ ...noSample, sampleSize: 3 } as Omit<Layer1Fact, "companySpecific" | "measured">),
      ]),
    ).toEqual([]);
  });

  it("catches a hand-set flag that contradicts its own provenance", () => {
    const forged: Layer1Fact = {
      ...fact({
        key: "x.y",
        label: "x",
        unit: "",
        category: "x",
        provenance: "benchmark",
        source: "engine benchmark",
        basis: "a basis long enough to be a real explanation",
      }),
      companySpecific: true,
      measured: true,
    };
    const problems = assertLayer1Integrity([forged]).join(" ");
    expect(problems).toMatch(/must never be presented as company-specific/);
    expect(problems).toMatch(/claims measured=true/);
  });

  it("requires a reason for unavailable, a source and basis for everything else, and one of range/category", () => {
    expect(
      assertLayer1Integrity([
        {
          key: "a",
          label: "a",
          unit: "",
          category: "x",
          provenance: "unavailable",
          source: "",
          basis: "",
          companySpecific: false,
          measured: false,
        },
      ]).join(" "),
    ).toMatch(/gives no reason/);

    expect(
      assertLayer1Integrity([
        fact({
          key: "b",
          label: "b",
          unit: "",
          category: "x",
          provenance: "benchmark",
          source: "x",
          basis: "short",
        }),
      ]).join(" "),
    ).toMatch(/names no source|gives no explanation/);

    const both = fact({
      key: "c",
      label: "c",
      unit: "h",
      range: pointRange(1),
      category: "x",
      provenance: "benchmark",
      source: "engine benchmark",
      basis: "a basis long enough to be a real explanation",
    });
    expect(assertLayer1Integrity([both]).join(" ")).toMatch(/not both/);
  });

  it("catches duplicate keys and out-of-order ranges", () => {
    const one = fact({
      key: "dup",
      label: "x",
      unit: "h",
      range: pointRange(1),
      provenance: "benchmark",
      source: "engine benchmark",
      basis: "a basis long enough to be a real explanation",
    });
    expect(assertLayer1Integrity([one, one]).join(" ")).toMatch(/emitted twice/);

    const backwards = fact({
      key: "backwards",
      label: "x",
      unit: "h",
      range: { optimistic: 5, expected: 2, pessimistic: 1 },
      provenance: "benchmark",
      source: "engine benchmark",
      basis: "a basis long enough to be a real explanation",
    });
    expect(assertLayer1Integrity([backwards]).join(" ")).toMatch(/out of order/);
  });

  it("maps every driver origin onto a provenance, and never upgrades one", () => {
    expect(layer1ProvenanceForOrigin("measured_provider_data")).toBe("company_history");
    expect(layer1ProvenanceForOrigin("connected_repository")).toBe("repository_metadata");
    expect(layer1ProvenanceForOrigin("workspace_configuration")).toBe("customer_data");
    // The one that matters: a benchmark this company's outcomes ADJUSTED is
    // still a benchmark, not company history.
    expect(layer1ProvenanceForOrigin("calibrated_benchmark")).toBe("benchmark");
    expect(layer1ProvenanceForOrigin("generic_benchmark")).toBe("benchmark");
    expect(layer1ProvenanceForOrigin("unresolved")).toBe("unavailable");
  });

  it("takes the weaker provenance when sources are mixed", () => {
    expect(weakerProvenance("customer_data", "project_class_default")).toBe(
      "project_class_default",
    );
    expect(weakerProvenance("repository_metadata", "company_history")).toBe("company_history");
    expect(weakerProvenance("benchmark", "benchmark")).toBe("benchmark");
  });
});

// ---------------------------------------------------------------------------
// Stage 1 — project classification
// ---------------------------------------------------------------------------

describe("stage 1: project classification", () => {
  it("reads complexity from profiled review intensity, with the engine default landing in medium", () => {
    const packets = [packet("p1", 10), packet("p2", 10)];
    const all = new Set(["p1", "p2"]);
    expect(meanComplexityBand(packets, all)).toBe("medium");
    expect(
      meanComplexityBand(
        [packet("p1", 10, { reviewIntensity: 0.1 }), packet("p2", 10, { reviewIntensity: 0.1 })],
        all,
      ),
    ).toBe("simple");
    expect(
      meanComplexityBand(
        [packet("p1", 10, { reviewIntensity: 0.8 }), packet("p2", 10, { reviewIntensity: 0.8 })],
        all,
      ),
    ).toBe("complex");
    // An empty set is "medium", not a crash and not "simple".
    expect(meanComplexityBand(packets, new Set())).toBe("medium");
  });

  it("routes free-form categories onto task types, and says when it recognised nothing", () => {
    expect(classifyTaskType(packet("a", 1, { category: "qa-automation" }))).toEqual({
      type: "testing",
      recognised: true,
    });
    expect(classifyTaskType(packet("a", 1, { category: "hotfix" }))).toEqual({
      type: "debugging",
      recognised: true,
    });
    expect(classifyTaskType(packet("a", 1, { category: "platform" }))).toEqual({
      type: "architecture",
      recognised: true,
    });
    // "backend" is not a kind of work; it falls through to implementation and
    // says so rather than pretending it was recognised.
    expect(classifyTaskType(packet("a", 1, { category: "backend" }))).toEqual({
      type: "implementation",
      recognised: false,
    });
  });

  it("names the archetype from where the effort is, and refuses to name one when nothing is recognised", () => {
    const security = classifyProject({
      packets: [
        packet("p1", 100, { securitySensitivity: "high" }),
        packet("p2", 10, { category: "docs" }),
      ],
      aiPacketIds: new Set(["p2"]),
    });
    expect(security.archetype).toBe("security_and_compliance");
    expect(security.sensitivity.max).toBe("high");
    expect(security.sensitivity.policySensitiveItemCount).toBe(1);

    const quality = classifyProject({
      packets: [packet("p1", 100, { category: "testing" }), packet("p2", 10)],
      aiPacketIds: new Set(["p1"]),
    });
    expect(quality.archetype).toBe("quality_and_defects");

    const unknown = classifyProject({
      packets: [packet("p1", 10, { category: "backend" })],
      aiPacketIds: new Set(["p1"]),
    });
    expect(unknown.archetype).toBe("unclassified");
    const archetypeFact = unknown.facts.find((f) => f.key === "project.archetype")!;
    expect(archetypeFact.provenance).toBe("project_class_default");
  });

  it("measures dependency depth over IN-PLAN links only", () => {
    const chain = classifyProject({
      packets: [
        packet("p1", 10),
        packet("p2", 10, { dependencies: ["p1"] }),
        packet("p3", 10, { dependencies: ["p2"] }),
        packet("p4", 10, { dependencies: ["p3"] }),
        // A reference outside the plan is not a chain this plan sequences.
        packet("p5", 10, { dependencies: ["not-in-this-plan"] }),
      ],
      aiPacketIds: new Set(["p1"]),
    });
    expect(chain.dependencies.maxDepth).toBe(4);
    expect(chain.dependencies.structure).toBe("deep_chain");
    expect(chain.dependencies.dependentItemShare).toBeCloseTo(3 / 5, 10);

    const flat = classifyProject({
      packets: [packet("p1", 10), packet("p2", 10)],
      aiPacketIds: new Set(["p1"]),
    });
    expect(flat.dependencies.structure).toBe("independent");
  });

  it("reports review, approval and stakeholder work as unavailable rather than zero", () => {
    const project = classifyProject({
      packets: [packet("p1", 10)],
      aiPacketIds: new Set(["p1"]),
    });
    const f = project.facts.find((x) => x.key === "project.reviewApprovalStakeholderWork")!;
    expect(f.provenance).toBe("unavailable");
    expect(f.unavailableReason).toMatch(/review chains/);
  });
});

// ---------------------------------------------------------------------------
// Stage 2 — repository classification
// ---------------------------------------------------------------------------

describe("stage 2: repository classification", () => {
  it("classifies a connected repository across every axis it is given", () => {
    const repo = classifyRepository(SIGNALS);
    expect(repo.known).toBe(true);
    expect(repo.scale).toBe("large");
    expect(repo.linesOfCode).toBe(600_000);
    expect(repo.sourceFileCount).toBe(4_000);
    expect(repo.languageMix[0]).toEqual({ language: "typescript", share: 400_000 / 600_000 });
    expect(repo.packageCount).toBe(12);
    expect(repo.deployableServiceCount).toBe(4);
    expect(repo.monorepoComplexity).toBe("few_packages");
    expect(repo.dependencyCount).toBe(320);
    expect(repo.testDensity).toBeCloseTo(0.4, 10);
    expect(repo.testCoverage).toBe(0.72);
    expect(repo.changeSurfaceFileCount).toBe(60);
    expect(repo.changeSurface).toBe("moderate");
    expect(repo.contextPerLoop).not.toBeNull();
  });

  it("consumes repo-signals rather than re-deriving it: context per loop is what that module returns", () => {
    const repo = classifyRepository(SIGNALS);
    // A large monorepo carries more context per loop than the flat benchmark.
    expect(repo.contextPerLoop!.perLoopCachedRead.expected).toBeGreaterThan(50_000);
    const contextFact = repo.facts.find((f) => f.key === "repository.contextPerLoop")!;
    expect(contextFact.range).toEqual(repo.contextPerLoop!.perLoopCachedRead);
    expect(contextFact.provenance).toBe("repository_metadata");
    expect(contextFact.measured).toBe(true);
    expect(contextFact.asOf).toBe("2026-08-03");
  });

  it("says UNAVAILABLE, not average, when no repository is known", () => {
    for (const signals of [undefined, { provenance: "unavailable" } as RepositorySignals]) {
      const repo = classifyRepository(signals);
      expect(repo.known).toBe(false);
      expect(repo.scale).toBe("unknown");
      expect(repo.contextPerLoop).toBeNull();
      const unavailable = repo.facts.filter((f) => f.provenance === "unavailable");
      // Every axis, not just the size: language mix, structure, tests,
      // dependencies and change surface are all reported as not known.
      expect(unavailable.length).toBe(repo.facts.length);
      for (const f of unavailable) expect(f.unavailableReason!.length).toBeGreaterThan(20);
    }
  });

  it("reports the change surface as unavailable even on a connected repository that omits it", () => {
    const repo = classifyRepository({ ...SIGNALS, changeSurfaceFileCount: null });
    expect(repo.changeSurface).toBe("unknown");
    const f = repo.facts.find((x) => x.key === "repository.changeSurface")!;
    expect(f.provenance).toBe("unavailable");
    expect(f.unavailableReason).toMatch(/TOTAL consumption/);
  });
});

// ---------------------------------------------------------------------------
// Stage 3 — engineering effort
// ---------------------------------------------------------------------------

describe("stage 3: engineering effort", () => {
  const project = () =>
    classifyProject({
      packets: [packet("p1", 40), packet("p2", 60)],
      aiPacketIds: new Set(["p1"]),
    });

  it("share-weights the plan total and carries the backlog's OWN band for the AI part", () => {
    const packets = [packet("p1", 40), packet("p2", 60)];
    const assignments = [ai("p1", 0.5), human("p1", 0.5), human("p2")];
    const effort = deriveEngineeringEffort({
      packets,
      assignments,
      aiPacketIds: aiAssignedPacketIds(assignments),
      project: project(),
      repository: classifyRepository(undefined),
    });
    expect(effort.totalEffortHours).toBeCloseTo(40 * 0.5 + 40 * 0.5 + 60, 10);
    expect(effort.aiAssignedEffort.expected).toBeCloseTo(20, 10);
    expect(effort.aiAssignedEffort.optimistic).toBeCloseTo(packets[0].effortHours.optimistic * 0.5, 10);
    expect(effort.aiAssignedEffort.pessimistic).toBeCloseTo(
      packets[0].effortHours.pessimistic * 0.5,
      10,
    );
    expect(effort.effortByPacket.get("p1")).toEqual({ ai: 20, human: 20 });
    expect(effort.effortByPacket.get("p2")).toEqual({ ai: 0, human: 60 });
  });

  it("SAYS WHICH ROUTE produced the hours, and labels a mix by its weakest member", () => {
    const run = (provenance: WorkPacket["effortProvenance"] | undefined, second = provenance) => {
      const packets = [
        packet("p1", 40, provenance ? { effortProvenance: provenance } : {}),
        packet("p2", 60, second ? { effortProvenance: second } : {}),
      ];
      const assignments = [ai("p1"), ai("p2")];
      return deriveEngineeringEffort({
        packets,
        assignments,
        aiPacketIds: aiAssignedPacketIds(assignments),
        project: project(),
        repository: classifyRepository(undefined),
      });
    };

    const declared = run("declared");
    expect(declared.source).toBe("backlog_estimates");
    expect(declared.provenanceMix.trustworthyEffortShare).toBe(1);
    expect(declared.facts[0].provenance).toBe("customer_data");

    const pointed = run("story_points");
    expect(pointed.source).toBe("backlog_estimates");
    expect(pointed.facts[0].provenance).toBe("customer_data");

    const defaulted = run("default");
    expect(defaulted.source).toBe("engine_default");
    expect(defaulted.provenanceMix.trustworthyEffortShare).toBe(0);
    expect(defaulted.facts[0].provenance).toBe("project_class_default");

    // Mixed: 40% of the hours are declared and 60% are engine defaults. The
    // label takes the weaker of the two, deliberately.
    const mixed = run("declared", "default");
    expect(mixed.source).toBe("backlog_estimates_partial");
    expect(mixed.provenanceMix.trustworthyEffortShare).toBeCloseTo(0.4, 10);
    expect(mixed.facts[0].provenance).toBe("project_class_default");
    expect(mixed.facts[0].basis).toMatch(/weaker of the two/);

    // Hours with no recorded origin cannot be shown to be the customer's.
    const unstated = run(undefined);
    expect(unstated.source).toBe("unstated");
    expect(unstated.facts[0].provenance).toBe("project_class_default");
  });

  it("names what an independent prediction would need, and produces none", () => {
    const packets = [packet("p1", 40, { effortProvenance: "default", reviewIntensity: 0.8 })];
    const assignments = [ai("p1")];
    const effort = deriveEngineeringEffort({
      packets,
      assignments,
      aiPacketIds: aiAssignedPacketIds(assignments),
      project: classifyProject({ packets, aiPacketIds: new Set(["p1"]) }),
      repository: classifyRepository(SIGNALS),
    });
    expect(effort.independentPrediction.predictedHours).toBeNull();
    // The four readings such a prediction would be built from are all present.
    expect(effort.independentPrediction.inputsAvailable).toEqual({
      complexity: "complex",
      dependencyStructure: "independent",
      changeSurface: "moderate",
      testDensity: 0.4,
    });
    const f = effort.facts.find((x) => x.key === "effort.independentPrediction")!;
    expect(f.provenance).toBe("unavailable");
    expect(f.unavailableReason).toMatch(/nothing in this system calibrates hours/);
  });
});

// ---------------------------------------------------------------------------
// Stage 4 — AI suitability
// ---------------------------------------------------------------------------

describe("stage 4: AI suitability", () => {
  function suitability(packets: WorkPacket[], assignments: Assignment[]) {
    const aiPacketIds = aiAssignedPacketIds(assignments);
    const project = classifyProject({ packets, aiPacketIds });
    const effort = deriveEngineeringEffort({
      packets,
      assignments,
      aiPacketIds,
      project,
      repository: classifyRepository(undefined),
    });
    return classifyAiSuitability({ packets, assignments, aiPacketIds, project, effort });
  }

  it("classifies each item as perform / assist / cannot, with no invented threshold", () => {
    const packets = [
      packet("p1", 40),
      packet("p2", 40, { securitySensitivity: "high" }),
      packet("p3", 20, { securitySensitivity: "low" }),
    ];
    const assignments = [ai("p1"), human("p2"), human("p3")];
    const result = suitability(packets, assignments);

    const byId = new Map(result.tasks.map((t) => [t.packetId, t]));
    // Given to an agent by the plan.
    expect(byId.get("p1")!.capability).toBe("can_perform");
    // Human-owned AND policy-sensitive: policy answers, not a suitability score.
    expect(byId.get("p2")!.capability).toBe("cannot_perform");
    expect(byId.get("p2")!.reason).toMatch(/policy gate/);
    // Human-owned and nothing forbids assistance.
    expect(byId.get("p3")!.capability).toBe("can_assist");

    expect(result.capabilityShares.can_perform).toBeCloseTo(40 / 100, 10);
    expect(result.capabilityShares.cannot_perform).toBeCloseTo(40 / 100, 10);
    expect(result.capabilityShares.can_assist).toBeCloseTo(20 / 100, 10);
  });

  it("reports the AI-addressable share the PLAN realised, item count included", () => {
    const packets = [packet("p1", 40), packet("p2", 60)];
    const assignments = [ai("p1"), ai("p2", 0.5), human("p2", 0.5)];
    const result = suitability(packets, assignments);
    // 40 + 30 of 100 expected hours.
    expect(result.addressableShare).toBeCloseTo(0.7, 10);
    expect(result.aiItemCount).toBe(2);
    expect(result.aiEffortHours).toBeCloseTo(70, 10);
  });

  it("says plainly that review, approval and stakeholder work is not in its input", () => {
    const packets = [packet("p1", 40)];
    const result = suitability(packets, [ai("p1")]);
    const f = result.facts.find((x) => x.key === "suitability.reviewApprovalStakeholder")!;
    expect(f.provenance).toBe("unavailable");
    expect(f.unavailableReason).toMatch(/not expressible as work packets/);
    for (const type of ["review", "approval", "stakeholder"] as const) {
      expect(result.byTaskType[type]).toEqual({
        can_perform: 0,
        can_assist: 0,
        cannot_perform: 0,
      });
    }
  });
});

// ---------------------------------------------------------------------------
// Stage 5 — AI execution plan
// ---------------------------------------------------------------------------

describe("stage 5: AI execution plan", () => {
  const base = {
    templateId: "ai_heavy",
    agentQuantity: 4,
    durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
    benchmarks: DEFAULT_AI_USAGE_BENCHMARKS,
    modelId: "anthropic/claude-sonnet-5",
  };

  it("caps concurrency at the engine benchmark and says when it bit", () => {
    const uncapped = planAiExecution(base);
    expect(uncapped.concurrentAgents).toBe(4);
    expect(uncapped.concurrencyCapped).toBe(false);

    const capped = planAiExecution({ ...base, agentQuantity: 9 });
    expect(capped.staffedAgents).toBe(9);
    expect(capped.concurrentAgents).toBe(DEFAULT_AI_USAGE_BENCHMARKS.maxConcurrentAgents);
    expect(capped.concurrencyCapped).toBe(true);
    const f = capped.facts.find((x) => x.key === "execution.concurrentAgents")!;
    expect(f.provenance).toBe("benchmark");

    // Never below one, whatever the staffing says.
    expect(planAiExecution({ ...base, agentQuantity: 0 }).concurrentAgents).toBe(1);
  });

  it("computes the schedule's capacity and labels it INFORMATION, never a cap", () => {
    const plan = planAiExecution(base);
    expect(plan.workingDays).toBe(25);
    expect(plan.calendarCapacityHours).toBe(4 * 8 * 25);
    const f = plan.facts.find((x) => x.key === "execution.scheduleCapacity")!;
    expect(f.basis).toMatch(/never a cap/);
  });

  it("distinguishes sustained from scaled, and reports the single review shape it can express", () => {
    expect(planAiExecution(base).workflowType).toBe("sustained_agent_delivery");
    expect(planAiExecution({ ...base, templateId: "balanced_hybrid" }).strategy).toBe("scaled");
    const f = planAiExecution(base).facts.find((x) => x.key === "execution.reviewHandoff")!;
    expect(f.basis).toMatch(/cannot express any other handoff shape/);
  });

  it("reports an unconfigured model as unavailable, not as a default", () => {
    const plan = planAiExecution({ ...base, modelId: undefined });
    expect(plan.modelMix).toEqual([{ modelId: "unknown-model", share: 1 }]);
    const f = plan.facts.find((x) => x.key === "execution.modelMix")!;
    expect(f.provenance).toBe("unavailable");
  });
});

// ---------------------------------------------------------------------------
// Stage 6 — agent intensity
// ---------------------------------------------------------------------------

describe("stage 6: agent intensity", () => {
  const base = {
    benchmarks: DEFAULT_AI_USAGE_BENCHMARKS,
    aiAssignedEffort: { optimistic: 300, expected: 400, pessimistic: 560 },
    aiItemCount: 8,
    concurrentAgents: 4,
    calendarCapacityHours: 800,
  };

  it("multiplies AI effort by the operating-hours benchmark", () => {
    const intensity = deriveAgentIntensity(base);
    expect(intensity.agentHoursPerEffortHour).toEqual(
      DEFAULT_AI_USAGE_BENCHMARKS.agentHoursPerEffortHour,
    );
    expect(intensity.workDrivenAgentHours).toBe(800);
    expect(intensity.agentHours).toBe(800);
    expect(intensity.perItemFloorApplied).toBe(false);
    expect(intensity.executionDays).toBeCloseTo(800 / (4 * 8), 10);
  });

  it("floors at one operating hour per AI item when the effort estimate would imply less", () => {
    const intensity = deriveAgentIntensity({
      ...base,
      aiAssignedEffort: { optimistic: 0, expected: 0.5, pessimistic: 1 },
      aiItemCount: 8,
    });
    expect(intensity.agentHours).toBe(8);
    expect(intensity.perItemFloorApplied).toBe(true);
    expect(intensity.agentHoursRange.optimistic).toBe(8);
    expect(intensity.facts.find((f) => f.key === "intensity.agentHours")!.basis).toMatch(
      /floor of 1 agent hour/,
    );
  });

  it("combines the backlog's effort spread with the population band IN QUADRATURE, not by chaining", () => {
    const intensity = deriveAgentIntensity(base);
    const chained = {
      low: (300 / 400) * (1.2 / 2),
      high: (560 / 400) * (4 / 2),
    };
    // Quadrature is strictly narrower than chaining the extremes.
    expect(intensity.agentHoursRange.optimistic / 800).toBeGreaterThan(chained.low);
    expect(intensity.agentHoursRange.pessimistic / 800).toBeLessThan(chained.high);
    expect(intensity.agentHoursRange.expected).toBe(800);
  });

  it("reports the schedule as short WITHOUT reducing the hours", () => {
    const tight = deriveAgentIntensity({ ...base, calendarCapacityHours: 100 });
    expect(tight.exceedsCalendarCapacity).toBe(true);
    expect(tight.agentHours).toBe(800);
    expect(tight.facts.find((f) => f.key === "intensity.scheduleFeasibility")!.basis).toMatch(
      /does not make the work cheaper/,
    );
  });

  it("keeps the conditioning model visible AS UNAPPLIED rather than absent", () => {
    const f = deriveAgentIntensity(base).facts.find(
      (x) => x.key === "intensity.agentHoursPerEffortHour",
    )!;
    expect(f.provenance).toBe("benchmark");
    expect(f.companySpecific).toBe(false);
    expect(f.notApplied).toMatch(/did not reduce forecast error/);
  });

  it("honours a Layer-3 cap and records that it fired", () => {
    const capped = deriveAgentIntensity({ ...base, revision: { maxAgentHours: 500 } });
    expect(capped.agentHours).toBe(500);
    expect(capped.capApplied).toBe(true);
    expect(capped.facts.some((f) => f.key === "intensity.validationCap")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Stage 7 — token burn
// ---------------------------------------------------------------------------

describe("stage 7: token burn", () => {
  const base = {
    benchmarks: DEFAULT_AI_USAGE_BENCHMARKS,
    complexityBand: "medium" as const,
    repositoryContext: null,
  };

  it("splits burn per active agent-hour into five disjoint categories that sum to the total", () => {
    const burn = deriveTokenBurn(base);
    expect(burn.loopsPerHour).toBe(8);
    const b = burn.burnPerAgentHour;
    expect(b.freshInput + b.cachedRead + b.cacheWrite + b.tool + b.output).toBeCloseTo(b.total, 6);
    // Cached context is the largest single term, as the module says it is.
    expect(b.cachedRead).toBeGreaterThan(b.freshInput);
    expect(b.cachedRead).toBeGreaterThan(b.tool);
    // ...and burn lands inside the validated sustained band.
    expect(b.total).toBeGreaterThan(300_000);
    expect(b.total).toBeLessThan(900_000);
  });

  it("selects the loop rate from complexity: complex work runs fewer, longer loops", () => {
    expect(deriveTokenBurn({ ...base, complexityBand: "simple" }).loopsPerHour).toBe(10);
    expect(deriveTokenBurn({ ...base, complexityBand: "complex" }).loopsPerHour).toBe(6);
  });

  it("lets the repository SIZE the cached-read term and nothing else", () => {
    const repo = classifyRepository(SIGNALS);
    const sized = deriveTokenBurn({ ...base, repositoryContext: repo.contextPerLoop });
    const flat = deriveTokenBurn(base);
    expect(sized.repositorySized).toBe(true);
    expect(sized.perLoopTokens.cachedRead).toEqual(repo.contextPerLoop!.perLoopCachedRead);
    // Cache writes follow cached reads by construction; the other three do not
    // move at all.
    expect(sized.perLoopTokens.uncachedInput).toEqual(flat.perLoopTokens.uncachedInput);
    expect(sized.perLoopTokens.tool).toEqual(flat.perLoopTokens.tool);
    expect(sized.perLoopTokens.output).toEqual(flat.perLoopTokens.output);
    expect(sized.perLoopTokens.cacheWrite.expected).toBeCloseTo(
      sized.perLoopTokens.cachedRead.expected * 0.12,
      6,
    );
    const f = sized.facts.find((x) => x.key === "burn.cachedContextPerLoop")!;
    expect(f.provenance).toBe("repository_metadata");
  });

  it("calibrates the LEVEL to a measured burn while the repository keeps setting the SHAPE", () => {
    const repo = classifyRepository(SIGNALS);
    const calibrated = deriveTokenBurn({
      ...base,
      repositoryContext: repo.contextPerLoop,
      calibration: { tokensPerAgentHour: 400_000, sampleSize: 5 },
    });
    expect(calibrated.calibration.applied).toBe(true);
    // The measured rate is reproduced exactly.
    expect(calibrated.burnPerAgentHour.total).toBeCloseTo(400_000, 6);
    // ...and the repository-set proportions survive the rescale.
    const uncalibrated = deriveTokenBurn({ ...base, repositoryContext: repo.contextPerLoop });
    expect(
      calibrated.perLoopTokens.cachedRead.expected / calibrated.perLoopTokens.tool.expected,
    ).toBeCloseTo(
      uncalibrated.perLoopTokens.cachedRead.expected / uncalibrated.perLoopTokens.tool.expected,
      10,
    );
  });

  it("labels a calibration WITHOUT a sample size as this workspace's data, not as measured history", () => {
    const withSample = deriveTokenBurn({
      ...base,
      calibration: { tokensPerAgentHour: 400_000, sampleSize: 3 },
    });
    const target = withSample.facts.find((f) => f.key === "burn.calibrationTarget")!;
    expect(target.provenance).toBe("company_history");
    expect(target.measured).toBe(true);
    expect(target.sampleSize).toBe(3);

    const withoutSample = deriveTokenBurn({
      ...base,
      calibration: { tokensPerAgentHour: 400_000 },
    });
    const weaker = withoutSample.facts.find((f) => f.key === "burn.calibrationTarget")!;
    expect(weaker.provenance).toBe("customer_data");
    expect(weaker.measured).toBe(false);
    expect(weaker.basis).toMatch(/cannot show this is measured history/);
    // Either way the rate calibrates the burn — the difference is the LABEL.
    expect(withoutSample.burnPerAgentHour.total).toBeCloseTo(
      withSample.burnPerAgentHour.total,
      6,
    );
    // ...and both pass the guard, which is the whole point of the split.
    expect(assertLayer1Integrity(withSample.facts)).toEqual([]);
    expect(assertLayer1Integrity(withoutSample.facts)).toEqual([]);
  });

  it("applies iterations to non-cached components only, and floors them when validation says so", () => {
    const burn = deriveTokenBurn(base);
    const it = burn.iterationMultiplier.expected;
    expect(it).toBeCloseTo(1.3 * 1.12, 10);
    expect(burn.burnPerAgentHour.cachedRead).toBeCloseTo(
      burn.perLoopTokens.cachedRead.expected * burn.loopsPerHour,
      6,
    );
    expect(burn.burnPerAgentHour.freshInput).toBeCloseTo(
      burn.perLoopTokens.uncachedInput.expected * it * burn.loopsPerHour,
      6,
    );

    const floored = deriveTokenBurn({
      ...base,
      benchmarks: {
        ...DEFAULT_AI_USAGE_BENCHMARKS,
        retryDebugMultiplier: { optimistic: 1, expected: 1, pessimistic: 1 },
        reviewIterationMultiplier: { optimistic: 1, expected: 1, pessimistic: 1 },
      },
      revision: { minIterationMultiplier: 1.15 },
    });
    expect(floored.iterationsFloored).toBe(true);
    expect(floored.iterationMultiplier.expected).toBeCloseTo(1.15, 10);
  });
});

// ---------------------------------------------------------------------------
// The pipeline
// ---------------------------------------------------------------------------

describe("the pipeline", () => {
  it("runs seven stages, in order, each predicting something", () => {
    const result = runLayer1Pipeline(pipelineInputs());
    expect(result.stages.map((s) => s.stage)).toEqual([...LAYER1_STAGES]);
    expect(result.stages.map((s) => s.order)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const stage of result.stages) expect(stage.facts.length).toBeGreaterThan(0);
    expect(result.facts.length).toBe(result.stages.reduce((n, s) => n + s.facts.length, 0));
  });

  it("emits no structural defects on any shape the engine can produce", () => {
    const packets = [
      packet("p1", 50, { effortProvenance: "declared", category: "backend" }),
      packet("p2", 30, { securitySensitivity: "high", category: "auth" }),
      packet("p3", 20, { category: "testing", dependencies: ["p1"], reviewIntensity: 0.9 }),
    ];
    const shapes = [
      pipelineInputs(),
      pipelineInputs({ repositorySignals: SIGNALS }),
      pipelineInputs({ calibration: { tokensPerAgentHour: 420_000 } }),
      pipelineInputs({ calibration: { tokensPerAgentHour: 420_000, sampleSize: 6 } }),
      pipelineInputs({ modelId: undefined }),
      pipelineInputs({ templateId: "balanced_hybrid", agentQuantity: 12 }),
      pipelineInputs({
        packets,
        assignments: [ai("p1"), human("p2"), ai("p3")],
        repositorySignals: SIGNALS,
        revision: { burnScale: 1.4, maxAgentHours: 40, minIterationMultiplier: 1.15 },
      }),
    ];
    for (const shape of shapes) {
      const result = runLayer1Pipeline(shape as ReturnType<typeof pipelineInputs>);
      expect(result.problems, JSON.stringify(shape.templateId)).toEqual([]);
    }
  });

  it("reports a missing or duplicated stage as a defect rather than a shorter pipeline", () => {
    const result = runLayer1Pipeline(pipelineInputs());
    const dropped = result.stages.filter((s) => s.stage !== "token_burn");
    expect(assertPipelineIntegrity(dropped).join(" ")).toMatch(/"token_burn" did not run/);
    const duplicated = [...result.stages, result.stages[0]];
    expect(assertPipelineIntegrity(duplicated).join(" ")).toMatch(/runs twice/);
  });

  it("builds facts and readings on first read, and a caller cannot tell", () => {
    const result = runLayer1Pipeline(pipelineInputs({ repositorySignals: SIGNALS }));

    // Same array on every read — a getter that rebuilt would hand two callers
    // two objects and make identity comparisons quietly false.
    expect(result.facts).toBe(result.facts);
    expect(result.problems).toBe(result.problems);
    expect(result.project.facts).toBe(result.project.facts);
    expect(result.project.taskTypeByPacket).toBe(result.project.taskTypeByPacket);
    expect(result.suitability.tasks).toBe(result.suitability.tasks);

    // Enumerable and serialisable, exactly like eager fields: the laziness is
    // a performance property, not a shape change.
    const serialised = JSON.parse(JSON.stringify(result.burn)) as { facts: unknown[] };
    expect(serialised.facts.length).toBe(result.burn.facts.length);
    expect(Object.keys({ ...result.project })).toContain("facts");
    expect(Object.keys({ ...result.project })).toContain("archetype");

    // Reading in a different order changes nothing.
    const fresh = runLayer1Pipeline(pipelineInputs({ repositorySignals: SIGNALS }));
    expect(fresh.problems).toEqual([]);
    expect(fresh.facts.map((f) => f.key)).toEqual(result.facts.map((f) => f.key));
    expect(fresh.suitability.byTaskType).toEqual(result.suitability.byTaskType);
  });

  it("every fact carries a provenance from the closed set, and only measurements claim to be measured", () => {
    const result = runLayer1Pipeline(pipelineInputs({ repositorySignals: SIGNALS }));
    for (const f of result.facts) {
      expect(LAYER1_PROVENANCE).toContain(f.provenance);
      expect(f.measured).toBe(isMeasuredProvenance(f.provenance));
      expect(f.companySpecific).toBe(isCompanySpecificProvenance(f.provenance));
      if (f.measured) expect(f.provenance === "repository_metadata" || f.sampleSize! > 0).toBe(true);
    }
    // With no company history supplied, nothing in the pipeline claims any.
    expect(result.facts.some((f) => f.provenance === "company_history")).toBe(false);
  });
});
