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

export interface ExternalDependencyRef {
  /** The item that declared the reference. */
  key: string;
  title: string;
  /** The unresolved reference text (an external deliverable or unknown name). */
  dependsOn: string;
}

/**
 * Resolves dependency references before packet construction. Normalizers
 * and humans reference other items by KEY or by TITLE, and real backlogs
 * name EXTERNAL deliverables ("Churn model team API") that are not
 * plannable items at all. Title references are mapped to keys; unresolved
 * references are STRIPPED from the DAG and returned so the pipeline can
 * ask about their timing instead — one external reference must never
 * structurally invalidate every plan (rescue finding: it produced "No
 * composition template is applicable" on the CAD regression backlog).
 */
export function resolveDependencyReferences(
  items: Array<WorkItemInput & { externalKey: string }>,
): {
  externalDependencies: ExternalDependencyRef[];
  /** Items that listed themselves - almost always a typo; warned, never silent. */
  selfReferences: Array<{ key: string; title: string }>;
} {
  const keys = new Set(items.map((item) => item.externalKey));
  const byTitle = new Map<string, string>();
  for (const item of items) {
    byTitle.set(item.title.trim().toLowerCase(), item.externalKey);
  }
  const external: ExternalDependencyRef[] = [];
  const selfReferences: Array<{ key: string; title: string }> = [];
  for (const item of items) {
    const resolved: string[] = [];
    let selfNoted = false;
    const noteSelf = () => {
      if (!selfNoted) selfReferences.push({ key: item.externalKey, title: item.title });
      selfNoted = true;
    };
    for (const dep of item.dependencies) {
      const trimmed = dep.trim();
      if (keys.has(trimmed)) {
        if (trimmed === item.externalKey) noteSelf();
        else if (!resolved.includes(trimmed)) resolved.push(trimmed);
        continue;
      }
      const byTitleKey = byTitle.get(trimmed.toLowerCase());
      if (byTitleKey !== undefined) {
        if (byTitleKey === item.externalKey) noteSelf();
        else if (!resolved.includes(byTitleKey)) resolved.push(byTitleKey);
        continue;
      }
      external.push({ key: item.externalKey, title: item.title, dependsOn: trimmed });
    }
    item.dependencies = resolved;
  }
  return { externalDependencies: external, selfReferences };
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
