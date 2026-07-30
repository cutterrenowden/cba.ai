/**
 * Predicted-vs-actual calibration: loads logged OutcomeRecords with the
 * predictions captured at analysis time and derives labeled correction
 * factors via the deterministic core (computeCalibration). Also the write
 * path: logging actuals against a planning analysis.
 */
import type { AnalysisResponse, CompanyContext, Triplet } from "@cba/contracts";
import { computeCalibration, type CalibrationResult, type OutcomeSample } from "@cba/core";
import { prisma } from "@cba/db";

import { writeAuditLog } from "./audit";
import { assertCan, type SessionUser } from "./rbac";

/** Most recent outcomes considered; older samples age out of the window. */
const CALIBRATION_WINDOW = 20;

interface StoredPacketShape {
  id?: string;
  effortHours?: Triplet;
}

interface StoredScenarioSetShape {
  recommendedPlanId?: string | null;
  candidates?: Array<{ id: string; cost?: { total?: Triplet }; deferredPacketIds?: string[] }>;
}

/**
 * Predicted effort must match the scope that was actually recommended:
 * packets the recommended plan deferred are excluded, otherwise actuals for
 * delivered work are compared against full-backlog predictions and every
 * scope-cut sample reads ~1/scope biased.
 */
export function predictedEffortForSample(
  packets: StoredPacketShape[],
  recommended: { deferredPacketIds?: string[] } | undefined,
): number | null {
  const deferred = new Set(recommended?.deferredPacketIds ?? []);
  const total = packets.reduce(
    (sum, p) => sum + (p.id !== undefined && deferred.has(p.id) ? 0 : (p.effortHours?.expected ?? 0)),
    0,
  );
  return total > 0 ? total : null;
}

export async function loadCalibration(
  companyId: string,
  context: CompanyContext,
): Promise<CalibrationResult> {
  const rows = await prisma.outcomeRecord.findMany({
    where: { analysisRun: { companyId } },
    include: { analysisRun: { include: { planningAnalysis: true } } },
    orderBy: { createdAt: "desc" },
    take: CALIBRATION_WINDOW,
  });

  const samples: OutcomeSample[] = rows.map((row) => {
    const analysis = row.analysisRun.planningAnalysis;
    let predictedEffortHours: number | null = null;
    let predictedCostUsd: number | null = null;

    if (analysis) {
      const stored = analysis.normalizedInputsJson as { packets?: StoredPacketShape[] } | null;
      const packets = stored?.packets ?? [];
      const set = analysis.scenarioSetJson as StoredScenarioSetShape | null;
      const recommended = set?.candidates?.find((c) => c.id === set.recommendedPlanId);

      predictedEffortHours = predictedEffortForSample(packets, recommended);
      predictedCostUsd = recommended?.cost?.total?.expected ?? null;
    }

    return {
      actualTimeHours: row.actualTimeHours,
      actualCostUsd: row.actualCost,
      predictedEffortHours,
      predictedCostUsd,
    };
  });

  return computeCalibration({ reworkRate: context.history.reworkRate }, samples);
}

export interface LogOutcomeInput {
  actualCostUsd: number;
  actualTimeHours: number;
  /** 0-1 subjective quality; defaults to 1 (met the bar). */
  actualQualityScore?: number;
  actualReworkHours?: number;
  actualReviewHours?: number;
  deadlineMet: boolean;
  notes?: string;
}

/**
 * Log actuals against a planning analysis. Feeds the calibration window;
 * the next analysis run reflects the new sample.
 */
export async function logAnalysisOutcome(
  user: SessionUser,
  analysisId: string,
  input: LogOutcomeInput,
): Promise<{ id: string; createdAt: string }> {
  assertCan(user, "logOutcomes");

  const analysis = await prisma.planningAnalysis.findFirst({
    where: { id: analysisId, companyId: user.companyId },
  });
  if (!analysis) throw new Error("NotFound: planning analysis");

  const outcome = await prisma.outcomeRecord.create({
    data: {
      analysisRunId: analysis.analysisRunId,
      loggedById: user.id,
      actualCost: input.actualCostUsd,
      actualTimeHours: input.actualTimeHours,
      actualQualityScore: input.actualQualityScore ?? 1,
      actualReworkHours: input.actualReworkHours ?? null,
      actualReviewHours: input.actualReviewHours ?? null,
      deadlineMet: input.deadlineMet,
      notes: input.notes?.trim() ? input.notes.trim() : null,
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "outcome.logged",
    targetId: outcome.id,
    payload: { analysisId, deadlineMet: input.deadlineMet },
  });

  return { id: outcome.id, createdAt: outcome.createdAt.toISOString() };
}

/** Assumption entries from a calibration result, contract-shaped. */
export function calibrationAssumptions(
  calibration: CalibrationResult,
): AnalysisResponse["assumptions"] {
  return calibration.assumptions.map((a) => ({ text: a.text, provenance: a.provenance }));
}
