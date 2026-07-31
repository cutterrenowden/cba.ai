/**
 * Canonical scenario-family display names (added in 1.4.0).
 *
 * One vocabulary for every surface that names a scenario: marketing pages,
 * client scenario cards, the review queue, export history, and the exported
 * decision brief. Engine identifiers ("balanced_hybrid", "ai_heavy@0.7")
 * stay available in technical disclosures; these names are what humans read.
 *
 * Presentation metadata only — nothing here feeds a computation.
 */

/** Stable family display names, keyed by engine template id. */
export const SCENARIO_FAMILY_NAMES: Record<string, string> = {
  engineer_only: "Engineer-led",
  ai_heavy: "AI-heavy",
  balanced_hybrid: "Balanced hybrid",
  intern_friendly: "Intern pod",
  contractor_boost: "Contractor boost",
};

export interface ParsedScenarioId {
  templateId: string;
  /** Scope fraction parsed from an "@<scope>" suffix; null when absent. */
  scopePct: number | null;
}

/** Parses "balanced_hybrid@0.7" / "balanced_hybrid" into its parts. */
export function parseScenarioId(idOrTemplateId: string): ParsedScenarioId {
  const atIndex = idOrTemplateId.lastIndexOf("@");
  if (atIndex === -1) return { templateId: idOrTemplateId, scopePct: null };
  const scope = Number(idOrTemplateId.slice(atIndex + 1));
  if (!Number.isFinite(scope) || scope <= 0 || scope > 1) {
    return { templateId: idOrTemplateId, scopePct: null };
  }
  return { templateId: idOrTemplateId.slice(0, atIndex), scopePct: scope };
}

/** Fallback for unknown template ids: "some_new_mix" -> "Some new mix". */
function humanizeTemplateId(templateId: string): string {
  const words = templateId.replace(/[_-]+/g, " ").trim();
  if (words.length === 0) return templateId;
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Family display name for a template id or plan id ("ai_heavy@0.7"). */
export function scenarioFamilyName(idOrTemplateId: string): string {
  const { templateId } = parseScenarioId(idOrTemplateId);
  return SCENARIO_FAMILY_NAMES[templateId] ?? humanizeTemplateId(templateId);
}

/**
 * Full display name: family plus a scope qualifier when the plan runs a
 * reduced scope — "Balanced hybrid — 70% scope". Full-scope plans show the
 * bare family name.
 */
export function scenarioDisplayName(idOrTemplateId: string): string {
  const { templateId, scopePct } = parseScenarioId(idOrTemplateId);
  const family = SCENARIO_FAMILY_NAMES[templateId] ?? humanizeTemplateId(templateId);
  if (scopePct !== null && scopePct < 1) {
    return `${family} — ${Math.round(scopePct * 100)}% scope`;
  }
  return family;
}
