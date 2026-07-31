/**
 * Presentation-layer helpers for analysis assumptions (audit BL-18).
 *
 * Two concerns live here, both metadata/formatting only — no computed
 * value is ever changed:
 *
 * 1. `costAssumptionProvenance` — honest provenance tags for the engine's
 *    cost-assumption strings (register BLR-08). The engine reports both
 *    configured heuristics (token throughput per effort hour, ramp
 *    factors, fallback rates, the human-fix-rate rework policy) and
 *    genuinely derived figures (the coordination overhead actually
 *    computed from this plan's heads and rates) in one list; tagging all
 *    of them "calculated" overclaimed. Configured heuristics are tagged
 *    `configured_assumption`; derived figures keep `calculated`.
 *
 * 2. `groupAssumptions` — collapses the per-work-item assumption families
 *    ("AI cost for <item>: …" × 32) into one summary row with a count and
 *    the per-item lines available as detail, for both the UI panel and
 *    the exported brief.
 */
import type { AssumptionSchema } from "@cba/contracts";
import type { z } from "zod";

type Assumption = z.infer<typeof AssumptionSchema>;

/**
 * Engine cost-assumption strings that restate configured heuristics
 * (packages/core/src/plan/cost.ts): token throughput and retry factors,
 * intern ramp multipliers, fallback reviewer rates, and the fixed policy
 * that rework is priced at the human fix rate. Everything else (e.g. the
 * coordination-overhead line, which reports numbers derived from this
 * plan's actual heads and rates) stays "calculated".
 */
const CONFIGURED_COST_ASSUMPTION = /^(AI cost for |Intern effort on |Review step on |Rework of AI-generated work )/;

export function costAssumptionProvenance(
  text: string,
): "configured_assumption" | "calculated" {
  return CONFIGURED_COST_ASSUMPTION.test(text) ? "configured_assumption" : "calculated";
}

export type AssumptionGroup = {
  /** Display text: the original line, or a rewritten family summary. */
  text: string;
  provenance: Assumption["provenance"];
  count: number;
  /**
   * Present only for per-work-item family groups with more than one
   * member: the original per-item lines, for expandable detail.
   */
  items?: string[];
};

/**
 * Per-work-item assumption families. `pattern` captures (1) the work-item
 * id and (2) the shared remainder; `summary` builds the collapsed text.
 * Families with differing remainders (e.g. two AI models with different
 * retry factors) group separately — the summary never merges lines that
 * do not say the same thing.
 */
const ITEM_FAMILIES: Array<{
  pattern: RegExp;
  summary: (count: number, rest: string) => string;
}> = [
  {
    pattern: /^AI cost for (\S+): (.*)$/,
    summary: (count, rest) => `AI cost for ${count} work items: ${rest}`,
  },
  {
    pattern: /^Intern effort on (\S+) (.*)$/,
    summary: (count, rest) => `Intern effort on ${count} work items ${rest}`,
  },
  {
    pattern: /^Review step on (\S+) (.*)$/,
    summary: (count, rest) => `Review steps on ${count} work items: ${rest.replace(/^uses /, "use ")}`,
  },
];

/**
 * Collapses identical lines, and per-work-item family lines that differ
 * only by work-item id, into single rows with counts. Order-stable:
 * groups appear at the position of their first member.
 */
export function groupAssumptions(assumptions: Assumption[]): AssumptionGroup[] {
  const groups = new Map<
    string,
    AssumptionGroup & { family?: (typeof ITEM_FAMILIES)[number]; rest?: string }
  >();

  for (const assumption of assumptions) {
    let key = `exact:${assumption.provenance}:${assumption.text}`;
    let family: (typeof ITEM_FAMILIES)[number] | undefined;
    let rest: string | undefined;
    for (const candidate of ITEM_FAMILIES) {
      const match = assumption.text.match(candidate.pattern);
      if (match) {
        family = candidate;
        rest = match[2];
        key = `family:${assumption.provenance}:${candidate.pattern.source}:${rest}`;
        break;
      }
    }

    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
      // Per-item detail only exists for family groups; identical-line
      // groups have nothing extra to reveal.
      if (existing.family) existing.items = [...(existing.items ?? []), assumption.text];
    } else {
      groups.set(key, {
        text: assumption.text,
        provenance: assumption.provenance,
        count: 1,
        items: family ? [assumption.text] : undefined,
        family,
        rest,
      });
    }
  }

  return [...groups.values()].map(({ family, rest, ...group }) => {
    if (family && rest !== undefined && group.count > 1) {
      return { ...group, text: family.summary(group.count, rest) };
    }
    // Single-member family groups keep the original line and no detail.
    if (group.count === 1) return { text: group.text, provenance: group.provenance, count: 1 };
    return group;
  });
}
