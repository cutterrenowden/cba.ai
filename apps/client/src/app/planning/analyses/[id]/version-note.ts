import { describeOverrides } from "@cba/api";
import type { RecomputeOverrides } from "@cba/contracts";

/**
 * What a recomputed version is actually running on.
 *
 * A version's stored `overrides` record only the settings THAT version
 * introduced. Every recompute starts from its parent's normalized inputs
 * (packages/api planning.ts: `applyOverrides(stored…, overrides)`), so a
 * setting an ancestor declared stays in force for every descendant that
 * does not replace it — invisibly. An engineering manager read v6's note
 * ("Answered effort estimates for 6 items; 1 confirmed dependency added;
 * 2 saved answers applied; 1 answer recorded") and could not tell the
 * version was running on the 6 h/week review-capacity override they had
 * declared back at v4 (pass-5 panel P1).
 *
 * This walks the parent chain and splits the settings in force into the
 * ones this version CHANGED and the ones it INHERITED, so the note can say
 * both and never conflate them.
 */

// The chain shape and the per-input source resolution live in
// ./input-sources — this module imports `@cba/api`, which pulls `node:crypto`
// into anything that bundles it, and the edit panel is a client component.
export type { VersionChainEntry } from "./input-sources";
import type { VersionChainEntry } from "./input-sources";

export interface InheritedOverride {
  /** The same phrase `describeOverrides` prints for that setting. */
  text: string;
  /** Version label of the ancestor that declared it, when known. */
  fromVersionLabel: string | null;
}

export interface VersionOverrideNote {
  /** Settings this version introduced (may be empty: identical replay). */
  changed: string[];
  /** Settings still in force from an earlier version, nearest ancestor first. */
  inherited: InheritedOverride[];
}

/**
 * Per-version bookkeeping, never inherited state: the recompute path
 * recounts saved answers from the parent's answer set on every run, so
 * each version already carries its own current counts. Reporting an
 * ancestor's counts as "still in force" would double-count them.
 */
const PER_VERSION_KEYS = new Set<string>(["answersApplied", "answersRecorded"]);

function declaredKeys(overrides: RecomputeOverrides | null | undefined): string[] {
  if (!overrides) return [];
  return Object.entries(overrides)
    .filter(([, value]) => value !== undefined)
    .map(([key]) => key);
}

function describeOne(key: string, value: unknown): string | undefined {
  const [text] = describeOverrides({ [key]: value } as RecomputeOverrides);
  return text;
}

export function versionOverrideNote(input: {
  analysis: VersionChainEntry;
  /** Every analysis the caller could fetch; missing ancestors simply stop the walk. */
  chain: readonly VersionChainEntry[];
  /** Version labels by analysis id (the same map the lineage banner uses). */
  versionLabels?: Record<string, string | undefined>;
}): VersionOverrideNote {
  const { analysis, chain, versionLabels = {} } = input;
  const changed = describeOverrides(analysis.overrides ?? null);

  const byId = new Map(chain.map((entry) => [entry.id, entry]));
  // A setting is inherited only if NOTHING nearer replaced it: this
  // version's own keys, then each ancestor's, claim the key as they are
  // walked. Multipliers compound rather than replace, but a version that
  // declares its own multiplier already prints it, so the nearest
  // declaration is the one a reader needs.
  const claimed = new Set<string>(declaredKeys(analysis.overrides));
  const inherited: InheritedOverride[] = [];
  const visited = new Set<string>([analysis.id]);

  let cursor = analysis.parentId ? byId.get(analysis.parentId) : undefined;
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    const overrides = cursor.overrides ?? null;
    for (const key of declaredKeys(overrides)) {
      if (claimed.has(key)) continue;
      claimed.add(key);
      if (PER_VERSION_KEYS.has(key)) continue;
      const text = describeOne(key, (overrides as Record<string, unknown>)[key]);
      if (text) inherited.push({ text, fromVersionLabel: versionLabels[cursor.id] ?? null });
    }
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
  }

  return { changed, inherited };
}

/** "Review capacity 6 h/week (declared) (from v4)" — one inherited setting. */
export function inheritedOverrideText(entry: InheritedOverride): string {
  return entry.fromVersionLabel ? `${entry.text} (from ${entry.fromVersionLabel})` : entry.text;
}

