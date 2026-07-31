/**
 * Presentation-only version ordinals for recomputed what-if analyses
 * (audit BL-04 AC3 residual / C2-03 / qa-c2-N1): two recomputes with the
 * same override set were mutually indistinguishable rows. Each derived
 * analysis gets a created-at ordinal within its ROOT lineage — the
 * baseline is implicitly v1 and every descendant (children, recomputes of
 * recomputes, …) numbers v2, v3, … in creation order across the whole
 * family, so a recompute-of-a-recompute no longer restarts at "v2".
 *
 * Derived from the analyses the caller already fetched; nothing here feeds
 * a computation. If any ancestor of a recompute falls outside the fetched
 * window the chain cannot be resolved to its baseline, so that analysis
 * gets no label — callers render a missing entry as a plain "Recomputed"
 * marker rather than guessing an ordinal that could collide.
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
  const byId = new Map(analyses.map((analysis) => [analysis.id, analysis]));

  // Root lineage per recompute: walk parent links while they resolve
  // inside the fetched window. A broken chain (ancestor not fetched) or a
  // cycle yields no root, hence no label.
  const families = new Map<string, VersionLabelInput[]>();
  for (const analysis of analyses) {
    if (!analysis.parentId) continue;
    let cursor: VersionLabelInput | undefined = analysis;
    const seen = new Set<string>([analysis.id]);
    while (cursor?.parentId) {
      const parent = byId.get(cursor.parentId);
      if (!parent || seen.has(parent.id)) {
        cursor = undefined;
        break;
      }
      seen.add(parent.id);
      cursor = parent;
    }
    if (!cursor) continue;
    const family = families.get(cursor.id) ?? [];
    family.push(analysis);
    families.set(cursor.id, family);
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
