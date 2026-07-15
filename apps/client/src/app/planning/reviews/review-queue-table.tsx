import Link from "next/link";
import type { PendingReview } from "@cba/api";
import {
  ConfidenceBadge,
  DataTable,
  ReviewStatusChip,
  type DataTableColumn,
} from "@/components/planning/ui";

/**
 * `analysisId` is null exactly for legacy task-intake recommendations (see
 * `packages/contracts/src/reviews.ts` `PendingReviewSchema` and the
 * `reviews-pending` fixture's second entry). Those route to the untouched
 * legacy `/recommendations/:id/review` page instead of the planning
 * Scenario Simulator.
 */
const legacyBadgeClassName =
  "inline-flex items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant";

const actionLinkClassName =
  "font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline";

function GoalCell({ review }: { review: PendingReview }) {
  return (
    <div className="flex flex-col items-end gap-1 md:items-start">
      <span className="text-on-surface">
        {review.goal ?? "Legacy recommendation"}
      </span>
      {review.recommendedOption ? (
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          Recommended: {review.recommendedOption}
        </span>
      ) : null}
    </div>
  );
}

function ActionCell({ review }: { review: PendingReview }) {
  if (review.analysisId) {
    return (
      <Link
        href={`/planning/analyses/${review.analysisId}`}
        className={actionLinkClassName}
      >
        Review in Scenario Simulator
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2 md:justify-start">
      <span className={legacyBadgeClassName}>Legacy</span>
      <Link
        href={`/recommendations/${review.recommendationId}/review`}
        className={actionLinkClassName}
      >
        Review (legacy)
      </Link>
    </div>
  );
}

const columns: DataTableColumn<PendingReview>[] = [
  { header: "Goal", cell: (review) => <GoalCell review={review} /> },
  {
    header: "Confidence",
    cell: (review) =>
      review.confidence === null ? (
        <span className="text-on-surface-variant">Not available</span>
      ) : (
        <ConfidenceBadge value={review.confidence} />
      ),
  },
  {
    header: "Status",
    cell: (review) => <ReviewStatusChip status={review.reviewStatus} />,
  },
  { header: "Action", cell: (review) => <ActionCell review={review} /> },
];

export function ReviewQueueTable({ reviews }: { reviews: PendingReview[] }) {
  return (
    <DataTable
      columns={columns}
      rows={reviews}
      rowKey={(review) => review.recommendationId}
      emptyMessage="No pending reviews."
    />
  );
}
