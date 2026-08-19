import type { AiCostProfile, ApiError, CompanyContext, FactMeta } from "@cba/contracts";
import type { ReactNode } from "react";
import { Panel, ProgressBar, ProvenanceChip, StatCard } from "@/components/planning/ui";

import { derivedCacheRates, formatRate } from "./ai-cost-profile";

/**
 * Plain-language labels for the weighted fact paths `buildCompanyContext`
 * tracks (`COMPLETENESS_WEIGHTS` in `@cba/contracts`). Falls back to the raw
 * dotted path for any path not in this map, so nothing is ever hidden.
 */
const FACT_LABELS: Record<string, string> = {
  "org.goals": "Organization goals",
  "org.priorities": "Organization priorities",
  "org.riskTolerance": "Risk tolerance",
  "org.budgets": "Budgets",
  "org.deadlines": "Deadlines",
  "org.aiUsagePolicy": "AI usage policy",
  "org.techStack": "Tech stack",
  "team.resourceProfiles": "Team resource profiles",
  "team.mentorCapacity": "Mentor capacity",
  "team.reviewCapacity": "Review capacity",
  "work.items": "Work items",
  "history.velocityPerWeek": "Historical velocity",
  "history.cycleTimeHoursByCategory": "Historical cycle time",
};

function factLabel(path: string): string {
  return FACT_LABELS[path] ?? path;
}

/**
 * A brand-new company context has no absent-fact representation of its own
 * - `buildCompanyContext` always returns a full object, so "no context yet"
 * really means "every weighted fact is still missing and nothing meaningful
 * has been entered". `context-missing-fields` is deliberately NOT this case
 * (it already has one work item and a non-zero completenessScore), so this
 * only trips for a context that has truly never been imported.
 */
export function isContextEmpty(context: CompanyContext): boolean {
  return (
    context.completenessScore === 0 &&
    context.work.items.length === 0 &&
    context.team.resourceProfiles.length === 0 &&
    context.org.goals.length === 0
  );
}

export type ContextViewState = "error" | "empty" | "ready";

/**
 * Maps the GET /api/v1/context result to what the hub should render. A
 * brand-new company has no context row yet, so the API answers NOT_FOUND -
 * that is the normal first-run state and must onboard with the empty state,
 * not an error banner.
 */
export function contextViewState(
  result: { ok: true; data: CompanyContext } | { ok: false; error: ApiError },
): ContextViewState {
  if (!result.ok) {
    return result.error.code === "NOT_FOUND" ? "empty" : "error";
  }
  return isContextEmpty(result.data) ? "empty" : "ready";
}

export function ContextCompletenessCard({ context }: { context: CompanyContext }) {
  const pct = Math.round(context.completenessScore * 100);
  return (
    <Panel title="Context completeness">
      <div className="flex items-center gap-stack-md">
        <span className="font-display text-headline-xl text-on-surface">{pct}%</span>
        <div className="flex-1">
          <ProgressBar
            value={context.completenessScore}
            variant={context.completenessScore < 0.5 ? "rose" : "gold"}
            label="Context completeness"
          />
        </div>
      </div>
      <div className="mt-stack-md grid gap-stack-sm md:grid-cols-2">
        <StatCard label="Missing facts" value={context.missingFacts.length} />
        <StatCard label="Contradictory facts" value={context.contradictoryFacts.length} />
      </div>
      <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        Last updated {new Date(context.updatedAt).toLocaleString()}
      </p>
    </Panel>
  );
}

export function MissingFactsList({ missingFacts }: { missingFacts: string[] }) {
  if (missingFacts.length === 0) {
    return (
      <Panel title="Missing facts">
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          No weighted facts are missing.
        </p>
      </Panel>
    );
  }
  return (
    <Panel title="Missing facts">
      <ul className="space-y-2">
        {missingFacts.map((path) => (
          <li
            key={path}
            className="font-plan-sans text-body-sm text-on-surface-variant"
          >
            <span className="text-on-surface">{factLabel(path)}</span> ({path}) — not
            provided
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/**
 * Contradictions are represented at the whole-fact level (one `factMeta`
 * entry per dotted path, carrying a `contradictions` array of conflicting
 * raw values + free-text sources) rather than as multiple competing
 * `factMeta` entries for the same path. `ProvenanceChip` labels the fact's
 * overall provenance; each conflicting value/source pair is listed as
 * plain text underneath since the source strings (e.g. "hris sync
 * 2026-07-09") are free text, not a `Provenance` enum value.
 */
export function ContradictoryFactsList({ context }: { context: CompanyContext }) {
  if (context.contradictoryFacts.length === 0) {
    return (
      <Panel title="Contradictory facts">
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          No contradictory facts.
        </p>
      </Panel>
    );
  }
  return (
    <Panel title="Contradictory facts">
      <ul className="space-y-stack-sm">
        {context.contradictoryFacts.map((path) => {
          const meta: FactMeta | undefined = context.factMeta[path];
          return (
            <li
              key={path}
              className="rounded-plan-lg border border-rose/40 bg-surface-container-low p-stack-sm"
            >
              <div className="flex items-center justify-between gap-stack-sm">
                <span className="font-plan-sans text-body-md font-semibold text-on-surface">
                  {factLabel(path)} ({path}) — contradictory
                </span>
                {meta ? <ProvenanceChip source={meta.provenance} /> : null}
              </div>
              {meta?.contradictions && meta.contradictions.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {meta.contradictions.map((c, index) => (
                    <li
                      key={index}
                      className="font-plan-sans text-body-sm text-on-surface-variant"
                    >
                      Value <span className="text-on-surface">{c.valueJson}</span> from{" "}
                      <span className="text-on-surface">{c.source}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
                  Conflicting values recorded; see the audit trail for detail.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function FactRow({
  label,
  meta,
  children,
}: {
  label: string;
  meta?: FactMeta;
  children: ReactNode;
}) {
  return (
    <div className="border-b border-outline-variant/60 py-stack-sm last:border-b-0">
      <div className="flex items-center justify-between gap-stack-sm">
        <span className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
          {label}
        </span>
        {meta ? <ProvenanceChip source={meta.provenance} /> : null}
      </div>
      <div className="mt-1 font-plan-sans text-body-sm text-on-surface">{children}</div>
    </div>
  );
}

const usdFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** "Oct 1, 2026" for a stored deadline date; falls back to the raw string. */
function formatDeadlineDate(value: string): string {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(parsed),
  );
}

/**
 * Representative, legible subset of populated context - org goals/
 * priorities/riskTolerance and team resource profiles - rather than an
 * exhaustive dump of the (dense) `CompanyContext` object.
 *
 * Budgets and deadlines render here read-only (audit BL-21): the engine
 * already uses them and the API already returns them to viewing roles, so
 * the numbers on scenario cards can be cross-checked without API access.
 */
export function OrgHighlightsPanel({ context }: { context: CompanyContext }) {
  return (
    <Panel title="Organization">
      <FactRow label="Goals" meta={context.factMeta["org.goals"]}>
        {context.org.goals.length ? (
          <ul className="list-inside list-disc space-y-1">
            {context.org.goals.map((goal) => (
              <li key={goal}>{goal}</li>
            ))}
          </ul>
        ) : (
          <span className="text-on-surface-variant">None provided</span>
        )}
      </FactRow>
      <FactRow label="Priorities" meta={context.factMeta["org.priorities"]}>
        {context.org.priorities.length ? (
          <ol className="list-inside list-decimal space-y-1">
            {context.org.priorities.map((priority) => (
              <li key={priority}>{priority}</li>
            ))}
          </ol>
        ) : (
          <span className="text-on-surface-variant">None provided</span>
        )}
      </FactRow>
      <FactRow label="Risk tolerance" meta={context.factMeta["org.riskTolerance"]}>
        {context.org.riskTolerance ?? <span className="text-on-surface-variant">Not provided</span>}
      </FactRow>
      <FactRow label="Budgets" meta={context.factMeta["org.budgets"]}>
        {context.org.budgets.length ? (
          <ul className="space-y-1">
            {context.org.budgets.map((budget) => (
              <li key={budget.label}>
                {budget.label} — {usdFormat.format(budget.amountUsd)}
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-on-surface-variant">None provided</span>
        )}
      </FactRow>
      <FactRow label="Deadlines" meta={context.factMeta["org.deadlines"]}>
        {context.org.deadlines.length ? (
          <ul className="space-y-1">
            {context.org.deadlines.map((deadline) => (
              <li key={deadline.label}>
                {deadline.label} — {formatDeadlineDate(deadline.date)}
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-on-surface-variant">None provided</span>
        )}
      </FactRow>
    </Panel>
  );
}

/**
 * Read-only view of `org.aiCostProfile` — what the AI estimate on every
 * analysis is priced with. Rendered for every viewing role (the editing
 * form below it needs `manageAssumptions`), for the same reason budgets and
 * the rate card render read-only: the numbers on a scenario card should be
 * checkable against something on screen.
 *
 * Every unsupplied rate says what stands in for it, with the figure. Cache
 * reads and cache writes are DERIVED from the input rate when absent, and
 * that derivation is shown rather than silently applied — a customer cannot
 * decide whether to override a number they were never shown.
 */
export function AiCostRatesSummary({ profile }: { profile?: AiCostProfile | null }) {
  const rates = profile?.rates;
  const derived = derivedCacheRates(rates?.inputPer1M);

  const listPrice = (
    <span className="text-on-surface-variant">
      Not provided — the provider&apos;s published price is used
    </span>
  );

  function cacheRow(
    supplied: number | undefined,
    fallback: number | undefined,
    share: string,
  ): ReactNode {
    if (supplied !== undefined) return `${formatRate(supplied)} per million`;
    if (fallback !== undefined) {
      return (
        <span className="text-on-surface-variant">
          Derived — {formatRate(fallback)} per million ({share} of your input rate)
        </span>
      );
    }
    return (
      <span className="text-on-surface-variant">
        Derived — {share} of whichever input rate applies
      </span>
    );
  }

  return (
    <>
      <FactRow label="Input tokens">
        {rates?.inputPer1M !== undefined ? `${formatRate(rates.inputPer1M)} per million` : listPrice}
      </FactRow>
      <FactRow label="Output tokens">
        {rates?.outputPer1M !== undefined ? `${formatRate(rates.outputPer1M)} per million` : listPrice}
      </FactRow>
      <FactRow label="Cache reads">
        {cacheRow(rates?.cacheReadPer1M, derived?.cacheReadPer1M, "10%")}
      </FactRow>
      <FactRow label="Cache writes">
        {cacheRow(rates?.cacheWritePer1M, derived?.cacheWritePer1M, "125%")}
      </FactRow>
      <FactRow label="Enterprise discount">
        {profile?.discountPct !== undefined ? (
          `${Math.round(profile.discountPct * 10000) / 100}% off provider token spend`
        ) : (
          <span className="text-on-surface-variant">None on file</span>
        )}
      </FactRow>
      <FactRow label="Internal inference">
        {profile?.internalComputePerAgentHourUsd !== undefined ? (
          `${formatRate(profile.internalComputePerAgentHourUsd)} per agent-hour`
        ) : (
          <span className="text-on-surface-variant">Not used</span>
        )}
      </FactRow>
      <FactRow label="AI subscription">
        {profile?.subscriptionMonthlyUsd !== undefined ? (
          `${formatRate(profile.subscriptionMonthlyUsd)} per month · ${
            profile.subscriptionAttributionPct === undefined
              ? "100"
              : Math.round(profile.subscriptionAttributionPct * 10000) / 100
          }% charged to a project`
        ) : (
          <span className="text-on-surface-variant">None on file</span>
        )}
      </FactRow>
      <FactRow label="Committed spend">
        {profile?.committedSpend ? (
          "Provider tokens are covered by a committed-spend agreement"
        ) : (
          <span className="text-on-surface-variant">
            Not declared — all provider tokens count as added cost
          </span>
        )}
      </FactRow>
    </>
  );
}

/**
 * Team profiles including the hourly rate card (audit BL-21): the rate
 * bands the engine prices plans with, labeled with the shared O–E–P
 * vocabulary, so the sensitivity table's labor_rates row can be verified
 * against on-screen numbers. AI agents are priced per token, not hourly.
 */
export function TeamHighlightsPanel({ context }: { context: CompanyContext }) {
  const profiles = context.team.resourceProfiles;
  return (
    <Panel title="Team">
      <FactRow label="Resource profiles and rate card" meta={context.factMeta["team.resourceProfiles"]}>
        {profiles.length ? (
          <div>
            <ul className="space-y-1.5">
              {profiles.map((profile) => (
                <li key={profile.label}>
                  <span className="text-on-surface">
                    {profile.label} — {profile.headcount}× {profile.type.replaceAll("_", " ")}
                    {profile.level === "na" ? "" : ` (${profile.level})`}
                  </span>{" "}
                  <span className="text-on-surface-variant">
                    {profile.hourlyCostUsd
                      ? `· ${usdFormat.format(profile.hourlyCostUsd.optimistic)} / ${usdFormat.format(profile.hourlyCostUsd.expected)} / ${usdFormat.format(profile.hourlyCostUsd.pessimistic)} per hour`
                      : profile.type === "ai_agent"
                        ? "· priced per token, not hourly"
                        : "· no hourly rate provided"}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
              Hourly rates are O–E–P: optimistic – expected – pessimistic. These
              are the rate bands every analysis prices plans with.
            </p>
          </div>
        ) : (
          <span className="text-on-surface-variant">None provided</span>
        )}
      </FactRow>
    </Panel>
  );
}