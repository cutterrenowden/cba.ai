import { allocateWholeDollars, deadlineRiskSentence } from "@cba/api";
import type { PublicExecutionPlan, PublicScenarioSet } from "@cba/contracts";
import { scenarioDisplayName } from "@cba/contracts";

import { Panel, TripletBar } from "@/components/planning/ui";
import { AlertIcon } from "@/components/planning/ui/icons";
import {
  formatUsd,
  formatWorkingCompact,
  formatWorkingDelta,
  formatWorkingDuration,
  humanizeWeekMentions,
} from "../format";
import { formatTokenCount, roundBroadUsd } from "./AiOperatingPlan";
import { humanOwnedByReason, humanOwnershipDetail } from "./human-ownership";
import { itemLabel } from "./item-names";
import { capacityWaitNotice } from "./scenario-notices";

function riskLabel(risk: number): string {
  if (risk >= 0.5) return "High";
  if (risk >= 0.25) return "Moderate";
  return "Low";
}

/**
 * Human labels for the decision-relevant named picks (audit qa-c2-N3).
 * The engine also emits family-echo tags ("engineer_heavy", "ai_heavy",
 * "intern_friendly") and "balanced"; those are deliberately NOT badges —
 * the card's own title already names the family, and the balanced pick is
 * exactly the Recommended chip. Rendering the raw engine key here is what
 * put a third "ENGINEER HEAVY" family name on the card titled
 * "Engineer-led".
 */
const NAMED_TAG_LABELS: Record<string, string> = {
  cheapest: "Cheapest",
  fastest: "Fastest",
  lowest_risk: "Lowest risk",
  best_near_feasible: "Closest to targets",
};

/**
 * One quantified sentence per exceeded target (rescue RC1): near-feasible
 * candidates are kept and disclosed, never hidden — the disclosure IS the
 * decision support ("$865 over the $30,000 budget (2.9%)").
 */
function overageSentence(overage: NonNullable<PublicExecutionPlan["targetOverages"]>[number]): string {
  // Past 500% a percentage reads as noise ("256913%"); a multiple of the
  // target is the honest framing for extreme mismatches.
  // "total ≈N×" names the referent: the leading figure is cost MINUS
  // target while the multiple is cost OVER target (iteration-2 nit).
  const scale =
    overage.overPct > 5
      ? `total ≈${Math.round((overage.actualValue / overage.limitValue) * 10) / 10}× the target`
      : `${Math.round(overage.overPct * 100)}% beyond`;
  // "14.34w past the 10-week deadline" was misread as total-vs-deadline
  // (timing-honesty audit): the delta, the total, and the target are each
  // named explicitly so no reading collapses them.
  if (overage.target === "budget") {
    return `${formatUsd(overage.overBy)} over budget — total ${formatUsd(overage.actualValue)} vs the ${formatUsd(overage.limitValue)} target (${scale})`;
  }
  const deadlineLabel = Number.isInteger(overage.limitValue)
    ? `${overage.limitValue}-week deadline`
    : `${formatWorkingDuration(overage.limitValue)} deadline`;
  return `${formatWorkingDelta(overage.overBy)} late — total ${formatWorkingDuration(overage.actualValue)} vs the ${deadlineLabel} (${scale})`;
}

/** Badge labels for named picks (cheapest/fastest/…) matching this plan. */
function namedTagsFor(planId: string, named: PublicScenarioSet["named"]): string[] {
  return Object.entries(named)
    .filter(([tag, id]) => id === planId && tag in NAMED_TAG_LABELS)
    .map(([tag]) => NAMED_TAG_LABELS[tag]);
}

/**
 * Human labels for the engine's eight cost buckets (audit BL-16). The
 * bucket data has always been in the response; this table just renders it
 * so "what's in the number?" is answerable from the card.
 */
const COST_BUCKETS: Array<[keyof PublicExecutionPlan["cost"] & string, string]> = [
  ["labor", "Engineering labor"],
  ["ai", "AI usage (tokens)"],
  ["mentor", "Mentoring time"],
  ["reviewer", "Reviewer time"],
  ["qa", "QA time"],
  ["securityReview", "Security review"],
  ["coordination", "Coordination overhead"],
  ["rework", "Rework"],
];

function CostBreakdown({ plan }: { plan: PublicExecutionPlan }) {
  // Whole-dollar display that reconciles exactly: largest-remainder
  // allocation keeps the visible buckets summing to the visible total
  // (raw engine values sum to the cent; independent rounding would not).
  const bucketTriplets = COST_BUCKETS.map(
    ([key]) => plan.cost[key] as PublicExecutionPlan["cost"]["labor"],
  );
  const columns = (["optimistic", "expected", "pessimistic"] as const).map((band) =>
    allocateWholeDollars(
      bucketTriplets.map((triplet) => triplet[band]),
      plan.cost.total[band],
    ),
  );
  return (
    <details className="mt-stack-sm rounded-plan-lg border border-outline-variant/60">
      <summary className="cursor-pointer rounded-plan px-3 py-2 font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
        Cost breakdown — what&apos;s in the {formatUsd(plan.cost.total.expected)}?
      </summary>
      <div className="overflow-x-auto px-3 pb-3">
        <table className="w-full min-w-[28rem] border-collapse font-plan-sans text-body-sm">
          <thead>
            <tr className="border-b border-outline-variant text-left">
              <th scope="col" className="py-1.5 pr-3 font-medium text-on-surface-variant">
                Cost bucket
              </th>
              <th scope="col" className="py-1.5 pr-3 text-right font-medium text-on-surface-variant">
                Optimistic
              </th>
              <th scope="col" className="py-1.5 pr-3 text-right font-medium text-on-surface-variant">
                Expected
              </th>
              <th scope="col" className="py-1.5 text-right font-medium text-on-surface-variant">
                Pessimistic
              </th>
            </tr>
          </thead>
          <tbody>
            {COST_BUCKETS.map(([key, label], bucketIndex) => {
              // A $0 row for an unstaffed function read as "they forgot
              // QA" to blind reviewers; say what it means instead.
              const unstaffed =
                columns[2][bucketIndex] === 0 &&
                (key === "qa" || key === "securityReview" || key === "mentor");
              return (
                <tr key={key} className="border-b border-outline-variant/40">
                  <td className="py-1.5 pr-3 text-on-surface">{label}</td>
                  {unstaffed ? (
                    <td
                      colSpan={3}
                      className="py-1.5 text-right text-on-surface-variant"
                    >
                      not staffed in this plan
                    </td>
                  ) : (
                    <>
                      <td className="py-1.5 pr-3 text-right text-on-surface-variant">
                        {formatUsd(columns[0][bucketIndex])}
                      </td>
                      <td className="py-1.5 pr-3 text-right text-on-surface">
                        {formatUsd(columns[1][bucketIndex])}
                      </td>
                      <td className="py-1.5 text-right text-on-surface-variant">
                        {formatUsd(columns[2][bucketIndex])}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
            <tr>
              <td className="py-1.5 pr-3 font-medium text-on-surface">Total</td>
              <td className="py-1.5 pr-3 text-right font-medium text-on-surface">
                {formatUsd(plan.cost.total.optimistic)}
              </td>
              <td className="py-1.5 pr-3 text-right font-medium text-on-surface">
                {formatUsd(plan.cost.total.expected)}
              </td>
              <td className="py-1.5 text-right font-medium text-on-surface">
                {formatUsd(plan.cost.total.pessimistic)}
              </td>
            </tr>
          </tbody>
        </table>
        <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
          The eight buckets sum to the plan total.
        </p>
      </div>
    </details>
  );
}

export function ScenarioCandidateCard({
  plan,
  named,
  recommended,
  deadlineWeeks = null,
  itemTitles = {},
}: {
  plan: PublicExecutionPlan;
  named: PublicScenarioSet["named"];
  recommended: boolean;
  /** Item key → title, so deferred work is named, not coded. */
  itemTitles?: Record<string, string>;
  /**
   * The deadline this analysis was evaluated against (override-aware),
   * for the recommended card's deadline-risk note (audit BL-51). Null =
   * no deadline. Display comparison of already-displayed numbers only.
   */
  deadlineWeeks?: number | null;
}) {
  const tags = namedTagsFor(plan.id, named);
  const capacityNotice = capacityWaitNotice(plan);
  const deadlineNotice = recommended
    ? deadlineRiskSentence(deadlineWeeks, plan.durationWeeks)
    : null;
  const overages = plan.withinTargets === false ? (plan.targetOverages ?? []) : [];
  const policyOwned = humanOwnedByReason(plan).policy_restricted;

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          {/* Styled as a heading but NOT an h3: eight candidate cards would
              octuple the page's section count (pass-3 target: ≤12 H2/H3
              customer sections in the default view). */}
          <p className="font-display text-headline-md text-on-surface">
            {scenarioDisplayName(plan.id)}
          </p>
          {/* The engine appends "(reduced scope — lowest-priority work
              deferred to fit a 70% target)" to the label of every
              reduced-scope plan, and the card's own title, its scope line and
              its deferral line all say that already — four statements of one
              fact across six cards. */}
          <p className="font-plan-sans text-body-sm text-on-surface-variant">
            {plan.label.replace(/\s*\(reduced scope[^)]*\)\s*$/i, "")}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {recommended ? <Tag label="Recommended" /> : null}
          {tags.map((tag) => (
            <Tag key={tag} label={tag} />
          ))}
          {/* Pareto-optimal cards carry no badge (non-dominated is the
              default state; flagging it on almost every card was noise —
              information-overload pass). Dominance is still disclosed. */}
          {plan.dominatedBy.length > 0 ? (
            // Quoted names (audit 09v-n1): "AI-heavy — 70% scope" contains
            // an em dash, so unquoted it reads as a clause of the badge
            // sentence — on the AI-heavy card that parses as self-reference.
            // The title states the cross-scope caveat (04-cto-v2-N2,
            // 05-cfo-v1-01); the visible legend above the cards repeats it.
            <Tag
              label={`Bettered by ${plan.dominatedBy
                .map((dominatorId) => `“${scenarioDisplayName(dominatorId)}”`)
                .join(", ")} on cost, time, or risk`}
              title="The comparison covers cost, time, and risk — not delivered scope. A reduced-scope plan can better a full-scope one by delivering less."
              muted
            />
          ) : null}
        </div>
      </div>

      {overages.length > 0 ? (
        <div className="mt-stack-sm flex items-start gap-2 rounded-plan border border-gold/50 bg-surface-container-low p-2 font-plan-sans text-body-sm text-on-surface">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          <p>
            Exceeds {overages.length === 1 ? "a target" : "targets"}:{" "}
            {overages.map(overageSentence).join(" · ")}.
          </p>
        </div>
      ) : null}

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
            format={formatWorkingCompact}
          />
          {capacityNotice ? (
            // Static informational note — deliberately NOT a live region
            // (audit BL-13). Plain muted text, no box or icon: this note
            // appears on nearly every card, and five identical gold
            // callouts made nothing stand out (information-overload pass).
            <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
              {capacityNotice}
            </p>
          ) : null}
          {deadlineNotice ? (
            // Deadline-risk note (audit BL-51): same static-note treatment
            // as the capacity notice — icon + text, no live region.
            <div className="mt-3 flex items-start gap-2 rounded-plan border border-gold/50 bg-surface-container-low p-2 font-plan-sans text-body-sm text-on-surface">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <p>{humanizeWeekMentions(deadlineNotice)}</p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-stack-md flex flex-wrap items-center gap-stack-md">
        {/* Banded words only: the underlying risk value is a composite
            index, and "plan confidence" was estimate-range tightness —
            neither is a probability, so neither renders as a decimal here
            (trust cycle). The raw indices stay in Technical details. */}
        <span
          className="font-plan-sans text-body-sm text-on-surface-variant"
          title="Composite of AI/intern effort share, security-sensitive assignment, and schedule spread — raw index in Technical details."
        >
          Risk: {riskLabel(plan.risk)}
        </span>
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          Scope: {Math.round(plan.scopePct * 100)}%
          {plan.scopePct < 1 && (plan.deferredPacketIds?.length ?? 0) > 0
            ? ` — defers ${plan.deferredPacketIds!.length} ${plan.deferredPacketIds!.length === 1 ? "item" : "items"}`
            : null}
        </span>
      </div>

      {/* The governance disclosure, keyed off the ENGINE's canonical reason
          rather than `policyReroutedPacketIds`. That list records only work
          AI would OTHERWISE have executed, so it was empty — and this line
          absent — on exactly the plan where agents do the most work: an
          AI-heavy plan whose security-labeled items also score low on AI
          suitability. The recommended card carried no policy disclosure
          while the hero and the evidence section each claimed a different
          reason for the same items (evaluator: VP). */}
      {/* Compacted for comparison (deletion pass): the WHICH is what a
          reader compares between cards, and it stays; the WHY was the same
          40-word sentence on every reduced-scope card and now sits once in
          the section's reading guide. */}
      {policyOwned.length > 0 ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Kept human-owned under the AI usage policy:{" "}
          {policyOwned.slice(0, 4).map((id) => itemLabel(id, itemTitles)).join(", ")}
          {policyOwned.length > 4 ? ` +${policyOwned.length - 4} more` : ""}{" "}
          — {humanOwnershipDetail("policy_restricted")}.
        </p>
      ) : null}

      {plan.scopePct < 1 && (plan.deferredPacketIds?.length ?? 0) > 0 ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Defers:{" "}
          {plan.deferredPacketIds!.slice(0, 6).map((id) => itemLabel(id, itemTitles)).join(", ")}
          {plan.deferredPacketIds!.length > 6
            ? ` and ${plan.deferredPacketIds!.length - 6} more`
            : ""}
          {plan.packets.some((packet) => packet.priority)
            ? " — lowest-priority work whose dependents are also deferred."
            : " — chosen among equals, since no priorities were set."}
        </p>
      ) : null}

      {plan.resources.length > 0 ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Staffing:{" "}
          {plan.resources.map((resource) => `${resource.label} × ${resource.quantity}`).join(", ")}
        </p>
      ) : null}

      {/* One-line AI summary for non-recommended candidates; the
          recommended plan's full AI operating plan renders at page level. */}
      {!recommended && plan.aiUsage ? (
        <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          AI usage: ~{formatTokenCount(plan.aiUsage.workload.totalTokens.expected)} tokens,{" "}
          {formatUsd(
            roundBroadUsd(
              plan.aiUsage.cost.providerTotal.expected +
                plan.aiUsage.cost.internalComputeUsd.expected,
            ),
          )}{" "}
          expected AI compute.
        </p>
      ) : null}

      <CostBreakdown plan={plan} />

      <details className="mt-stack-sm border-t border-outline-variant/60 pt-3">
        <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
          Technical details
        </summary>
        <dl className="mt-2 flex flex-col gap-1 font-plan-sans text-body-sm text-on-surface-variant">
          <div className="flex flex-wrap gap-x-2">
            <dt>Scenario identifier</dt>
            <dd className="break-all text-on-surface">{plan.id}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt>Template</dt>
            <dd className="break-all text-on-surface">{plan.templateId}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt>Risk index (composite, 0-1)</dt>
            <dd className="text-on-surface">{plan.risk.toFixed(2)}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt>Estimate-tightness index (0-1, uncalibrated heuristic)</dt>
            <dd className="text-on-surface">{plan.confidence.toFixed(2)}</dd>
          </div>
          {plan.aiModelId ? (
            <div className="flex flex-wrap gap-x-2">
              <dt>AI model</dt>
              <dd className="break-all text-on-surface">{plan.aiModelId}</dd>
            </div>
          ) : null}
        </dl>
        {plan.schedule.length > 0 ? (
          <div className="mt-2 overflow-x-auto">
            {/* The per-item schedule is the proof that dependency chains
                were honored; it always existed in the payload and rendered
                nowhere (iteration-2 P2). */}
            <table className="w-full min-w-[24rem] border-collapse font-plan-sans text-body-sm">
              <thead>
                <tr className="border-b border-outline-variant text-left">
                  <th scope="col" className="py-1 pr-3 font-medium text-on-surface-variant">
                    Item
                  </th>
                  <th scope="col" className="py-1 pr-3 text-right font-medium text-on-surface-variant">
                    Start wk
                  </th>
                  <th scope="col" className="py-1 pr-3 text-right font-medium text-on-surface-variant">
                    Finish wk
                  </th>
                  <th scope="col" className="py-1 text-right font-medium text-on-surface-variant">
                    Critical path
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...plan.schedule]
                  .sort((a, b) => a.startWeek - b.startWeek)
                  .map((entry) => (
                    <tr key={entry.packetId} className="border-b border-outline-variant/40">
                      <td className="py-1 pr-3 text-on-surface">
                        {itemLabel(entry.packetId, itemTitles)}
                      </td>
                      <td className="py-1 pr-3 text-right text-on-surface-variant">
                        {Math.round(entry.startWeek * 100) / 100}
                      </td>
                      <td className="py-1 pr-3 text-right text-on-surface-variant">
                        {Math.round(entry.finishWeek * 100) / 100}
                      </td>
                      <td className="py-1 text-right text-on-surface-variant">
                        {entry.onCriticalPath ? "✓" : "—"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </details>
    </Panel>
  );
}

function Tag({
  label,
  muted = false,
  title,
}: {
  label: string;
  muted?: boolean;
  /** Optional hover/AT gloss; a visible gloss lives in the page legend. */
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-plan-xl border px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest ${
        muted ? "border-outline-variant text-on-surface-variant" : "border-gold/60 text-gold"
      }`}
    >
      {label}
    </span>
  );
}
