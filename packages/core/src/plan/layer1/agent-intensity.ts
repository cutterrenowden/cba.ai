/**
 * STAGE 6 — How hard do the agents run?
 *
 * Active agent-hours per AI-supported engineering hour, and the operating
 * hours that fall out of it. The second link in Layer 2's chain:
 *
 *   agent-hours = AI-supported effort x intensity
 *
 * WHAT SETS IT TODAY, HONESTLY
 *
 * One benchmark: `agentHoursPerEffortHour`, expected 2.0 with a population
 * band of 1.2 to 4.0. It is an OPERATING-TIME benchmark, never a token one —
 * it sets how long agents run, and tokens remain loops x per-loop context.
 * Operating hours cover more than the delivered change: exploration and
 * context re-establishment a human carries in their head, test/verify cycles,
 * failure diagnosis, discarded attempts, parallel agents on the same item, and
 * review-response rework, summed across concurrently running agents.
 *
 * The brief for this stage lists seven things that should move it — complexity,
 * repository structure, test intensity, dependencies, retry likelihood, model
 * behaviour, company workflow. Layer 1 now measures five of them (stages 1, 2
 * and 5), and this stage applies NONE of them. That is not an oversight and it
 * is not laziness:
 *
 *   `ai-conditioning.ts` implements exactly that model — an AI-fit factor
 *   measured against the backlog's own mean, a complexity factor, a codebase
 *   factor and a dependency factor, with a tighter residual spread — it was
 *   written before its effect was measured, the measurement was taken once
 *   against the evaluation corpus, and it did NOT reduce forecast error. It is
 *   therefore not applied, and re-tuning its constants until the corpus agreed
 *   would be fitting to the fixture author.
 *
 * So the population band stands, the conditioning model stays on the shelf
 * with its measurement recorded, and this stage says both things out loud
 * instead of leaving a reader to infer from a constant that nothing looked at
 * the project. `combineIndependentSpreads` and `relativeSpread` from that same
 * module ARE used, below, and are load-bearing.
 *
 * THE FLOOR, AND WHY IT IS NOT A SECOND OPINION
 *
 * `MIN_AGENT_HOURS_PER_AI_ITEM` floors the work-driven hours at one per
 * AI-assigned item: no tracked item is delivered, verified and revised in less
 * agent operating time than that. It is the same floor the SCHEDULER honors,
 * so the estimate and the schedule cannot disagree about what an item costs.
 */
import type { Triplet } from "@cba/contracts";

import type { AiUsageBenchmarks } from "../ai-usage";
import { combineIndependentSpreads, relativeSpread } from "../ai-conditioning";
import { MIN_AGENT_HOURS_PER_AI_ITEM } from "./constants";
import {
  fact,
  lazyFacts,
  pointRange,
  type Layer1Fact,
  type Layer1StageBase,
} from "./provenance";

export interface AgentIntensity extends Layer1StageBase {
  stage: "agent_intensity";
  /** Active agent-hours per AI-supported engineering hour. */
  agentHoursPerEffortHour: Triplet;
  /** Work-driven need: AI effort x intensity, floored per item. */
  workDrivenAgentHours: number;
  /** Billed operating hours: the work-driven need, after any Layer-3 cap. */
  agentHours: number;
  agentHoursRange: Triplet;
  /** True when the per-item floor, not the multiplier, produced the number. */
  perItemFloorApplied: boolean;
  /** True when a Layer-3 revision capped the hours below the work-driven need. */
  capApplied: boolean;
  /** Operating hours expressed as full execution days. */
  executionDays: number;
  /**
   * True when the AI work needs MORE operating hours than the plan's elapsed
   * working days can hold at this concurrency. A schedule feasibility signal,
   * never a reason to bill less.
   */
  exceedsCalendarCapacity: boolean;
}

export interface AgentIntensityInput {
  benchmarks: AiUsageBenchmarks;
  /** The AI-assigned work's own effort band, from stage 3. */
  aiAssignedEffort: Triplet;
  aiItemCount: number;
  /** From stage 5: concurrency, active hours and what the schedule can hold. */
  concurrentAgents: number;
  calendarCapacityHours: number;
  /** Layer-3 revision knobs; never set by callers directly. */
  revision?: { maxAgentHours?: number };
}

export function deriveAgentIntensity(input: AgentIntensityInput): AgentIntensity {
  const { benchmarks, aiAssignedEffort, aiItemCount, concurrentAgents, calendarCapacityHours } =
    input;
  const aiEffortHours = aiAssignedEffort.expected;
  const ahpeh = benchmarks.agentHoursPerEffortHour;

  // MOVED, NOT REWRITTEN. Every expression below is the expression
  // `inferAiWorkload` evaluated, in the same form and the same order.
  const workDrivenAgentHours = Math.max(
    aiEffortHours * ahpeh.expected,
    aiItemCount * MIN_AGENT_HOURS_PER_AI_ITEM,
  );
  const agentHours = Math.min(workDrivenAgentHours, input.revision?.maxAgentHours ?? Infinity);
  const exceedsCalendarCapacity = agentHours > calendarCapacityHours + 1e-9;
  const executionDays =
    agentHours / Math.max(1e-9, concurrentAgents * benchmarks.activeHoursPerDay);

  const perItemFloor = aiItemCount * MIN_AGENT_HOURS_PER_AI_ITEM;
  const cap = input.revision?.maxAgentHours ?? Infinity;
  // The backlog's effort uncertainty and the operating-hours multiplier are
  // INDEPENDENT, so their spreads combine in quadrature rather than by
  // chaining extremes — see `combineIndependentSpreads`.
  const hoursSpread = combineIndependentSpreads([
    relativeSpread(aiAssignedEffort),
    relativeSpread(ahpeh),
  ]);
  const agentHoursRange: Triplet = {
    optimistic: Math.min(cap, Math.max(agentHours * hoursSpread.low, perItemFloor)),
    expected: agentHours,
    pessimistic: Math.min(cap, Math.max(agentHours * hoursSpread.high, perItemFloor)),
  };

  const perItemFloorApplied = aiEffortHours * ahpeh.expected < perItemFloor;
  const capApplied = agentHours < workDrivenAgentHours;

  // Built on first read (see `lazyFacts`): the values above are cheap, and
  // these sentences are not.
  const facts = (): Layer1Fact[] => {
    const out: Layer1Fact[] = [
      fact({
        key: "intensity.agentHoursPerEffortHour",
        label: "Agent operating hours per AI-supported engineering hour",
        unit: "operating hours per effort-hour",
        range: ahpeh,
        provenance: "benchmark",
        source: "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
        basis: `${ahpeh.expected} operating hours per human-equivalent effort-hour of AI work, with a population range of ${ahpeh.optimistic} to ${ahpeh.pessimistic}: operating time covers exploration, test/verify cycles, failed attempts, and parallel agents on the same item, summed across concurrent agents. This is the population centre and nothing about this project moves it.`,
        notApplied:
          "A project-specific conditioning model for this quantity exists in ai-conditioning.ts — AI fit measured against this backlog's own mean, complexity, codebase size and dependency density, with a tighter residual spread. It was measured once against the evaluation corpus, did not reduce forecast error, and is deliberately not applied. Re-tuning its constants until the corpus agreed would be fitting to the fixture author.",
      }),
      fact({
        key: "intensity.agentHours",
        label: "Agent operating hours",
        unit: "agent-hours",
        range: agentHoursRange,
        provenance: "layer1_inference",
        source: "the AI-assigned effort, at the engine's operating-hours benchmark",
        basis: perItemFloorApplied
          ? `${round1(agentHours).toLocaleString("en-US")} operating hours from a floor of ${MIN_AGENT_HOURS_PER_AI_ITEM} agent hour per AI-assigned item across ${aiItemCount} item${aiItemCount === 1 ? "" : "s"} — their ${round1(aiEffortHours).toLocaleString("en-US")} human-equivalent effort-hours would imply less. Agents are metered on the work, not on elapsed calendar time.`
          : `${round1(agentHours).toLocaleString("en-US")} operating hours from ${round1(aiEffortHours).toLocaleString("en-US")} human-equivalent effort-hours at ${ahpeh.expected} operating hours each. Agents are metered on the work, not on elapsed calendar time, so changing the schedule does not change these hours.`,
      }),
      fact({
        key: "intensity.scheduleFeasibility",
        label: "Whether the schedule can hold those hours",
        unit: "",
        category: exceedsCalendarCapacity ? "schedule_is_short" : "schedule_has_room",
        provenance: "layer1_inference",
        source: "the operating hours against what the schedule can hold at this staffing",
        basis: exceedsCalendarCapacity
          ? `The work needs ${round1(agentHours).toLocaleString("en-US")} agent-hours and the plan's elapsed working days hold ${Math.round(calendarCapacityHours).toLocaleString("en-US")} at this staffing — delivering it on this timeline needs more concurrent agents or longer agent days than the plan staffs. Reported, never billed: a short calendar does not make the work cheaper.`
          : `The work needs ${round1(agentHours).toLocaleString("en-US")} agent-hours and the plan's elapsed working days could hold ${Math.round(calendarCapacityHours).toLocaleString("en-US")} at this staffing. The spare calendar is idle time, and idle time bills nothing.`,
      }),
    ];

    if (capApplied) {
      out.push(
        fact({
          key: "intensity.validationCap",
          label: "Operating hours capped by estimate validation",
          unit: "agent-hours",
          range: pointRange(agentHours),
          provenance: "layer1_inference",
          source: "a Layer-3 revision, because the inferred hours were disproportionate to the work",
          basis: `The work-driven need was ${round1(workDrivenAgentHours).toLocaleString("en-US")} operating hours, which Layer 3 judged disproportionate to the AI-assigned work and capped at ${round1(agentHours).toLocaleString("en-US")}.`,
        }),
      );
    }
    return out;
  };

  return lazyFacts<Omit<AgentIntensity, "facts">>({
    stage: "agent_intensity",
    order: 6,
    title: "How hard the agents run: operating hours per AI-supported engineering hour.",
    agentHoursPerEffortHour: ahpeh,
    workDrivenAgentHours,
    agentHours,
    agentHoursRange,
    perItemFloorApplied,
    capApplied,
    executionDays,
    exceedsCalendarCapacity,
  }, facts);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
