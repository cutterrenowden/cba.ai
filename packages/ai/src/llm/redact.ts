import type { CompanyContext } from "@cba/contracts";

/**
 * Allowlist-based redaction applied before ANY prompt is built. Explicitly
 * listed fields go in; everything else stays server-side. This implements
 * the data-minimization policy: labor rates, salaries, and budgets are
 * excluded from LLM prompts unless the organization admin opted in via
 * org.aiUsagePolicy.allowRatesInPrompts.
 *
 * The output also reports which data categories were included, so every
 * analysis can record exactly what was sent (audited, never prompt bodies).
 */

export interface RedactedContext {
  /** Prompt-safe JSON document. */
  payload: Record<string, unknown>;
  /** Data categories included, recorded on the analysis for auditing. */
  includedDataCategories: string[];
}

export function redactForLlm(context: CompanyContext): RedactedContext {
  const allowRates = context.org.aiUsagePolicy?.allowRatesInPrompts ?? false;
  const categories: string[] = [];

  const payload: Record<string, unknown> = {};

  // Org planning context (no budgets unless opted in; never policies text
  // that could embed credentials — policies are short statements here).
  payload.org = {
    goals: context.org.goals,
    strategy: context.org.strategy,
    priorities: context.org.priorities,
    okrs: context.org.okrs,
    deadlines: context.org.deadlines,
    riskTolerance: context.org.riskTolerance,
    techStack: context.org.techStack,
    domainNotes: context.org.domainNotes,
    complianceRequirements: context.org.complianceRequirements,
  };
  categories.push("org_goals_priorities", "deadlines", "tech_stack", "domain_notes");

  // Team shape WITHOUT rates: the LLM proposes hours and compositions; the
  // deterministic engine prices them server-side.
  payload.team = {
    resourceProfiles: context.team.resourceProfiles.map((p) => ({
      label: p.label,
      type: p.type,
      level: p.level,
      headcount: p.headcount,
      skills: p.skills,
      mentorHoursPerWeek: p.mentorHoursPerWeek,
      reviewHoursPerWeek: p.reviewHoursPerWeek,
    })),
    internProgram: context.team.internProgram,
    hiringConstraints: context.team.hiringConstraints,
  };
  categories.push("team_composition", "skills");

  // Work items: full planning text.
  payload.work = context.work;
  categories.push("work_items");

  // History without financials.
  payload.history = {
    velocityPerWeek: context.history.velocityPerWeek,
    cycleTimeHoursByCategory: context.history.cycleTimeHoursByCategory,
    reworkRate: context.history.reworkRate,
  };
  categories.push("historical_velocity");

  if (allowRates) {
    payload.financials = {
      budgets: context.org.budgets,
      rates: context.team.resourceProfiles.map((p) => ({
        label: p.label,
        hourlyCostUsd: p.hourlyCostUsd,
      })),
    };
    categories.push("financial_rates_optin");
  }

  return { payload, includedDataCategories: categories };
}
