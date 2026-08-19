/**
 * STAGE 5 — How are the agents operated?
 *
 * Agent count, concurrency, model mix, workflow type, active hours, and the
 * review/handoff pattern. Every load-bearing line here is the line
 * `inferAiWorkload` already had, moved and named:
 *
 *   strategy               `templateId === "ai_heavy"` — sustained or scaled
 *   concurrentAgents       staffed agents, capped by the engine's concurrency
 *                          benchmark, never below one
 *   activeHoursPerDay      the benchmark
 *   workingDays            elapsed working days of the plan's schedule
 *   calendarCapacityHours  agents x active hours x working days
 *   modelMix               the plan's AI resource, or "unknown-model"
 *
 * THE ONE THING THIS STAGE IS NOT ALLOWED TO DO
 *
 * `workingDays` and `calendarCapacityHours` are computed here and are
 * INFORMATION. They say whether the schedule's elapsed days can hold the
 * operating hours the work needs; they never scale the work. Billing the
 * calendar in either direction is the defect this module was corrected for
 * twice — once for inflating when a schedule stretched, once for deflating
 * when it compressed — and there is a pinned duration-independence test that
 * exists to catch a third attempt. Nothing downstream of this stage reads
 * `workingDays` except the feasibility comparison in stage 6 and the
 * subscription allocation in Layer 2.
 *
 * WHAT IS REPORTED RATHER THAN MODELED
 *
 * The review and handoff pattern is a single shape today: every AI-written
 * change is reviewed by a person, and the review-response multiplier in stage
 * 7 prices that. This engine cannot express a second shape — unattended merge,
 * pair-with-agent, agent-reviews-agent — and a plan that ran one would be
 * priced as if it ran the first. That is stated here rather than left as an
 * assumption a reader has to reconstruct from a multiplier's name.
 */
import type { Triplet } from "@cba/contracts";

import type { AiUsageBenchmarks } from "../ai-usage";
import {
  fact,
  lazyFacts,
  pointRange,
  type Layer1Fact,
  type Layer1StageBase,
} from "./provenance";

/** How agents are run over the plan's life. */
export type AiWorkflowType =
  /** Agents run sustained across the plan: the ai_heavy composition. */
  | "sustained_agent_delivery"
  /** Agents run alongside a human team on the share routed to them. */
  | "scaled_hybrid_delivery";

/** How agent output reaches the trunk. One shape today; stated as one. */
export type ReviewHandoffPattern = "human_review_of_every_change";

export interface AiExecutionPlan extends Layer1StageBase {
  stage: "ai_execution_plan";
  strategy: "sustained" | "scaled";
  workflowType: AiWorkflowType;
  /** Agents the plan staffs, before the concurrency cap. */
  staffedAgents: number;
  /** Agents that may run at once. */
  concurrentAgents: number;
  /** True when the engine's cap bit into the staffed quantity. */
  concurrencyCapped: boolean;
  activeHoursPerDay: number;
  /** Elapsed working days of the plan's schedule. Information, never a driver. */
  workingDays: number;
  /** agents x active hours x working days. Information, never a cap. */
  calendarCapacityHours: number;
  modelMix: Array<{ modelId: string; share: number }>;
  reviewHandoff: ReviewHandoffPattern;
}

export interface AiExecutionPlanInput {
  templateId: string;
  /** Agents STAFFED on the plan (resource quantity), pre-cap. */
  agentQuantity: number;
  durationWeeks: Triplet;
  benchmarks: AiUsageBenchmarks;
  modelId?: string;
}

export function planAiExecution(input: AiExecutionPlanInput): AiExecutionPlan {
  const { templateId, agentQuantity, durationWeeks, benchmarks, modelId } = input;

  // MOVED, NOT REWRITTEN — the four expressions `inferAiWorkload` has always
  // evaluated, in the same form.
  const concurrentAgents = Math.max(1, Math.min(agentQuantity, benchmarks.maxConcurrentAgents));
  const sustained = templateId === "ai_heavy";
  const workingDays = Math.max(1, Math.ceil(durationWeeks.expected * 5));
  const calendarCapacityHours =
    concurrentAgents * benchmarks.activeHoursPerDay * workingDays;

  const concurrencyCapped = concurrentAgents < agentQuantity;
  const modelMix = [{ modelId: modelId ?? "unknown-model", share: 1 }];

  // Built on first read (see `lazyFacts`): the values above are cheap, and
  // these sentences are not.
  const facts = (): Layer1Fact[] => {
    const out: Layer1Fact[] = [
      fact({
        key: "execution.workflowType",
        label: "How agents are run",
        unit: "",
        category: sustained ? "sustained_agent_delivery" : "scaled_hybrid_delivery",
        provenance: "customer_data",
        source: "the composition this plan was generated from",
        basis: sustained
          ? "This plan runs agents as the primary delivery mechanism, with people reviewing and owning what policy keeps off AI."
          : "This plan runs agents alongside a human team, on the share of the backlog routed to them. The operating hours follow that share directly, so no ad-hoc calendar haircut is applied.",
      }),
      fact({
        key: "execution.staffedAgents",
        label: "Agents staffed",
        unit: "agents",
        range: pointRange(agentQuantity),
        provenance: "customer_data",
        source: "the AI resource profile on this plan",
        basis: `${agentQuantity} agent${agentQuantity === 1 ? "" : "s"} staffed on the plan. Staffing more shortens the schedule; it does not change the work, so it does not change the tokens.`,
      }),
      fact({
        key: "execution.concurrentAgents",
        label: "Agents running at once",
        unit: "agents",
        range: pointRange(concurrentAgents),
        provenance: concurrencyCapped ? "benchmark" : "customer_data",
        source: concurrencyCapped
          ? `engine concurrency cap of ${benchmarks.maxConcurrentAgents}`
          : "the AI resource profile on this plan",
        basis: concurrencyCapped
          ? `${concurrentAgents} agents can run concurrently, capped below the ${agentQuantity} staffed because coordination overhead outweighs added parallelism past ${benchmarks.maxConcurrentAgents}. Concurrency changes the calendar, not the consumption.`
          : `${concurrentAgents} agent${concurrentAgents === 1 ? "" : "s"} can run concurrently, which is what the plan staffs. Concurrency changes the calendar, not the consumption.`,
      }),
      fact({
        key: "execution.activeHoursPerDay",
        label: "Active hours per agent per working day",
        unit: "hours",
        range: pointRange(benchmarks.activeHoursPerDay),
        provenance: "benchmark",
        source: "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
        basis: `Sustained execution is modeled at ${benchmarks.activeHoursPerDay} active hours per agent per working day. Used only to check whether the schedule can hold the work — never to bill for it.`,
      }),
      fact({
        key: "execution.scheduleCapacity",
        label: "Agent-hours this schedule could hold",
        unit: "agent-hours",
        range: pointRange(calendarCapacityHours),
        provenance: "layer1_inference",
        source: "the computed schedule, at this plan's staffing",
        basis: `${concurrentAgents} agent${concurrentAgents === 1 ? "" : "s"} x ${benchmarks.activeHoursPerDay} active hours x ${workingDays} elapsed working days. Reported as a feasibility read: elapsed calendar time does not change token consumption in either direction, so this is never a cap on the hours the work needs, and never a discount when the calendar is short.`,
      }),
      fact({
        key: "execution.modelMix",
        label: "Model and provider mix",
        unit: "",
        category: modelId ?? "unknown-model",
        provenance: modelId ? "customer_data" : "unavailable",
        source: modelId ? "the AI resource profile on this plan" : "",
        basis: modelId
          ? `All AI work in this plan runs on ${modelId}. A genuine multi-model mix — routing cheaper work to a smaller model — is not expressible in this plan's inputs, so the mix is a single entry at 100%.`
          : "",
        ...(modelId
          ? {}
          : {
              unavailableReason:
                "No model is configured on this plan's AI resource, so token rates fall back to published defaults and the model mix is unknown.",
            }),
      }),
      fact({
        key: "execution.reviewHandoff",
        label: "Review and handoff pattern",
        unit: "",
        category: "human_review_of_every_change",
        provenance: "benchmark",
        source: "the engine's operating assumption, priced by the review-response multiplier",
        basis:
          "Every AI-written change in this plan is reviewed by a person before it lands, and the cost of responding to that review is priced in stage 7. This engine cannot express any other handoff shape — unattended merge, pair-with-agent, agent-reviewing-agent — so a team running one of those would be priced as if it ran this one.",
      }),
    ];
    return out;
  };

  return lazyFacts<Omit<AiExecutionPlan, "facts">>({
    stage: "ai_execution_plan",
    order: 5,
    title:
      "How the agents are operated: how many, how concurrent, on what model, under what review.",
    strategy: sustained ? "sustained" : "scaled",
    workflowType: sustained ? "sustained_agent_delivery" : "scaled_hybrid_delivery",
    staffedAgents: agentQuantity,
    concurrentAgents,
    concurrencyCapped,
    activeHoursPerDay: benchmarks.activeHoursPerDay,
    workingDays,
    calendarCapacityHours,
    modelMix,
    reviewHandoff: "human_review_of_every_change",
  }, facts);
}
