import type { HumanOwnershipReason, PublicExecutionPlan } from "@cba/contracts";
import { HUMAN_OWNERSHIP_REASON_DETAIL, HUMAN_OWNERSHIP_REASON_TEXT } from "@cba/contracts";

/**
 * The single reader for "why is this item human-owned on this plan?".
 *
 * THE DEFECT (evaluator: VP). On a recommended AI-heavy plan the hero said
 * two security-labeled items stayed human because they were "a poor fit for
 * AI generation", the evidence section said they stayed human "under the AI
 * usage policy", and the recommended card carried no policy disclosure at
 * all. Each surface had derived the reason for itself: the hero and the card
 * from `policyReroutedPacketIds`, the evidence from the security
 * classification. `policyReroutedPacketIds` records only work AI would
 * OTHERWISE have executed, so it is EMPTY for a restricted item that also
 * scores low on AI suitability — which is exactly the case those items hit.
 *
 * The engine now derives one canonical reason per item
 * (`plan.humanOwnershipReasons`), preferring the policy explanation whenever
 * policy would keep a security-sensitive item human. Every surface reads it
 * through this module and renders the SAME phrase.
 */

export type { HumanOwnershipReason };

/**
 * Items with no AI assignment at all — work that stays entirely human.
 * Order follows the plan's assignment order, so item lists are stable.
 */
export function humanOwnedItemIds(plan: PublicExecutionPlan): string[] {
  const aiIds = new Set(
    plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const assignment of plan.assignments) {
    if (aiIds.has(assignment.packetId) || seen.has(assignment.packetId)) continue;
    seen.add(assignment.packetId);
    ids.push(assignment.packetId);
  }
  return ids;
}

/**
 * The canonical reason for one item, or null when the item is not
 * human-owned on this plan (or the plan has no AI work to contrast it with).
 *
 * LEGACY PAYLOADS. `humanOwnershipReasons` is absent on analyses stored
 * before the engine derived it; there the only signal available is
 * `policyReroutedPacketIds`, which is what those payloads were rendered
 * with at the time. Falling back to it keeps old analyses readable without
 * inventing a reason the engine never computed.
 */
export function humanOwnershipReasonFor(
  plan: PublicExecutionPlan,
  packetId: string,
): HumanOwnershipReason | null {
  const reasons = plan.humanOwnershipReasons;
  if (reasons) return reasons[packetId] ?? null;
  if (!humanOwnedItemIds(plan).includes(packetId)) return null;
  const hasAiWork = plan.assignments.some((a) => a.executionMode === "ai_generation");
  if (!hasAiWork) return null;
  return (plan.policyReroutedPacketIds ?? []).includes(packetId)
    ? "policy_restricted"
    : "low_ai_suitability";
}

/** Human-owned items grouped by their canonical reason, in plan order. */
export function humanOwnedByReason(plan: PublicExecutionPlan): Record<HumanOwnershipReason, string[]> {
  const grouped: Record<HumanOwnershipReason, string[]> = {
    policy_restricted: [],
    low_ai_suitability: [],
  };
  for (const id of humanOwnedItemIds(plan)) {
    const reason = humanOwnershipReasonFor(plan, id);
    if (reason) grouped[reason].push(id);
  }
  return grouped;
}

/** The shared phrase — the string every surface must print for a reason. */
export function humanOwnershipPhrase(reason: HumanOwnershipReason): string {
  return HUMAN_OWNERSHIP_REASON_TEXT[reason];
}

/** The because-clause a surface adds when it has room for one. */
export function humanOwnershipDetail(reason: HumanOwnershipReason): string {
  return HUMAN_OWNERSHIP_REASON_DETAIL[reason];
}

/**
 * The evidence section's one-line statement of what the RECOMMENDED plan
 * does with a security-classified item: the same canonical phrase the hero
 * and the card print, or the honest alternative when the plan does not keep
 * the item human at all.
 *
 * Deferral is handled by the caller (the page already says, in gold, that a
 * deferred item is not delivered at all); this answers the assignment
 * question only.
 */
export function humanOwnershipEvidenceNote(
  plan: PublicExecutionPlan | null,
  packetId: string,
): string | null {
  if (!plan) return null;
  const reason = humanOwnershipReasonFor(plan, packetId);
  if (reason) {
    return `On the recommended plan: ${humanOwnershipPhrase(reason)} — ${humanOwnershipDetail(reason)}.`;
  }
  const assignedToAi = plan.assignments.some(
    (a) => a.packetId === packetId && a.executionMode === "ai_generation",
  );
  if (assignedToAi) {
    return "On the recommended plan: implemented with AI assistance under human review — not kept human-owned.";
  }
  return null;
}
