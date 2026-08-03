import Link from "next/link";
import { allocateWholeDollars } from "@cba/api";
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

/**
 * Broad-assumption dollar rounding for the ESTIMATE figures quoted in prose
 * (expected compute cost and its range, the per-token-type table): ≥$1,000 →
 * nearest $100; ≥$100 → nearest $10.
 *
 * Not used for the delivery-cost table below — figures that have to re-add
 * cannot each be rounded on their own (see the allocation there).
 */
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

/** "a, b, and c" */
function joinList(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

/**
 * WHERE THE DOLLARS COME FROM, in the categories a buyer checks a bill
 * against: a company contract, an internal inference rate, provider list
 * price, something they typed, or a benchmark.
 *
 * The section already chipped the rate assumption "PRICING SNAPSHOT" — but
 * "pricing snapshot" is ARCHITECT's word for the dated public price list,
 * not a customer's, and the chip sat on one row of eight while the headline
 * dollar figure above it carried no provenance at all. Worse, the chip is
 * only true of TWO of the five billed token types: cache reads and cache
 * writes are not in the snapshot, they are derived from the input rate
 * (10% / 125%), and on the reproduced analysis those two priced 23% of the
 * figure the headline prints.
 *
 * So this states the source of the number itself, names the derived part
 * and how much of the bill it carries, and says whether an enterprise
 * discount, an internal inference rate, a subscription or committed spend
 * are in play — all from the estimate the engine already emits, so it
 * cannot claim a provenance the values do not have.
 */
export function pricingSourceLine(aiUsage: PublicAiUsageEstimate): string {
  const { assumptions, cost } = aiUsage;
  const rate = assumptions.find((assumption) => /^Token rates /i.test(assumption.text));
  const contractDiscount = rate ? /(\d+)% contract discount/i.exec(rate.text) : null;
  const derivedCacheRates = assumptions.some((assumption) =>
    /^Cache-read and cache-write rates/i.test(assumption.text),
  );

  function describeSource(): string {
    // Stored before the engine recorded its rate assumption. Naming a
    // category here would assert a provenance nothing in the payload
    // supports — the one thing this line exists to prevent.
    if (rate === undefined) return "not recorded on this estimate — recompute the analysis to capture it";
    if (rate.source === "benchmark") {
      return "benchmark fallback rates — no published price was available for this model";
    }
    if (rate.source === "customer_input") {
      return contractDiscount
        ? `your company's contract rates, including the ${contractDiscount[1]}% discount, from the AI cost profile`
        : "rates you entered in the AI cost profile";
    }
    if (rate.source === "pricing_snapshot") {
      return "provider list prices, from the dated model-pricing snapshot";
    }
    return "rates from your company's own history";
  }

  const parts = [`Pricing source: ${describeSource()}.`];

  if (rate !== undefined && derivedCacheRates) {
    const providerTotal = cost.providerTotal.expected;
    const cacheUsd =
      (cost.byType.cachedRead?.expected ?? 0) + (cost.byType.cacheWrite?.expected ?? 0);
    const share = providerTotal > 0 ? Math.round((cacheUsd / providerTotal) * 100) : 0;
    parts.push(
      `Cache reads and cache writes are not priced there — those rates are derived from the input rate and carry ${share}% of this figure; enter them in the AI cost profile to replace the derivation.`,
    );
  }

  const extras: string[] = [];
  if (cost.internalComputeUsd.expected > 0) {
    extras.push("the internal inference rate you provided");
  }
  if (cost.subscriptionAllocationUsd.expected > 0) {
    extras.push("this project's allocated share of your subscription");
  }
  parts.push(
    extras.length > 0
      ? `It also includes ${joinList(extras)}.`
      : "No internal inference rate and no subscription allocation are on file for this workspace, so neither is in the figure.",
  );

  parts.push(
    cost.incrementalTotal.expected < cost.attributedTotal.expected
      ? "Part of it rides committed spend you have already agreed, so not all of it is new money."
      : "None of it rides committed spend, so all of it is new money this plan causes.",
  );

  return parts.join(" ");
}

/**
 * Plain-language names for the engine's independent checks — the surface
 * never prints a method id. The primary surface uses them only to say which
 * checks could not run; the itemised list lives in the disclosure below.
 * A method with no entry here falls back to its id in the disclosure and is
 * counted, never named, on the primary surface.
 */
const SCALE_CHECK_NAMES: Record<string, string> = {
  company_history_burn: "your own recorded AI usage",
  comparable_completed_projects: "comparable completed projects",
  repository_scale: "the size of the codebase agents read",
  tokens_per_work_item: "consumption per work item in your backlog",
  context_window_fit: "context carried per model request",
  cache_mix: "the assumed cache hit rate",
  retry_modeled: "retries and review rework",
  provider_rate_sanity: "the token rates themselves",
  token_partition: "the token categories adding up",
  burn_per_agent_hour: "consumption per agent operating hour",
  cost_per_agent_hour: "cost per agent operating hour",
  bottom_up_vs_top_down: "a second, top-down consumption estimate",
  agent_hours_proportionate: "operating hours against the size of the AI work",
};

/**
 * THE HONESTY LEDGER, on the primary surface (accuracy standard §8).
 *
 * The dollar figure above reconciles exactly with the token table and the
 * rates — and that fact says nothing about whether the token VOLUME is right.
 * The volume is proportional to a benchmark for how long agents run per hour
 * of work, and most of the checks behind it are ratios that cannot move when
 * that benchmark is wrong: an order-of-magnitude error would pass every one
 * of them. A reader deciding on a budget has to see that before they see a
 * total, so this cannot live behind a disclosure.
 *
 * Three fragments, matching the standard: what is measured, what is assumed,
 * and the specific data that would fix it. Everything here is read from the
 * payload, so the section can never claim a validation the estimate does not
 * carry — an estimate with no ledger says only what it can support.
 */
export function honestyLedger(aiUsage: PublicAiUsageEstimate): {
  measured: string;
  assumed: string;
  toImprove: string;
} {
  const { evidence, validation, assumptions, reconciliation } = aiUsage;
  // Fall back to the labeled assumption for payloads stored before the
  // ledger existed: the source chip is the same fact, differently carried.
  const calibrated =
    evidence?.calibrationApplied ??
    assumptions.some((assumption) => assumption.source === "company_history");
  const samples = evidence?.recordedSampleSize ?? 0;

  // The one claim this section makes about the FIGURE, so it is made only
  // when the payload's own ledger says the parts re-add. An estimate whose
  // categories stopped summing has nothing verified about it at all.
  const arithmetic =
    reconciliation !== undefined && !reconciliation.reconciles
      ? "The token categories below do NOT re-add to the compute cost above, so even the arithmetic is unverified here — recompute this analysis."
      : "The compute cost above re-adds exactly from the token table below and the rates that price it.";

  const measured = calibrated
    ? `${arithmetic} How many tokens an agent consumes per hour is calibrated to your own recorded usage${samples > 0 ? ` from ${samples} completed ${samples === 1 ? "analysis" : "analyses"}` : ""}.`
    : `${arithmetic} That is an arithmetic check, and it is the only part of this estimate that has been verified.`;

  const checks = validation.scaleChecks ?? [];
  const unavailable = checks.filter((check) => check.status === "unavailable");
  const named = unavailable
    .map((check) => SCALE_CHECK_NAMES[check.method])
    .filter((name): name is string => name !== undefined);
  const coverage =
    checks.length > 0
      ? ` Of ${checks.length} independent checks behind this estimate, ${unavailable.length} could not run at all${named.length > 0 ? `, for lack of ${joinList(named.slice(0, 3))}` : ""}.`
      : "";

  const assumed = calibrated
    ? `The token volume is assumed. How long agents run per hour of delivered work is still a benchmark, not something measured on your projects, and the forecast is directly proportional to it.${coverage}`
    : `The token volume is assumed. It is built from benchmark constants — how long agents run per hour of delivered work, and how much context each loop re-reads — that have not been calibrated against work your team has delivered.${coverage}`;

  const toImprove = calibrated
    ? "Recording the AI-assigned effort-hours and item counts alongside the usage you already log would let the next forecast check how long agents run, not just how fast they consume."
    : "Record the actual agent hours and provider token usage against a completed analysis. Three recorded analyses are enough for this forecast to be checked against your own delivery instead of a benchmark.";

  return { measured, assumed, toImprove };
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
 * assumption line ("… 0.15 human hours per AI effort-hour (~8h at avg
 * $111/h) …"). The public cost breakdown folds this into engineering
 * labor, so the summary can only quote it when the stored assumption
 * carries the figures.
 *
 * The hour count in that sentence is DISPLAY-rounded (7.5 h prints as
 * "~8h"), and multiplying two rounded numbers is what pushed a two-item
 * plan's "AI-related delivery cost" to $1,956 against a $1,911 plan total —
 * a subset larger than the whole, printed under "all lines are already
 * included in the plan total" (pass-5 panel P1). So the fraction is
 * re-applied to the plan's own AI effort hours and only the RATE is taken
 * from the prose; the rounded hour count is a fallback for older phrasings.
 */
export function supervisionUsd(
  costAssumptions: string[],
  aiEffortHoursExpected: number,
): number | null {
  for (const text of costAssumptions) {
    const match = text.match(
      /AI orchestration:\s*([\d.]+) human hours per AI effort-hour.*?~([\d,]+)h at avg \$([\d,.]+)\/h/i,
    );
    if (match) {
      const fraction = Number(match[1]);
      const roundedHours = Number(match[2].replaceAll(",", ""));
      const rate = Number(match[3].replaceAll(",", ""));
      if (!Number.isFinite(rate)) return null;
      const hours =
        Number.isFinite(fraction) && fraction > 0 && aiEffortHoursExpected > 0
          ? aiEffortHoursExpected * fraction
          : roundedHours;
      if (!Number.isFinite(hours)) return null;
      return hours * rate;
    }
    const legacy = text.match(/AI orchestration:.*?~([\d,]+)h at avg \$([\d,.]+)\/h/i);
    if (legacy) {
      const hours = Number(legacy[1].replaceAll(",", ""));
      const rate = Number(legacy[2].replaceAll(",", ""));
      if (Number.isFinite(hours) && Number.isFinite(rate)) return hours * rate;
    }
  }
  return null;
}

/** Share-weighted expected effort on this plan's AI-executed work items. */
export function aiEffortHours(plan: PublicExecutionPlan): number {
  const effortById = new Map(plan.packets.map((p) => [p.id, p.effortHours.expected]));
  return plan.assignments
    .filter((assignment) => assignment.executionMode === "ai_generation")
    .reduce(
      (sum, assignment) =>
        sum + (effortById.get(assignment.packetId) ?? 0) * assignment.share,
      0,
    );
}

function CostLine({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-stack-sm border-t border-outline-variant/40 py-1 first:border-t-0">
      <dt className="font-plan-sans text-body-sm text-on-surface-variant">
        {label}
        {note ? (
          <span className="mt-0.5 block text-on-surface-variant/80">{note}</span>
        ) : null}
      </dt>
      <dd className="shrink-0 font-plan-sans text-body-sm text-on-surface">{value}</dd>
    </div>
  );
}

export function AiOperatingPlan({ plan }: { plan: PublicExecutionPlan }) {
  const aiUsage = plan.aiUsage;
  if (!aiUsage) return null;

  const { workload, cost, modelMix, assumptions, validation } = aiUsage;
  const ledger = honestyLedger(aiUsage);
  const computeExpected = cost.providerTotal.expected + cost.internalComputeUsd.expected;
  const computeLow = cost.providerTotal.optimistic + cost.internalComputeUsd.optimistic;
  const computeHigh = cost.providerTotal.pessimistic + cost.internalComputeUsd.pessimistic;

  const modelLine = modelMix
    .map((mix) =>
      mix.share >= 1 ? mix.modelId : `${mix.modelId} (${Math.round(mix.share * 100)}%)`,
    )
    .join(", ");

  // Supervision is a COMPONENT of the engineering-labor bucket, so it can
  // never exceed it; the clamp is a floor under any future drift in how the
  // assumption sentence is phrased.
  const supervisionRaw = supervisionUsd(plan.cost.assumptions, aiEffortHours(plan));
  const supervision =
    supervisionRaw === null ? null : Math.min(supervisionRaw, plan.cost.labor.expected);

  // Separated AI-related delivery cost lines. Each line carries only its
  // EXACT figure here; every displayed dollar in this table comes from the
  // single allocation below, so no two of them can be rounded against
  // different rules.
  const aiItemIds = new Set(
    plan.assignments
      .filter((assignment) => assignment.executionMode === "ai_generation")
      .map((assignment) => assignment.packetId),
  );
  const humanBuiltCount = plan.packets.filter((packet) => !aiItemIds.has(packet.id)).length;
  const mixed = humanBuiltCount > 0;

  const lines: Array<{ label: string; exact: number; note?: string }> = [
    { label: "AI compute", exact: computeExpected },
  ];
  if (cost.subscriptionAllocationUsd.expected > 0) {
    lines.push({
      label: "Subscriptions allocated",
      exact: cost.subscriptionAllocationUsd.expected,
    });
  }
  if (supervision !== null && supervision > 0) {
    lines.push({
      label: "Human supervision (in engineering labor)",
      exact: supervision,
    });
  }
  if (plan.cost.reviewer.expected > 0) {
    lines.push({
      label: "Review and verification",
      exact: plan.cost.reviewer.expected,
      // Review and rework are the plan's WHOLE buckets. On a plan where
      // people build some items, part of each covers that human work — so
      // the lines say which quantity they are rather than implying a
      // clean AI-only split the engine does not produce.
      note: mixed
        ? `All review in this plan, including the ${humanBuiltCount} ${humanBuiltCount === 1 ? "item" : "items"} people build.`
        : undefined,
    });
  }
  if (plan.cost.rework.expected > 0) {
    lines.push({
      label: "Expected rework",
      exact: plan.cost.rework.expected,
      note: mixed ? "All delivered work, AI-built and human-built." : undefined,
    });
  }

  // ONE rounding and reconciliation source for this table (evaluator panel
  // P1). Rounding each line on its own let four lines print $26,950 above a
  // sentence calling them part of a $26,905 plan total with $30 left over:
  // a subtotal larger than its whole, and $26,950 + $30 ≠ $26,905. The
  // largest-remainder allocation the phase table already uses
  // (`allocateWholeDollars`) makes every displayed line a whole dollar
  // within $1 of its exact figure while the displayed lines re-add EXACTLY
  // to the displayed subtotal — and, since the remainder below is derived
  // from that same displayed subtotal, subtotal + remainder re-adds exactly
  // to the displayed plan total.
  const exactTotal = lines.reduce((sum, line) => sum + line.exact, 0);
  const lineValues = allocateWholeDollars(
    lines.map((line) => line.exact),
    exactTotal,
  );
  const linesTotal = lineValues.reduce((sum, value) => sum + value, 0);
  const planTotal = Math.round(plan.cost.total.expected);
  // The claim "part of the plan total" is only made when it is true of the
  // figures actually printed, not of the unrounded ones behind them.
  const withinPlanTotal = planTotal > 0 && linesTotal <= planTotal;
  const remaining = planTotal - linesTotal;
  const sharePct = Math.round((linesTotal / Math.max(1, planTotal)) * 100);
  // A share that rounds to 100% while dollars remain outside would read as
  // its own contradiction; say "nearly all" instead of printing 100%.
  const sharePhrase =
    remaining === 0
      ? " — all of it"
      : sharePct >= 100
        ? " — nearly all of it"
        : ` — about ${sharePct}% of it`;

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
      <p className="mt-1 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
        {pricingSourceLine(aiUsage)}
      </p>

      {/* Deliberately NOT behind the disclosure below. The figure above is
          exact arithmetic over an assumed token volume, and those are two
          different claims; a reader sizing a budget has to see the second
          one without opening anything. */}
      <div className="mt-stack-sm max-w-3xl rounded-plan border border-outline-variant/70 p-3">
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          <span className="font-semibold text-on-surface">Measured:</span> {ledger.measured}
        </p>
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          <span className="font-semibold text-on-surface">Assumed:</span> {ledger.assumed}
        </p>
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          <span className="font-semibold text-on-surface">To improve it:</span>{" "}
          {ledger.toImprove}
        </p>
      </div>

      {validation.status === "revised" ? (
        // Direction-neutral on purpose. Until this workspace's recorded
        // usage reached the validator, the only revision it could make was
        // upward (an implausibly small estimate). A measured company burn
        // below the benchmark now revises the other way, and a sentence that
        // names a direction it did not take is a false claim about the
        // number beside it.
        <p className="mt-2 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
          The initial estimate was adjusted by an independent plausibility check
          before this figure was published.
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
          needs to know: the hours come from the WORK. The engine states the
          calendar comparison itself in its "Schedule check" assumption
          above, in whichever direction it falls, so this line only orients
          the reader rather than composing a second explanation. It must not
          re-describe the retired min(calendar, work) rule: a FinOps
          evaluator multiplied "agents × hours × days" by hand, and on a
          compressed plan that product is now SMALLER than the figure shown. */}
      <p className="mt-stack-sm max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
        <span className="font-semibold text-on-surface">
          Agent operating hours — the time agents spend running, not
          human-equivalent effort.
        </span>{" "}
        They come from the AI-assigned work itself: the plan&apos;s calendar
        span is reported above as a check on whether the schedule can hold
        them, not as a cap on them, so changing the schedule does not change
        these tokens or their cost. The{" "}
        <Link href="/planning/capacity" className="text-gold underline underline-offset-4">
          capacity board
        </Link>{" "}
        sizes the same AI-assigned work the other way — how long that work
        would take people — so its hours figure measures something different
        and will not match this one.
      </p>

      <dl className="mt-stack-md max-w-md">
        {lines.map((line, index) => (
          <CostLine
            key={line.label}
            label={line.label}
            value={formatUsd(lineValues[index])}
            note={line.note}
          />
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
        {/* The reconciliation is stated in the SAME dollars the table
            prints: subtotal + remainder = plan total, exactly. The old copy
            derived the remainder from unrounded figures, so the printed
            lines, the printed subtotal and the printed remainder could all
            disagree (pass-5 and evaluator panel P1). */}
        {withinPlanTotal
          ? `These lines are part of the plan's ${formatUsd(planTotal)} expected total${sharePhrase}.${
              remaining > 0
                ? ` The remaining ${formatUsd(remaining)} sits in the plan's other cost lines; its cost breakdown has them all.`
                : " The plan's cost breakdown has the same figures line by line."
            } Each line is rounded to whole dollars, so it can differ by a dollar from the plan's cost breakdown, and from the more broadly rounded estimate above.`
          : `Each figure is a line from this plan's cost breakdown: AI compute is the plan's whole AI-usage bucket, human supervision is the AI share of engineering labor, and review and expected rework are the plan's whole review and rework buckets. They overlap the plan's ${formatUsd(planTotal)} expected total rather than summing to a part of it, so read them line by line, not as a subtotal.`}{" "}
        <Link href="/planning/context" className="text-gold underline underline-offset-4">
          Provide measured burn or contract rates in company context
        </Link>{" "}
        to tighten these figures.
      </p>

      <details className="mt-stack-sm">
        <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
          How this was estimated — tokens by type, and what was checked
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
          {/* The TOTAL leads, and the calendar terms are marked as the
              STAFFING they describe ("staffed at", "of schedule"): stating
              them as a bare list invited multiplying them into a figure the
              engine does not produce — the hours follow the work, so on a
              compressed plan that product is smaller than the total shown
              (the engine's "Schedule check" assumption says so above). */}
          {formatAgentHours(workload.agentHours)} agent operating hours in total ·{" "}
          {workload.agents} agent{workload.agents === 1 ? "" : "s"} staffed at{" "}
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
        {/* Tool traffic is the category most at risk of being counted twice
            (providers do not bill it separately), so the treatment is stated
            beside the table it applies to rather than left to be inferred. */}
        {aiUsage.reconciliation ? (
          <p className="mt-2 max-w-2xl font-plan-sans text-body-sm text-on-surface-variant">
            {aiUsage.reconciliation.toolTokenTreatment}{" "}
            {aiUsage.reconciliation.reconciles
              ? "These rows re-add to the totals above exactly."
              : "These rows do NOT re-add to the totals above — treat the breakdown as indicative and recompute the analysis."}
          </p>
        ) : null}

        {/* The full ledger, summarised on the primary surface and itemised
            here: which independent checks ran, which could not, and what
            each found. One disclosure, not two — the reader who opens "how
            this was estimated" is asking exactly this question. */}
        {validation.scaleChecks && validation.scaleChecks.length > 0 ? (
          <>
            <p className="mt-stack-sm max-w-3xl font-plan-sans text-body-sm font-semibold text-on-surface">
              What was checked, and what could not be ({validation.scaleChecks.length} checks)
            </p>
            <ul className="mt-1 flex max-w-3xl flex-col gap-1">
              {validation.scaleChecks.map((check) => (
                <li
                  key={check.method}
                  className="flex items-start justify-between gap-stack-sm border-b border-outline-variant/40 pb-1"
                >
                  <span className="font-plan-sans text-body-sm text-on-surface-variant">
                    <span className="text-on-surface">
                      {SCALE_CHECK_NAMES[check.method] ?? check.method}
                    </span>
                    {" — "}
                    {check.detail}
                  </span>
                  <span className="inline-flex shrink-0 items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                    {check.status === "unavailable" ? "No data" : check.status}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
              Checks marked &ldquo;no data&rdquo; were not approximated or skipped
              quietly — the information they need does not exist in this
              workspace yet.
            </p>
          </>
        ) : null}
      </details>
    </Panel>
  );
}
