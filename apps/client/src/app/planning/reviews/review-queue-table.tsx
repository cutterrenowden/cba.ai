import Link from "next/link";
import type { PendingReview } from "@cba/api";
import {
  ConfidenceBadge,
  DataTable,
  ReviewStatusChip,
  type DataTableColumn,
} from "@/components/planning/ui";

const actionLinkClassName =
  "font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline";

function GoalCell({ review }: { review: PendingReview }) {
  return (
    <div className="flex flex-col items-end gap-1 md:items-start">
      <span className="text-on-surface">
        {review.goal ?? "Planning analysis"}
      </span>
      {review.recommendedOption ? (
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          Recommended: {review.recommendedOption}
        </span>
      ) : null}
    </div>
  );
}

/**
 * `analysisId` is nullable in the contract for forward compatibility, but
 * every recommendation is created by a planning analysis, so a missing id
 * renders as plain text rather than a link.
 */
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
    <span className="font-plan-sans text-body-sm text-on-surface-variant">
      Not available
    </span>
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
