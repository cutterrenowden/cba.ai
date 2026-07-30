/**
 * Versioned company calibration parameters: the ONLY route by which a
 * learned coefficient reaches the deterministic engine.
 *
 * Lifecycle (append-only, every transition audited):
 *   proposed --approve--> approved (previous approved -> superseded)
 *   proposed --reject---> rejected               (never applied)
 *   approved --rollback-> rolled_back (previous superseded -> approved)
 *
 * Proposals are computed deterministically by the calibration loader
 * (median of deduped raw-baseline ratios) — no LLM involvement, and no
 * human-invented values: approve/reject are the only human inputs, and
 * both are recorded with who/when/why.
 */
import type { CalibrationParameterView } from "@cba/contracts";
import { prisma } from "@cba/db";
import type { CalibrationParameter, Prisma } from "@cba/db";

import { writeAuditLog } from "./audit";
import { assertCan, type SessionUser } from "./rbac";

export const EFFORT_CORRECTION_KEY = "effort_correction_factor";

export interface ProposalEvidence {
  medianRatio: number | null;
  clampApplied: boolean;
  signCounts: { above: number; below: number };
  ratios: number[];
}

/** Latest approved parameter for a key, or null. */
export async function getAppliedParameter(
  companyId: string,
  key: string,
): Promise<CalibrationParameter | null> {
  return prisma.calibrationParameter.findFirst({
    where: { companyId, key, status: "approved" },
    orderBy: { version: "desc" },
  });
}

export async function listParameters(
  companyId: string,
  key?: string,
): Promise<CalibrationParameter[]> {
  return prisma.calibrationParameter.findMany({
    where: { companyId, ...(key ? { key } : {}) },
    include: {
      decidedBy: { select: { name: true, email: true } },
      proposedBy: { select: { name: true, email: true } },
    },
    orderBy: [{ key: "asc" }, { version: "desc" }],
  });
}

export function viewOf(
  row: CalibrationParameter & {
    decidedBy?: { name: string; email: string } | null;
    proposedBy?: { name: string; email: string } | null;
  },
): CalibrationParameterView {
  return {
    id: row.id,
    key: row.key,
    baselineValue: row.baselineValue,
    proposedValue: row.proposedValue,
    appliedValue: row.appliedValue,
    method: row.method,
    sampleCount: row.sampleCount,
    status: row.status as CalibrationParameterView["status"],
    version: row.version,
    previousId: row.previousId,
    proposedAt: row.proposedAt.toISOString(),
    proposedBy: row.proposedBy ?? null,
    decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
    decidedBy: row.decidedBy ?? null,
    effectiveAt: row.effectiveAt ? row.effectiveAt.toISOString() : null,
    evidence: (row.evidenceJson as ProposalEvidence | null) ?? {
      medianRatio: null,
      clampApplied: false,
      signCounts: { above: 0, below: 0 },
      ratios: [],
    },
  };
}

/**
 * Persist a deterministic proposal. Caller (calibration loader) supplies
 * the computed value and its full evidence; this function only records it.
 * Requires logOutcomes (the same people who feed the evidence).
 */
export async function createProposal(
  user: SessionUser,
  args: {
    key: string;
    baselineValue: number;
    proposedValue: number;
    method: string;
    sampleCount: number;
    sourceOutcomeIds: string[];
    evidence: ProposalEvidence;
  },
): Promise<CalibrationParameterView> {
  assertCan(user, "logOutcomes");

  const openProposal = await prisma.calibrationParameter.findFirst({
    where: { companyId: user.companyId, key: args.key, status: "proposed" },
  });
  if (openProposal) {
    throw new Error(
      "Conflict: an undecided proposal already exists for this parameter — approve or reject it first.",
    );
  }

  const maxVersion = await prisma.calibrationParameter.aggregate({
    where: { companyId: user.companyId, key: args.key },
    _max: { version: true },
  });
  const previous = await getAppliedParameter(user.companyId, args.key);

  let row: CalibrationParameter;
  try {
    row = await prisma.calibrationParameter.create({
      data: {
        companyId: user.companyId,
        key: args.key,
        baselineValue: args.baselineValue,
        proposedValue: args.proposedValue,
        method: args.method,
        sampleCount: args.sampleCount,
        sourceOutcomeIdsJson: args.sourceOutcomeIds,
        evidenceJson: args.evidence as unknown as Prisma.InputJsonValue,
        status: "proposed",
        version: (maxVersion._max.version ?? 0) + 1,
        previousId: previous?.id ?? null,
        proposedById: user.id,
      },
    });
  } catch (err) {
    // DB backstop for the check-then-create race: the partial unique index
    // (one open proposal per company+key) and the (company, key, version)
    // unique both surface as P2002 — the concurrent winner's proposal
    // stands; tell the loser what happened instead of leaking INTERNAL.
    if ((err as { code?: string }).code === "P2002") {
      throw new Error(
        "Conflict: a concurrent proposal for this parameter was just created — review that one instead.",
      );
    }
    throw err;
  }

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "calibration.parameter_proposed",
    targetId: row.id,
    payload: {
      key: args.key,
      proposedValue: args.proposedValue,
      sampleCount: args.sampleCount,
      version: row.version,
    },
  });

  return viewOf(row);
}

/**
 * Decide a parameter. approve/reject act on a `proposed` row; rollback
 * acts on the current `approved` row and restores its predecessor.
 * Requires adminSettings: parameter changes shift every future forecast,
 * so the accountable admin makes the call.
 */
export async function decideParameter(
  user: SessionUser,
  args: {
    action: "approve" | "reject" | "rollback";
    parameterId?: string;
    reason?: string;
    /** Parameter key the rollback targets; defaults to the effort correction. */
    key?: string;
  },
): Promise<CalibrationParameterView> {
  assertCan(user, "adminSettings");
  const now = new Date();

  if (args.action === "rollback") {
    // Key-scoped: an unscoped "newest approved row" once rolled back a
    // DIFFERENT parameter when more than one key had an approved value.
    const key = args.key ?? EFFORT_CORRECTION_KEY;
    const current = await prisma.calibrationParameter.findFirst({
      where: { companyId: user.companyId, key, status: "approved" },
      orderBy: { version: "desc" },
    });
    if (!current) throw new Error("NotFound: no approved parameter to roll back");

    const restored = await prisma.$transaction(async (tx) => {
      await tx.calibrationParameter.update({
        where: { id: current.id },
        data: { status: "rolled_back", decidedById: user.id, decidedAt: now },
      });
      if (current.previousId) {
        const previous = await tx.calibrationParameter.findFirst({
          where: { id: current.previousId, companyId: user.companyId },
        });
        if (previous && previous.status === "superseded") {
          return tx.calibrationParameter.update({
            where: { id: previous.id },
            data: { status: "approved" },
          });
        }
      }
      return null;
    });

    await writeAuditLog({
      companyId: user.companyId,
      actorId: user.id,
      eventType: "calibration.parameter_decided",
      targetId: current.id,
      payload: {
        key: current.key,
        action: "rollback",
        restoredParameterId: restored?.id ?? null,
        reason: args.reason ?? null,
      },
    });

    const after = await prisma.calibrationParameter.findFirst({ where: { id: current.id } });
    return viewOf(after as CalibrationParameter);
  }

  if (!args.parameterId) throw new Error("Validation: parameterId is required");
  const row = await prisma.calibrationParameter.findFirst({
    where: { id: args.parameterId, companyId: user.companyId },
  });
  if (!row) throw new Error("NotFound: calibration parameter");
  if (row.status !== "proposed") {
    throw new Error(`Validation: cannot ${args.action} a parameter in status "${row.status}"`);
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (args.action === "approve") {
      const previous = await tx.calibrationParameter.findFirst({
        where: { companyId: user.companyId, key: row.key, status: "approved" },
        orderBy: { version: "desc" },
      });
      if (previous) {
        await tx.calibrationParameter.update({
          where: { id: previous.id },
          data: { status: "superseded" },
        });
      }
      return tx.calibrationParameter.update({
        where: { id: row.id },
        data: {
          status: "approved",
          appliedValue: row.proposedValue,
          decidedById: user.id,
          decidedAt: now,
          effectiveAt: now,
          previousId: previous?.id ?? row.previousId,
        },
      });
    }
    return tx.calibrationParameter.update({
      where: { id: row.id },
      data: { status: "rejected", decidedById: user.id, decidedAt: now },
    });
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "calibration.parameter_decided",
    targetId: row.id,
    payload: {
      key: row.key,
      action: args.action,
      value: args.action === "approve" ? row.proposedValue : null,
      version: row.version,
      reason: args.reason ?? null,
    },
  });

  return viewOf(updated);
}
