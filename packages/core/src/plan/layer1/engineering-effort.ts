/**
 * STAGE 3 — How much engineering does this take?
 *
 * The quantity the entire forecast is proportional to, and the one Layer 3
 * says most clearly it cannot check: every plausibility bound in `ai-usage.ts`
 * except the backlog-keyed ones is a ratio with `agentHours` on both sides, so
 * a tenfold error here propagates tenfold into the estimate and moves none of
 * them.
 *
 * WHERE THE NUMBER COMES FROM, AND WHERE IT DOES NOT
 *
 * It comes from the backlog. Both accumulation loops below are the loops
 * `inferAiWorkload` has always run, moved here unchanged: share-weighted
 * expected effort across every assignment for the plan total, and the packets'
 * OWN optimistic/expected/pessimistic effort for the AI-assigned band. That
 * band is not an invented spread — it is the uncertainty the customer's own
 * estimates carry, which is why it is the one allowed into the published range.
 *
 * WHAT "TRUSTWORTHY" MEANS HERE, AND WHAT HAPPENS WHEN IT IS NOT
 *
 * `effortProvenance` records whether a packet's hours were declared, converted
 * from story points, or defaulted by the engine. This stage classifies the mix
 * and labels the result by its WEAKEST member: a backlog that is 95% declared
 * and 5% defaulted is reported as carrying defaults, because the alternative —
 * labelling it customer data — is the claim that would mislead.
 *
 * When the backlog estimate is NOT trustworthy, the brief for this pipeline
 * says to predict effort from complexity, dependency structure, change surface
 * and test intensity instead. This stage now HAS all four of those readings
 * (stages 1 and 2 produce them) and it deliberately does not do that:
 *
 *   - Substituting a predicted number would move every published figure on
 *     every project whose backlog does not carry declared estimates, which is
 *     most of them. This pass is a restructure, and a restructure that moves
 *     numbers is indistinguishable from a retune.
 *   - There is nothing to calibrate the mapping against. Hours-per-unit-of-
 *     complexity, hours-per-dependency and hours-per-touched-file are four new
 *     uncalibrated constants multiplied together, and this system holds no
 *     evidence that would set any of them. The engine's existing default
 *     (applied upstream, with widened uncertainty, by the task profiler) is at
 *     least a stated default rather than a fabricated model.
 *
 * So the branch is real, it is reported, and what it reports when it fires is
 * the honest state: the number in use is an engine default, here is what an
 * independent prediction would need, and here is why there is not one. That is
 * recorded as an `unavailable` fact rather than filled in.
 */
import type { Triplet } from "@cba/contracts";

import type { Assignment, WorkPacket } from "../types";
import {
  fact,
  lazyFacts,
  pointRange,
  weakerProvenance,
  type Layer1Fact,
  type Layer1Provenance,
  type Layer1StageBase,
} from "./provenance";
import type { ProjectClassification } from "./project-classification";
import type { RepositoryClassification } from "./repository-classification";

/** Which route produced the effort hours this estimate is built on. */
export type EffortSource =
  /** Every AI-assigned item carries a declared or story-point estimate. */
  | "backlog_estimates"
  /** Some do and some do not. */
  | "backlog_estimates_partial"
  /** None do: the hours in use are the engine's defaults. */
  | "engine_default"
  /** The backlog carries hours but does not say where they came from. */
  | "unstated";

export interface EffortProvenanceMix {
  declared: number;
  storyPoints: number;
  engineDefault: number;
  unstated: number;
  /** Share of AI-assigned expected hours whose estimate is declared or pointed. */
  trustworthyEffortShare: number;
}

export interface EngineeringEffort extends Layer1StageBase {
  stage: "engineering_effort";
  /** Share-weighted expected effort across the WHOLE plan. */
  totalEffortHours: number;
  /**
   * The AI-assigned work's own optimistic/expected/pessimistic effort. The
   * only spread in the published band that is not a benchmark's.
   */
  aiAssignedEffort: Triplet;
  /** Expected hours per packet, split by who executes them. */
  effortByPacket: Map<string, { ai: number; human: number }>;
  source: EffortSource;
  provenanceMix: EffortProvenanceMix;
  /**
   * The readings an independent Layer-1 effort prediction would be built from,
   * carried so the gap is concrete rather than rhetorical. `predictedHours` is
   * always null — see the module header.
   */
  independentPrediction: {
    predictedHours: null;
    inputsAvailable: {
      complexity: "simple" | "medium" | "complex";
      dependencyStructure: string;
      changeSurface: string;
      testDensity: number | null;
    };
    reason: string;
  };
}

export interface EngineeringEffortInput {
  packets: WorkPacket[];
  assignments: Assignment[];
  /** Packet ids the plan routes to AI execution. */
  aiPacketIds: ReadonlySet<string>;
  project: ProjectClassification;
  repository: RepositoryClassification;
}

export function deriveEngineeringEffort(
  input: EngineeringEffortInput,
): EngineeringEffort {
  const { packets, assignments, aiPacketIds, project, repository } = input;
  const packetById = new Map(packets.map((p) => [p.id, p]));

  // MOVED, NOT REWRITTEN. Both loops below are verbatim the loops
  // `inferAiWorkload` ran, in the same order over the same collection, so the
  // floating-point results are identical and not merely equivalent.
  const aiAssignedEffort: Triplet = { optimistic: 0, expected: 0, pessimistic: 0 };
  let totalEffortHours = 0;
  for (const assignment of assignments) {
    const packet = packetById.get(assignment.packetId);
    if (!packet) continue;
    totalEffortHours += packet.effortHours.expected * assignment.share;
    if (assignment.executionMode !== "ai_generation") continue;
    aiAssignedEffort.optimistic += packet.effortHours.optimistic * assignment.share;
    aiAssignedEffort.expected += packet.effortHours.expected * assignment.share;
    aiAssignedEffort.pessimistic += packet.effortHours.pessimistic * assignment.share;
  }

  const effortByPacket = new Map<string, { ai: number; human: number }>();
  for (const assignment of assignments) {
    const packet = packetById.get(assignment.packetId);
    if (!packet) continue;
    const hours = packet.effortHours.expected * assignment.share;
    const entry = effortByPacket.get(assignment.packetId) ?? { ai: 0, human: 0 };
    if (assignment.executionMode === "ai_generation") entry.ai += hours;
    else entry.human += hours;
    effortByPacket.set(assignment.packetId, entry);
  }

  const mix = readProvenanceMix(packets, aiPacketIds);
  const source = classifySource(mix);
  const provenance = provenanceFor(packets, aiPacketIds);

  const humanOwnedEffortHours = totalEffortHours - aiAssignedEffort.expected;
  // Built once: this stage runs on every `inferAiWorkload` call, and the same
  // sentence is both the fact's reason and the stage's own record of the gap.
  const prediction = predictionReason(source, project, repository);
  // Built on first read (see `lazyFacts`): the values above are cheap, and
  // these sentences are not.
  const facts = (): Layer1Fact[] => {
    const out: Layer1Fact[] = [
      fact({
        key: "effort.aiAssignedHours",
        label: "Engineering effort assigned to AI",
        unit: "human-equivalent hours",
        range: aiAssignedEffort,
        provenance,
        source: sourceTextFor(source),
        basis: `${round1(aiAssignedEffort.expected).toLocaleString("en-US")} of the plan's ${round1(totalEffortHours).toLocaleString("en-US")} estimated hours are assigned to AI across ${aiPacketIds.size} item${aiPacketIds.size === 1 ? "" : "s"}. The low and high figures are the backlog's own estimates, not a spread invented here. ${basisTextFor(source, mix)}`,
      }),
      fact({
        key: "effort.humanOwnedHours",
        label: "Engineering effort that stays with people",
        unit: "human-equivalent hours",
        range: pointRange(Math.round(humanOwnedEffortHours * 10) / 10),
        provenance,
        source: sourceTextFor(source),
        basis: `${round1(humanOwnedEffortHours).toLocaleString("en-US")} hours stay human-owned, either because policy requires it or because the work is a poor fit for an agent. The routing itself is the plan's, not this stage's.`,
      }),
      fact({
        key: "effort.independentPrediction",
        label: "An effort estimate that does not come from the backlog",
        unit: "human-equivalent hours",
        range: pointRange(0),
        provenance: "unavailable",
        source: "",
        basis: "",
        unavailableReason: prediction,
      }),
    ];
    return out;
  };

  return lazyFacts<Omit<EngineeringEffort, "facts">>({
    stage: "engineering_effort",
    order: 3,
    title:
      "How much engineering this takes, from the backlog's estimates — and how far those can be trusted.",
    totalEffortHours,
    aiAssignedEffort,
    effortByPacket,
    source,
    provenanceMix: mix,
    independentPrediction: {
      predictedHours: null,
      inputsAvailable: {
        complexity: project.complexity.aiAssignedBand,
        dependencyStructure: project.dependencies.structure,
        changeSurface: repository.changeSurface,
        testDensity: repository.testDensity,
      },
      reason: prediction,
    },
  }, facts);
}

function readProvenanceMix(
  packets: WorkPacket[],
  aiPacketIds: ReadonlySet<string>,
): EffortProvenanceMix {
  let declared = 0;
  let storyPoints = 0;
  let engineDefault = 0;
  let unstated = 0;
  let trustworthyHours = 0;
  let totalHours = 0;

  for (const packet of packets) {
    if (!aiPacketIds.has(packet.id)) continue;
    const hours = packet.effortHours.expected;
    totalHours += hours;
    switch (packet.effortProvenance) {
      case "declared":
        declared += 1;
        trustworthyHours += hours;
        break;
      case "story_points":
        storyPoints += 1;
        trustworthyHours += hours;
        break;
      case "default":
        engineDefault += 1;
        break;
      default:
        unstated += 1;
        break;
    }
  }

  return {
    declared,
    storyPoints,
    engineDefault,
    unstated,
    trustworthyEffortShare: totalHours > 0 ? trustworthyHours / totalHours : 0,
  };
}

function classifySource(mix: EffortProvenanceMix): EffortSource {
  const trustworthy = mix.declared + mix.storyPoints;
  const total = trustworthy + mix.engineDefault + mix.unstated;
  if (total === 0) return "unstated";
  if (trustworthy === total) return "backlog_estimates";
  if (trustworthy > 0) return "backlog_estimates_partial";
  if (mix.engineDefault > 0 && mix.unstated === 0) return "engine_default";
  if (mix.engineDefault > 0) return "engine_default";
  return "unstated";
}

/**
 * The label is the WEAKEST source in the mix.
 *
 * An item whose estimate the engine defaulted, and an item that carries hours
 * with no recorded origin, are both things this system cannot show the
 * customer supplied — so neither may be labeled `customer_data`. Reporting the
 * mix in the basis keeps the detail; taking the weakest for the label keeps
 * the claim honest, which is the direction this vocabulary always errs in.
 */
function provenanceFor(
  packets: WorkPacket[],
  aiPacketIds: ReadonlySet<string>,
): Layer1Provenance {
  let weakest: Layer1Provenance | null = null;
  for (const packet of packets) {
    if (!aiPacketIds.has(packet.id)) continue;
    const one: Layer1Provenance =
      packet.effortProvenance === "declared" || packet.effortProvenance === "story_points"
        ? "customer_data"
        : "project_class_default";
    weakest = weakest === null ? one : weakerProvenance(weakest, one);
  }
  // No AI-assigned items at all: the backlog is still where the hours came
  // from, and the caller does not reach this stage's output in that case.
  return weakest ?? "customer_data";
}

function sourceTextFor(source: EffortSource): string {
  switch (source) {
    case "backlog_estimates":
      return "your backlog's own effort estimates, after the plan decided what AI executes";
    case "backlog_estimates_partial":
      return "your backlog, part estimated by your team and part defaulted by the engine";
    case "engine_default":
      return "the engine's default estimate, applied upstream with widened uncertainty because your backlog carried no estimate";
    case "unstated":
      return "your backlog, which supplied hours without recording where they came from";
  }
}

function basisTextFor(source: EffortSource, mix: EffortProvenanceMix): string {
  const counted = `${mix.declared} declared, ${mix.storyPoints} from story points, ${mix.engineDefault} defaulted by the engine, ${mix.unstated} with no recorded origin`;
  switch (source) {
    case "backlog_estimates":
      return `Every AI-assigned item carries an estimate your team supplied (${counted}).`;
    case "backlog_estimates_partial":
      return `${Math.round(mix.trustworthyEffortShare * 100)}% of these hours come from estimates your team supplied; the rest are engine defaults (${counted}). The label above takes the weaker of the two, deliberately.`;
    case "engine_default":
      return `None of these items carried an estimate, so the hours are engine defaults applied with widened uncertainty (${counted}).`;
    case "unstated":
      return `The backlog supplied these hours without recording whether your team estimated them (${counted}), so they are labeled as a default rather than as your data.`;
  }
}

function predictionReason(
  source: EffortSource,
  project: ProjectClassification,
  repository: RepositoryClassification,
): string {
  const inputs = `"${project.complexity.aiAssignedBand}" complexity, ${project.dependencies.structure.replace("_", " ")} dependencies, ${repository.changeSurface === "unknown" ? "an unknown change surface" : `a ${repository.changeSurface} change surface`}, and ${repository.testDensity === null ? "an unknown test density" : `a test density of ${Math.round(repository.testDensity * 100)}%`}`;
  const trusted =
    source === "backlog_estimates"
      ? "The backlog's estimates are used, so no prediction is needed here. "
      : "The backlog's estimates are not fully trustworthy, so a prediction would be the honest alternative. ";
  return `${trusted}Layer 1 now carries every reading such a prediction would be built from — ${inputs} — and produces no number from them, because nothing in this system calibrates hours against any of those readings. Inventing that mapping would add several uncalibrated constants multiplied together, and would move the published figure on every project whose backlog carries no estimate. Recording delivered effort against completed analyses is what would close this.`;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
