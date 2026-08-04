import type { SensitivityResultSchema } from "@cba/contracts";
import type { z } from "zod";

type SensitivityResult = z.infer<typeof SensitivityResultSchema>;

/**
 * Plain-language replacement for the raw sensitivity table on the primary
 * journey (rescue pass 2: snake_case variable names and rows of "No flip
 * within tested range" served engineers debugging the engine, not a VP
 * choosing a plan). Shows at most the two variables that materially affect
 * THIS recommendation, each as one quantified sentence; the full multiplier
 * table stays available in Assumptions and calculations.
 *
 * Renders WITHOUT a panel of its own: it answers "which of these plans
 * wins, and what would change that", so it belongs inside the plan
 * comparison rather than in a card between the comparison and the next
 * section. One fewer section, the same two sentences.
 */

const HUMAN_NAMES: Record<string, string> = {
  effort_estimates: "Effort estimates",
  labor_rates: "Labor rates",
  reviewer_capacity: "Review capacity",
  ai_model_price: "AI model pricing",
  ai_suitability: "AI share of work",
  ai_orchestration: "AI supervision effort",
  mentor_capacity: "Mentor capacity",
  uncertainty_spread: "Estimate uncertainty",
  scope_pct: "Delivered scope",
};

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function humanName(row: SensitivityResult): string {
  // The description is already prose ("Work-packet effort estimates"), so
  // an unmapped variable still never renders snake_case.
  return HUMAN_NAMES[row.variable] ?? row.description;
}

/**
 * The same names for the FULL multiplier table in "Assumptions and
 * calculations". That table printed `row.variable` verbatim, so the one
 * place on the page still showing engine identifiers was the one a reader
 * opens when they want to check our working — `uncertainty_spread` and
 * `ai_orchestration` among them.
 */
export function sensitivityVariableName(variable: string, description: string): string {
  return HUMAN_NAMES[variable] ?? description ?? variable.replaceAll("_", " ");
}

function sentence(row: SensitivityResult): string {
  const name = humanName(row);
  if (row.flipMultiplier !== null) {
    return `${name} at ×${row.flipMultiplier.toFixed(2)} of the estimate would change which plan wins — cost could move up to ${pct(row.maxCostImpactPct)} and timeline up to ${pct(row.maxDurationImpactPct)}.`;
  }
  // "A shift in <name> moves…" sidesteps subject-verb disagreement with
  // plural names ("Labor rates moves" — pass-2 panel P3).
  if (row.maxDurationImpactPct > row.maxCostImpactPct) {
    return `A shift in ${name.toLowerCase()} moves the timeline by up to ${pct(row.maxDurationImpactPct)} and cost by up to ${pct(row.maxCostImpactPct)} across the tested range; the recommended plan stays the same.`;
  }
  return `A shift in ${name.toLowerCase()} moves total cost by up to ${pct(row.maxCostImpactPct)} across the tested range; the recommended plan stays the same.`;
}

export function WhatCouldChangeThis({ sensitivity }: { sensitivity: SensitivityResult[] }) {
  const material = sensitivity
    .filter((row) => row.flipMultiplier !== null || row.maxCostImpactPct >= 0.1)
    .sort((a, b) => {
      const flipA = a.flipMultiplier !== null ? 1 : 0;
      const flipB = b.flipMultiplier !== null ? 1 : 0;
      if (flipA !== flipB) return flipB - flipA;
      return (
        Math.max(b.maxCostImpactPct, b.maxDurationImpactPct) -
        Math.max(a.maxCostImpactPct, a.maxDurationImpactPct)
      );
    })
    // Max two sentences on the primary surface (pass-3 deletion-first);
    // the full table stays in Assumptions and calculations.
    .slice(0, 2);

  return (
    <div className="mt-stack-md max-w-3xl border-t border-outline-variant/60 pt-stack-sm">
      <p className="font-plan-sans text-body-sm font-semibold text-on-surface">
        What could change which plan wins
      </p>
      {material.length === 0 ? (
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          Within everything we tested (half to double the estimated effort,
          rates, capacity, and AI variables), this recommendation does not
          change.
        </p>
      ) : (
        <ul className="mt-1 flex flex-col gap-1.5">
          {material.map((row) => (
            <li key={row.variable} className="font-plan-sans text-body-sm text-on-surface-variant">
              {sentence(row)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
