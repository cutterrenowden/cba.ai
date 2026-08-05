/**
 * STAGE 4 — What of this can an agent actually do?
 *
 * WHAT THIS STAGE DOES NOT DO, STATED FIRST BECAUSE IT MATTERS
 *
 * It does not decide the routing. By the time Layer 1 runs, the composition
 * template and the policy gate have already assigned every packet to a human
 * or to an agent, and `assignments` carries that decision. This stage reads
 * that decision, classifies each item's task type against what agents can do,
 * and reports the AI-addressable share the plan actually realised. A stage
 * that re-derived the routing here would be a second opinion that no surface
 * shows and no number uses.
 *
 * The one output any published figure depends on is `addressableShare` —
 * AI-assigned expected hours over plan expected hours — which is the
 * `aiEffortShare` the workload has always reported, and the first link in
 * Layer 2's chain (AI-supported effort = effort x AI-addressable share).
 *
 * THE THREE CAPABILITY CLASSES, AND WHY THE BOUNDARIES ARE WHERE THEY ARE
 *
 *   can_perform    the plan gives an agent execution of this item, with human
 *                  review. A fact about the plan, not an opinion.
 *   cannot_perform the item is fully human-owned AND sits at or above the
 *                  security sensitivity at which this engine's own policy gate
 *                  raises AI_ON_SECURITY_SENSITIVE. Where policy speaks, the
 *                  answer is policy's.
 *   can_assist     everything else that stayed human: an agent can still
 *                  draft, explain, test around or review it, and the plan
 *                  simply did not give it execution.
 *
 * No numeric suitability threshold is invented for these boundaries. Every one
 * of them is either a decision the plan already made or a level the policy
 * module already defines, which is the difference between a classification and
 * a guess.
 *
 * FOUR OF THE EIGHT TASK TYPES ARE NOT IN THE INPUT
 *
 * Review, approval and stakeholder work live in the plan's review chains and
 * mentorships, and Layer 1 receives work packets only. They are reported as
 * `unavailable` with that reason rather than classified as zero — the plan
 * does contain them, and its cost model prices them; Layer 1 cannot see them.
 */
import type { Assignment, WorkPacket } from "../types";
import {
  fact,
  lazyFacts,
  memo,
  pointRange,
  type Layer1Fact,
  type Layer1StageBase,
} from "./provenance";
import {
  LAYER1_TASK_TYPES,
  PACKET_TASK_TYPES,
  sensitivityAtLeast,
  type Layer1TaskType,
  type ProjectClassification,
} from "./project-classification";
import type { EngineeringEffort } from "./engineering-effort";

export type AiCapability = "can_perform" | "can_assist" | "cannot_perform";

export interface TaskCapability {
  packetId: string;
  taskType: Layer1TaskType;
  capability: AiCapability;
  /** Expected hours on this item, both sides of the split. */
  aiHours: number;
  humanHours: number;
  /** The profiler's 0-1 read of how well the work fits an agent. */
  aiSuitability: number;
  reason: string;
}

export interface AiSuitability extends Layer1StageBase {
  stage: "ai_suitability";
  /** THE LOAD-BEARING OUTPUT: AI-assigned hours over total plan hours (0-1). */
  addressableShare: number;
  aiItemCount: number;
  aiEffortHours: number;
  tasks: TaskCapability[];
  /** Effort share by capability class. The three sum to 1 (or to 0). */
  capabilityShares: Record<AiCapability, number>;
  /** Effort share by task type, split by capability, for the types packets carry. */
  byTaskType: Record<Layer1TaskType, Record<AiCapability, number>>;
}

export interface AiSuitabilityInput {
  packets: WorkPacket[];
  assignments: Assignment[];
  aiPacketIds: ReadonlySet<string>;
  project: ProjectClassification;
  effort: EngineeringEffort;
}

/**
 * The packets the plan routes to AI execution. A plan fact read once and
 * shared, so no two stages can disagree about which items agents own.
 */
export function aiAssignedPacketIds(assignments: Assignment[]): Set<string> {
  return new Set(
    assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );
}

export function classifyAiSuitability(input: AiSuitabilityInput): AiSuitability {
  const { packets, aiPacketIds, project, effort } = input;
  const aiEffortHours = effort.aiAssignedEffort.expected;
  const totalEffortHours = effort.totalEffortHours;

  // Exactly the expression `inferAiWorkload` has always used.
  const addressableShare = totalEffortHours > 0 ? aiEffortHours / totalEffortHours : 0;

  // The capability of an item needs only two facts about it — whether the plan
  // routes it to an agent, and whether policy keeps it human — so it is
  // accumulated eagerly and costs nothing.
  const capabilityOf = (packet: WorkPacket): AiCapability =>
    aiPacketIds.has(packet.id)
      ? "can_perform"
      : sensitivityAtLeast(packet.securitySensitivity, "medium")
        ? "cannot_perform"
        : "can_assist";

  const capabilityHours: Record<AiCapability, number> = {
    can_perform: 0,
    can_assist: 0,
    cannot_perform: 0,
  };
  let totalPacketHours = 0;
  for (const packet of packets) {
    const hours = packet.effortHours.expected;
    totalPacketHours += hours;
    capabilityHours[capabilityOf(packet)] += hours;
  }

  const share = (hours: number) => (totalPacketHours > 0 ? hours / totalPacketHours : 0);
  const capabilityShares: Record<AiCapability, number> = {
    can_perform: share(capabilityHours.can_perform),
    can_assist: share(capabilityHours.can_assist),
    cannot_perform: share(capabilityHours.cannot_perform),
  };

  // The per-ITEM list and the per-TASK-TYPE split are report-only, and the
  // task type they need is stage 1's report-only text pass. Both are built on
  // first read, so a workload nobody inspects pays for neither. See `memo`.
  const perItem = memo(() => {
    const tasks: TaskCapability[] = [];
    const byTaskTypeHours = {} as Record<Layer1TaskType, Record<AiCapability, number>>;
    for (const type of LAYER1_TASK_TYPES) {
      byTaskTypeHours[type] = { can_perform: 0, can_assist: 0, cannot_perform: 0 };
    }
    for (const packet of packets) {
      const split = effort.effortByPacket.get(packet.id) ?? { ai: 0, human: 0 };
      const taskType = project.taskTypeByPacket.get(packet.id)?.type ?? "implementation";
      const capability = capabilityOf(packet);
      const reason =
        capability === "can_perform"
          ? `This plan gives an agent execution of this ${taskType} item, with a person reviewing the result.`
          : capability === "cannot_perform"
            ? `Human-owned: "${packet.securitySensitivity}" security sensitivity is at or above the level at which this engine's policy gate keeps work off AI.`
            : `Human-owned in this plan, but nothing forbids an agent assisting — it can draft, test around or explain this ${taskType} work without owning it.`;
      tasks.push({
        packetId: packet.id,
        taskType,
        capability,
        aiHours: split.ai,
        humanHours: split.human,
        aiSuitability: packet.aiSuitability,
        reason,
      });
      byTaskTypeHours[taskType][capability] += packet.effortHours.expected;
    }
    const byTaskType = {} as Record<Layer1TaskType, Record<AiCapability, number>>;
    for (const type of LAYER1_TASK_TYPES) {
      byTaskType[type] = {
        can_perform: share(byTaskTypeHours[type].can_perform),
        can_assist: share(byTaskTypeHours[type].can_assist),
        cannot_perform: share(byTaskTypeHours[type].cannot_perform),
      };
    }
    return { tasks, byTaskType };
  });

  // Built on first read (see `lazyFacts`): the values above are cheap, and
  // these sentences are not.
  const facts = (): Layer1Fact[] => {
      const { byTaskType } = perItem();
      const performedTypes = PACKET_TASK_TYPES.filter(
        (type) => byTaskType[type].can_perform > 0,
      );
    const out: Layer1Fact[] = [
      fact({
        key: "suitability.addressableShare",
        label: "Share of the work AI executes",
        unit: "fraction of estimated effort",
        range: pointRange(Math.round(addressableShare * 1000) / 1000),
        provenance: "customer_data",
        source: "the plan's own assignment of work to agents and people",
        basis: `${Math.round(addressableShare * 100)}% of this plan's estimated effort is executed by agents, across ${aiPacketIds.size} tracked item${aiPacketIds.size === 1 ? "" : "s"}. This is the plan's routing decision read back, not a second opinion formed here; it is the first multiplier in the cost chain.`,
      }),
      fact({
        key: "suitability.aiAssignedItems",
        label: "Work items AI executes",
        unit: "items",
        range: pointRange(aiPacketIds.size),
        provenance: "customer_data",
        source: "your backlog",
        basis: `${aiPacketIds.size} tracked item${aiPacketIds.size === 1 ? " is" : "s are"} assigned to AI. A count from your own backlog, not an estimate — which is why it is one of the few quantities Layer 3 can check the forecast against.`,
      }),
      fact({
        key: "suitability.capabilityMix",
        label: "What agents can perform, assist with, and cannot do",
        unit: "fraction of estimated effort agents perform",
        range: pointRange(Math.round(capabilityShares.can_perform * 1000) / 1000),
        provenance: "layer1_inference",
        source:
          "the plan's routing, this engine's policy sensitivity level, and the task type read off each item",
        basis: `Agents perform ${Math.round(capabilityShares.can_perform * 100)}% of the estimated effort, could assist with a further ${Math.round(capabilityShares.can_assist * 100)}% that stays human-owned in this plan, and cannot take ${Math.round(capabilityShares.cannot_perform * 100)}% that is security-sensitive. Only the first of the three costs tokens; the other two are reported so the routing can be argued with.`,
      }),
      fact({
        key: "suitability.taskTypesPerformed",
        label: "Kinds of work agents are given",
        unit: "",
        category: performedTypes.length > 0 ? performedTypes.join("+") : "none",
        provenance: "layer1_inference",
        source: "the item categories and required skills on the AI-assigned work",
        basis:
          performedTypes.length > 0
            ? `Agents are given ${performedTypes.map((type) => `${type} (${Math.round(byTaskType[type].can_perform * 100)}%)`).join(", ")}. The forecast does not vary by task type — a documentation item and a debugging item of the same estimated size cost the same — so this is a reading, not a driver.`
            : "No AI-assigned item's category matched a known kind of work, so the task types agents are given are not identified.",
      }),
      fact({
        key: "suitability.reviewApprovalStakeholder",
        label: "AI capability on review, approval and stakeholder work",
        unit: "",
        category: "unclassified",
        provenance: "unavailable",
        source: "",
        basis: "",
        unavailableReason:
          "Three of the eight task types this stage classifies against — review, approval and stakeholder work — are not expressible as work packets in this engine. They live in the plan's review chains and mentorships, which Layer 1 does not receive, so no AI-capability reading is produced for them. The plan prices that time; this stage cannot see it, and reports that rather than classifying it as zero.",
      }),
    ];
    return out;
  };

  return lazyFacts<Omit<AiSuitability, "facts">>({
    stage: "ai_suitability",
    order: 4,
    title:
      "What of this work an agent can perform, assist with, or cannot take — and the share it actually gets.",
    addressableShare,
    aiItemCount: aiPacketIds.size,
    aiEffortHours,
    capabilityShares,
    get tasks() {
      return perItem().tasks;
    },
    get byTaskType() {
      return perItem().byTaskType;
    },
  }, facts);
}
