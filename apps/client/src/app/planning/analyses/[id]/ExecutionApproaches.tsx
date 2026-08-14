import type { PublicScenarioSet } from "@cba/contracts";

import { formatUsd, formatWeeks } from "../format";

/**
 * The three ways this project could run, side by side — Human-only,
 * Hybrid, AI-heavy — with the engine's recommendation visually marked.
 *
 * Purely presentational: every number is read from the scenario set the
 * engine already produced. Each column shows the family's recommended
 * variant when the recommendation belongs to it, otherwise its full-scope
 * plan, so the recommended column always shows the exact plan the rest of
 * the page describes.
 */

const FAMILIES = [
  { prefix: "engineer_only", title: "Human-only" },
  { prefix: "balanced_hybrid", title: "Hybrid" },
  { prefix: "ai_heavy", title: "AI-heavy" },
] as const;

export function ExecutionApproaches({ scenarioSet }: { scenarioSet: PublicScenarioSet }) {
  const recommendedId = scenarioSet.recommendedPlanId;
  const columns = FAMILIES.map((family) => {
    const inFamily = scenarioSet.candidates.filter((plan) => plan.id.startsWith(`${family.prefix}@`));
    if (inFamily.length === 0) return null;
    const plan =
      inFamily.find((candidate) => candidate.id === recommendedId) ??
      inFamily.find((candidate) => candidate.scopePct === 1) ??
      inFamily[0];
    const deliveredShare = plan.deliveredEffortShare ?? plan.scopePct;
    return {
      title: family.title,
      recommended: plan.id === recommendedId,
      cost: plan.cost.total.expected,
      weeks: plan.durationWeeks.expected,
      scopeNote:
        plan.scopePct < 1 ? `Defers low-priority scope — delivers ~${Math.round(deliveredShare * 100)}%` : "Full scope",
    };
  }).filter((column) => column !== null);

  if (columns.length < 2) return null;

  return (
    <section aria-label="Execution approaches" data-testid="execution-approaches">
      <div className="grid gap-stack-sm sm:grid-cols-3">
        {columns.map((column) => (
          <div
            key={column.title}
            data-testid={column.recommended ? "approach-recommended" : undefined}
            className={
              column.recommended
                ? "rounded-plan-lg border-2 border-gold bg-surface p-5"
                : "rounded-plan-lg border border-outline-variant bg-surface p-5"
            }
          >
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-on-surface-variant">
                {column.title}
              </h3>
              {column.recommended ? (
                <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-gold-ink">
                  Recommended
                </span>
              ) : null}
            </div>
            <p className="mt-3 font-display text-3xl text-on-surface">{formatUsd(column.cost)}</p>
            <p className="mt-1 text-sm text-on-surface-variant">{formatWeeks(column.weeks)}</p>
            <p className="mt-2 text-xs text-on-surface-variant">{column.scopeNote}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
