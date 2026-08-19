/**
 * Item-id → human-title presentation helpers (evaluator panel P1: deferred
 * and blocked work was identified only as "ITEM-2" with no mapping to the
 * titles the user typed, on every surface). The map comes from
 * `analysis.itemTitles`; every consumer degrades to the bare key when the
 * map is absent (legacy rows).
 */

/**
 * Legacy stored assumption text claimed the rework rate was "taken from
 * company history"; the engine label was corrected (pass 2b) but old rows
 * keep the stored string forever — fix it at render time so no customer
 * surface repeats the retracted provenance claim.
 */
export function correctLegacyAssumption(text: string): string {
  return text.replace(
    /taken from company history\.?$/,
    "from the rework setting in your workspace profile — a configured value, not yet validated against logged outcomes.",
  );
}

/**
 * Rewrites engine vocabulary that survives inside stored prose (warnings,
 * messages) into customer words on primary surfaces (pass-3 banned-term
 * audit): "work packet(s)"/"packet(s)" → "item(s)". Case of the first
 * letter is preserved for sentence starts.
 */
export function humanizeEngineTerms(text: string): string {
  return text
    .replace(/\bwork packets\b/g, "work items")
    .replace(/\bWork packets\b/g, "Work items")
    .replace(/\bpackets\b/g, "items")
    .replace(/\bPackets\b/g, "Items")
    .replace(/\bpacket\b/g, "item")
    .replace(/\bPacket\b/g, "Item");
}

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
