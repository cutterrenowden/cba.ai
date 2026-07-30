import type { OutcomeRecordView } from "@cba/contracts";
import { scenarioDisplayName } from "@cba/contracts";

import { formatDateTime, formatUsd } from "../format";

/**
 * Read-back of logged outcomes for an analysis (viewRecommendations).
 * Outcomes are append-only; the newest record supersedes older ones for
 * calibration and reporting, so older rows carry a "Superseded" badge.
 * Rendered above the actuals form so a user sees what is already logged
 * BEFORE logging again.
 */

const STATUS_LABELS: Record<OutcomeRecordView["status"], string> = {
  delivered: "Delivered",
  partially_delivered: "Partially delivered",
  abandoned: "Abandoned",
};

function formatHours(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return `${rounded}h`;
}

/**
 * Cost is optional on newer records (unknown stays unknown, never 0). The
 * local `number | null` widening keeps this compiling on both sides of the
 * contract change that makes actualCostUsd nullable.
 */
function costLabel(outcome: OutcomeRecordView): string {
  const cost = outcome.actualCostUsd as number | null;
  return cost === null ? "Cost: not provided" : formatUsd(cost);
}

/** Optional-hours fragments; blank fields stay blank — never rendered as 0. */
function optionalParts(outcome: OutcomeRecordView): string[] {
  const parts: string[] = [];
  if (outcome.actualSupervisionHours !== null) {
    parts.push(`AI supervision ${formatHours(outcome.actualSupervisionHours)}`);
  }
  if (outcome.actualReworkHours !== null) {
    parts.push(`rework ${formatHours(outcome.actualReworkHours)}`);
  }
  if (outcome.actualReviewHours !== null) {
    parts.push(`review ${formatHours(outcome.actualReviewHours)}`);
  }
  if (outcome.actualAiSpendUsd !== null) {
    parts.push(`AI spend ${formatUsd(outcome.actualAiSpendUsd)}`);
  }
  if (outcome.unplannedHours !== null) {
    parts.push(`unplanned ${formatHours(outcome.unplannedHours)}`);
  }
  if (outcome.deadlineMet !== null) {
    parts.push(outcome.deadlineMet ? "deadline met" : "deadline missed");
  }
  return parts;
}

export function OutcomesSection({
  outcomes,
  versionHint,
}: {
  /** Newest first, as returned by the outcomes list. */
  outcomes: OutcomeRecordView[];
  /** Version-lineage hint; null when the analysis has no parent/children. */
  versionHint: string | null;
}) {
  return (
    <div className="mb-stack-md">
      {versionHint ? (
        <p className="mb-stack-sm font-plan-sans text-body-sm text-gold">{versionHint}</p>
      ) : null}

      {outcomes.length === 0 ? (
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          No outcome has been logged for this analysis yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-stack-sm">
          {outcomes.map((outcome) => (
            <li
              key={outcome.id}
              className="rounded-plan-lg border border-outline-variant bg-surface-container-low px-4 py-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-plan-sans text-body-md text-on-surface">
                  {STATUS_LABELS[outcome.status]}
                </span>
                {outcome.superseded ? (
                  <span className="inline-flex items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                    Superseded
                  </span>
                ) : null}
              </div>
              <p className="mt-1 font-plan-sans text-body-sm text-on-surface">
                {outcome.executedPlanId
                  ? `Executed plan: ${scenarioDisplayName(outcome.executedPlanId)}`
                  : "Executed plan: adopted plan (not overridden)"}{" "}
                · {costLabel(outcome)} · {formatHours(outcome.actualTimeHours)}
              </p>
              {optionalParts(outcome).length > 0 ? (
                <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                  {optionalParts(outcome).join(" · ")}
                </p>
              ) : null}
              {outcome.undeliveredPacketIds && outcome.undeliveredPacketIds.length > 0 ? (
                <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                  Undelivered items: {outcome.undeliveredPacketIds.join(", ")}
                </p>
              ) : null}
              {outcome.notes ? (
                <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                  {outcome.notes}
                </p>
              ) : null}
              <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                Logged by {outcome.loggedBy ? outcome.loggedBy.name : "unknown"} on{" "}
                {formatDateTime(outcome.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
