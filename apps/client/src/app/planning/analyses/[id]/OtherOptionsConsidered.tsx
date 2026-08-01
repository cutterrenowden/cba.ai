import type { PublicExecutionPlan } from "@cba/contracts";
import { scenarioDisplayName } from "@cba/contracts";

import { humanizeWeekMentions } from "../format";
import { PlanAdjustmentCard } from "./PlanAdjustmentCard";
import { blockingConstraints, planConstraints } from "./plan-constraints";

/**
 * Rejected plan shapes as ONE collapsed, compact section (rescue pass 2:
 * "Blocked by company constraints" ran several screens of near-identical
 * full cards and visually outweighed the recommendation). Each set-aside
 * option shows only its name, status, primary reason, and the minimum
 * change that could make it viable; the full card — every message, code,
 * and remediation — sits behind a nested per-plan disclosure. Options
 * sharing the identical reason + remediation (typically scope variants of
 * one shape) merge into a single row.
 */

interface RejectedGroup {
  plans: PublicExecutionPlan[];
  primary: string;
  minimumChange: string | null;
}

export function OtherOptionsConsidered({
  analysisId,
  rejected,
  itemTitles = {},
}: {
  analysisId?: string;
  rejected: PublicExecutionPlan[];
  /** Item key → title, so blocked work is named, not coded. */
  itemTitles?: Record<string, string>;
}) {
  if (rejected.length === 0) return null;

  const groups = new Map<string, RejectedGroup>();
  const order: string[] = [];
  for (const plan of rejected) {
    const constraints = planConstraints(plan, itemTitles, analysisId);
    const blocking = blockingConstraints(constraints);
    const first = blocking[0] ?? constraints[0] ?? null;
    const primary = first
      ? `${first.title}: ${first.detail}`
      : "Did not meet the current requirements.";
    const minimumChange = first?.guidance[0] ?? null;
    const key = `${first?.technical.code ?? "NONE"}|${primary}|${minimumChange ?? ""}`;
    const existing = groups.get(key);
    if (existing) {
      existing.plans.push(plan);
    } else {
      groups.set(key, { plans: [plan], primary, minimumChange });
      order.push(key);
    }
  }

  return (
    <details className="rounded-plan-lg border border-outline-variant/60 p-stack-sm">
      <summary className="cursor-pointer rounded-plan font-plan-sans text-body-md font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
        Other options considered ({rejected.length}) — why they were set aside
      </summary>
      <p className="mt-2 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
        These plan shapes were evaluated and set aside because a company
        policy or a capacity limit prevents them — never just a budget or
        deadline target. Expand any option for its full detail.
      </p>
      <ul className="mt-stack-sm flex flex-col divide-y divide-outline-variant/40">
        {order.map((key) => {
          const group = groups.get(key)!;
          return (
            <li key={key} className="py-stack-sm first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-plan-sans text-body-md text-on-surface">
                  {group.plans.map((plan) => scenarioDisplayName(plan.id)).join(" · ")}
                </span>
                <span className="inline-flex items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                  Set aside
                </span>
              </div>
              <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                {humanizeWeekMentions(group.primary)}
              </p>
              {group.minimumChange ? (
                <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">
                  <span className="text-on-surface">Minimum change:</span>{" "}
                  {humanizeWeekMentions(group.minimumChange)}
                </p>
              ) : null}
              {group.plans.map((plan) => (
                <details key={plan.id} className="mt-1.5">
                  <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                    Full detail — {scenarioDisplayName(plan.id)}
                  </summary>
                  <div className="mt-2">
                    <PlanAdjustmentCard plan={plan} analysisId={analysisId} itemTitles={itemTitles} />
                  </div>
                </details>
              ))}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
