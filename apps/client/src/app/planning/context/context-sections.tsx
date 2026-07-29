import type { ApiError, CompanyContext, FactMeta } from "@cba/contracts";
import type { ReactNode } from "react";
import { Panel, ProgressBar, ProvenanceChip, StatCard } from "@/components/planning/ui";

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
            <span className="text-on-surface">{factLabel(path)}</span> ({path}) - not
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
                  {factLabel(path)} ({path}) - contradictory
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

/**
 * Representative, legible subset of populated context - org goals/
 * priorities/riskTolerance and team resource profiles - rather than an
 * exhaustive dump of the (dense) `CompanyContext` object.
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
    </Panel>
  );
}

export function TeamHighlightsPanel({ context }: { context: CompanyContext }) {
  return (
    <Panel title="Team">
      <FactRow label="Resource profiles" meta={context.factMeta["team.resourceProfiles"]}>
        {context.team.resourceProfiles.length ? (
          <ul className="space-y-1">
            {context.team.resourceProfiles.map((profile) => (
              <li key={profile.label}>
                {profile.label} - {profile.headcount}× {profile.type.replaceAll("_", " ")} (
                {profile.level})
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