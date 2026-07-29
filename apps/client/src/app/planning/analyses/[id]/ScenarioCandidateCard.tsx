import type { PublicExecutionPlan, PublicScenarioSet } from "@cba/contracts";
import Link from "next/link";

import { ConfidenceBadge, Panel, TripletBar } from "@/components/planning/ui";
import { AlertIcon } from "@/components/planning/ui/icons";
import { formatUsd, formatWeeks } from "../format";
import { capacityWaitNotice } from "./scenario-notices";

function riskLabel(risk: number): string {
  if (risk >= 0.5) return "High";
  if (risk >= 0.25) return "Moderate";
  return "Low";
}

/** Named tags (cheapest/fastest/etc.) whose value matches this plan's id. */
function namedTagsFor(planId: string, named: PublicScenarioSet["named"]): string[] {
  return Object.entries(named)
    .filter(([, id]) => id === planId)
    .map(([tag]) => tag);
}

export function ScenarioCandidateCard({
  plan,
  named,
  recommended,
}: {
  plan: PublicExecutionPlan;
  named: PublicScenarioSet["named"];
  recommended: boolean;
}) {
  const tags = namedTagsFor(plan.id, named);
  const capacityNotice = capacityWaitNotice(plan);

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-headline-md text-on-surface">{plan.label}</h3>
          <p className="font-plan-sans text-body-sm text-on-surface-variant">{plan.id}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {recommended ? <Tag label="Recommended" /> : null}
          {tags.map((tag) => (
            <Tag key={tag} label={tag.replace(/_/g, " ")} />
          ))}
          {plan.paretoOptimal ? (
            <Tag label="Pareto optimal" />
          ) : plan.dominatedBy.length > 0 ? (
            <Tag label={`Dominated by ${plan.dominatedBy.length}`} muted />
          ) : null}
        </div>
      </div>

      <div className="mt-stack-md grid grid-cols-1 gap-stack-md md:grid-cols-2">
        <div>
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            Cost
          </p>
          <TripletBar
            optimistic={plan.cost.total.optimistic}
            expected={plan.cost.total.expected}
            pessimistic={plan.cost.total.pessimistic}
            format={formatUsd}
          />
        </div>
        <div>
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            Duration
          </p>
          <TripletBar
            optimistic={plan.durationWeeks.optimistic}
            expected={plan.durationWeeks.expected}
            pessimistic={plan.durationWeeks.pessimistic}
            format={formatWeeks}
          />
          {capacityNotice ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-3 flex items-start gap-2 rounded-plan border border-gold/50 bg-surface-container-low p-2 font-plan-sans text-body-sm text-on-surface"
            >
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <div>
                <p>{capacityNotice}</p>
                <Link
                  href="/planning/capacity"
                  className="mt-1 inline-block rounded-plan text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Review capacity
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-stack-md flex flex-wrap items-center gap-stack-md">
        <ConfidenceBadge value={plan.confidence} />
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          Risk: {plan.risk.toFixed(2)} ({riskLabel(plan.risk)})
        </span>
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          Scope: {Math.round(plan.scopePct * 100)}%
        </span>
      </div>

      {plan.resources.length > 0 ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Resources:{" "}
          {plan.resources.map((resource) => `${resource.quantity}x ${resource.label}`).join(", ")}
        </p>
      ) : null}
    </Panel>
  );
}

function Tag({ label, muted = false }: { label: string; muted?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-plan-xl border px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest ${
        muted ? "border-outline-variant text-on-surface-variant" : "border-gold/60 text-gold"
      }`}
    >
      {label}
    </span>
  );
}
