import type { PublicExecutionPlan } from "@cba/contracts";

import { Panel, WarningList } from "@/components/planning/ui";

/**
 * Rejected candidate: `rejectionReasons` rendered via `WarningList` (rose,
 * icon + text per rejection) per STYLE.md's rule that `rose` is always
 * paired with a label and never used as the sole signal.
 */
export function RejectedPlanCard({ plan }: { plan: PublicExecutionPlan }) {
  const reasons = plan.rejectionReasons.map(
    (reason) => `${reason.message} (${reason.code}, binding constraint: ${reason.bindingConstraint})`,
  );

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-headline-md text-on-surface">{plan.label}</h3>
          <p className="font-plan-sans text-body-sm text-on-surface-variant">{plan.id}</p>
        </div>
        <span className="inline-flex items-center rounded-plan-xl border border-rose/60 px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-rose">
          Rejected
        </span>
      </div>
      <div className="mt-stack-sm">
        <WarningList warnings={reasons} />
      </div>
    </Panel>
  );
}
