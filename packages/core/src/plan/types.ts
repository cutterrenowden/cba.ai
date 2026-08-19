/**
 * Internal planning-engine model. Compositions are DATA, not enum members:
 * an execution plan is resources + work packets + assignments + review
 * chains + mentorship + sequencing. Public mirrors of these shapes live in
 * @cba/contracts and are mapped at the API boundary.
 */
import type {
  ResourceProfile,
  SensitivityLevel,
  Triplet,
} from "@cba/contracts";

import { ValidationError } from "../validation";
import { T } from "./triplet";

export interface PlanResource {
  /** Unique reference within the plan, e.g. "senior-eng". */
  ref: string;
  profile: ResourceProfile;
  /** Heads from the profile allocated to this plan (<= headcount). */
  quantity: number;
}

export interface WorkPacket {
  id: string;
  /** Work-item externalKeys this packet covers. */
  taskRefs: string[];
  category: string;
  /** Human-equivalent effort. */
  effortHours: Triplet;
  /** 0-1: share of the work an AI agent could do with human review. */
  aiSuitability: number;
  /**
   * 0-1: how much human review the finished work needs relative to its
   * size. Absent means the engine's historical default (1/3, i.e. a 10%
   * review-effort fraction - see reviewFraction() in scenario.ts).
   */
  reviewIntensity?: number;
  /** Where aiSuitability/category/reviewIntensity came from. */
  profileProvenance?: "declared" | "llm_inferred" | "default";
  /**
   * Where effortHours came from: an explicit estimate, story points x the
   * configured hours-per-point, or the engine default (with widened
   * uncertainty). Presentation-and-evidence metadata only; never feeds a
   * computation.
   */
  effortProvenance?: "declared" | "story_points" | "default";
  /**
   * Work-item priority; drives which packets reduced-scope plans defer
   * (lowest priority first, dependency-safe). Absent = "medium".
   */
  priority?: "critical" | "high" | "medium" | "low";
  requiredSkills: string[];
  securitySensitivity: SensitivityLevel;
  blastRadius?: "low" | "medium" | "high";
  /** Packet ids this packet depends on. */
  dependencies: string[];
}

/**
 * Review effort as a fraction of packet effort: a 5%-20% band driven by the
 * packet's reviewIntensity. The default intensity (1/3) maps to exactly the
 * engine's historical 10% fraction, so packets without a profile behave as
 * before. Intensity comes from the task profiler (an LLM proposal) or the
 * caller; the mapping itself is deterministic. Lives here (not scenario.ts)
 * because the capacity engine also prices review load with it.
 */
export function reviewFraction(packet: WorkPacket): number {
  const intensity = packet.reviewIntensity ?? 1 / 3;
  return 0.05 + 0.15 * intensity;
}

export type ExecutionMode = "human" | "ai_generation";

export interface Assignment {
  packetId: string;
  resourceRef: string;
  /** Fraction of the packet's effort executed by this resource. */
  share: number;
  executionMode: ExecutionMode;
}

export interface ReviewStep {
  resourceRef: string;
  /** Review hours per packet (not per share). */
  hours: Triplet;
  kind: "code_review" | "qa" | "security_review" | "approval";
}

export interface MentorshipAllocation {
  /** Resource ref of the mentee (intern) resource. */
  menteeRef: string;
  mentorRef: string;
  hoursPerWeek: number;
}

export interface ExecutionPlanInput {
  id: string;
  /** Composition template that produced this candidate. */
  templateId: string;
  label: string;
  resources: PlanResource[];
  packets: WorkPacket[];
  assignments: Assignment[];
  /** packetId -> ordered review chain. */
  reviewChains: Record<string, ReviewStep[]>;
  mentorships: MentorshipAllocation[];
  /** Pricing-table id of the AI model used by ai_agent resources. */
  aiModelId?: string;
  /**
   * The scope TARGET this plan was generated at (1 = full backlog) — the
   * ladder rung, and the `@suffix` in the plan id. Since the deferral model
   * (trust cycle 3) it is a LABEL, never a factor: reduced-scope plans
   * contain only the kept packets at FULL effort, and the reduction lives
   * in deferredPacketIds. Nothing multiplies effort by scopePct.
   *
   * It is a floor, not an outcome: whole items rarely divide to the
   * requested percentage, so a scope-0.7 plan usually delivers more than
   * 70%. Surfaces quoting a delivered percentage must read
   * `deliveredEffortShare`, not this.
   */
  scopePct: number;
  /**
   * Packet ids deferred by a reduced-scope plan: lowest-priority packets
   * whose dependents are all deferred too, fitted to the (1 - scope)
   * effort budget. Empty/absent for full-scope plans.
   */
  deferredPacketIds?: string[];
  /**
   * What this plan ACTUALLY delivers: kept expected effort as a share of
   * the submitted backlog's expected effort (1 = full backlog). Together
   * with `packets` and `deferredPacketIds` it partitions the submission —
   * the delivered set, the deferred set, and the share of the work each
   * carries all come from one selection. Absent on plans stored before the
   * field existed; readers should fall back to `scopePct` there.
   */
  deliveredEffortShare?: number;
  /**
   * Packets the template routed to HUMAN execution because company policy
   * forbids AI implementation at their security sensitivity. Disclosure
   * for the UI ("kept human-owned per policy"); the assignments already
   * reflect the routing.
   *
   * DELIBERATELY NARROW: it records only items AI would OTHERWISE have
   * executed — those scoring above the template's own suitability
   * threshold. It is therefore NOT the answer to "why is this item
   * human-owned?", and surfaces that used it as one disagreed with each
   * other. Read `humanOwnershipReasons` for that.
   */
  policyReroutedPacketIds?: string[];
  /**
   * The ONE canonical reason each fully human-owned packet is not executed
   * by AI (see `HumanOwnershipReason`). Present on plans that staff AI at
   * all; absent (and to be treated as unknown) on plans stored before the
   * field existed.
   */
  humanOwnershipReasons?: Record<string, HumanOwnershipReason>;
}

/**
 * Why an item in an AI-staffed plan is human-owned — derived once, in the
 * engine, so every surface tells the same story.
 *
 * THE DEFECT THIS EXISTS FOR (evaluator: VP). On an AI-heavy plan the hero
 * said two security-labeled items stayed human because they were "a poor fit
 * for AI generation", the evidence section said they stayed human "under the
 * AI usage policy" because they were security-labeled, and the recommended
 * card showed no policy disclosure at all — three surfaces, three stories,
 * about the governance guarantee that matters most. Each surface had derived
 * the reason for itself from a different signal: the card and the hero from
 * `policyReroutedPacketIds` (which records only work AI would otherwise have
 * done, so it is empty when a restricted item ALSO scores low on
 * suitability), the evidence from the security classification.
 *
 * THE TIE-BREAK RULE. An item can be human-owned for both reasons at once.
 * When policy would keep a security-sensitive item human, that is the
 * governance-relevant fact and it wins — the customer's guarantee is that
 * policy holds regardless of how the profiler scored the work. Where policy
 * has nothing to say, the reason is suitability, and it is stated as such
 * rather than dressed up as policy.
 */
export type HumanOwnershipReason =
  /** Security-sensitive, and company policy keeps it off AI. */
  | "policy_restricted"
  /** Policy is silent; the profiler rated it a poor fit for AI generation. */
  | "low_ai_suitability";

const SHARE_TOLERANCE = 1e-6;

/**
 * Structural invariants. Throws ValidationError (never silently fixes):
 * - every assignment references an existing packet and resource
 * - shares per packet sum to 1
 * - ai_generation assignments target ai_agent resources (and vice versa)
 * - no dependency cycles among packets
 * - quantities are positive and do not exceed profile headcount
 * - mentorship refs exist; every intern resource with assignments has a mentor
 * - review chains reference existing resources
 * - all triplets are ordered
 */
export function validateExecutionPlan(plan: ExecutionPlanInput): void {
  const packetIds = new Set(plan.packets.map((p) => p.id));
  const resourceByRef = new Map(plan.resources.map((r) => [r.ref, r]));

  if (plan.scopePct <= 0 || plan.scopePct > 1) {
    throw new ValidationError(`scopePct must be in (0, 1], got ${plan.scopePct}`, "PLAN_SCOPE");
  }

  for (const resource of plan.resources) {
    if (resource.quantity <= 0) {
      throw new ValidationError(`Resource ${resource.ref} has non-positive quantity`, "PLAN_RESOURCE_QUANTITY");
    }
    if (resource.quantity > resource.profile.headcount) {
      throw new ValidationError(
        `Resource ${resource.ref} allocates ${resource.quantity} heads but the profile has ${resource.profile.headcount}`,
        "PLAN_RESOURCE_QUANTITY",
      );
    }
  }

  for (const packet of plan.packets) {
    if (!T.isValid(packet.effortHours)) {
      throw new ValidationError(`Packet ${packet.id} effortHours triplet is out of order`, "PLAN_TRIPLET");
    }
    for (const dep of packet.dependencies) {
      if (!packetIds.has(dep)) {
        throw new ValidationError(`Packet ${packet.id} depends on unknown packet ${dep}`, "PLAN_DEPENDENCY");
      }
    }
  }

  const shares = new Map<string, number>();
  for (const assignment of plan.assignments) {
    if (!packetIds.has(assignment.packetId)) {
      throw new ValidationError(`Assignment references unknown packet ${assignment.packetId}`, "PLAN_ASSIGNMENT");
    }
    const resource = resourceByRef.get(assignment.resourceRef);
    if (!resource) {
      throw new ValidationError(`Assignment references unknown resource ${assignment.resourceRef}`, "PLAN_ASSIGNMENT");
    }
    if (assignment.share <= 0 || assignment.share > 1) {
      throw new ValidationError(
        `Assignment share must be in (0, 1], got ${assignment.share} for packet ${assignment.packetId}`,
        "PLAN_ASSIGNMENT",
      );
    }
    const isAiResource = resource.profile.type === "ai_agent";
    if (assignment.executionMode === "ai_generation" && !isAiResource) {
      throw new ValidationError(
        `ai_generation assignment on packet ${assignment.packetId} targets non-AI resource ${assignment.resourceRef}`,
        "PLAN_ASSIGNMENT",
      );
    }
    if (assignment.executionMode === "human" && isAiResource) {
      throw new ValidationError(
        `human assignment on packet ${assignment.packetId} targets AI resource ${assignment.resourceRef}`,
        "PLAN_ASSIGNMENT",
      );
    }
    shares.set(assignment.packetId, (shares.get(assignment.packetId) ?? 0) + assignment.share);
  }

  for (const packet of plan.packets) {
    const total = shares.get(packet.id) ?? 0;
    if (Math.abs(total - 1) > SHARE_TOLERANCE) {
      throw new ValidationError(
        `Packet ${packet.id} assignment shares sum to ${total}, expected 1`,
        "PLAN_ASSIGNMENT_SHARES",
      );
    }
  }

  const cycles = findPacketCycles(plan.packets);
  if (cycles.length > 0) {
    throw new ValidationError(
      `Packet dependency cycle: ${cycles[0].join(" -> ")}`,
      "PLAN_DEPENDENCY_CYCLE",
    );
  }

  for (const [packetId, chain] of Object.entries(plan.reviewChains)) {
    if (!packetIds.has(packetId)) {
      throw new ValidationError(`Review chain references unknown packet ${packetId}`, "PLAN_REVIEW");
    }
    for (const step of chain) {
      if (!resourceByRef.has(step.resourceRef)) {
        throw new ValidationError(`Review step references unknown resource ${step.resourceRef}`, "PLAN_REVIEW");
      }
      if (!T.isValid(step.hours)) {
        throw new ValidationError(`Review step hours triplet is out of order for packet ${packetId}`, "PLAN_TRIPLET");
      }
    }
  }

  for (const mentorship of plan.mentorships) {
    if (!resourceByRef.has(mentorship.menteeRef) || !resourceByRef.has(mentorship.mentorRef)) {
      throw new ValidationError(
        `Mentorship references unknown resource (${mentorship.menteeRef} -> ${mentorship.mentorRef})`,
        "PLAN_MENTORSHIP",
      );
    }
  }

  // Interns doing work must have a mentor: a structural safety rule, not a
  // preference. (Preserves the existing "intern without supervision" warning
  // as a hard invariant at the plan level.)
  const internRefsWithWork = new Set(
    plan.assignments
      .filter((a) => resourceByRef.get(a.resourceRef)?.profile.type === "intern")
      .map((a) => a.resourceRef),
  );
  const mentoredRefs = new Set(plan.mentorships.map((m) => m.menteeRef));
  for (const ref of internRefsWithWork) {
    if (!mentoredRefs.has(ref)) {
      throw new ValidationError(`Intern resource ${ref} has assignments but no mentor`, "PLAN_MENTORSHIP");
    }
  }
}

export function findPacketCycles(packets: WorkPacket[]): string[][] {
  const byId = new Map(packets.map((p) => [p.id, p]));
  const state = new Map<string, "visiting" | "done">();
  const cycles: string[][] = [];

  function visit(id: string, path: string[]): void {
    const current = state.get(id);
    if (current === "done") return;
    if (current === "visiting") {
      const start = path.indexOf(id);
      cycles.push([...path.slice(start), id]);
      return;
    }
    state.set(id, "visiting");
    for (const dep of byId.get(id)?.dependencies ?? []) {
      if (byId.has(dep)) visit(dep, [...path, id]);
    }
    state.set(id, "done");
  }

  for (const id of byId.keys()) visit(id, []);
  return cycles;
}
