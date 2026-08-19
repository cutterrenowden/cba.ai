/**
 * STAGE 1 — What kind of project is this?
 *
 * The first thing Layer 1 decides, and until now the only part of it that
 * reached the estimate was a single line: the mean review intensity of the
 * AI-assigned packets, bucketed into simple/medium/complex, which selects the
 * loop rate. That line is preserved here EXACTLY — `meanComplexityBand` is the
 * function that used to live in `ai-usage.ts`, moved rather than rewritten,
 * and it is still the only output of this stage any published number depends
 * on.
 *
 * Everything else this stage emits — archetype, task-type mix, dependency
 * structure, security and policy sensitivity — is a CLASSIFICATION that the
 * pipeline reports and does not multiply. That is deliberate and it is the
 * honest state of the system: those readings are defensible descriptions of
 * the backlog, and none of them has been calibrated against an outcome, so
 * feeding them into the forecast would be tuning against nothing. They exist
 * so a reader can see what Layer 1 thinks it is looking at, and so the
 * downstream stages can name the project class they defaulted on.
 *
 * WHAT IT READS, AND WHAT IT CANNOT
 *
 * Everything here comes off the work packets the plan already carries:
 * `category`, `requiredSkills`, `effortHours`, `reviewIntensity`,
 * `dependencies`, `securitySensitivity`, `blastRadius`. Layer 1 does not
 * receive the plan's review chains, its resource profiles, or the policy
 * context, so review, approval and stakeholder work — three of the eight task
 * types the classification names — are not in its input at all. That is
 * reported as `unavailable` with the reason, not silently rounded to zero.
 */
import type { SensitivityLevel } from "@cba/contracts";

import type { WorkPacket } from "../types";
import {
  fact,
  lazyFacts,
  memo,
  pointRange,
  type Layer1Fact,
  type Layer1StageBase,
} from "./provenance";

/**
 * What the backlog is mostly about. Effort-weighted, with a stated dominance
 * threshold, and `mixed` when nothing dominates — a made-up archetype for a
 * genuinely mixed backlog would be worse than saying it is mixed.
 */
export type ProjectArchetype =
  | "feature_delivery"
  | "modernisation"
  | "platform_infrastructure"
  | "quality_and_defects"
  | "security_and_compliance"
  | "mixed"
  | "unclassified";

/**
 * The task vocabulary the AI-suitability stage classifies against. Eight
 * types; the backlog can only express the first five, because the last three
 * live in review chains and stakeholder time rather than in work packets.
 */
export const LAYER1_TASK_TYPES = [
  "implementation",
  "testing",
  "debugging",
  "documentation",
  "architecture",
  "review",
  "approval",
  "stakeholder",
] as const;

export type Layer1TaskType = (typeof LAYER1_TASK_TYPES)[number];

/** Task types a work packet can express. The other three are not in scope. */
export const PACKET_TASK_TYPES: readonly Layer1TaskType[] = [
  "implementation",
  "testing",
  "debugging",
  "documentation",
  "architecture",
];

/**
 * Keyword routes from a free-form `category` (and, failing that, the required
 * skills) to a task type. `category` is an open string in this engine — real
 * backlogs carry "backend", "frontend", "auth", "infra", "refactor" — so this
 * is a recognition pass with an explicit fallback, never a lookup that
 * pretends every value was known.
 */
const TASK_TYPE_KEYWORDS: Array<{ type: Layer1TaskType; words: readonly string[] }> = [
  { type: "testing", words: ["test", "qa", "quality", "coverage", "e2e", "verification"] },
  { type: "debugging", words: ["bug", "defect", "fix", "incident", "hotfix", "regression", "triage"] },
  { type: "documentation", words: ["doc", "readme", "runbook", "guide", "adr", "spec_writing"] },
  {
    type: "architecture",
    words: ["architect", "design", "spike", "research", "migration", "platform", "infra", "infrastructure", "devops", "sre"],
  },
];

/** Dominance threshold for naming an archetype. Stated, not fitted. */
const ARCHETYPE_DOMINANCE = 0.4;

/**
 * The sensitivity at which this engine's own policy gate raises
 * `AI_ON_SECURITY_SENSITIVE` at the DEFAULT risk tolerance (policy.ts raises
 * the bar to "high" only for a high-risk-tolerance workspace). Layer 1 does
 * not receive the policy context, so it classifies at the stricter default and
 * says so rather than guessing which workspace it is in.
 */
const POLICY_SENSITIVE_AT: SensitivityLevel = "medium";

const SENSITIVITY_ORDER: SensitivityLevel[] = ["none", "low", "medium", "high"];

export function sensitivityAtLeast(
  value: SensitivityLevel,
  threshold: SensitivityLevel,
): boolean {
  return SENSITIVITY_ORDER.indexOf(value) >= SENSITIVITY_ORDER.indexOf(threshold);
}

export type DependencyStructure = "independent" | "shallow_chain" | "deep_chain";

export interface ProjectClassification extends Layer1StageBase {
  stage: "project_classification";
  archetype: ProjectArchetype;
  /** Effort-weighted share of the backlog by task type. Sums to 1 (or 0). */
  taskTypeShares: Record<Layer1TaskType, number>;
  /** Per-packet task type, so a reader can check the routing item by item. */
  taskTypeByPacket: Map<string, { type: Layer1TaskType; recognised: boolean }>;
  complexity: {
    /**
     * THE LOAD-BEARING OUTPUT. Complexity of the AI-ASSIGNED work, from its
     * profiled review intensity. Selects the loop rate in stage 7.
     */
    aiAssignedBand: "simple" | "medium" | "complex";
    /** The same reading across the whole backlog. Reported, never used. */
    backlogBand: "simple" | "medium" | "complex";
    meanReviewIntensity: number;
    /** True when at least one packet declared its own review intensity. */
    profiled: boolean;
  };
  dependencies: {
    structure: DependencyStructure;
    /** Items that depend on another item in the plan, as a share of all. */
    dependentItemShare: number;
    /** Longest chain of in-plan dependencies. */
    maxDepth: number;
  };
  sensitivity: {
    max: SensitivityLevel;
    /** Effort share at or above the policy-relevant sensitivity. */
    policySensitiveEffortShare: number;
    policySensitiveItemCount: number;
    highBlastRadiusItemCount: number;
  };
}

export interface ProjectClassificationInput {
  packets: WorkPacket[];
  /** Packet ids the plan routes to AI execution. A plan fact, not a prediction. */
  aiPacketIds: ReadonlySet<string>;
}

/**
 * Complexity of a set of packets, from their profiled review intensity.
 *
 * MOVED, NOT REWRITTEN. This is verbatim the function `ai-usage.ts` has used
 * since the per-phase decomposition landed, including its default and its two
 * boundaries. It is the one line of stage 1 that a published number depends
 * on, so it is the one line that may not change.
 *
 * Proxy: reviewIntensity (0-1) tracks how demanding the work is; the engine
 * default (1/3) lands in "medium". Complexity is not stored on packets, so
 * this is a labeled derivation, not a measurement.
 */
export function meanComplexityBand(
  packets: WorkPacket[],
  packetIds: ReadonlySet<string>,
): "simple" | "medium" | "complex" {
  const relevant = packets.filter((p) => packetIds.has(p.id));
  if (relevant.length === 0) return "medium";
  const mean =
    relevant.reduce((sum, p) => sum + (p.reviewIntensity ?? 1 / 3), 0) / relevant.length;
  if (mean < 0.25) return "simple";
  if (mean < 0.5) return "medium";
  return "complex";
}

/**
 * The keyword routes as compiled matchers, built once at module load.
 *
 * `classifyProject` runs on every `inferAiWorkload` call, and that runs several
 * times per published estimate (Layer 3's monotonicity probes and its revision
 * loop). Scanning each packet's text once per keyword — around thirty
 * substring searches per item, twice over, because the modernisation reading
 * repeated the work — was the single most expensive thing in the pipeline when
 * it was measured. One case-insensitive alternation per route does the same job
 * against the fields directly, with no joined-and-lowercased copy to allocate.
 *
 * Equivalent to the per-keyword scan it replaces: no keyword contains a space,
 * so no match can straddle the boundary between a category and a skill.
 */
const TASK_TYPE_MATCHERS: Array<{ type: Layer1TaskType; pattern: RegExp }> =
  TASK_TYPE_KEYWORDS.map((route) => ({
    type: route.type,
    pattern: new RegExp(route.words.join("|"), "i"),
  }));

function matchesField(packet: WorkPacket, pattern: RegExp): boolean {
  if (pattern.test(packet.category)) return true;
  for (const skill of packet.requiredSkills) {
    if (pattern.test(skill)) return true;
  }
  return false;
}

/** The task type a packet expresses, and whether anything recognised it. */
export function classifyTaskType(packet: WorkPacket): {
  type: Layer1TaskType;
  recognised: boolean;
} {
  for (const route of TASK_TYPE_MATCHERS) {
    if (matchesField(packet, route.pattern)) {
      return { type: route.type, recognised: true };
    }
  }
  // Everything else is code that has to be written. That is the right default
  // for a software backlog and it is stated as a default, so a reader can see
  // which items were recognised and which fell through.
  return { type: "implementation", recognised: false };
}

export function classifyProject(
  input: ProjectClassificationInput,
): ProjectClassification {
  const { packets, aiPacketIds } = input;
  const allIds = new Set(packets.map((p) => p.id));

  let totalEffort = 0;
  let profiledCount = 0;
  let intensityWeight = 0;
  let intensitySum = 0;
  let sensitiveEffort = 0;
  let sensitiveItems = 0;
  let highBlastRadius = 0;
  let maxSensitivity: SensitivityLevel = "none";

  for (const packet of packets) {
    const hours = packet.effortHours.expected;
    totalEffort += hours;

    if (packet.reviewIntensity !== undefined) profiledCount += 1;
    if (hours > 0) {
      intensityWeight += hours;
      intensitySum += (packet.reviewIntensity ?? 1 / 3) * hours;
    }

    if (sensitivityAtLeast(packet.securitySensitivity, POLICY_SENSITIVE_AT)) {
      sensitiveEffort += hours;
      sensitiveItems += 1;
    }
    if (
      SENSITIVITY_ORDER.indexOf(packet.securitySensitivity) >
      SENSITIVITY_ORDER.indexOf(maxSensitivity)
    ) {
      maxSensitivity = packet.securitySensitivity;
    }
    if (packet.blastRadius === "high") highBlastRadius += 1;
  }

  const policySensitiveEffortShare = totalEffort > 0 ? sensitiveEffort / totalEffort : 0;

  // THE TEXT PASS, ON FIRST READ ONLY.
  //
  // Routing free-form categories onto task types is the most expensive thing
  // this stage does, and it is the part NO published number depends on: the one
  // load-bearing output here is the complexity band, which comes from review
  // intensity. So the archetype, the task-type mix and the per-packet routing
  // are computed the first time something asks for them and cached — which on
  // Layer 3's monotonicity probes and revision re-runs is never. Same reasoning
  // as `lazyFacts`, applied to the readings rather than to the prose.
  const text = memo(() => {
    const byPacket = new Map<string, { type: Layer1TaskType; recognised: boolean }>();
    const effortByType: Record<Layer1TaskType, number> = {
      implementation: 0,
      testing: 0,
      debugging: 0,
      documentation: 0,
      architecture: 0,
      review: 0,
      approval: 0,
      stakeholder: 0,
    };
    let recognisedCount = 0;
    let modernisationEffort = 0;
    for (const packet of packets) {
      const routed = classifyTaskType(packet);
      byPacket.set(packet.id, routed);
      if (routed.recognised) recognisedCount += 1;
      if (matchesField(packet, MODERNISATION_PATTERN)) {
        modernisationEffort += packet.effortHours.expected;
      }
      effortByType[routed.type] += packet.effortHours.expected;
    }
    const shares = {} as Record<Layer1TaskType, number>;
    for (const type of LAYER1_TASK_TYPES) {
      shares[type] = totalEffort > 0 ? effortByType[type] / totalEffort : 0;
    }
    return {
      byPacket,
      shares,
      recognisedCount,
      archetype: chooseArchetype(shares, policySensitiveEffortShare, {
        itemCount: packets.length,
        recognisedCount,
        modernisationShare: totalEffort > 0 ? modernisationEffort / totalEffort : 0,
      }),
    };
  });

  // Dependency structure, over IN-PLAN dependencies only: a reference to a
  // packet outside this plan is not a chain this plan has to sequence.
  let dependentItems = 0;
  for (const packet of packets) {
    if (packet.dependencies.some((dep) => allIds.has(dep))) dependentItems += 1;
  }
  const maxDepth = longestDependencyChain(packets, allIds);
  const structure: DependencyStructure =
    maxDepth <= 1 ? "independent" : maxDepth <= 3 ? "shallow_chain" : "deep_chain";

  const aiAssignedBand = meanComplexityBand(packets, aiPacketIds);
  const backlogBand = meanComplexityBand(packets, allIds);
  const meanReviewIntensity = intensityWeight > 0 ? intensitySum / intensityWeight : 1 / 3;

  const facts = (): Layer1Fact[] => {
    const { archetype, shares: taskTypeShares, recognisedCount } = text();
    return [
      fact({
        key: "project.archetype",
        label: "What this project mostly is",
        unit: "",
        category: archetype,
        provenance: recognisedCount > 0 ? "layer1_inference" : "project_class_default",
        source:
          recognisedCount > 0
            ? "the categories and required skills on your backlog items, weighted by their estimated effort"
            : "the engine's default for a backlog whose item categories it does not recognise",
        basis:
          recognisedCount > 0
            ? `${recognisedCount} of ${packets.length} item${packets.length === 1 ? "" : "s"} carry a category this engine recognises; the archetype is whichever kind of work holds more than ${Math.round(ARCHETYPE_DOMINANCE * 100)}% of the estimated effort, or "mixed" when none does.`
            : `No item category on this backlog matched a known kind of work, so the project is reported as unclassified rather than assigned an archetype it has not earned. Nothing downstream reads this value.`,
      }),
      fact({
        key: "project.taskTypeMix",
        label: "Share of effort that is writing code",
        unit: "fraction of estimated effort",
        range: pointRange(Math.round(taskTypeShares.implementation * 1000) / 1000),
        provenance: "customer_data",
        source: "your backlog's item categories and effort estimates",
        basis: `${Math.round(taskTypeShares.implementation * 100)}% of estimated effort is implementation work; the remainder is testing (${Math.round(taskTypeShares.testing * 100)}%), debugging (${Math.round(taskTypeShares.debugging * 100)}%), documentation (${Math.round(taskTypeShares.documentation * 100)}%) and architecture or platform work (${Math.round(taskTypeShares.architecture * 100)}%).`,
      }),
      fact({
        key: "project.reviewApprovalStakeholderWork",
        label: "Review, approval and stakeholder work",
        unit: "fraction of estimated effort",
        range: pointRange(0),
        provenance: "unavailable",
        source: "",
        basis: "",
        unavailableReason:
          "Review, approval and stakeholder time are modeled in this plan's review chains and mentorships, which Layer 1 does not receive — it is given work packets only. They are shown as zero here because Layer 1 cannot see them, not because the plan contains none; the plan's own cost model prices them separately.",
      }),
      fact({
        key: "project.complexity",
        label: "How demanding the AI-assigned work is",
        unit: "",
        category: aiAssignedBand,
        provenance: profiledCount > 0 ? "customer_data" : "project_class_default",
        source:
          profiledCount > 0
            ? "the profiled review intensity of the AI-assigned items"
            : "the engine's default review intensity, because no item declared one",
        basis: `Review intensity averages ${Math.round(meanReviewIntensity * 100)}% across the work, which reads as "${aiAssignedBand}". ${profiledCount} of ${packets.length} item${packets.length === 1 ? "" : "s"} declared their own intensity; the rest take the engine's ${Math.round((1 / 3) * 100)}% default. This is the one reading in this stage the forecast depends on: it selects the execution-loop rate.`,
      }),
      fact({
        key: "project.dependencyStructure",
        label: "How interconnected the work is",
        unit: "",
        category: structure,
        provenance: "customer_data",
        source: "the dependency links on your backlog items",
        basis: `${dependentItems} of ${packets.length} item${packets.length === 1 ? "" : "s"} depend on another item in this plan, and the longest chain is ${maxDepth} deep. Interconnected work needs more integration and re-verification per delivered hour; this reading is reported, and the model that would apply it is measured and not applied (see stage 6).`,
      }),
      fact({
        key: "project.securitySensitivity",
        label: "Security-sensitive work",
        unit: "fraction of estimated effort",
        range: pointRange(Math.round(policySensitiveEffortShare * 1000) / 1000),
        provenance: "customer_data",
        source: "the security classification on your backlog items",
        basis: `${sensitiveItems} item${sensitiveItems === 1 ? "" : "s"} (${Math.round(policySensitiveEffortShare * 100)}% of estimated effort) sit at or above "${POLICY_SENSITIVE_AT}" sensitivity, the level at which this engine's policy gate keeps work off AI at the default risk tolerance. The highest sensitivity on the backlog is "${maxSensitivity}".`,
      }),
      fact({
        key: "project.policyThreshold",
        label: "The company's own AI policy threshold",
        unit: "",
        category: POLICY_SENSITIVE_AT,
        provenance: "unavailable",
        source: "",
        basis: "",
        unavailableReason: `Layer 1 is given work packets, not the policy context, so it cannot read this workspace's risk tolerance or its allow-AI-on-sensitive-work setting. It classifies at the stricter default ("${POLICY_SENSITIVE_AT}"); a high-risk-tolerance workspace applies the gate one level higher, and the plan's own policy evaluation — not this classification — is what actually routes work.`,
      }),
    ];
  };

  return lazyFacts<Omit<ProjectClassification, "facts">>(
    {
      stage: "project_classification",
      order: 1,
      title:
        "What kind of project this is: archetype, task mix, complexity, dependencies, sensitivity.",
      get archetype() {
        return text().archetype;
      },
      get taskTypeShares() {
        return text().shares;
      },
      get taskTypeByPacket() {
        return text().byPacket;
      },
      complexity: {
        aiAssignedBand,
        backlogBand,
        meanReviewIntensity,
        profiled: profiledCount > 0,
      },
      dependencies: {
        structure,
        dependentItemShare: packets.length > 0 ? dependentItems / packets.length : 0,
        maxDepth,
      },
      sensitivity: {
        max: maxSensitivity,
        policySensitiveEffortShare,
        policySensitiveItemCount: sensitiveItems,
        highBlastRadiusItemCount: highBlastRadius,
      },
    },
    facts,
  );
}

/** Categories that name rework of something that already exists. */
const MODERNISATION_PATTERN =
  /refactor|modernis|moderniz|upgrade|migrat|rewrite|legacy|deprecat/i;

function chooseArchetype(
  shares: Record<Layer1TaskType, number>,
  policySensitiveEffortShare: number,
  context: { itemCount: number; recognisedCount: number; modernisationShare: number },
): ProjectArchetype {
  if (context.itemCount === 0) return "unclassified";
  if (context.recognisedCount === 0 && policySensitiveEffortShare < ARCHETYPE_DOMINANCE) {
    return "unclassified";
  }
  // Security first: it is the reading that changes what may be automated at
  // all, so a backlog that is mostly restricted work is described by that
  // rather than by what the restricted work happens to be about.
  if (policySensitiveEffortShare >= ARCHETYPE_DOMINANCE) return "security_and_compliance";

  if (context.modernisationShare >= ARCHETYPE_DOMINANCE) return "modernisation";
  if (shares.architecture >= ARCHETYPE_DOMINANCE) return "platform_infrastructure";
  if (shares.testing + shares.debugging >= ARCHETYPE_DOMINANCE) return "quality_and_defects";
  if (shares.implementation >= ARCHETYPE_DOMINANCE) return "feature_delivery";
  return "mixed";
}

/**
 * Longest chain of in-plan dependencies, counted in items. Cycles are already
 * rejected by `validateExecutionPlan`, but this guards against one anyway
 * rather than recursing forever if it is ever called on unvalidated input.
 */
function longestDependencyChain(
  packets: WorkPacket[],
  inPlan: ReadonlySet<string>,
): number {
  const byId = new Map(packets.map((p) => [p.id, p]));
  const depth = new Map<string, number>();
  const visiting = new Set<string>();

  const walk = (id: string): number => {
    const cached = depth.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 1;
    visiting.add(id);
    const packet = byId.get(id);
    let best = 1;
    for (const dep of packet?.dependencies ?? []) {
      if (!inPlan.has(dep)) continue;
      best = Math.max(best, 1 + walk(dep));
    }
    visiting.delete(id);
    depth.set(id, best);
    return best;
  };

  let longest = 0;
  for (const packet of packets) longest = Math.max(longest, walk(packet.id));
  return longest;
}
