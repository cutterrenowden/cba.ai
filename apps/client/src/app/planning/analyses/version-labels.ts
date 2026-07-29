/**
 * Presentation-only version ordinals for recomputed what-if analyses
 * (audit BL-04 AC3 residual / C2-03): two recomputes of the same parent
 * with the same override set were mutually indistinguishable rows. Each
 * derived analysis gets a created-at ordinal within its parent's family —
 * the parent is implicitly v1, its recomputes v2, v3, … in creation order.
 *
 * Derived from the analyses the caller already fetched; nothing here feeds
 * a computation. If a family's earlier siblings fall outside the fetched
 * window the ordinal is relative to the visible window — callers render a
 * missing entry as a plain "Recomputed" marker rather than guessing.
 */

export interface VersionLabelInput {
  id: string;
  parentId?: string | null;
  createdAt: string;
}

/** Map of analysis id → "v2" / "v3" … for every recompute in `analyses`. */
export function recomputeVersionLabels(
  analyses: VersionLabelInput[],
): Record<string, string> {
  const families = new Map<string, VersionLabelInput[]>();
  for (const analysis of analyses) {
    if (!analysis.parentId) continue;
    const family = families.get(analysis.parentId) ?? [];
    family.push(analysis);
    families.set(analysis.parentId, family);
  }

  const labels: Record<string, string> = {};
  for (const family of families.values()) {
    const ordered = [...family].sort(
      (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );
    ordered.forEach((analysis, index) => {
      labels[analysis.id] = `v${index + 2}`;
    });
  }
  return labels;
}
