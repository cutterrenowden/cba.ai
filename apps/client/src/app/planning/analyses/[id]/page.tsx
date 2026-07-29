import Link from "next/link";
import { can } from "@cba/api";

import {
  DataTable,
  EmptyState,
  ErrorBanner,
  Panel,
  PermissionDenied,
  PlanningPageHeader,
  ProgressBar,
  PricingFreshnessBadge,
  ProvenanceChip,
  WarningList,
  type DataTableColumn,
} from "@/components/planning/ui";
import { PricingStatusNotice } from "@/components/pricing-status-notice";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import { pricingFetchedAt, pricingStatus } from "@/lib/pricing-freshness";
import { pricingCurrentDescription } from "@/lib/pricing-status-copy";
import type { SensitivityResultSchema } from "@cba/contracts";
import type { z } from "zod";

import { formatAnalysisStatus, formatDateTime, formatPct } from "../format";
import { ActualsPanel } from "./ActualsPanel";
import { ExportPanel } from "./ExportPanel";
import { PlanAdjustmentCard } from "./PlanAdjustmentCard";
import { RecomputeForm } from "./RecomputeForm";
import { ReviewPanel } from "./ReviewPanel";
import { ScenarioCandidateCard } from "./ScenarioCandidateCard";
import { capacityWaitNotice, isCapacityWaitWarning } from "./scenario-notices";

type SensitivityResult = z.infer<typeof SensitivityResultSchema>;

export default async function AnalysisDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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

  const [result, pricingResult] = await Promise.all([
    dataSource.getAnalysis(id),
    dataSource.getPricingModels(),
  ]);

  if (!result.ok && result.error.code === "NOT_FOUND") {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader eyebrow="Planning" title="Analysis not found" />
        <div className="py-stack-lg">
          <EmptyState
            title="Analysis not found"
            description="This analysis doesn't exist or was removed."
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
  const pricing = pricingResult.ok ? pricingResult.data : undefined;
  const freshness = pricingStatus(pricing);
  const pricingUpdatedAt = pricingFetchedAt(pricing);
  const hasCapacityWait = scenarioSet.candidates.some((plan) => capacityWaitNotice(plan));
  const overviewWarnings = hasCapacityWait
    ? analysis.warnings.filter((warning) => !isCapacityWaitWarning(warning))
    : analysis.warnings;

  const canRecompute = can(user, "runAnalysis");
  const canReview = can(user, "reviewRecommendations");
  const canExport = can(user, "exportReports");
  const canLogOutcomes = can(user, "logOutcomes");

  const sensitivityColumns: DataTableColumn<SensitivityResult>[] = [
    { header: "Variable", cell: (row) => row.variable },
    { header: "Description", cell: (row) => row.description },
    {
      header: "Flip multiplier",
      cell: (row) => (row.flipMultiplier === null ? "N/A" : row.flipMultiplier.toFixed(2)),
    },
    { header: "Max cost impact", cell: (row) => formatPct(row.maxCostImpactPct) },
    { header: "Max duration impact", cell: (row) => formatPct(row.maxDurationImpactPct) },
  ];

  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Planning"
        title={analysis.goal}
        description={`Created ${formatDateTime(analysis.createdAt)} · ${formatAnalysisStatus(analysis.status)}`}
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
        <Panel>
          <h2 className="mb-stack-md font-plan-sans text-body-md font-semibold text-on-surface">
            Analysis overview
          </h2>
          <div className="grid grid-cols-1 gap-stack-md md:grid-cols-3">
            <div>
              <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                Analysis completeness
              </p>
              <p className="mt-1 font-plan-sans text-body-md text-on-surface">
                {formatPct(analysis.completenessScore)}
              </p>
              <div className="mt-2">
                <ProgressBar value={analysis.completenessScore} />
              </div>
              <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
                Required inputs and sections present when this analysis ran.
              </p>
            </div>
            <div>
              <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                Data freshness
              </p>
              <div className="mt-2">
                <PricingFreshnessBadge status={freshness} />
              </div>
              <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
                {freshness === "current"
                  ? pricingCurrentDescription(pricingUpdatedAt)
                  : "Cost estimates may not reflect the latest model pricing."}
              </p>
            </div>
            <div>
              <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                Planning constraints
              </p>
              <p className="mt-2 font-plan-sans text-body-sm text-on-surface">
                {hasCapacityWait ? "Capacity wait time detected" : "No capacity wait time detected"}
              </p>
              <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
                {hasCapacityWait
                  ? "Review the affected scenario timelines for competing resource demand."
                  : "Scenario timelines do not currently report capacity wait time."}
              </p>
            </div>
          </div>
        </Panel>

        <PricingStatusNotice status={freshness} fetchedAt={pricingUpdatedAt} />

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
            <ul className="flex flex-col gap-stack-sm">
              {analysis.assumptions.map((assumption, index) => (
                <li key={index} className="flex items-start justify-between gap-stack-sm">
                  <span className="font-plan-sans text-body-sm text-on-surface">{assumption.text}</span>
                  <ProvenanceChip source={assumption.provenance} />
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}

        <div>
          <h2 className="mb-stack-sm font-display text-headline-md text-on-surface">Scenario routes</h2>
          {scenarioSet.candidates.length === 0 ? (
            <EmptyState
              title="No viable plan found for the given constraints"
              description="The current constraints leave no profitable route. Review the plans needing adjustment below, change the inputs, and run it again."
            />
          ) : (
            <div className="flex flex-col gap-stack-md">
              {scenarioSet.candidates.map((plan) => (
                <ScenarioCandidateCard
                  key={plan.id}
                  plan={plan}
                  named={scenarioSet.named}
                  recommended={plan.id === scenarioSet.recommendedPlanId}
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
            <DataTable columns={sensitivityColumns} rows={analysis.sensitivity} rowKey={(row) => row.variable} />
          </Panel>
        ) : null}

        {canRecompute ? <RecomputeForm analysisId={analysis.id} /> : null}

        {canReview ? (
          <ReviewPanel analysisId={analysis.id} reviewStatus={analysis.reviewStatus} />
        ) : null}

        {canExport ? (
          <Panel title="Export">
            <ExportPanel analysisId={analysis.id} />
          </Panel>
        ) : null}

        {canLogOutcomes ? (
          <Panel title="Log actuals (calibration)">
            <ActualsPanel analysisId={analysis.id} />
          </Panel>
        ) : null}
      </div>
    </div>
  );
}
