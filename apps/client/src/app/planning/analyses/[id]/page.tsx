import Link from "next/link";
import { can, describeOverrides, groupAssumptions, listAnalysisOutcomes } from "@cba/api";
import { scenarioDisplayName } from "@cba/contracts";
import type { OutcomeRecordView } from "@cba/contracts";

import {
  Banner,
  DataTable,
  EmptyState,
  ErrorBanner,
  Panel,
  PermissionDenied,
  PlanningPageHeader,
  ProgressBar,
  ProvenanceChip,
  ReviewStatusChip,
  WarningList,
  type DataTableColumn,
} from "@/components/planning/ui";
import { PricingStatusNotice } from "@/components/pricing-status-notice";
import { requireUser } from "@/lib/auth";
import { analysisLifecycleDetail } from "@/lib/analysis-lifecycle";
import { dataSource } from "@/lib/planning-data-source";
import { pricingFetchedAt, pricingStatus } from "@/lib/pricing-freshness";
import type { CapacityReportResponse, SensitivityResultSchema } from "@cba/contracts";
import type { z } from "zod";

import { formatCapacityHours } from "@/app/planning/capacity/capacity-sections";
import { formatDateTime, formatPct } from "../format";
import { recomputeVersionLabels } from "../version-labels";
import { ActualsPanel } from "./ActualsPanel";
import { BackToBacklogButton } from "./BackToBacklogButton";
import { DeleteAnalysisButton } from "./DeleteAnalysisButton";
import { ceilingWhatIfClause } from "./ceiling-what-if";
import { ExportPanel } from "./ExportPanel";
import { OutcomesSection } from "./OutcomesSection";
import { PlanAdjustmentCard } from "./PlanAdjustmentCard";
import { RecomputeArrival } from "./RecomputeArrival";
import { RecomputeForm } from "./RecomputeForm";
import { ReviewPanel } from "./ReviewPanel";
import { ScenarioCandidateCard } from "./ScenarioCandidateCard";
import {
  assumptionGlossaryTerms,
  capacityWaitNotice,
  isCapacityWaitWarning,
  isPricingStalenessWarning,
} from "./scenario-notices";

type SensitivityResult = z.infer<typeof SensitivityResultSchema>;

/**
 * One-line absorption-ceiling statement in the canonical cross-app form
 * (audit BL-08/BL-26): percentage of proposed AI output plus the visible
 * hours ledger. Reflects the org's current capacity report. Hours use the
 * board-wide precision rule (`formatCapacityHours`, audit BL-17) so the
 * same quantity never renders at two precisions on different surfaces.
 */
function ceilingSummary(ceiling: CapacityReportResponse["absorptionCeiling"]): string | null {
  const ratio = ceiling.maxAiThroughputMultiplier;
  if (ratio === null) return null;
  const ledger = `${formatCapacityHours(ceiling.reviewHoursPerWeekAvailable)} review h/wk sustained vs ${formatCapacityHours(ceiling.reviewHoursPerWeekRequiredAtFullAi)} needed.`;
  if (ratio >= 1) {
    return `Absorption ceiling: review capacity supports the full proposed AI output (${formatCapacityHours(ratio)}x headroom) — ${ledger}`;
  }
  return `Absorption ceiling: review capacity supports ${Math.round(ratio * 100)}% of proposed AI output — ${ledger}`;
}

/**
 * Route title (audit BL-32): the analysis goal, suffixed by the root
 * layout's "%s | ARCHITECT" template. Next memoizes the underlying fetch
 * within the render pass, so this does not add a second round trip.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<{ title: string }> {
  const { id } = await params;
  const result = await dataSource.getAnalysis(id);
  return { title: result.ok ? result.data.goal : "Analysis" };
}

export default async function AnalysisDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ recomputed?: string }>;
}) {
  const { id } = await params;
  const arrivedFromRecompute = (await searchParams)?.recomputed === "1";
  const user = await requireUser();

  if (!can(user, "viewRecommendations")) {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader eyebrow="Planning" title="Analysis" />
        <div className="py-stack-lg">
          <PermissionDenied />
        </div>
      </div>
    );
  }

  // The analyses list is fetched unconditionally now: it feeds both the
  // recompute version labels (BL-04) and the outcome section's
  // which-version-to-log-against hint (an analysis with recompute children
  // needs to know they exist).
  const [result, pricingResult, capacityResult, analysesResult] = await Promise.all([
    dataSource.getAnalysis(id),
    dataSource.getPricingModels(),
    dataSource.getCapacity(),
    dataSource.getAnalyses(),
  ]);

  if (!result.ok && result.error.code === "NOT_FOUND") {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader eyebrow="Planning" title="Analysis not found" />
        <div className="py-stack-lg">
          {/* The heading above already says "Analysis not found"; the empty
              state explains rather than repeating it (audit BL-43). */}
          <EmptyState
            title="This analysis doesn't exist or was removed"
            description="It may have been deleted, or the link may be out of date."
            actionHref="/planning/analyses"
            actionLabel="Back to analyses"
          />
        </div>
      </div>
    );
  }

  if (!result.ok) {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader eyebrow="Planning" title="Analysis" />
        <div className="py-stack-lg">
          <ErrorBanner error={result.error} />
        </div>
      </div>
    );
  }

  const analysis = result.data;
  const { scenarioSet } = analysis;
  // The engine emits this exact warning when the input yields no work packets
  // (packages/core/src/plan/scenario.ts). In that case the fix is to edit the
  // backlog, not to adjust constraints — so we surface a "Back to backlog"
  // action rather than the generic no-viable-plan message.
  const hasNoWorkPackets = analysis.warnings.includes("No work packets to plan.");
  const pricing = pricingResult.ok ? pricingResult.data : undefined;
  const freshness = pricingStatus(pricing);
  const pricingUpdatedAt = pricingFetchedAt(pricing);
  const hasCapacityWait = scenarioSet.candidates.some((plan) => capacityWaitNotice(plan));
  // Pricing staleness renders exactly once, in the pricing banner (audit
  // BL-19) — the stored engine warning duplicating it (with a raw ISO
  // timestamp) is filtered from the list, like the capacity-wait notes.
  const overviewWarnings = analysis.warnings.filter(
    (warning) =>
      !isPricingStalenessWarning(warning) &&
      (!hasCapacityWait || !isCapacityWaitWarning(warning)),
  );

  // Materiality of stale pricing (audit BL-19), from this analysis's own
  // sensitivity run: the ai_model_price row's max cost impact bounds what
  // a pricing refresh could change.
  const aiPriceSensitivity = analysis.sensitivity.find(
    (row) => row.variable === "ai_model_price",
  );
  const pricingMaterialityNote =
    freshness !== "current" && aiPriceSensitivity
      ? `Estimated impact of stale pricing on this analysis's totals: ${
          aiPriceSensitivity.maxCostImpactPct < 0.01
            ? "under 1%"
            : `up to ${Math.round(aiPriceSensitivity.maxCostImpactPct * 100)}%`
        } (from the ai_model_price sensitivity below).`
      : undefined;

  const canRecompute = can(user, "runAnalysis");
  const canReview = can(user, "reviewRecommendations");
  const canExport = can(user, "exportReports");
  const canLogOutcomes = can(user, "logOutcomes");
  const canDelete = can(user, "deleteAnalyses");

  // Version lineage (BL-04): a recompute names its parent and overrides,
  // and states its family ordinal (ux-c2-01) — derived via the same
  // fetched-list labels the analyses list and review queue use, so the
  // three surfaces can never disagree. No label (window-truncated chain)
  // degrades to the unnumbered banner, never a guessed ordinal.
  const parentId = analysis.parentId ?? null;
  const parentResult = parentId ? await dataSource.getAnalysis(parentId) : null;
  const parentGoal = parentResult?.ok ? parentResult.data.goal : null;
  const versionLabel = analysesResult.ok
    ? recomputeVersionLabels(analysesResult.data)[analysis.id]
    : undefined;
  const overrideParts = describeOverrides(analysis.overrides ?? null);

  const recommendedPlan =
    scenarioSet.candidates.find((plan) => plan.id === scenarioSet.recommendedPlanId) ?? null;
  const ceiling = capacityResult.ok ? capacityResult.data.absorptionCeiling : null;
  const ceilingLine = ceiling ? ceilingSummary(ceiling) : null;
  const ceilingWhatIf = ceiling
    ? ceilingWhatIfClause(analysis.overrides ?? null, ceiling)
    : null;

  const latestDecision = analysis.latestReviewDecision ?? null;
  const glossaryTerms = assumptionGlossaryTerms(
    analysis.assumptions.map((assumption) => assumption.text),
  );
  const scenarioOptions = scenarioSet.candidates.map((plan) => ({
    value: plan.id,
    label: scenarioDisplayName(plan.id),
  }));

  // Outcome read-back (calibration readiness): a direct service read — the
  // same seam logOutcomeAction writes through. Shown to anyone who can view
  // recommendations, ABOVE the logging form, so an existing outcome is seen
  // before a superseding one is logged.
  let outcomes: OutcomeRecordView[] = [];
  let outcomesUnavailable = false;
  try {
    outcomes = await listAnalysisOutcomes(user, analysis.id);
  } catch {
    outcomesUnavailable = true;
  }
  const hasRecomputeChildren = analysesResult.ok
    ? analysesResult.data.some((candidate) => candidate.parentId === analysis.id)
    : false;
  const outcomeVersionHint = parentId
    ? "This is a recomputed what-if version. Log the outcome against the version whose plan was actually executed — an outcome attaches to one version only."
    : hasRecomputeChildren
      ? "This analysis has recomputed versions. Log the outcome against the version whose plan was actually executed — an outcome attaches to one version only."
      : null;
  // Undelivered-items checklist: the union of the stored candidate plans'
  // packets (full-scope plans carry the complete set).
  const packetById = new Map<string, string>();
  for (const plan of scenarioSet.candidates) {
    for (const packet of plan.packets) {
      if (!packetById.has(packet.id)) {
        packetById.set(packet.id, `${packet.id} · ${packet.category}`);
      }
    }
  }
  const packetOptions = [...packetById.entries()].map(([packetId, label]) => ({
    id: packetId,
    label,
  }));

  const awaitingReview =
    analysis.requiresHumanReview &&
    (analysis.reviewStatus === "pending" || analysis.reviewStatus === "info_requested");

  const sensitivityColumns: DataTableColumn<SensitivityResult>[] = [
    { header: "Variable", cell: (row) => row.variable },
    { header: "Description", cell: (row) => row.description },
    {
      header: "Flip multiplier",
      cell: (row) =>
        row.flipMultiplier === null ? (
          <span title="No tested multiplier of this variable changed the recommended option.">
            No flip within tested range
          </span>
        ) : (
          `×${row.flipMultiplier.toFixed(2)}`
        ),
    },
    { header: "Max cost impact", cell: (row) => formatPct(row.maxCostImpactPct) },
    { header: "Max duration impact", cell: (row) => formatPct(row.maxDurationImpactPct) },
  ];

  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Planning"
        title={analysis.goal}
        description={`Created ${formatDateTime(analysis.createdAt)} · ${analysisLifecycleDetail(analysis, formatDateTime)}`}
        actions={
          <Link
            href="/planning/analyses"
            className="font-plan-sans text-label-caps uppercase tracking-widest text-gold underline-offset-4 hover:underline"
          >
            Back to analyses
          </Link>
        }
      />

      <div className="flex flex-col gap-stack-lg py-stack-lg">
        <RecomputeArrival active={arrivedFromRecompute} />
        {parentId ? (
          <div id="recomputed" tabIndex={-1} className="scroll-mt-4 focus:outline-none">
            <Banner>
              Recomputed version{versionLabel ? ` (${versionLabel})` : ""} — derived from{" "}
              <Link
                href={`/planning/analyses/${encodeURIComponent(parentId)}`}
                className="text-gold underline underline-offset-4"
              >
                {parentGoal ? `"${parentGoal}"` : "the parent analysis"}
              </Link>{" "}
              {overrideParts.length > 0
                ? `with overrides: ${overrideParts.join("; ")}.`
                : "with no overrides (identical-input replay)."}
            </Banner>
          </div>
        ) : null}

        <Panel>
          <h2 className="mb-stack-md font-plan-sans text-body-md font-semibold text-on-surface">
            Analysis overview
          </h2>
          <div className="grid grid-cols-1 gap-stack-md md:grid-cols-2 xl:grid-cols-3">
            <div>
              <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                Evidence
              </p>
              {/* Where the numbers come from, in words. The old cell showed
                  the internal review-gating heuristic as "Overall confidence
                  0.77" — a decimal with no statistical meaning (trust
                  cycle: no probability-like scores without calibration).
                  The heuristic still gates review internally and stays in
                  the exported brief's provenance. */}
              <p className="mt-2 font-plan-sans text-body-md text-on-surface">
                {analysis.evidence?.standing === "provisional"
                  ? "Provisional"
                  : analysis.evidence
                    ? "Grounded inputs"
                    : "—"}
              </p>
              <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
                {analysis.evidence?.basis ??
                  "Evidence summary unavailable for this analysis version."}
              </p>
            </div>
            <div>
              <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                Analysis completeness
              </p>
              <p className="mt-1 font-plan-sans text-body-md text-on-surface">
                {formatPct(analysis.completenessScore)}
              </p>
              <div className="mt-2">
                <ProgressBar value={analysis.completenessScore} label="Analysis completeness" />
              </div>
              <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
                Required inputs and sections present when this analysis ran.
              </p>
            </div>
            {/* Data freshness moved into the single pricing banner below
                (audit BL-19): one home for the staleness fact per page. */}
            <div>
              <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                Planning constraints
              </p>
              <p className="mt-2 font-plan-sans text-body-sm text-on-surface">
                {hasCapacityWait ? "Capacity wait time detected" : "No capacity wait time detected"}
              </p>
              {ceilingLine ? (
                <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
                  {ceilingLine}{" "}
                  {/* Reconciliation note for what-if versions (audit
                      02-product-ux-V1-01): the ceiling is the live
                      workspace figure, so a version whose premise changes
                      capacity must say its overrides are not in it. */}
                  {overrideParts.length > 0
                    ? `Computed from current workspace capacity — this version's overrides (${overrideParts.join("; ")}) are not applied to this figure. `
                    : null}
                  {/* The what-if answer (audit ux-c2-02): display
                      arithmetic on the two figures already shown, only
                      when the reviewer-capacity premise is the version's
                      sole override. */}
                  {ceilingWhatIf ? `${ceilingWhatIf} ` : null}
                  <Link
                    href="/planning/capacity"
                    className="text-gold underline underline-offset-4"
                  >
                    Open capacity board
                  </Link>
                </p>
              ) : (
                <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
                  {hasCapacityWait
                    ? "Review the affected scenario timelines for competing resource demand."
                    : "Scenario timelines do not currently report capacity wait time."}
                </p>
              )}
            </div>
          </div>
        </Panel>

        <PricingStatusNotice
          status={freshness}
          fetchedAt={pricingUpdatedAt}
          showWhenCurrent
          materialityNote={pricingMaterialityNote}
        />

        <WarningList warnings={overviewWarnings} />

        {analysis.clarifications.length > 0 ? (
          <Panel title="Open questions">
            <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
              Some information used in this analysis is missing or assumed.
              Providing it will improve confidence on the next recompute.
            </p>
            <ul className="flex flex-col gap-stack-sm">
              {analysis.clarifications.map((clarification, index) => (
                <li
                  key={index}
                  className="rounded-plan-lg border border-outline-variant bg-surface-container-low p-stack-sm"
                >
                  <p className="font-plan-sans text-body-md text-on-surface">{clarification.question}</p>
                  <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                    {clarification.reason}
                    {clarification.relatedPath ? ` (${clarification.relatedPath})` : null}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}

        {analysis.assumptions.length > 0 ? (
          <Panel title="Assumptions">
            {/* Grouped presentation (audit BL-18): per-work-item families
                collapse into one counted row with expandable detail, and
                each row carries its honest provenance tag (BLR-08). */}
            <ul className="flex flex-col gap-stack-sm">
              {groupAssumptions(analysis.assumptions).map((group, index) => (
                <li key={index}>
                  {group.items && group.count > 1 ? (
                    <details>
                      <summary className="flex cursor-pointer items-start justify-between gap-stack-sm rounded-plan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                        <span className="font-plan-sans text-body-sm text-on-surface">
                          {group.text}{" "}
                          <span className="text-on-surface-variant">(expand for per-item detail)</span>
                        </span>
                        <ProvenanceChip source={group.provenance} />
                      </summary>
                      <ul className="mt-2 flex flex-col gap-1 border-l border-outline-variant/60 pl-3">
                        {group.items.map((item) => (
                          <li key={item} className="font-plan-sans text-body-sm text-on-surface-variant">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : (
                    <div className="flex items-start justify-between gap-stack-sm">
                      <span className="font-plan-sans text-body-sm text-on-surface">
                        {group.text}
                        {group.count > 1 ? ` (applies to ${group.count} items)` : ""}
                      </span>
                      <ProvenanceChip source={group.provenance} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {/* Per-term glossary (audit ux-c2-04 / MB-13): defines only
                the terms the visible rows actually use — an analysis with
                no AI-cost assumption gets no AI-cost definitions. */}
            {glossaryTerms.length > 0 ? (
              <p className="mt-stack-sm border-t border-outline-variant/60 pt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
                Terms: {glossaryTerms.join(" · ")}.
              </p>
            ) : null}
          </Panel>
        ) : null}

        <div>
          <h2 className="font-display text-headline-md text-on-surface">Scenario routes</h2>
          {/* Range semantics at first use (audit BL-20), one line; the rest
              of the reading guide sits behind a disclosure so the cards —
              not the legend — carry the page (information-overload pass). */}
          <p className="mt-1 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
            Ranges are optimistic – expected – pessimistic; the bold figure is
            the expected value.
          </p>
          <details className="mb-stack-sm mt-1 max-w-3xl">
            <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
              How to read these cards
            </summary>
            <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
              Comparisons cover cost, time, and risk — not delivered scope: a
              reduced-scope plan can better a full-scope one by delivering
              less. Each card states its scope.
              {hasCapacityWait
                ? " Cards may note capacity wait — time queued for limited review capacity in addition to task dependencies; the Planning constraints panel above links the capacity board."
                : null}
            </p>
          </details>
          {scenarioSet.candidates.length === 0 ? (
            hasNoWorkPackets ? (
              <div className="flex flex-col items-start gap-stack-sm">
                <BackToBacklogButton goal={analysis.goal} />
                <EmptyState
                  title="No work packets to plan"
                  description="This analysis has no work items to plan. Go back to the backlog to add or fix the work, then run it again."
                />
              </div>
            ) : (
              <EmptyState
                title="No viable plan found for the given constraints"
                description="The current constraints leave no profitable route. Review the plans needing adjustment below, change the inputs, and run it again."
              />
            )
          ) : (
            <div className="flex flex-col gap-stack-md">
              {scenarioSet.candidates.map((plan) => (
                <ScenarioCandidateCard
                  key={plan.id}
                  plan={plan}
                  named={scenarioSet.named}
                  recommended={plan.id === scenarioSet.recommendedPlanId}
                  deadlineWeeks={analysis.constraints?.deadlineWeeks ?? null}
                />
              ))}
            </div>
          )}
        </div>

        {scenarioSet.rejected.length > 0 ? (
          <div>
            <h2 className="font-display text-headline-md text-on-surface">
              Plans needing adjustment
            </h2>
            <p className="mb-stack-sm mt-1 max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
              These options do not currently meet one or more deadlines, capacity limits, or
              company policies. Review the constraints below to see what would need to change.
            </p>
            <div className="flex flex-col gap-stack-md">
              {scenarioSet.rejected.map((plan) => (
                <PlanAdjustmentCard key={plan.id} plan={plan} />
              ))}
            </div>
          </div>
        ) : null}

        {analysis.sensitivity.length > 0 ? (
          <Panel title="Sensitivity">
            {/* Defined at first use (audit BL-20). */}
            <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
              Flip multiplier — how far a variable must move (×) before the
              recommended option changes. “No flip within tested range” means
              no tested multiplier changed the recommendation.
            </p>
            <DataTable columns={sensitivityColumns} rows={analysis.sensitivity} rowKey={(row) => row.variable} />
          </Panel>
        ) : null}

        {canRecompute ? <RecomputeForm analysisId={analysis.id} /> : null}

        {canReview ? (
          <ReviewPanel
            analysisId={analysis.id}
            reviewStatus={analysis.reviewStatus}
            latestDecision={latestDecision}
            scenarioOptions={scenarioOptions}
            confirmBeforeApproval={
              analysis.evidence?.standing === "provisional"
                ? analysis.evidence.confirmBeforeApproval
                : []
            }
          />
        ) : analysis.requiresHumanReview ? (
          <Panel title="Review">
            <div className="mb-stack-sm flex items-center gap-2">
              <span className="font-plan-sans text-body-sm text-on-surface-variant">Current status:</span>
              <ReviewStatusChip status={analysis.reviewStatus} />
            </div>
            {latestDecision ? (
              <div className="mb-stack-sm rounded-plan-lg border border-outline-variant bg-surface-container-low px-4 py-3">
                <p className="font-plan-sans text-body-md text-on-surface">
                  {latestDecision.decision === "approve"
                    ? "Approved"
                    : latestDecision.decision === "reject"
                      ? "Rejected"
                      : latestDecision.decision === "override"
                        ? "Overridden"
                        : "Information requested"}{" "}
                  by {latestDecision.decidedByName} on {formatDateTime(latestDecision.decidedAt)} — reason:{" "}
                  {latestDecision.reasonCode.replaceAll("_", " ")}
                </p>
                <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                  {latestDecision.reason}
                </p>
              </div>
            ) : null}
            {awaitingReview ? (
              <p className="font-plan-sans text-body-sm text-on-surface-variant">
                Only a reviewer or admin can approve, reject, or override this
                analysis. Your role cannot record the decision.{" "}
                <Link
                  href="/planning/reviews"
                  className="text-gold underline underline-offset-4"
                >
                  Open review queue
                </Link>
              </p>
            ) : null}
          </Panel>
        ) : null}

        {canExport ? (
          <Panel title="Export">
            <ExportPanel analysisId={analysis.id} canReview={canReview} />
          </Panel>
        ) : null}

        <Panel title="Outcomes">
          {outcomesUnavailable ? (
            <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
              Logged outcomes could not be loaded right now.
            </p>
          ) : (
            <OutcomesSection outcomes={outcomes} versionHint={outcomeVersionHint} />
          )}
          <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
            See how logged outcomes compare with forecasts on the{" "}
            <Link
              href="/planning/calibration"
              className="text-gold underline underline-offset-4"
            >
              forecast accuracy
            </Link>{" "}
            page.
          </p>
          {canLogOutcomes ? (
            <ActualsPanel
              analysisId={analysis.id}
              planOptions={scenarioOptions}
              packetOptions={packetOptions}
              hasExistingOutcome={outcomes.length > 0}
            />
          ) : null}
        </Panel>

        {canDelete ? (
          <Panel title="Delete analysis">
            <DeleteAnalysisButton analysisId={analysis.id} />
          </Panel>
        ) : null}
      </div>
    </div>
  );
}
