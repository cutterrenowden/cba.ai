import type { SensitivityResultSchema } from "@cba/contracts";
import type { z } from "zod";

import { Panel } from "@/components/planning/ui";

type SensitivityResult = z.infer<typeof SensitivityResultSchema>;

/**
 * Plain-language replacement for the raw sensitivity table on the primary
 * journey (rescue pass 2: snake_case variable names and rows of "No flip
 * within tested range" served engineers debugging the engine, not a VP
 * choosing a plan). Shows at most the three variables that materially
 * affect THIS recommendation, each as one quantified sentence; the full
 * multiplier table stays available in Details and evidence.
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
    .slice(0, 3);

  return (
    <Panel title="What could change this recommendation?">
      {material.length === 0 ? (
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          Within everything we tested (half to double the estimated effort,
          rates, capacity, and AI variables), this recommendation does not
          change.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {material.map((row) => (
            <li key={row.variable} className="font-plan-sans text-body-sm text-on-surface">
              {sentence(row)}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        The full multiplier-by-multiplier analysis is in Details and evidence
        below.
      </p>
    </Panel>
  );
}
