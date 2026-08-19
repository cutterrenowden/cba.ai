import Link from "next/link";
import type { PendingReview } from "@cba/api";
import { describeOverrides } from "@cba/api";
import { scenarioDisplayName } from "@cba/contracts";
import {
  DataTable,
  ReviewStatusChip,
  type DataTableColumn,
} from "@/components/planning/ui";

const actionLinkClassName =
  "font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline";

function formatCreated(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Goal cell (audit BL-04/BL-09): the recommended option shows its full
 * display name — scope qualifier included, never a snake_case identifier
 * (a 30% scope cut is decision-relevant; dropping "— 70% scope" here
 * misinformed queue readers, audit 03-vp-eng-buyer-V1-N3) — and recomputed
 * what-if versions carry a "Recomputed vN" marker plus their override
 * summary so two versions of the same goal are distinguishable in the
 * queue, even with identical overrides (C2-03).
 */
function GoalCell({ review, versionLabel }: { review: PendingReview; versionLabel?: string }) {
  const isRecompute = Boolean(review.parentAnalysisId);
  const overrideParts = isRecompute ? describeOverrides(review.overrides ?? null) : [];
  return (
    <div className="flex flex-col items-end gap-1 md:items-start">
      <span className="text-on-surface">
        {review.goal ?? "Planning analysis"}
      </span>
      {review.recommendedOption ? (
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          Recommended: {scenarioDisplayName(review.recommendedOption)}
        </span>
      ) : null}
      {isRecompute ? (
        <span className="flex flex-wrap items-center justify-end gap-1.5 md:justify-start">
          <span className="inline-flex items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            {versionLabel ? `Recomputed ${versionLabel}` : "Recomputed"}
          </span>
          <span className="font-plan-sans text-body-sm text-on-surface-variant">
            {overrideParts.length > 0 ? overrideParts.join("; ") : "No overrides"}
          </span>
        </span>
      ) : null}
    </div>
  );
}

/**
 * `analysisId` is nullable in the contract for forward compatibility, but
 * every recommendation is created by a planning analysis, so a missing id
 * renders as plain text rather than a link. The label matches the
 * destination — the analysis page — with no internal product names
 * (audit BL-23).
 */
function ActionCell({ review }: { review: PendingReview }) {
  if (review.analysisId) {
    return (
      <Link
        href={`/planning/analyses/${review.analysisId}`}
        className={actionLinkClassName}
      >
        Review analysis
      </Link>
    );
  }

  return (
    <span className="font-plan-sans text-body-sm text-on-surface-variant">
      Not available
    </span>
  );
}

export function ReviewQueueTable({
  reviews,
  versionLabels = {},
}: {
  reviews: PendingReview[];
  /**
   * Analysis id → "v2"/"v3" ordinals (see analyses/version-labels.ts) so
   * same-override recomputes stay distinguishable in the queue (C2-03).
   */
  versionLabels?: Record<string, string>;
}) {
  const columns: DataTableColumn<PendingReview>[] = [
    {
      header: "Goal",
      cell: (review) => (
        <GoalCell
          review={review}
          versionLabel={review.analysisId ? versionLabels[review.analysisId] : undefined}
        />
      ),
    },
    {
      // Evidence standing, not the uncalibrated confidence decimal: the
      // queue used to render "Overall confidence 0.78 (Moderate)" — a
      // number with no validated probability meaning that clustered around
      // the same value for unrelated analyses. Reviewers get what actually
      // supports the numbers, plus what to confirm first.
      header: "Evidence",
      cell: (review) =>
        review.evidenceStanding ? (
          <div className="flex flex-col gap-0.5">
            <span className="text-on-surface">
              {review.evidenceStanding === "provisional" ? "Provisional" : "Grounded inputs"}
            </span>
            {review.evidenceStanding === "provisional" &&
            (review.confirmBeforeApproval?.length ?? 0) > 0 ? (
              <span className="font-plan-sans text-body-sm text-on-surface-variant">
                Confirm before approval: {review.confirmBeforeApproval![0]}
              </span>
            ) : null}
          </div>
        ) : (
          <span className="text-on-surface-variant">—</span>
        ),
    },
    {
      header: "Status",
      cell: (review) => <ReviewStatusChip status={review.reviewStatus} />,
    },
    {
      header: "Created",
      cell: (review) => (
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          {formatCreated(review.createdAt)}
        </span>
      ),
    },
    { header: "Action", cell: (review) => <ActionCell review={review} /> },
  ];

  return (
    <DataTable
      columns={columns}
      rows={reviews}
      rowKey={(review) => review.recommendationId}
      emptyMessage="No pending reviews."
    />
  );
}
