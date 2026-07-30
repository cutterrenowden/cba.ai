/**
 * Deterministic WorkItemInput -> WorkPacket mapping, shared by the planning
 * service (analysis path) and the capacity service (standalone report over
 * the synced backlog). Pure: no DB, no LLM.
 */
import { T, type WorkPacket } from "@cba/core";
import type { WorkItemInput } from "@cba/contracts";

export const STORY_POINT_HOURS = 6;
export const DEFAULT_EFFORT_HOURS = 32;
export const DEFAULT_UNCERTAINTY = 2;

export interface WorkItemWithProfile extends WorkItemInput {
  profiled?: {
    aiSuitability: number;
    category: string;
    complexity: number;
    reviewIntensity: number;
    requiredSkills: string[];
    evidence: string[];
    confidence: number;
  };
}

export interface Clarification {
  question: string;
  relatedPath?: string;
  reason: string;
}

export function toWorkPacket(
  item: WorkItemWithProfile & { externalKey: string },
  clarifications: Clarification[],
): WorkPacket {
  let effortHours = item.estimatedHours;
  let effortProvenance: WorkPacket["effortProvenance"] = "declared";
  if (!effortHours && item.storyPoints !== undefined) {
    effortHours = T.fromNumber(item.storyPoints * STORY_POINT_HOURS, 1.5);
    effortProvenance = "story_points";
  }
  if (!effortHours) {
    effortHours = T.fromNumber(DEFAULT_EFFORT_HOURS, DEFAULT_UNCERTAINTY);
    effortProvenance = "default";
    clarifications.push({
      question: `Estimate effort for "${item.title}" (${item.externalKey}).`,
      relatedPath: `work.items.${item.externalKey}`,
      reason: `No estimate provided; defaulted to ${DEFAULT_EFFORT_HOURS}h expected with widened uncertainty.`,
    });
  }

  const aiSuitability =
    item.profiled?.aiSuitability ??
    (item.securitySensitivity === "high" ? 0.1 : item.securitySensitivity === "medium" ? 0.3 : 0.6);

  return {
    id: item.externalKey,
    taskRefs: [item.externalKey],
    category: item.profiled?.category ?? item.labels[0] ?? "general",
    effortHours,
    effortProvenance,
    priority: item.priority,
    aiSuitability,
    reviewIntensity: item.profiled?.reviewIntensity,
    profileProvenance: item.profiled ? "llm_inferred" : "default",
    requiredSkills:
      item.profiled && item.profiled.requiredSkills.length > 0
        ? item.profiled.requiredSkills
        : item.labels,
    securitySensitivity: item.securitySensitivity,
    blastRadius: item.blastRadius,
    dependencies: item.dependencies,
  };
}
