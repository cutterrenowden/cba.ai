import type { PublicExecutionPlan } from "@cba/contracts";
import { scenarioDisplayName } from "@cba/contracts";
import Link from "next/link";

import { Panel } from "@/components/planning/ui";

import { humanizeWeekMentions } from "../format";
import { AlertIcon, LockIcon } from "@/components/planning/ui/icons";

import {
  blockingConstraints,
  hasPolicyBlock,
  planAdjustmentStatus,
  planConstraintSummary,
  planConstraints,
  remainingWarnings,
  type PlanConstraint,
} from "./plan-constraints";

/**
 * A plan the engine did not accept, presented as decision support rather than
 * an exception report: what stops it, what would change that, and - collapsed
 * behind a disclosure - the raw codes and identifiers for debugging.
 *
 * Rose is reserved for genuine policy blocks; target and capacity constraints
 * use gold. Status is always spelled out in text, never signalled by color.
 */
export function PlanAdjustmentCard({
  analysisId,
  plan,
  itemTitles = {},
}: {
  analysisId?: string;
  plan: PublicExecutionPlan;
  /** Item key → title, so blocked work is named, not coded. */
  itemTitles?: Record<string, string>;
}) {
  const constraints = planConstraints(plan, itemTitles, analysisId);
  const status = planAdjustmentStatus(constraints);
  const policyBlocked = hasPolicyBlock(constraints);
  const leftoverWarnings = remainingWarnings(plan, constraints);
  // One remediation block per constraint CODE — the same guidance repeated
  // under ten same-code entries buried the cards (evaluator panel).
  const seenGuidanceCodes = new Set<string>();
  const corrective = constraints.filter((constraint) => {
    if (constraint.guidance.length === 0) return false;
    if (seenGuidanceCodes.has(constraint.technical.code)) return false;
    seenGuidanceCodes.add(constraint.technical.code);
    return true;
  });
  const blockingCount = blockingConstraints(constraints).length;

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h3 className="font-display text-headline-md text-on-surface">
            {scenarioDisplayName(plan.id)}
          </h3>
          <p className="font-plan-sans text-body-sm text-on-surface-variant">{plan.label}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-plan-xl border px-2.5 py-0.5 font-plan-sans text-body-sm ${
              policyBlocked ? "border-rose/60 text-rose" : "border-gold/60 text-gold"
            }`}
          >
            {policyBlocked ? (
              <LockIcon className="h-3.5 w-3.5" />
            ) : (
              <AlertIcon className="h-3.5 w-3.5" />
            )}
            {status}
          </span>
          {blockingCount > 1 ? (
            <span className="font-plan-sans text-body-sm text-on-surface-variant">
              {blockingCount} constraints to resolve
            </span>
          ) : null}
        </div>
      </div>

      <p className="mt-1.5 font-plan-sans text-body-sm text-on-surface-variant">
        {planConstraintSummary(constraints)}
      </p>

      {constraints.length > 0 ? (
        <section className="mt-4">
          <h4 className="font-plan-sans text-label-caps uppercase tracking-wide text-on-surface-variant">
            What prevents this plan from meeting the current requirements
          </h4>
          <ol className="mt-2 flex flex-col gap-2">
            {constraints.map((constraint, index) => (
              <li key={constraint.key} className="flex gap-2.5">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-plan-sans text-[11px] leading-none ${
                    constraint.category === "policy"
                      ? "border-rose/60 text-rose"
                      : "border-gold/60 text-gold"
                  }`}
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="font-plan-sans text-body-sm font-medium text-on-surface">
                    {constraint.title}
                  </p>
                  <p className="font-plan-sans text-body-sm text-on-surface-variant">
                    {humanizeWeekMentions(constraint.detail)}
                  </p>
                  {constraint.moreCount ? (
                    <p className="font-plan-sans text-body-sm text-on-surface-variant">
                      …and {constraint.moreCount} more{" "}
                      {constraint.moreCount === 1 ? "item" : "items"} with the same constraint.
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {corrective.length > 0 ? (
        <section className="mt-4">
          <h4 className="font-plan-sans text-label-caps uppercase tracking-wide text-on-surface-variant">
            What could make this plan work
          </h4>
          <ul className="mt-2 flex flex-col gap-2">
            {corrective.map((constraint) => (
              <li key={`${constraint.key}-guidance`} className="min-w-0">
                <p className="font-plan-sans text-body-sm text-on-surface-variant">
                  <span className="text-on-surface">{constraint.title}:</span>{" "}
                  {humanizeWeekMentions(constraint.guidance.join(" "))}
                </p>
                {constraint.guidanceHref ? (
                  <Link
                    href={constraint.guidanceHref.href}
                    className="mt-0.5 inline-block rounded-plan font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    {constraint.guidanceHref.label}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {leftoverWarnings.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-1">
          {leftoverWarnings.map((warning) => (
            <li
              key={warning}
              className="flex items-start gap-2 font-plan-sans text-body-sm text-on-surface-variant"
            >
              <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
              <span>{warning}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <TechnicalDetails planId={plan.id} constraints={constraints} />
    </Panel>
  );
}

/**
 * Raw codes, binding constraints, and the scenario identifier live here so
 * they stay available for debugging without dominating the primary view.
 * `<details>` is keyboard operable and announces its expanded state natively.
 */
function TechnicalDetails({
  planId,
  constraints,
}: {
  planId: string;
  constraints: PlanConstraint[];
}) {
  return (
    <details className="mt-4 border-t border-outline-variant/60 pt-3">
      <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
        Technical details
      </summary>
      <dl className="mt-2 flex flex-col gap-2 font-plan-sans text-body-sm text-on-surface-variant">
        <div className="flex flex-wrap gap-x-2">
          <dt>Scenario identifier</dt>
          <dd className="break-all text-on-surface">{planId}</dd>
        </div>
        {constraints.map((constraint) => (
          <div key={`${constraint.key}-technical`} className="min-w-0">
            <dt className="break-all text-on-surface">{constraint.technical.code}</dt>
            <dd className="break-words">
              {humanizeWeekMentions(constraint.technical.message)}{" "}
              <span className="text-on-surface-variant">
                (binding constraint: {constraint.technical.bindingConstraint})
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
