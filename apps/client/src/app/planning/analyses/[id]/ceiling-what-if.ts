import type { AnalysisResponse, CapacityReportResponse } from "@cba/contracts";

import { formatCapacityHours } from "@/app/planning/capacity/capacity-sections";

type Ceiling = Pick<
  CapacityReportResponse["absorptionCeiling"],
  "reviewHoursPerWeekAvailable" | "reviewHoursPerWeekRequiredAtFullAi"
>;

/**
 * Answers the what-if question a reviewer-capacity version poses (audit
 * ux-c2-02): the constraints panel shows the LIVE workspace ceiling with a
 * note that the version's override is not applied to it — this clause adds
 * what the sustained figure becomes under that premise.
 *
 * Display arithmetic on already-displayed numbers only: the engine applies
 * a reviewer-capacity override linearly to sustained review hours
 * (`applyMultiplier` case "reviewer_capacity" scales
 * `reviewerHoursPerWeekAvailable`), so sustained × multiplier is the same
 * derivation the mentor/reviewer capacity lines already show on the board.
 * The demand-side figure is untouched by this override.
 *
 * Returns null unless the reviewer-capacity multiplier is the SOLE
 * override — any other override (scope, effort, AI suitability, …) can
 * move the demand side, and that what-if is only answerable by the
 * version's own engine run, not by view-layer arithmetic.
 */
export function ceilingWhatIfClause(
  overrides: AnalysisResponse["overrides"] | null | undefined,
  ceiling: Ceiling,
): string | null {
  if (!overrides) return null;
  const multiplier = overrides.reviewerCapacityMultiplier;
  if (multiplier === undefined || multiplier === 1) return null;
  const others = Object.entries(overrides).filter(
    ([key, value]) => key !== "reviewerCapacityMultiplier" && value !== undefined,
  );
  if (others.length > 0) return null;

  const adjusted = ceiling.reviewHoursPerWeekAvailable * multiplier;
  const needed = ceiling.reviewHoursPerWeekRequiredAtFullAi;
  const comparison = adjusted >= needed ? "clearing" : "still below";
  return `Applied to the current figure, this version's ×${multiplier} reviewer-capacity premise would sustain ${formatCapacityHours(adjusted)} review h/wk — ${comparison} the ${formatCapacityHours(needed)} h/wk needed.`;
}
