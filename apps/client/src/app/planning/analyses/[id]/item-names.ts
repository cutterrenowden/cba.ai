/**
 * Item-id → human-title presentation helpers (evaluator panel P1: deferred
 * and blocked work was identified only as "ITEM-2" with no mapping to the
 * titles the user typed, on every surface). The map comes from
 * `analysis.itemTitles`; every consumer degrades to the bare key when the
 * map is absent (legacy rows).
 */

export function itemLabel(key: string, titles: Record<string, string>): string {
  const title = titles[key];
  return title ? `${title} (${key})` : key;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Replaces whole-word occurrences of known item keys in a prose string
 * (engine messages, aggregated warnings) with `“title” (key)`. Longest
 * keys first so ITEM-12 is never half-matched by ITEM-1.
 */
export function nameItemRefs(text: string, titles: Record<string, string>): string {
  const keys = Object.keys(titles);
  if (keys.length === 0) return text;
  let result = text;
  for (const key of [...keys].sort((a, b) => b.length - a.length)) {
    const pattern = new RegExp(`(?<![\\w-])${escapeRegExp(key)}(?![\\w-])`, "g");
    result = result.replace(pattern, `“${titles[key]}” (${key})`);
  }
  return result;
}
