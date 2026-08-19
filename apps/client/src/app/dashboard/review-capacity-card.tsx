import type { CapacityReportResponse } from "@cba/contracts";
import Link from "next/link";

import { Panel } from "@/components/planning/ui";
import { formatCapacityHours } from "@/app/planning/capacity/capacity-sections";

/**
 * The dashboard's only quantitative card, and for many customers the first
 * number they ever see in the product.
 *
 * Pass 4 rewrote it. It used to be headed "ABSORPTION CEILING" with the
 * body "Review capacity supports 77% of proposed AI output" — internal
 * vocabulary, and a claim about "proposed AI output" with no plan on
 * screen to propose anything. It now follows heading → what it means →
 * what to do, and every figure it carried survives: the share, the review
 * hours sustained, and the review hours needed.
 *
 * SCOPE: the ceiling comes from `dataSource.getCapacity()`, which is
 * computed across all work synced into the workspace — NOT from the
 * analysis the dashboard features above this card. The copy says so, so
 * the percentage cannot be misread as belonging to that analysis.
 *
 * Extracted from `page.tsx` so the copy is directly unit-testable; the
 * page is an async server component that fans out to six API reads.
 */
export function ReviewCapacityCard({
  ceiling,
}: {
  ceiling: CapacityReportResponse["absorptionCeiling"];
}) {
  const ratio = ceiling.maxAiThroughputMultiplier;
  // No AI-suitable work: there is no share to report, so the card would be
  // a headline with nothing under it. The capacity board explains that
  // case in full.
  if (ratio === null) return null;
  const covered = ratio >= 1;

  return (
    <Panel>
      <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
        Review capacity
      </p>
      <p className="mt-1 font-plan-sans text-body-md font-semibold text-on-surface">
        {covered
          ? "Your reviewers can keep up with all of the AI output your synced work would produce."
          : `Your reviewers can keep up with about ${Math.round(ratio * 100)}% of the AI output your synced work would produce.`}
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        Across all work synced into this workspace:{" "}
        {formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)} review hours per week
        sustained, {formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)} needed
        to review every AI-suitable item.
      </p>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        {covered
          ? "Nothing to change today — check the capacity board before you add more AI work."
          : "To raise that share, add dedicated review hours or send less of the work to AI."}
      </p>
      <Link
        href="/planning/capacity"
        className="mt-2 inline-block rounded-plan font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        Open capacity board
      </Link>
    </Panel>
  );
}
