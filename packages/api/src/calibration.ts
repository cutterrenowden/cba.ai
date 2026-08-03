/**
 * Predicted-vs-actual calibration: loads logged OutcomeRecords with the
 * predictions captured at analysis time, derives OBSERVED statistics via
 * the deterministic core (computeCalibration), and resolves the approved
 * company parameter that is actually APPLIED to new analyses. Also the
 * write path (logging actuals) and the read paths (outcome list, accuracy
 * overview).
 *
 * Sample discipline (each rule closes a measured failure mode):
 * - Latest outcome per analysis run: duplicates of one project must not
 *   own the window (k >= ceil((n+1)/2) copies of one ratio fully determine
 *   a median at pilot n).
 * - Raw-baseline ratios: each sample carries the correction applied at its
 *   creation so learning measures cumulative bias, not the residual of its
 *   own correction (which oscillates).
 * - Abandoned and unprorated-partial outcomes are excluded from ratios but
 *   counted and disclosed — never silently dropped.
 * - Predictions come from the ADOPTED plan: outcome.executedPlanId, else
 *   the latest review decision's selectedOption, else the engine
 *   recommendation. A post-hoc override no longer redefines what actuals
 *   compare against.
 */
import {
  OutcomeInputSchema,
  type AccuracyReportView,
  type AnalysisResponse,
  type CalibrationOverview,
  type CompanyContext,
  type OutcomeInput,
  type OutcomeRecordView,
  type Triplet,
} from "@cba/contracts";
import {
  computeAccuracyReport,
  computeCalibration,
  deriveAiCalibrationFromOutcomes,
  T,
  type AccuracySample,
  type AiActualsSample,
  type CalibrationResult,
  type OutcomeSample,
} from "@cba/core";
import { JSON_DB_NULL, prisma, type Prisma } from "@cba/db";

import { toAiUsageActualsView } from "./ai-usage-actuals";
import { writeAuditLog } from "./audit";
import {
  createProposal,
  EFFORT_CORRECTION_KEY,
  getAppliedParameter,
  listParameters,
  viewOf,
} from "./calibration-parameters";
import { assertCan, type SessionUser } from "./rbac";

/** Most recent distinct analyses considered; older samples age out. */
const CALIBRATION_WINDOW = 20;
/** Raw rows fetched before dedup (bounded; re-logs collapse). */
const FETCH_LIMIT = 200;

interface StoredPacketShape {
  id?: string;
  effortHours?: Triplet;
}

interface StoredCandidateShape {
  id: string;
  cost?: { total?: Triplet };
  deferredPacketIds?: string[];
  assignments?: Array<{ packetId: string; share: number; executionMode?: string }>;
  packets?: Array<{ id: string; effortHours?: Triplet }>;
}

interface StoredScenarioSetShape {
  recommendedPlanId?: string | null;
  candidates?: StoredCandidateShape[];
}

/**
 * Predicted effort triplet matching the scope actually planned AND
 * delivered: packets the adopted plan deferred are excluded, as are
 * packets the outcome reports undelivered. Null when nothing remains.
 */
export function predictedEffortTripletForSample(
  packets: StoredPacketShape[],
  adopted: { deferredPacketIds?: string[] } | undefined,
  undeliveredIds: string[] = [],
): Triplet | null {
  const excluded = new Set([...(adopted?.deferredPacketIds ?? []), ...undeliveredIds]);
  let total = T.zero();
  for (const p of packets) {
    if (p.id !== undefined && excluded.has(p.id)) continue;
    if (!p.effortHours) continue;
    total = T.add(total, p.effortHours);
  }
  return total.expected > 0 ? total : null;
}

/** Expected-value convenience wrapper (kept for existing callers/tests). */
export function predictedEffortForSample(
  packets: StoredPacketShape[],
  recommended: { deferredPacketIds?: string[] } | undefined,
): number | null {
  return predictedEffortTripletForSample(packets, recommended)?.expected ?? null;
}

/**
 * Predicted orchestration share of total predicted hours for a stored
 * candidate: AI-executed effort × the pinned orchestration fraction over
 * (effort + orchestration). Null when the plan has no AI work or the
 * stored JSON predates assignments.
 */
export function predictedOrchestrationShare(
  candidate: StoredCandidateShape | undefined,
  aiOrchestrationFraction: number,
): number | null {
  if (!candidate?.assignments || !candidate.packets) return null;
  const effortById = new Map(
    candidate.packets.map((p) => [p.id, p.effortHours?.expected ?? 0]),
  );
  let aiHours = 0;
  let totalAssigned = 0;
  for (const a of candidate.assignments) {
    const hours = (effortById.get(a.packetId) ?? 0) * a.share;
    totalAssigned += hours;
    if (a.executionMode === "ai_generation") aiHours += hours;
  }
  if (aiHours <= 0 || totalAssigned <= 0) return null;
  const orchestration = aiHours * aiOrchestrationFraction;
  return orchestration / (totalAssigned + orchestration);
}

type OutcomeRow = NonNullable<
  Awaited<ReturnType<typeof fetchLatestOutcomeRows>>
>[number];

async function fetchLatestOutcomeRows(companyId: string) {
  // Dedup FIRST (latest outcome per analysis run), then bound: a raw
  // newest-N fetch let one heavily re-logged analysis evict older distinct
  // analyses from the window entirely (verified by probe — 200 re-logs of
  // one project made every other outcome invisible).
  const groups = await prisma.outcomeRecord.groupBy({
    by: ["analysisRunId"],
    where: { companyId },
    _max: { createdAt: true },
    orderBy: { _max: { createdAt: "desc" } },
    take: FETCH_LIMIT,
  });
  if (groups.length === 0) return [];

  const rows = await prisma.outcomeRecord.findMany({
    where: { companyId, analysisRunId: { in: groups.map((g) => g.analysisRunId) } },
    include: {
      loggedBy: { select: { name: true, email: true } },
      analysisRun: {
        include: {
          planningAnalysis: true,
          recommendation: {
            include: {
              reviewDecisions: { orderBy: { createdAt: "desc" as const }, take: 1 },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  const seen = new Set<string>();
  const latest: typeof rows = [];
  for (const row of rows) {
    if (seen.has(row.analysisRunId)) continue;
    seen.add(row.analysisRunId);
    latest.push(row);
  }
  return latest;
}

/** Resolve the adopted candidate for an outcome row (see module doc). */
function adoptedCandidate(row: OutcomeRow): StoredCandidateShape | undefined {
  const analysis = row.analysisRun.planningAnalysis;
  if (!analysis) return undefined;
  const set = analysis.scenarioSetJson as StoredScenarioSetShape | null;
  const candidates = set?.candidates ?? [];
  const byId = new Map(candidates.map((c) => [c.id, c]));

  if (row.executedPlanId && byId.has(row.executedPlanId)) {
    return byId.get(row.executedPlanId);
  }
  const decision = row.analysisRun.recommendation?.reviewDecisions?.[0];
  if (decision?.selectedOption && byId.has(decision.selectedOption)) {
    return byId.get(decision.selectedOption);
  }
  return set?.recommendedPlanId ? byId.get(set.recommendedPlanId) : undefined;
}

interface AssembledSample {
  calibration: OutcomeSample | null;
  accuracy: AccuracySample | null;
}

function assembleSample(row: OutcomeRow): AssembledSample {
  const analysis = row.analysisRun.planningAnalysis;
  if (!analysis) return { calibration: null, accuracy: null };

  const stored = analysis.normalizedInputsJson as {
    packets?: StoredPacketShape[];
    costConfig?: { aiOrchestrationFraction?: number };
    calibrationApplied?: { effortCorrectionFactor?: number } | null;
  } | null;
  const packets = stored?.packets ?? [];
  const adopted = adoptedCandidate(row);
  const undelivered = (row.undeliveredPacketIdsJson as string[] | null) ?? [];
  const status = row.status as AccuracySample["status"];

  const appliedCorrection = stored?.calibrationApplied?.effortCorrectionFactor ?? null;
  const prorated = undelivered.length > 0;
  const costComparable = !prorated;

  const predictedEffort = predictedEffortTripletForSample(packets, adopted, undelivered);
  const predictedCost = adopted?.cost?.total ?? null;
  const orchestrationShare = predictedOrchestrationShare(
    adopted,
    stored?.costConfig?.aiOrchestrationFraction ?? 0.15,
  );

  const accuracy: AccuracySample = {
    analysisId: analysis.id,
    goal: analysis.goal,
    loggedAt: row.createdAt.toISOString(),
    status,
    executedPlanId: row.executedPlanId,
    appliedEffortCorrection: appliedCorrection,
    predictedEffortHours: predictedEffort,
    predictedCostUsd: costComparable ? predictedCost : null,
    predictedOrchestrationShare: orchestrationShare,
    effortProrated: prorated,
    costComparable,
    actualTimeHours: row.actualTimeHours,
    actualCostUsd: row.actualCost,
    actualSupervisionHours: row.actualSupervisionHours,
    actualUnplannedHours: row.unplannedHours,
    deadlineMet: row.deadlineMet,
  };

  // Calibration learning uses only outcomes with a comparable effort basis:
  // delivered fully, or partial WITH the undelivered list (prorated).
  let calibration: OutcomeSample | null = null;
  const ratioEligible =
    status === "delivered" || (status === "partially_delivered" && prorated);
  if (ratioEligible) {
    const unplanned = row.unplannedHours ?? 0;
    const comparableHours =
      unplanned > 0 && unplanned < row.actualTimeHours
        ? row.actualTimeHours - unplanned
        : unplanned >= row.actualTimeHours
          ? null
          : row.actualTimeHours;
    calibration = {
      actualTimeHours: comparableHours,
      actualCostUsd: costComparable ? row.actualCost : null,
      predictedEffortHours: predictedEffort?.expected ?? null,
      predictedCostUsd: costComparable ? (predictedCost?.expected ?? null) : null,
      appliedEffortCorrection: appliedCorrection,
    };
  }

  return { calibration, accuracy };
}

export interface PlanningCalibration {
  calibration: CalibrationResult;
  /** Factor applied to new analyses — from the approved parameter only. */
  appliedFactor: number | null;
  appliedParameter: {
    id: string;
    version: number;
    value: number;
    sampleCount: number;
  } | null;
  labels: AnalysisResponse["assumptions"];
  /**
   * RECORDED AI-usage actuals in the same window, newest first, handed to the
   * engine as `ScenarioInputs.aiActuals`.
   *
   * Passed RAW rather than pre-aggregated: the engine derives two different
   * things from them along two different routes (a plausibility-gated Layer-1
   * calibration that changes the estimate, and an ungated Layer-3 measurement
   * that only checks it), and collapsing them here would force one gate on
   * both. Empty means the workspace has recorded nothing — the engine's scale
   * checks then report `unavailable` instead of passing unbacked.
   */
  aiActuals: AiActualsSample[];
}

export async function loadCalibrationForPlanning(
  companyId: string,
  context: CompanyContext,
): Promise<PlanningCalibration> {
  const rows = await fetchLatestOutcomeRows(companyId);
  const samples = rows
    .map((row) => assembleSample(row).calibration)
    .filter((s): s is OutcomeSample => s !== null)
    .slice(0, CALIBRATION_WINDOW);
  const aiActuals: AiActualsSample[] = rows
    .map((row) => toAiUsageActualsView(row.aiUsageActualsJson))
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .slice(0, CALIBRATION_WINDOW);

  const calibration = computeCalibration({ reworkRate: context.history.reworkRate }, samples);
  const parameter = await getAppliedParameter(companyId, EFFORT_CORRECTION_KEY);

  const labels: AnalysisResponse["assumptions"] = calibration.assumptions.map((a) => ({
    text: a.text,
    provenance: a.provenance,
  }));
  if (parameter) {
    labels.push({
      text: `Effort correction ${parameter.appliedValue}x applied from approved company parameter v${parameter.version} (computed from ${parameter.sampleCount} logged outcome(s), approved ${parameter.decidedAt?.toISOString().slice(0, 10) ?? "n/a"}).`,
      provenance: "historical_measurement",
    });
  } else if (calibration.proposalEligible && calibration.effortCorrectionFactor !== null) {
    labels.push({
      text: `Observed evidence supports an effort correction of ${calibration.effortCorrectionFactor}x, pending approval as a company parameter — estimates below are uncorrected until then.`,
      provenance: "configured_assumption",
    });
  }

  return {
    calibration,
    appliedFactor: parameter ? parameter.appliedValue : null,
    appliedParameter: parameter
      ? {
          id: parameter.id,
          version: parameter.version,
          value: parameter.appliedValue as number,
          sampleCount: parameter.sampleCount,
        }
      : null,
    labels,
    aiActuals,
  };
}

// ---------------------------------------------------------------------------
// Write path
// ---------------------------------------------------------------------------

/**
 * Log actuals against a planning analysis. Append-only: a re-log
 * supersedes the previous record for calibration and reporting. Validated
 * against the stored scenario set so outcomes attach to real plans and
 * real packets.
 */
export async function logAnalysisOutcome(
  user: SessionUser,
  analysisId: string,
  rawInput: unknown,
): Promise<{ id: string; createdAt: string; superseded: number }> {
  assertCan(user, "logOutcomes");
  const input: OutcomeInput = OutcomeInputSchema.parse(rawInput);

  const analysis = await prisma.planningAnalysis.findFirst({
    where: { id: analysisId, companyId: user.companyId },
  });
  if (!analysis) throw new Error("NotFound: planning analysis");

  const set = analysis.scenarioSetJson as StoredScenarioSetShape | null;
  const candidateIds = new Set((set?.candidates ?? []).map((c) => c.id));
  if (input.executedPlanId !== undefined && !candidateIds.has(input.executedPlanId)) {
    throw new Error(
      `Validation: executedPlanId "${input.executedPlanId}" is not a stored candidate of this analysis (policy-rejected plans cannot be attached — omit the field and the outcome is compared against the adopted plan, with a note).`,
    );
  }
  if (input.undeliveredPacketIds && input.undeliveredPacketIds.length > 0) {
    const stored = analysis.normalizedInputsJson as { packets?: StoredPacketShape[] } | null;
    const packetIds = new Set((stored?.packets ?? []).map((p) => p.id).filter(Boolean));
    const unknown = input.undeliveredPacketIds.filter((id) => !packetIds.has(id));
    if (unknown.length > 0) {
      throw new Error(
        `Validation: undelivered packet id(s) not in this analysis: ${unknown.join(", ")}`,
      );
    }
  }

  const priorCount = await prisma.outcomeRecord.count({
    where: { analysisRunId: analysis.analysisRunId },
  });

  const outcome = await prisma.outcomeRecord.create({
    data: {
      companyId: user.companyId,
      analysisRunId: analysis.analysisRunId,
      loggedById: user.id,
      status: input.status,
      executedPlanId: input.executedPlanId ?? null,
      actualCost: input.actualCostUsd ?? null,
      actualTimeHours: input.actualTimeHours,
      actualQualityScore: input.actualQualityScore ?? null,
      actualReworkHours: input.actualReworkHours ?? null,
      actualReviewHours: input.actualReviewHours ?? null,
      actualSupervisionHours: input.actualSupervisionHours ?? null,
      actualAiSpendUsd: input.actualAiSpendUsd ?? null,
      unplannedHours: input.unplannedHours ?? null,
      undeliveredPacketIdsJson: input.undeliveredPacketIds ?? undefined,
      // JSON_DB_NULL (never Prisma.DbNull directly — bundler-identity bug)
      // keeps "no actuals recorded" a SQL NULL, not `{}`.
      aiUsageActualsJson:
        (input.aiUsageActuals as Prisma.InputJsonValue | undefined) ?? JSON_DB_NULL,
      deadlineMet: input.deadlineMet ?? null,
      notes: input.notes?.trim() ? input.notes.trim() : null,
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "outcome.logged",
    targetId: outcome.id,
    payload: {
      analysisId,
      status: input.status,
      deadlineMet: input.deadlineMet ?? null,
      supersedesCount: priorCount,
      /** Provenance only — never the usage numbers themselves. */
      aiUsageActualsSource: input.aiUsageActuals?.source ?? null,
    },
  });

  return {
    id: outcome.id,
    createdAt: outcome.createdAt.toISOString(),
    superseded: priorCount,
  };
}

// ---------------------------------------------------------------------------
// Read paths
// ---------------------------------------------------------------------------

export async function listAnalysisOutcomes(
  user: SessionUser,
  analysisId: string,
): Promise<OutcomeRecordView[]> {
  assertCan(user, "viewRecommendations");
  const analysis = await prisma.planningAnalysis.findFirst({
    where: { id: analysisId, companyId: user.companyId },
  });
  if (!analysis) throw new Error("NotFound: planning analysis");

  const rows = await prisma.outcomeRecord.findMany({
    where: { analysisRunId: analysis.analysisRunId, companyId: user.companyId },
    include: { loggedBy: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((row, index) => ({
    id: row.id,
    analysisId,
    status: row.status as OutcomeRecordView["status"],
    executedPlanId: row.executedPlanId,
    actualCostUsd: row.actualCost,
    actualTimeHours: row.actualTimeHours,
    actualQualityScore: row.actualQualityScore,
    actualReworkHours: row.actualReworkHours,
    actualReviewHours: row.actualReviewHours,
    actualSupervisionHours: row.actualSupervisionHours,
    actualAiSpendUsd: row.actualAiSpendUsd,
    unplannedHours: row.unplannedHours,
    undeliveredPacketIds: (row.undeliveredPacketIdsJson as string[] | null) ?? null,
    deadlineMet: row.deadlineMet,
    aiUsageActuals: toAiUsageActualsView(row.aiUsageActualsJson),
    notes: row.notes,
    loggedBy: row.loggedBy,
    createdAt: row.createdAt.toISOString(),
    superseded: index > 0,
  }));
}

/**
 * Persist the deterministic effort-correction proposal the current
 * evidence supports. Refuses when the evidence does not clear the bar
 * (n>=5 distinct comparable outcomes, sign-consistent) — the value and
 * its full evidence trail come from computeCalibration, never a human or
 * an LLM.
 */
export async function proposeEffortCorrection(user: SessionUser) {
  assertCan(user, "logOutcomes");
  const rows = await fetchLatestOutcomeRows(user.companyId);
  const assembled = rows.map((row) => ({ row, sample: assembleSample(row).calibration }));
  const eligible = assembled
    .filter((x): x is { row: (typeof rows)[number]; sample: OutcomeSample } => x.sample !== null)
    .slice(0, CALIBRATION_WINDOW);

  const calibration = computeCalibration({}, eligible.map((x) => x.sample));
  if (!calibration.proposalEligible || calibration.effortCorrectionFactor === null) {
    throw new Error(
      `Validation: the evidence does not support a proposal yet (${calibration.effortSamples} comparable outcome(s) of 5 required, sign-consistency 80%).`,
    );
  }

  return createProposal(user, {
    key: EFFORT_CORRECTION_KEY,
    baselineValue: 1,
    proposedValue: calibration.effortCorrectionFactor,
    method: "median_ratio_v1",
    sampleCount: calibration.effortSamples,
    sourceOutcomeIds: eligible.map((x) => x.row.id),
    evidence: {
      medianRatio: calibration.medianEffortRatio,
      clampApplied: calibration.effortClampApplied,
      signCounts: calibration.effortSignCounts,
      ratios: eligible
        .map((x) => {
          if (
            x.sample.actualTimeHours === null ||
            x.sample.predictedEffortHours === null ||
            x.sample.predictedEffortHours <= 0
          ) {
            return null;
          }
          // Same raw-baseline guard as computeCalibration: a non-positive
          // applied correction degrades to divide-by-1.
          const applied = x.sample.appliedEffortCorrection;
          const factor = applied !== null && applied !== undefined && applied > 0 ? applied : 1;
          const raw = x.sample.predictedEffortHours / factor;
          return Math.round((x.sample.actualTimeHours / raw + Number.EPSILON) * 100) / 100;
        })
        .filter((r): r is number => r !== null),
    },
  });
}

export async function getCalibrationOverview(user: SessionUser): Promise<CalibrationOverview> {
  assertCan(user, "viewRecommendations");
  const companyId = user.companyId;

  const rows = await fetchLatestOutcomeRows(companyId);
  const assembled = rows.map((row) => assembleSample(row));
  const accuracySamples = assembled
    .map((s) => s.accuracy)
    .filter((s): s is AccuracySample => s !== null);
  const calibrationSamples = assembled
    .map((s) => s.calibration)
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .slice(0, CALIBRATION_WINDOW);

  const report: AccuracyReportView = computeAccuracyReport(accuracySamples);

  // Denominator from FULL distinct counts, not the (windowed) fetched rows:
  // a truncated fetch once reported outcome-bearing analyses as missing.
  const totalAnalyses = await prisma.planningAnalysis.count({ where: { companyId } });
  const runsWithOutcome = await prisma.outcomeRecord.findMany({
    where: { companyId },
    distinct: ["analysisRunId"],
    select: { analysisRunId: true },
  });
  const analysesWithoutOutcome = Math.max(0, totalAnalyses - runsWithOutcome.length);

  const calibration = computeCalibration({}, calibrationSamples);
  const history = await listParameters(companyId, EFFORT_CORRECTION_KEY);
  const current = history.find((p) => p.status === "approved") ?? null;

  // OBSERVED AI-usage calibration from recorded actuals (latest outcome per
  // analysis, same window as effort samples). Observation only: nothing
  // here is applied to estimates — application would follow the same
  // approval-gated company-parameter path as the effort correction.
  const aiActualsSamples = rows
    .map((row) => toAiUsageActualsView(row.aiUsageActualsJson))
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .slice(0, CALIBRATION_WINDOW);
  const aiDerived = deriveAiCalibrationFromOutcomes(aiActualsSamples);

  const proposalCandidate =
    calibration.effortCorrectionFactor !== null
      ? {
          key: EFFORT_CORRECTION_KEY,
          value: calibration.effortCorrectionFactor,
          sampleCount: calibration.effortSamples,
          eligible: calibration.proposalEligible,
          basis: calibration.proposalEligible
            ? `Median ${calibration.medianEffortRatio}x across ${calibration.effortSamples} comparable outcome(s); ${Math.max(calibration.effortSignCounts.above, calibration.effortSignCounts.below)} of ${calibration.effortSignCounts.above + calibration.effortSignCounts.below} on the same side of 1.0.`
            : `Not yet proposable: ${calibration.effortSamples} comparable outcome(s) of 5 required, and ratios must be directionally consistent (80% on one side of 1.0).`,
        }
      : null;

  return {
    report,
    analysesWithoutOutcome,
    currentParameter: current ? viewOf(current) : null,
    proposalCandidate,
    parameterHistory: history.map(viewOf),
    costBiasFactor: calibration.costBiasFactor,
    costResidualFactor: calibration.costResidualFactor,
    aiCalibration: {
      tokensPerAgentHour: aiDerived.tokensPerAgentHour,
      retryFactor: aiDerived.retryFactor,
      loopsPerHour: aiDerived.loopsPerHour,
      sampleSize: aiDerived.sampleSize,
      confidenceNote: aiDerived.confidenceNote,
    },
  };
}
