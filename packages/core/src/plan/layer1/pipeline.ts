/**
 * Layer 1, as seven named stages instead of one long function.
 *
 * The chain, and what each link hands the next:
 *
 *   1 project classification    complexity band -> the loop rate (7)
 *                               archetype, task mix, dependencies, sensitivity
 *   2 repository classification per-loop codebase context -> the burn (7)
 *                               size, structure, languages, tests, change surface
 *   3 engineering effort        the AI-assigned effort band -> intensity (6)
 *                               and which route produced those hours
 *   4 AI suitability            the AI-addressable share -> Layer 2's chain
 *                               and per-task perform / assist / cannot
 *   5 AI execution plan         concurrency, active hours, model, review shape
 *                               and what the schedule can hold
 *   6 agent intensity           operating hours per AI effort-hour -> hours
 *   7 token burn                tokens per active agent-hour, by category
 *
 * and Layer 2 multiplies the last three out, deterministically and visibly:
 *
 *   AI-supported effort = effort x AI-addressable share      (3 x 4)
 *   agent-hours         = AI-supported effort x intensity     (x 6)
 *   tokens              = agent-hours x burn per agent-hour   (x 7)
 *
 * THIS IS A RESTRUCTURE. Every load-bearing expression in these seven stages
 * is the expression `inferAiWorkload` already evaluated, moved rather than
 * rewritten, in the same order. `layer1.invariance.test.ts` pins each stage's
 * output against the finished workload, so a clarification that quietly became
 * a retune fails a test rather than shipping.
 *
 * WHAT THE STAGES ADDED, AND WHAT THEY DELIBERATELY DID NOT
 *
 * They added inspection: seven results a caller can test one at a time, and a
 * provenance record on every predicted quantity drawn from one closed
 * vocabulary. They did not add a driver. Several readings the stages now
 * produce — task type, test density, dependency structure, change surface,
 * language mix — are reported and not multiplied, each with the reason stated
 * on the fact itself. Wiring any of them in would have moved published numbers
 * on evidence this system does not hold.
 */
import type { Triplet } from "@cba/contracts";

import type { AiUsageBenchmarks } from "../ai-usage";
import type { RepositorySignals } from "../repo-signals";
import type { Assignment, WorkPacket } from "../types";
import {
  assertPipelineIntegrity,
  type Layer1Fact,
  type Layer1StageBase,
} from "./provenance";
import { classifyProject, type ProjectClassification } from "./project-classification";
import {
  classifyRepository,
  type RepositoryClassification,
} from "./repository-classification";
import {
  deriveEngineeringEffort,
  type EngineeringEffort,
} from "./engineering-effort";
import {
  aiAssignedPacketIds,
  classifyAiSuitability,
  type AiSuitability,
} from "./ai-suitability";
import { planAiExecution, type AiExecutionPlan } from "./execution-plan";
import { deriveAgentIntensity, type AgentIntensity } from "./agent-intensity";
import { deriveTokenBurn, type TokenBurn } from "./token-burn";

export interface Layer1Pipeline {
  project: ProjectClassification;
  repository: RepositoryClassification;
  effort: EngineeringEffort;
  suitability: AiSuitability;
  execution: AiExecutionPlan;
  intensity: AgentIntensity;
  burn: TokenBurn;
  /** The seven stages in order, for a caller that wants to walk them. */
  stages: Layer1StageBase[];
  /**
   * Every predicted quantity and classification, with provenance. Built on
   * first read, like the stage facts it concatenates.
   */
  facts: Layer1Fact[];
  /**
   * Structural defects in the stage set — a missing stage, a fact with no
   * provenance, a benchmark wearing a company-history label. Non-empty is a
   * Layer-1 bug, and Layer 3 raises it as one.
   *
   * Also built on first read: checking the facts means building them, and a
   * probe workload that exists only to compare two token totals should pay for
   * neither. `inferAiWorkload` keeps that laziness on `driverProblems`, so the
   * check runs once per estimate rather than once per inference.
   */
  problems: string[];
}

export interface Layer1PipelineInput {
  templateId: string;
  packets: WorkPacket[];
  assignments: Assignment[];
  durationWeeks: Triplet;
  /** Agents STAFFED on the plan (resource quantity), pre-cap. */
  agentQuantity: number;
  benchmarks: AiUsageBenchmarks;
  modelId?: string;
  repositorySignals?: RepositorySignals;
  calibration?: { tokensPerAgentHour: number; sampleSize?: number };
  revision?: {
    burnScale?: number;
    maxAgentHours?: number;
    minIterationMultiplier?: number;
  };
}

export function runLayer1Pipeline(input: Layer1PipelineInput): Layer1Pipeline {
  // Which packets agents execute is the PLAN's decision, taken by the
  // composition template and the policy gate before Layer 1 runs. Read once
  // here and shared, so no two stages can disagree about it.
  const aiPacketIds = aiAssignedPacketIds(input.assignments);

  const project = classifyProject({ packets: input.packets, aiPacketIds });
  const repository = classifyRepository(input.repositorySignals);
  const effort = deriveEngineeringEffort({
    packets: input.packets,
    assignments: input.assignments,
    aiPacketIds,
    project,
    repository,
  });
  const suitability = classifyAiSuitability({
    packets: input.packets,
    assignments: input.assignments,
    aiPacketIds,
    project,
    effort,
  });
  const execution = planAiExecution({
    templateId: input.templateId,
    agentQuantity: input.agentQuantity,
    durationWeeks: input.durationWeeks,
    benchmarks: input.benchmarks,
    ...(input.modelId ? { modelId: input.modelId } : {}),
  });
  const intensity = deriveAgentIntensity({
    benchmarks: input.benchmarks,
    aiAssignedEffort: effort.aiAssignedEffort,
    aiItemCount: suitability.aiItemCount,
    concurrentAgents: execution.concurrentAgents,
    calendarCapacityHours: execution.calendarCapacityHours,
    ...(input.revision ? { revision: input.revision } : {}),
  });
  const burn = deriveTokenBurn({
    benchmarks: input.benchmarks,
    complexityBand: project.complexity.aiAssignedBand,
    repositoryContext: repository.contextPerLoop,
    ...(input.calibration ? { calibration: input.calibration } : {}),
    ...(input.revision ? { revision: input.revision } : {}),
    ...(input.repositorySignals?.capturedAt
      ? { repositoryAsOf: input.repositorySignals.capturedAt }
      : {}),
  });

  const stages: Layer1StageBase[] = [
    project,
    repository,
    effort,
    suitability,
    execution,
    intensity,
    burn,
  ];

  let factsCache: Layer1Fact[] | undefined;
  let problemsCache: string[] | undefined;
  return {
    project,
    repository,
    effort,
    suitability,
    execution,
    intensity,
    burn,
    stages,
    get facts() {
      return (factsCache ??= stages.flatMap((stage) => stage.facts));
    },
    get problems() {
      return (problemsCache ??= assertPipelineIntegrity(stages));
    },
  };
}
