import Link from "next/link";
import type { PublicAiUsageEstimate, PublicExecutionPlan } from "@cba/contracts";

import { Panel } from "@/components/planning/ui";
import { formatUsd } from "../format";

/**
 * AI operating plan (pass-3 hierarchy section 3): the customer-facing
 * summary of the three-layer AI-usage estimate — expected token consumption
 * and compute cost with ranges, the operating assumptions with their
 * sources, and the separated AI-related delivery cost lines. Token and
 * dollar figures round to the precision the assumptions support: never raw
 * token digits, never cents.
 *
 * Renders only for plans that carry an AI-usage estimate; the raw
 * per-token-type detail sits behind a disclosure.
 */

/** "530 million" / "1.2 billion" — never raw digits on customer surfaces. */
export function formatTokenCount(tokens: number): string {
  if (tokens >= 1e9) {
    const billions = tokens / 1e9;
    const rounded = billions >= 10 ? Math.round(billions) : Math.round(billions * 10) / 10;
    return `${rounded} billion`;
  }
  if (tokens >= 1e6) return `${Math.round(tokens / 1e6)} million`;
  if (tokens >= 1e3) return `${Math.round(tokens / 1e3)} thousand`;
  return `${Math.max(0, Math.round(tokens))}`;
}

/**
 * Names the agent-time figure for what it is. The engine writes its
 * operating assumption as "… = 1,312 active agent-hours", and the capacity
 * board states the same plan's AI work as a human-equivalent size — two
 * customer surfaces stating "hours" for different quantities, neither
 * saying so (evaluator panel P1). This rewrites the unit to a phrase that
 * cannot be read as human effort. It is a LABEL only: it never touches the
 * number, so it stays true whatever the engine computes.
 */
export function labelAgentOperatingTime(text: string): string {
  return text
    .replace(/\bactive agent-hours\b/gi, "agent operating hours")
    .replace(/\bactive agent-hour\b/gi, "agent operating hour")
    .replace(/\bagent-hours\b/g, "agent operating hours")
    .replace(/\bagent-hour\b/g, "agent operating hour");
}

/** Agent operating hours, at the precision the estimate supports. */
export function formatAgentHours(hours: number): string {
  const rounded = hours >= 100 ? Math.round(hours) : Math.round(hours * 10) / 10;
  return rounded.toLocaleString("en-US");
}

/** Broad-assumption dollar rounding: ≥$1,000 → nearest $100; ≥$100 → nearest $10. */
export function roundBroadUsd(value: number): number {
  if (value >= 1000) return Math.round(value / 100) * 100;
  if (value >= 100) return Math.round(value / 10) * 10;
  return Math.round(value);
}

function usd(value: number): string {
  return formatUsd(roundBroadUsd(value));
}

const SOURCE_LABEL: Record<PublicAiUsageEstimate["assumptions"][number]["source"], string> = {
  benchmark: "Benchmark",
  company_history: "Company history",
  customer_input: "Your input",
  derived: "Derived",
  pricing_snapshot: "Pricing snapshot",
};

function SourceChip({ source }: { source: keyof typeof SOURCE_LABEL }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
      {SOURCE_LABEL[source]}
    </span>
  );
}

const TOKEN_TYPE_LABELS: Array<
  [keyof PublicAiUsageEstimate["workload"]["tokensByType"], string]
> = [
  ["uncachedInput", "Fresh input"],
  ["cachedRead", "Cached context re-reads"],
  ["cacheWrite", "Cache writes"],
  ["tool", "Tool calls and results"],
  ["output", "Output (incl. reasoning)"],
];

/**
 * Human-supervision (orchestration) cost, recovered from the engine's cost
 * assumption line ("AI orchestration: … (~140h at avg $92/h) …"). The
 * public cost breakdown folds this into engineering labor, so the summary
 * can only quote it when the stored assumption carries the figures.
 */
function supervisionUsd(costAssumptions: string[]): number | null {
  for (const text of costAssumptions) {
    const match = text.match(/AI orchestration:.*?~([\d,]+)h at avg \$([\d,.]+)\/h/i);
    if (match) {
      const hours = Number(match[1].replaceAll(",", ""));
      const rate = Number(match[2].replaceAll(",", ""));
      if (Number.isFinite(hours) && Number.isFinite(rate)) return hours * rate;
    }
  }
  return null;
}

function CostLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-stack-sm border-t border-outline-variant/40 py-1 first:border-t-0">
      <dt className="font-plan-sans text-body-sm text-on-surface-variant">{label}</dt>
      <dd className="font-plan-sans text-body-sm text-on-surface">{value}</dd>
    </div>
  );
}

export function AiOperatingPlan({ plan }: { plan: PublicExecutionPlan }) {
  const aiUsage = plan.aiUsage;
  if (!aiUsage) return null;

  const { workload, cost, modelMix, assumptions, validation } = aiUsage;
  const computeExpected = cost.providerTotal.expected + cost.internalComputeUsd.expected;
  const computeLow = cost.providerTotal.optimistic + cost.internalComputeUsd.optimistic;
  const computeHigh = cost.providerTotal.pessimistic + cost.internalComputeUsd.pessimistic;

  const modelLine = modelMix
    .map((mix) =>
      mix.share >= 1 ? mix.modelId : `${mix.modelId} (${Math.round(mix.share * 100)}%)`,
    )
    .join(", ");

  const supervision = supervisionUsd(plan.cost.assumptions);

  // Separated AI-related delivery cost lines, each rounded for display; the
  // total is the sum of the DISPLAYED values so the lines visibly add up.
  const lines: Array<{ label: string; value: number }> = [
    { label: "AI compute", value: roundBroadUsd(computeExpected) },
  ];
  if (cost.subscriptionAllocationUsd.expected > 0) {
    lines.push({
      label: "Subscriptions allocated",
      value: roundBroadUsd(cost.subscriptionAllocationUsd.expected),
    });
  }
  if (supervision !== null && supervision > 0) {
    lines.push({
      label: "Human supervision (in engineering labor)",
      value: roundBroadUsd(supervision),
    });
  }
  if (plan.cost.reviewer.expected > 0) {
    lines.push({
      label: "Review and verification",
      value: roundBroadUsd(plan.cost.reviewer.expected),
    });
  }
  if (plan.cost.rework.expected > 0) {
    lines.push({ label: "Expected rework", value: roundBroadUsd(plan.cost.rework.expected) });
  }
  const linesTotal = lines.reduce((sum, line) => sum + line.value, 0);

  return (
    <Panel title="AI operating plan">
      <p className="max-w-3xl font-plan-sans text-body-md text-on-surface">
        Expected AI consumption:{" "}
        <span className="font-semibold">{formatTokenCount(workload.totalTokens.expected)} tokens</span>{" "}
        (range {formatTokenCount(workload.totalTokens.optimistic)}–
        {formatTokenCount(workload.totalTokens.pessimistic)}). Expected AI-compute cost:{" "}
        <span className="font-semibold">{usd(computeExpected)}</span> (range {usd(computeLow)}–
        {usd(computeHigh)}).
      </p>

      {validation.status === "revised" ? (
        <p className="mt-2 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
          Initial estimate was revised upward by an independent plausibility check.
        </p>
      ) : null}
      {validation.status === "unresolved" ? (
        <p className="mt-2 max-w-3xl font-plan-sans text-body-sm font-semibold text-gold">
          The estimate could not be fully validated — the widest supported range is shown.
          {validation.unresolved[0] ? ` Provide ${validation.unresolved[0]} to tighten it.` : ""}
        </p>
      ) : null}

      <ul className="mt-stack-sm flex max-w-3xl flex-col gap-1">
        {modelLine ? (
          <li className="flex items-start justify-between gap-stack-sm">
            <span className="font-plan-sans text-body-sm text-on-surface">Model: {modelLine}</span>
            <SourceChip source="derived" />
          </li>
        ) : null}
        {assumptions.map((assumption) => (
          <li key={assumption.text} className="flex items-start justify-between gap-stack-sm">
            <span className="font-plan-sans text-body-sm text-on-surface">
              {labelAgentOperatingTime(assumption.text)}
            </span>
            <SourceChip source={assumption.source} />
          </li>
        ))}
      </ul>

      {/* The unit, and the one thing a reader hand-checking the arithmetic
          needs to know: the calendar term is a ceiling, not a bill. A
          FinOps evaluator multiplied "agents × hours × days" by hand, so
          this page must never leave that product looking like the charge. */}
      <p className="mt-stack-sm max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
        <span className="font-semibold text-on-surface">
          Agent operating hours — the time agents spend running, not
          human-equivalent effort.
        </span>{" "}
        Agents run at that intensity only while there is AI work to do, so
        the plan&apos;s calendar span is a ceiling on agent time, not a bill
        for it: whichever of the two is smaller — the hours the schedule
        could hold, or the hours the AI-assigned work needs — is the figure
        used above. The{" "}
        <Link href="/planning/capacity" className="text-gold underline underline-offset-4">
          capacity board
        </Link>{" "}
        sizes the same AI-assigned work the other way — how long that work
        would take people — so its hours figure measures something different
        and will not match this one.
      </p>

      <dl className="mt-stack-md max-w-md">
        {lines.map((line) => (
          <CostLine key={line.label} label={line.label} value={formatUsd(line.value)} />
        ))}
        <div className="flex items-baseline justify-between gap-stack-sm border-t border-outline-variant py-1">
          <dt className="font-plan-sans text-body-sm font-semibold text-on-surface">
            Total AI-related delivery cost
          </dt>
          <dd className="font-plan-sans text-body-sm font-semibold text-on-surface">
            {formatUsd(linesTotal)}
          </dd>
        </div>
      </dl>
      <p className="mt-1 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
        Rounded for display; all lines are already included in the plan total.{" "}
        <Link href="/planning/context" className="text-gold underline underline-offset-4">
          Provide measured burn or contract rates in company context
        </Link>{" "}
        to tighten these figures.
      </p>

      <details className="mt-stack-sm">
        <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
          How this was estimated (tokens by type)
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[24rem] max-w-2xl border-collapse font-plan-sans text-body-sm">
            <thead>
              <tr className="border-b border-outline-variant text-left">
                <th scope="col" className="py-1 pr-3 font-medium text-on-surface-variant">
                  Token type
                </th>
                <th scope="col" className="py-1 pr-3 text-right font-medium text-on-surface-variant">
                  Expected tokens
                </th>
                <th scope="col" className="py-1 text-right font-medium text-on-surface-variant">
                  Expected cost
                </th>
              </tr>
            </thead>
            <tbody>
              {TOKEN_TYPE_LABELS.map(([key, label]) => (
                <tr key={key} className="border-b border-outline-variant/40">
                  <td className="py-1 pr-3 text-on-surface">{label}</td>
                  <td className="py-1 pr-3 text-right text-on-surface-variant">
                    {formatTokenCount(workload.tokensByType[key].expected)}
                  </td>
                  <td className="py-1 text-right text-on-surface-variant">
                    {cost.byType[key] ? formatUsd(roundBroadUsd(cost.byType[key].expected)) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
          {/* The TOTAL leads and the calendar terms are marked as the
              ceiling they are ("up to", "of schedule"): stating them as a
              bare list invited multiplying them into a figure the engine
              no longer produces, since agent time is the smaller of what
              the schedule could hold and what the work needs. */}
          {formatAgentHours(workload.agentHours)} agent operating hours in total ·{" "}
          {workload.agents} agent{workload.agents === 1 ? "" : "s"} running up to{" "}
          {workload.activeHoursPerDay} h/day · {workload.workingDays} working days of schedule
          ·{" "}
          {Math.round(workload.loops).toLocaleString("en-US")} execution loops. Validation:{" "}
          {validation.status} · {validation.revisions} revision
          {validation.revisions === 1 ? "" : "s"} · {validation.unresolved.length} unresolved note
          {validation.unresolved.length === 1 ? "" : "s"}.
          {cost.incrementalTotal.expected !== cost.attributedTotal.expected
            ? ` New spend this plan causes: ${usd(cost.incrementalTotal.expected)} (the rest rides committed spend).`
            : ""}
        </p>
      </details>
    </Panel>
  );
}
