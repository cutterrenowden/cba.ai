import Link from "next/link";
import { can, groupAssumptions, listAnalysisOutcomes } from "@cba/api";
import type { AnalysisResponse, OutcomeRecordView } from "@cba/contracts";

import {
  Banner,
  DataTable,
  EmptyState,
  ErrorBanner,
  Panel,
  PermissionDenied,
  PlanningPageHeader,
  ProvenanceChip,
  ReviewStatusChip,
  WarningList,
  type DataTableColumn,
} from "@/components/planning/ui";
import { PricingStatusNotice } from "@/components/pricing-status-notice";
import { requireUser } from "@/lib/auth";
import { DELETION_COPY } from "@/lib/deletion-copy";
import { analysisLifecycleDetail } from "@/lib/analysis-lifecycle";
import { dataSource } from "@/lib/planning-data-source";
import { pricingFetchedAt, pricingStatus } from "@/lib/pricing-freshness";
import type { SensitivityResultSchema } from "@cba/contracts";
import { scenarioDisplayName } from "@cba/contracts";
import type { z } from "zod";

import { formatDateTime, formatPct, formatUsd, humanizeWeekMentions } from "../format";
import { recomputeVersionLabels } from "../version-labels";
import { ActualsPanel } from "./ActualsPanel";
import { AiOperatingPlan } from "./AiOperatingPlan";
import { AnalysisErrorPanel } from "./AnalysisErrorPanel";
import { AnalysisProgressPanel } from "./AnalysisProgressPanel";
import { BackToBacklogButton } from "./BackToBacklogButton";
import { DeleteAnalysisButton } from "./DeleteAnalysisButton";
import { EditInputsPanel } from "./EditInputsPanel";
import { terminalFailure } from "./error-state";
import { ExportPanel } from "./ExportPanel";
import { humanOwnershipEvidenceNote } from "./human-ownership";
import { correctLegacyAssumption, humanizeEngineTerms, itemLabel, nameItemRefs } from "./item-names";
import { NoPlanPanel, requiresBacklogEdit } from "./NoPlanPanel";
import { deferredSecurityIds } from "./security-items";
import { compoundedLaborRateMultiplier, inputSources, inputsUsedDelta } from "./input-sources";
import { inheritedOverrideText, versionOverrideNote } from "./version-note";
import { OtherOptionsConsidered } from "./OtherOptionsConsidered";
import { OutcomeSummary, OwnersAndAiResponsibilities, PlanDecision } from "./OutcomeSummary";
import { OutcomesSection } from "./OutcomesSection";
import { ExecutionApproaches } from "./ExecutionApproaches";
import { PhaseTimeline } from "./PhaseTimeline";
import { PlanningQuestionsPanel } from "./PlanningQuestionsPanel";
import { RecomputeArrival } from "./RecomputeArrival";
import { RecomputeForm } from "./RecomputeForm";
import { ReviewPanel } from "./ReviewPanel";
import { ScenarioCandidateCard } from "./ScenarioCandidateCard";
import { WhatCouldChangeThis, sensitivityVariableName } from "./WhatCouldChangeThis";
import { WhatRemainsUncertain } from "./WhatRemainsUncertain";
import {
  assumptionGlossaryTerms,
  capacityWaitNotice,
  isCapacityWaitWarning,
  isPricingStalenessWarning,
} from "./scenario-notices";

type SensitivityResult = z.infer<typeof SensitivityResultSchema>;

/**
 * Edit-inputs prefill: the values this version RAN ON, plus where each came
 * from. Both branches that render the panel (nothing-plannable and the
 * completed result) build it here, so a customer cannot be told one thing
 * about "the value in force" on one page and another on the next.
 *
 * `submitted` answers "was this in the original composer submission?" for
 * the keys the composer collects, which is what separates "entered by you"
 * from "derived from company settings" once no version has overridden it.
 */
function editInputsProps(
  analysis: AnalysisResponse,
  chain: readonly AnalysisResponse[] | null,
  versionLabels: Record<string, string | undefined>,
) {
  const rawConstraints = (analysis.rawInput as { constraints?: Record<string, unknown> } | null)
    ?.constraints;
  const sources = inputSources({
    analysis,
    chain: chain ?? [analysis],
    versionLabels,
    submitted: {
      budgetUsd: rawConstraints?.budgetUsd != null,
      deadlineWeeks: rawConstraints?.deadlineWeeks != null,
      riskTolerance: rawConstraints?.riskTolerance != null,
    },
  });
  return {
    inputsUsed: analysis.inputsUsed ?? null,
    sources,
    laborRateMultiplierInForce: compoundedLaborRateMultiplier({
      analysis,
      chain: chain ?? [analysis],
      versionLabels,
    }).factor,
  };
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

  const result = await dataSource.getAnalysis(id);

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
  const canRecompute = can(user, "runAnalysis");

  const backLink = (
    <Link
      href="/planning/analyses"
      className="font-plan-sans text-label-caps uppercase tracking-widest text-gold underline-offset-4 hover:underline"
    >
      Back to analyses
    </Link>
  );

  // ---- Running: the staged progress view IS the page (rescue RC3). ----
  if (analysis.status === "running") {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader
          eyebrow="Planning"
          title={analysis.goal}
          description={`Started ${formatDateTime(analysis.createdAt)} · Analyzing`}
          actions={backLink}
        />
        <div className="py-stack-lg">
          <AnalysisProgressPanel
            analysisId={analysis.id}
            progress={analysis.progress ?? null}
            goal={analysis.goal}
          />
        </div>
      </div>
    );
  }

  // ---- Errored: plain-language failure + retry; no result sections. ----
  // Keyed on STATUS, not on the presence of stored error detail — see
  // `terminalFailure` for why (evaluator panel P1: an errored run rendered
  // the no-plan copy, blaming the customer's constraints for our failure).
  const failure = terminalFailure(analysis);
  if (failure) {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader
          eyebrow="Planning"
          title={analysis.goal}
          description={`Started ${formatDateTime(analysis.createdAt)} · Interrupted`}
          actions={backLink}
        />
        <div className="py-stack-lg">
          <AnalysisErrorPanel
            analysisId={analysis.id}
            error={failure}
            canRetry={canRecompute}
          />
        </div>
      </div>
    );
  }

  const { scenarioSet } = analysis;
  const questions = analysis.questions ?? [];
  const answers = analysis.answers ?? [];
  const reviewCapacityDeclared = analysis.evidence?.reviewCapacityDeclared ?? true;

  // ---- Nothing plannable: decision support, not a dead end (RC1/RC5).
  // Recommendation-specific sections (sensitivity, review, export,
  // outcomes, capacity chatter) are hidden — they described a result that
  // does not exist. Questions and input edits stay: they are the way out.
  if (scenarioSet.candidates.length === 0) {
    // Descendant count for the delete-cascade disclosure (deleting a
    // version also deletes everything derived from it — panel P0). A
    // failed analysis can still have recomputed children.
    // One list read serves both the delete-cascade count and the version
    // chain the edit panel needs to say WHERE each value in force came from.
    const noPlanList = await dataSource.getAnalyses();
    const noPlanChain = noPlanList.ok ? noPlanList.data : null;
    const noPlanDescendants =
      noPlanChain && can(user, "deleteAnalyses")
        ? countDescendants(noPlanChain, analysis.id)
        : 0;
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader
          eyebrow="Planning"
          title={analysis.goal}
          description={`Created ${formatDateTime(analysis.createdAt)} · ${analysisLifecycleDetail(analysis, formatDateTime)}`}
          actions={backLink}
        />
        <div className="flex flex-col gap-stack-lg py-stack-lg">
          <NoPlanPanel
            analysis={analysis}
            initialGoal={analysis.goal}
            itemTitles={analysis.itemTitles ?? {}}
          />
          {questions.length > 0 ? (
            <PlanningQuestionsPanel
              analysisId={analysis.id}
              questions={questions}
              answers={answers}
              canAnswer={canRecompute}
              overrides={analysis.overrides ?? null}
            />
          ) : null}
          {/* Constraint levers only help when a CONSTRAINT blocks planning;
              for empty/cyclic/unstructurable input the fix is the backlog,
              and offering a recompute that promises "nothing is lost" on
              that page was the iteration-2 contradiction. */}
          {canRecompute && !requiresBacklogEdit(analysis) ? (
            <EditInputsPanel
              analysisId={analysis.id}
              {...editInputsProps(
                analysis,
                noPlanChain,
                noPlanChain ? recomputeVersionLabels(noPlanChain) : {},
              )}
            />
          ) : null}
          {analysis.assumptions.length > 0 ? (
            <details>
              <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                Assumptions used ({analysis.assumptions.length})
              </summary>
              <div className="mt-stack-sm">
                <AssumptionsPanel analysis={analysis} itemTitles={analysis.itemTitles ?? {}} />
              </div>
            </details>
          ) : null}
          {can(user, "deleteAnalyses") ? (
            <Panel title="Delete analysis">
              <DeleteAnalysisButton
                analysisId={analysis.id}
                descendantCount={noPlanDescendants}
              />
            </Panel>
          ) : null}
        </div>
      </div>
    );
  }

  // ---- Completed with candidates (feasible or near-feasible). ----
  const [pricingResult, capacityResult, analysesResult] = await Promise.all([
    dataSource.getPricingModels(),
    dataSource.getCapacity(),
    dataSource.getAnalyses(),
  ]);

  const pricing = pricingResult.ok ? pricingResult.data : undefined;
  const freshness = pricingStatus(pricing);
  const pricingUpdatedAt = pricingFetchedAt(pricing);
  const hasCapacityWait = scenarioSet.candidates.some((plan) => capacityWaitNotice(plan));
  // Pricing staleness renders exactly once, in the pricing banner (audit
  // BL-19) — the stored engine warning duplicating it (with a raw ISO
  // timestamp) is filtered from the list, like the capacity-wait notes.
  const itemTitles = analysis.itemTitles ?? {};
  const overviewWarnings = analysis.warnings
    .filter(
      (warning) =>
        !isPricingStalenessWarning(warning) &&
        (!hasCapacityWait || !isCapacityWaitWarning(warning)),
    )
    // Item ids in engine warnings become named work ("ITEM-2" reads as a
    // code, not a decision input — evaluator panel P1), and surviving
    // engine vocabulary ("packets") becomes customer words (pass 3).
    .map((warning) =>
      humanizeEngineTerms(humanizeWeekMentions(nameItemRefs(warning, itemTitles))),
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
        } (from the AI model pricing sensitivity below).`
      : undefined;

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
  const versionLabelsById = analysesResult.ok
    ? recomputeVersionLabels(analysesResult.data)
    : {};
  const versionLabel = versionLabelsById[analysis.id];
  // "derived from <goal>" is ambiguous in multi-version chains (every
  // version shares the goal); name the parent's version when known.
  const parentVersionLabel = parentId ? versionLabelsById[parentId] : undefined;
  // What this version changed AND what it inherited (pass-5 panel P1): a
  // recompute keeps every setting an ancestor declared, so a note listing
  // only this version's own overrides let a reader believe the run used the
  // workspace defaults it had not used since v4.
  const overrideNote = versionOverrideNote({
    analysis,
    chain: analysesResult.ok ? analysesResult.data : [analysis],
    versionLabels: versionLabelsById,
  });
  const overrideParts = overrideNote.changed;
  // The honest before/after: what the parent RAN ON versus what this
  // version ran on, never the stored override record (see inputsUsedDelta).
  const inputsDelta = inputsUsedDelta(
    parentResult?.ok ? parentResult.data.inputsUsed : null,
    analysis.inputsUsed,
  );

  const recommendedPlan =
    scenarioSet.candidates.find((plan) => plan.id === scenarioSet.recommendedPlanId) ?? null;
  const ceiling = capacityResult.ok ? capacityResult.data.absorptionCeiling : null;

  // Review capacity the HERO quotes: the figure THIS analysis was evaluated
  // against, from its own stored policy (which is override-aware — a
  // recompute persists the post-override policy). Quoting the workspace's
  // current ceiling instead printed "of 3.2 h/week available" on a version
  // the engine had run at 2.8, so the strip and the schedule disagreed
  // (evaluator panel P1). Legacy rows carry no capacity context and still
  // fall back to the workspace ceiling.
  const analysisCapacity = analysis.capacityContext ?? null;
  const heroReviewCapacity = analysisCapacity
    ? analysisCapacity.reviewCapacityDeclared
      ? analysisCapacity.reviewerHoursPerWeekAvailable
      : null
    : reviewCapacityDeclared && ceiling
      ? ceiling.reviewHoursPerWeekAvailable
      : null;
  // Security-labeled work the recommended plan does NOT deliver — the
  // collapsed policy statements below must say so, or they contradict the
  // hero (adversarial review: three surfaces, two stories).
  const deferredSecurity = deferredSecurityIds(analysis, recommendedPlan);
  const heroReviewCapacityIsOverride =
    analysisCapacity !== null &&
    heroReviewCapacity !== null &&
    (analysis.overrides?.reviewCapacityHoursPerWeek !== undefined ||
      analysis.overrides?.reviewerCapacityMultiplier !== undefined);

  const latestDecision = analysis.latestReviewDecision ?? null;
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
  // Descendants are collected TRANSITIVELY: with a v1→v2→v3 chain, v1's
  // stale banner must point at v3, not stop one hop in (iteration-2 P3).
  const descendants: AnalysisResponse[] = [];
  if (analysesResult.ok) {
    const frontier = new Set([analysis.id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const candidate of analysesResult.data) {
        if (
          candidate.parentId !== null &&
          candidate.parentId !== undefined &&
          frontier.has(candidate.parentId) &&
          !frontier.has(candidate.id)
        ) {
          frontier.add(candidate.id);
          descendants.push(candidate);
          grew = true;
        }
      }
    }
  }
  const hasRecomputeChildren = descendants.length > 0;
  const newestChild = hasRecomputeChildren
    ? descendants.reduce((newest, candidate) =>
        candidate.createdAt > newest.createdAt ? candidate : newest,
      )
    : null;
  const newestChildLabel =
    newestChild && analysesResult.ok
      ? recomputeVersionLabels(analysesResult.data)[newestChild.id]
      : undefined;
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
        // Named work, not "<id> · <category>" codes (pass-3 term audit).
        packetById.set(packet.id, itemLabel(packet.id, itemTitles));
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
    // Never `row.variable`: the advanced table was the last place on this
    // page printing engine identifiers ("uncertainty_spread").
    { header: "What was varied", cell: (row) => sensitivityVariableName(row.variable, row.description) },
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
          <span className="flex flex-wrap items-center gap-stack-sm">
            <BackToBacklogButton goal={analysis.goal} analysisId={analysis.id} />
            {backLink}
          </span>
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
                {parentGoal
                  ? `${parentVersionLabel ? `${parentVersionLabel} of ` : ""}"${parentGoal}"`
                  : "the parent analysis"}
              </Link>{" "}
              {/* "Changed here" and "inherited" are named separately: the
                  same banner used to print only this version's own
                  overrides, so a version running on an ancestor's declared
                  review capacity read as if it used the workspace default
                  (pass-5 panel P1). */}
              {overrideParts.length > 0
                ? `— changed in this version: ${overrideParts.join("; ")}.`
                : "— nothing changed in this version (identical-input replay)."}
              {/* Before → after, computed by comparing the values the two
                  versions ACTUALLY RAN ON. The line above is derived from
                  the stored override record; this one cannot be, so a
                  version that recorded a change it did not make would show
                  an empty diff instead of a claim (evaluator P0). */}
              {inputsDelta.length > 0 ? (
                <span className="mt-1 block">
                  What moved, compared with{" "}
                  {parentVersionLabel ?? "the parent version"}:{" "}
                  {inputsDelta.join("; ")}.
                </span>
              ) : null}
              {overrideNote.inherited.length > 0 ? (
                <span className="mt-1 block">
                  Inherited from an earlier version and still in force:{" "}
                  {overrideNote.inherited.map(inheritedOverrideText).join("; ")}.
                </span>
              ) : null}
            </Banner>
          </div>
        ) : null}

        {hasRecomputeChildren && newestChild ? (
          <Banner>
            A newer version of this analysis exists — you are viewing an
            earlier version.{" "}
            <Link
              href={`/planning/analyses/${encodeURIComponent(newestChild.id)}`}
              className="text-gold underline underline-offset-4"
            >
              {newestChildLabel ? `View ${newestChildLabel}` : "View newest version"}
            </Link>
          </Banner>
        ) : null}

        {/* THE INFORMATION ORDER OF THE DEFAULT VIEW.
              1    the recommended plan, and — in one dense block under it —
                   total cost vs budget, completion vs deadline, expected AI
                   consumption, the main bottleneck and the next action
              2    why this plan, what happens first, what stays human, what
                   is not delivered
              3-5  the phase timeline, who owns each phase, what each costs
              6-7  expected AI consumption and AI compute cost, with the
                   honesty ledger
              8-11 the same cost/completion/bottleneck/action facts in full:
                   the exact overage, the estimate's provenance, the
                   quantified levers, the ranges, staffing and scope
              12   compact alternatives
              13   assumptions and calculations, collapsed

            WHY THE DECISION FACTS MOVED (this pass). They used to sit at 8-11
            only, and the body of the page is long enough that a 1440x900
            reader met the total cost 2,467px down — five screens after being
            told which plan to take. A costing product whose total is not on
            the first screen fails its own brief, so the six things a reader
            must have in thirty seconds are now stated once at the top and
            once, in full, where the evidence for them is. Nothing below
            moved, and nothing below was cut. */}
        {recommendedPlan ? (
          <OutcomeSummary
            analysis={analysis}
            plan={recommendedPlan}
            capacityReviewHoursPerWeek={heroReviewCapacity}
            capacityReviewIsVersionOverride={heroReviewCapacityIsOverride}
            /* The header's next action is the panel's next action. Both are
               permission-aware, so both must be given the SAME permission —
               a header telling a manager to approve while the panel below
               tells them they cannot is the contradiction this page has
               already been marked down for once. */
            canApprove={canReview}
            itemTitles={itemTitles}
          />
        ) : null}

        {/* The three execution approaches, directly under the hero: the
            comparison IS the product's differentiation, so a viewer sees
            Human-only vs Hybrid vs AI-heavy (with the recommendation
            marked) before any detail. Pure regrouping of the candidates
            rendered in full further down. */}
        {recommendedPlan ? <ExecutionApproaches scenarioSet={scenarioSet} /> : null}

        {recommendedPlan ? (
          <PhaseTimeline
            plan={recommendedPlan}
            itemTitles={itemTitles}
            intro={<OwnersAndAiResponsibilities plan={recommendedPlan} />}
          />
        ) : null}
        {recommendedPlan ? <AiOperatingPlan plan={recommendedPlan} /> : null}

        {recommendedPlan ? (
          // Anchor for the header's "What else this affects" link: the header
          // carries the first sentence of the next action, this carries the
          // rest of it and the levers behind it.
          <div id="cost-and-next-action" className="scroll-mt-4">
            <PlanDecision
              analysis={analysis}
              plan={recommendedPlan}
              capacityReviewHoursPerWeek={heroReviewCapacity}
              capacityReviewIsVersionOverride={heroReviewCapacityIsOverride}
              canApprove={canReview}
              itemTitles={itemTitles}
            />
          </div>
        ) : null}

        {/* Only when there is something to answer. The panel's own empty
            state ("No open questions") plus its explainer was sixty words
            telling a reader that nothing was being asked of them. */}
        {questions.length > 0 ? (
          <PlanningQuestionsPanel
            analysisId={analysis.id}
            questions={questions}
            answers={answers}
            canAnswer={canRecompute}
            superseded={hasRecomputeChildren}
            overrides={analysis.overrides ?? null}
          />
        ) : null}

        <div id="scenario-routes" className="scroll-mt-4">
          <h2 className="font-display text-headline-md text-on-surface">Compare plans</h2>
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
              less. Each card states its scope, and a plan that exceeds a
              budget or deadline target says so with the exact overage.
              Badges (Cheapest, Fastest, Lowest risk) compare every plan
              shown, including plans that exceed a target — the card&apos;s
              own banner says when one does. Recommended marks the plan the
              ranking selected; Closest to targets appears when no plan meets
              every target and marks the smallest total overage.
              {hasCapacityWait
                ? " Cards may note capacity wait — time queued for limited review capacity in addition to task dependencies."
                : null}
            </p>
          </details>
          <div className="flex flex-col gap-stack-md">
            {scenarioSet.candidates.map((plan) => (
              <ScenarioCandidateCard
                key={plan.id}
                plan={plan}
                named={scenarioSet.named}
                recommended={plan.id === scenarioSet.recommendedPlanId}
                deadlineWeeks={analysis.constraints?.deadlineWeeks ?? null}
                itemTitles={itemTitles}
              />
            ))}
          </div>
          {/* Inside the comparison, not a section of its own: it answers
              "what would change which of these wins". */}
          {recommendedPlan ? <WhatCouldChangeThis sensitivity={analysis.sensitivity} /> : null}
        </div>

        <OtherOptionsConsidered
          rejected={scenarioSet.rejected}
          itemTitles={itemTitles}
          analysisId={analysis.id}
        />

        {canRecompute ? (
          <EditInputsPanel
            analysisId={analysis.id}
            {...editInputsProps(
              analysis,
              analysesResult.ok ? analysesResult.data : null,
              versionLabelsById,
            )}
            workspaceDefaults={{
              reviewCapacityHoursPerWeek: ceiling?.reviewHoursPerWeekAvailable ?? null,
            }}
          />
        ) : null}

        {/* Secondary detail, collapsed by default (rescue: evidence,
            sensitivity, and capacity meta used to LEAD the page). Nothing
            is removed — it is prioritized. The capacity narration that
            duplicated the capacity board lives THERE now (pass-3 deletion);
            this section links instead of repeating it. */}
        <details className="rounded-plan-lg border border-outline-variant/60 p-stack-sm">
          <summary className="cursor-pointer rounded-plan font-plan-sans text-body-md font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
            Assumptions and calculations
          </summary>
          <div className="mt-stack-md flex flex-col gap-stack-lg">
            {/* Merged in from its own panel (deletion pass): every entry here
                names an assumption standing in for something unknown, which
                is what this section is. Its most material entry — work items
                that arrived with no estimate — is stated in the open by the
                cost-and-completion panel's "Estimate basis" line, so nothing
                a reader needs before deciding moved behind a disclosure. */}
            <WhatRemainsUncertain analysis={analysis} recommendedPlan={recommendedPlan} />

            <div className="flex flex-col gap-1 font-plan-sans text-body-sm text-on-surface-variant">
              {/* Where the numbers come from, in words — never the internal
                  review-gating heuristic as a decimal (trust cycle: no
                  probability-like scores without calibration). */}
              <p>
                <span className="font-semibold text-on-surface">
                  Inputs:{" "}
                  {analysis.evidence?.standing === "provisional"
                    ? "needs confirmation"
                    : analysis.evidence
                      ? "grounded"
                      : "—"}
                </span>{" "}
                — {analysis.evidence?.basis ??
                  "input summary unavailable for this analysis version."}{" "}
                Workspace context coverage when this ran:{" "}
                {formatPct(analysis.completenessScore)} (input coverage, not
                plan quality).
              </p>
              <p>
                {hasCapacityWait
                  ? "Some plans queue work behind limited review capacity (see the affected cards)."
                  : "No plan currently queues work behind review capacity."}{" "}
                <Link
                  href={`/planning/capacity?analysis=${encodeURIComponent(analysis.id)}`}
                  className="text-gold underline underline-offset-4"
                >
                  Open capacity board
                </Link>
              </p>
            </div>

            <PricingStatusNotice
              status={freshness}
              fetchedAt={pricingUpdatedAt}
              showWhenCurrent
              materialityNote={pricingMaterialityNote}
            />

            <WarningList warnings={overviewWarnings} />

            {/* The engine's policy statements above ("kept human-owned
                under the AI usage policy") describe every plan that
                INCLUDES the item. When the recommended plan defers it,
                that sentence read as "a person is doing it" while the hero
                said it is not being delivered — three surfaces, two
                stories (adversarial review). One line reconciles them. */}
            {deferredSecurity.length > 0 ? (
              <p className="font-plan-sans text-body-sm font-semibold text-gold">
                On the recommended plan, {deferredSecurity.map((id) => itemLabel(id, itemTitles)).join(", ")}{" "}
                {deferredSecurity.length === 1 ? "is" : "are"} deferred out of scope, so the
                human-owned policy note applies only to the plans that still include{" "}
                {deferredSecurity.length === 1 ? "it" : "them"} — on this plan{" "}
                {deferredSecurity.length === 1 ? "it is" : "they are"} not being delivered at
                all.
              </p>
            ) : null}

            {Object.keys(itemTitles).length > 0 ? (
              <details>
                <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                  Work items ({Object.keys(itemTitles).length}) — what the ids
                  on this page refer to
                </summary>
                <ul className="mt-2 grid grid-cols-1 gap-x-stack-md gap-y-1 border-l border-outline-variant/60 pl-3 md:grid-cols-2">
                  {Object.entries(itemTitles).map(([key, title]) => (
                    <li key={key} className="font-plan-sans text-body-sm text-on-surface-variant">
                      <span className="text-on-surface">{key}</span> · {title}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}

            <AssumptionsPanel
              analysis={analysis}
              itemTitles={analysis.itemTitles ?? {}}
              recommendedReworkUsd={recommendedPlan?.cost.rework.expected ?? null}
            />

            {analysis.sensitivity.length > 0 ? (
              <details>
                <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                  Full sensitivity analysis (advanced)
                </summary>
                <div className="mt-stack-sm">
                  {/* Defined at first use (audit BL-20). The plain-language
                      summary lives in "What could change this
                      recommendation?" on the primary journey. */}
                  <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
                    Flip multiplier — how far a variable must move (×) before the
                    recommended option changes. “No flip within tested range” means
                    no tested multiplier changed the recommendation.
                  </p>
                  <DataTable columns={sensitivityColumns} rows={analysis.sensitivity} rowKey={(row) => row.variable} />
                </div>
              </details>
            ) : null}

            {analysis.clarifications.length > 0 ? (
              <details>
                <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                  All recorded planning gaps ({analysis.clarifications.length}) —
                  unfiltered audit trail
                </summary>
                <ul className="mt-2 flex max-h-96 flex-col gap-1 overflow-y-auto border-l border-outline-variant/60 pl-3">
                  {analysis.clarifications.map((clarification, index) => (
                    <li key={index} className="font-plan-sans text-body-sm text-on-surface-variant">
                      {clarification.question}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}

            {(analysis.sensitivityFindings?.length ?? 0) > 0 ? (
              <details>
                <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                  Why items were classified security-sensitive (
                  {analysis.sensitivityFindings!.length})
                </summary>
                <ul className="mt-2 flex flex-col gap-stack-sm border-l border-outline-variant/60 pl-3">
                  {analysis.sensitivityFindings!.map((finding) => (
                    <li key={finding.key} className="font-plan-sans text-body-sm">
                      <p className="text-on-surface">
                        {finding.title} ({finding.key}): declared {finding.declared} {"→"}{" "}
                        assessed {finding.assessed}
                      </p>
                      {finding.evidence.length > 0 ? (
                        <ul className="mt-1 flex flex-col gap-0.5 pl-3 text-on-surface-variant">
                          {finding.evidence.map((quote, index) => (
                            <li key={index}>&ldquo;{quote}&rdquo;</li>
                          ))}
                        </ul>
                      ) : null}
                      <p className="mt-1 text-on-surface-variant">
                        {finding.rationale}
                        {/* WHAT THE RECOMMENDED PLAN ACTUALLY DOES with the
                            item, in the engine's own canonical wording
                            (human-ownership.ts). The stored rationale
                            describes the CLASSIFICATION; this describes the
                            PLAN, and both the hero and the plan card print
                            the identical phrase. Before this, the evidence
                            section asserted "under the AI usage policy"
                            while the hero said "a poor fit for AI
                            generation" about the same two items. */}
                        {deferredSecurity.includes(finding.key) ? (
                          <span className="font-semibold text-gold">
                            {" "}
                            Deferred on the recommended plan: not delivered here, and not
                            assigned to anyone.
                          </span>
                        ) : (
                          <>
                            {" "}
                            {humanOwnershipEvidenceNote(recommendedPlan, finding.key)}
                          </>
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}

            {canRecompute ? (
              <details>
                <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                  Advanced what-ifs (multipliers)
                </summary>
                <div className="mt-stack-sm">
                  <RecomputeForm analysisId={analysis.id} />
                </div>
              </details>
            ) : null}
          </div>
        </details>

        {/* Administrative panels, one collapsed group (pass-3 deletion-first:
            four stacked panels of forms outweighed the decision content).
            The hero's next-action line routes reviewers to the queue. */}
        <details
          id="manage-analysis"
          className="rounded-plan-lg border border-outline-variant/60 p-stack-sm"
        >
          <summary className="cursor-pointer rounded-plan font-plan-sans text-body-md font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
            Manage this analysis — review, export, outcomes
            {canDelete ? ", delete" : ""}
          </summary>
          <div className="mt-stack-md flex flex-col gap-stack-lg">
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
            <ExportPanel
              analysisId={analysis.id}
              canReview={canReview}
              reviewPending={awaitingReview}
            />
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
              reviewPending={awaitingReview}
            />
          ) : null}
        </Panel>

        {canDelete ? (
          <Panel title="Delete analysis">
            {/* Scope copy (DELETION_COPY.analysis) renders inside the
                button's confirm step — repeating it here read as a stutter
                (iteration-2 P3). */}
            <DeleteAnalysisButton
              analysisId={analysis.id}
              descendantCount={descendants.length}
            />
          </Panel>
        ) : null}
          </div>
        </details>
      </div>
    </div>
  );
}

/** Transitive recompute-descendant count (delete cascades to all of them). */
function countDescendants(analyses: AnalysisResponse[], rootId: string): number {
  const frontier = new Set([rootId]);
  let count = 0;
  let grew = true;
  while (grew) {
    grew = false;
    for (const candidate of analyses) {
      if (
        candidate.parentId !== null &&
        candidate.parentId !== undefined &&
        frontier.has(candidate.parentId) &&
        !frontier.has(candidate.id)
      ) {
        frontier.add(candidate.id);
        count += 1;
        grew = true;
      }
    }
  }
  return count;
}

/**
 * Grouped assumptions with provenance chips (audit BL-18/BLR-08), shared
 * by the success and no-plan branches.
 */
function AssumptionsPanel({
  analysis,
  itemTitles = {},
  recommendedReworkUsd = null,
}: {
  analysis: { assumptions: { text: string; provenance: string }[] };
  /** Item key → title so per-item assumption detail is named, not coded. */
  itemTitles?: Record<string, string>;
  /** Expected rework cost of the recommended plan, to quantify the rework
   *  assumption in place (a bare "12%" told the reader nothing about
   *  dollars — rescue pass 2). */
  recommendedReworkUsd?: number | null;
}) {
  const glossaryTerms = assumptionGlossaryTerms(
    analysis.assumptions.map((assumption) => assumption.text),
  );
  return (
    <Panel title="Assumptions">
      <ul className="flex flex-col gap-stack-sm">
        {groupAssumptions(
          analysis.assumptions as Parameters<typeof groupAssumptions>[0],
        ).map((group, index) => (
          <li key={index}>
            {group.items && group.count > 1 ? (
              <details>
                <summary className="flex cursor-pointer items-start justify-between gap-stack-sm rounded-plan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                  <span className="font-plan-sans text-body-sm text-on-surface">
                    {nameItemRefs(correctLegacyAssumption(group.text), itemTitles)}{" "}
                    <span className="text-on-surface-variant">(expand for per-item detail)</span>
                  </span>
                  <ProvenanceChip source={group.provenance} />
                </summary>
                <ul className="mt-2 flex flex-col gap-1 border-l border-outline-variant/60 pl-3">
                  {group.items.map((item) => (
                    <li key={item} className="font-plan-sans text-body-sm text-on-surface-variant">
                      {nameItemRefs(item, itemTitles)}
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <div className="flex items-start justify-between gap-stack-sm">
                <span className="font-plan-sans text-body-sm text-on-surface">
                  {nameItemRefs(correctLegacyAssumption(group.text), itemTitles)}
                  {group.count > 1 ? ` (applies to ${group.count} items)` : ""}
                  {group.text.startsWith("Rework probability") &&
                  recommendedReworkUsd !== null &&
                  recommendedReworkUsd > 0
                    ? ` — expected rework on the recommended plan: ${formatUsd(recommendedReworkUsd)} (already included in its total).`
                    : ""}
                </span>
                <ProvenanceChip source={group.provenance} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {glossaryTerms.length > 0 ? (
        <p className="mt-stack-sm border-t border-outline-variant/60 pt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Terms: {glossaryTerms.join(" · ")}.
        </p>
      ) : null}
    </Panel>
  );
}
