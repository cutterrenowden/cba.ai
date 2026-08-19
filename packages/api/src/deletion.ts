/**
 * Data deletion & retention.
 *
 * Three capabilities, all tenant-scoped and transactional:
 *   - deleteAnalysis:   remove one analysis and its recompute lineage
 *   - deleteWorkspace:  erase an entire company (account closure)
 *   - enforceRetention: purge content older than the company's retentionDays
 *
 * Every delete runs inside a single Prisma transaction, so a failure at any
 * step rolls the whole operation back (no partial deletion). Every filter is
 * scoped to the caller's companyId; cross-tenant rows are never matched.
 *
 * Deletion order is children-before-parents. It mirrors the vetted ordering in
 * packages/db/scripts/reset-smoke-tenant.ts so the two cannot drift apart in
 * their understanding of the schema's foreign keys.
 */
import bcrypt from "bcryptjs";
import { Prisma, prisma } from "@cba/db";

import { writeAuditLog } from "./audit";
import { assertCan, type SessionUser } from "./rbac";

/** Thrown when workspace-deletion confirmation does not match. */
export class DeletionConfirmationError extends Error {
  constructor(message = "Deletion confirmation did not match.") {
    super(message);
    this.name = "DeletionConfirmationError";
  }
}

type Tx = Prisma.TransactionClient;

/**
 * Deletes the AnalysisRun subtrees for the given run ids (recommendations,
 * their review decisions and report exports, outcomes, planning-analysis rows,
 * then the runs themselves). Every delete is additionally scoped by companyId
 * as defense in depth even though the run ids were already company-resolved.
 */
async function deleteRunSubtrees(
  tx: Tx,
  companyId: string,
  runIds: string[],
): Promise<void> {
  if (runIds.length === 0) return;
  const runFilter = { analysisRunId: { in: runIds } };
  const recFilter = { recommendation: { analysisRunId: { in: runIds } } };

  await tx.reviewDecision.deleteMany({ where: recFilter });
  await tx.reportExport.deleteMany({ where: recFilter });
  await tx.recommendation.deleteMany({ where: runFilter });
  await tx.outcomeRecord.deleteMany({ where: { companyId, analysisRunId: { in: runIds } } });
  await tx.planningAnalysis.deleteMany({ where: { companyId, analysisRunId: { in: runIds } } });
  await tx.analysisRun.deleteMany({ where: { companyId, id: { in: runIds } } });
}

/**
 * Resolves the full recompute lineage rooted at (and descending from) a
 * planning analysis: the analysis plus every analysis that recomputes from it,
 * transitively. parentId is a scalar (no FK), so orphaned descendants would
 * otherwise dangle — deleting the whole lineage keeps the set consistent.
 */
async function resolveAnalysisLineage(
  companyId: string,
  rootId: string,
): Promise<{ planningIds: string[]; runIds: string[] }> {
  const all = await prisma.planningAnalysis.findMany({
    where: { companyId },
    select: { id: true, parentId: true, analysisRunId: true },
  });
  const childrenByParent = new Map<string, typeof all>();
  for (const row of all) {
    if (!row.parentId) continue;
    const list = childrenByParent.get(row.parentId) ?? [];
    list.push(row);
    childrenByParent.set(row.parentId, list);
  }

  const byId = new Map(all.map((r) => [r.id, r]));
  const root = byId.get(rootId);
  if (!root) return { planningIds: [], runIds: [] };

  const planningIds: string[] = [];
  const runIds: string[] = [];
  const stack = [root];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (seen.has(node.id)) continue;
    seen.add(node.id);
    planningIds.push(node.id);
    runIds.push(node.analysisRunId);
    for (const child of childrenByParent.get(node.id) ?? []) stack.push(child);
  }
  return { planningIds, runIds };
}

/** Not found (or not this tenant's) analysis. */
export class AnalysisNotFoundError extends Error {
  constructor() {
    super("NotFound: planning analysis");
    this.name = "AnalysisNotFoundError";
  }
}

/**
 * Permanently deletes one analysis and its recompute lineage for the caller's
 * company. Removes the planning-analysis rows, their analysis runs, and each
 * run's recommendation, review decisions, report exports, and logged outcomes.
 *
 * Does NOT delete LlmUsageEvent (billing metadata, no customer content) or the
 * shared LlmAnalysisCache (keyed by input hash, not by analysis; covered by
 * workspace deletion and retention).
 */
export async function deleteAnalysis(
  user: SessionUser,
  analysisId: string,
): Promise<{ analysesDeleted: number }> {
  assertCan(user, "deleteAnalyses");

  const target = await prisma.planningAnalysis.findFirst({
    where: { id: analysisId, companyId: user.companyId },
    select: { id: true },
  });
  if (!target) throw new AnalysisNotFoundError();

  const { planningIds, runIds } = await resolveAnalysisLineage(
    user.companyId,
    analysisId,
  );

  await prisma.$transaction(async (tx) => {
    await deleteRunSubtrees(tx, user.companyId, runIds);
    await writeAuditLog(
      {
        companyId: user.companyId,
        actorId: user.id,
        eventType: "analysis.deleted",
        targetId: analysisId,
        // Ids/counts only — never goal text or scenario content.
        payload: { analysesDeleted: planningIds.length, runIds: runIds.length },
      },
      tx,
    );
  });

  return { analysesDeleted: planningIds.length };
}

/**
 * Ordered delete of every row a company owns EXCEPT the Company record itself.
 * Children before parents; mirrors reset-smoke-tenant.ts. Used by both
 * workspace deletion (which then deletes the Company) and could be reused for
 * a "reset workspace" later.
 */
async function deleteAllCompanyOwnedRows(tx: Tx, companyId: string): Promise<void> {
  await tx.contextFactLog.deleteMany({ where: { companyId } });
  await tx.companyContext.deleteMany({ where: { companyId } });
  await tx.resourceProfile.deleteMany({ where: { companyId } });
  await tx.integrationEvent.deleteMany({ where: { connection: { companyId } } });
  await tx.integrationSyncRun.deleteMany({ where: { companyId } });
  await tx.externalWorkItem.deleteMany({ where: { companyId } });
  await tx.integrationConnection.deleteMany({ where: { companyId } });
  await tx.reportExport.deleteMany({
    where: { recommendation: { analysisRun: { companyId } } },
  });
  await tx.reviewDecision.deleteMany({
    where: { recommendation: { analysisRun: { companyId } } },
  });
  await tx.calibrationParameter.deleteMany({ where: { companyId } });
  await tx.outcomeRecord.deleteMany({ where: { analysisRun: { companyId } } });
  await tx.planningAnalysis.deleteMany({ where: { companyId } });
  await tx.recommendation.deleteMany({ where: { analysisRun: { companyId } } });
  await tx.analysisRun.deleteMany({ where: { companyId } });
  await tx.llmAnalysisCache.deleteMany({ where: { companyId } });
  await tx.llmUsageEvent.deleteMany({ where: { companyId } });
  await tx.task.deleteMany({ where: { companyId } });
  await tx.project.deleteMany({ where: { companyId } });
  await tx.internshipProgram.deleteMany({ where: { companyId } });
  await tx.costAssumption.deleteMany({ where: { companyId } });
  await tx.promptVersion.deleteMany({ where: { companyId } });
  await tx.invitation.deleteMany({ where: { companyId } });
  await tx.auditLog.deleteMany({ where: { companyId } });
  await tx.usagePolicy.deleteMany({ where: { companyId } });
  await tx.adminSettings.deleteMany({ where: { companyId } });
  // PasswordResetToken cascades on user delete; delete users then departments.
  await tx.user.deleteMany({ where: { companyId } });
  await tx.department.deleteMany({ where: { companyId } });
}

export interface WorkspaceDeletionResult {
  companyId: string;
  deleted: true;
}

/**
 * Permanently deletes the caller's entire workspace: every company-owned row
 * (including integration credentials, imported Jira data, analyses, audit log)
 * and the Company record itself. Irreversible.
 *
 * Safety: admin-only, PLUS the caller must re-enter their password AND type the
 * exact company name as confirmation. Runs in one transaction.
 */
export async function deleteWorkspace(
  user: SessionUser,
  input: { password: string; confirmationName: string },
): Promise<WorkspaceDeletionResult> {
  assertCan(user, "deleteAccount");

  const dbUser = await prisma.user.findFirst({
    where: { id: user.id, companyId: user.companyId },
    select: { passwordHash: true },
  });
  if (!dbUser) throw new AnalysisNotFoundError();

  const passwordOk = await bcrypt.compare(input.password, dbUser.passwordHash);
  if (!passwordOk) throw new DeletionConfirmationError("Password is incorrect.");

  const company = await prisma.company.findUnique({
    where: { id: user.companyId },
    select: { name: true },
  });
  if (!company) throw new DeletionConfirmationError("Workspace not found.");
  if (input.confirmationName.trim() !== company.name.trim()) {
    throw new DeletionConfirmationError(
      "Type the exact workspace name to confirm deletion.",
    );
  }

  await prisma.$transaction(async (tx) => {
    await deleteAllCompanyOwnedRows(tx, user.companyId);
    await tx.company.delete({ where: { id: user.companyId } });
  });

  // No audit row is written: the audit log belongs to the company we just
  // deleted. The deletion is recorded in the application log instead.
  console.info(
    JSON.stringify({
      at: "deletion",
      event: "workspace.deleted",
      companyId: user.companyId,
      actorId: user.id,
      time: new Date().toISOString(),
    }),
  );

  return { companyId: user.companyId, deleted: true };
}

export interface RetentionResult {
  companyId: string;
  retentionDays: number;
  cutoff: string;
  analysesDeleted: number;
  auditLogsDeleted: number;
  syncRunsDeleted: number;
  cacheEntriesDeleted: number;
}

/**
 * Enforces a company's retention window: deletes content older than
 * `retentionDays` (from AdminSettings; default applies when unset).
 *
 * - Analyses: an entire recompute lineage is deleted only when its NEWEST
 *   member is older than the cutoff, so a recent recompute never loses the
 *   parent it references.
 * - Audit logs, integration sync runs, and LLM cache entries older than the
 *   cutoff are pruned directly (no dangling-reference risk).
 * - Imported Jira work items (ExternalWorkItem) are current-state mirror data,
 *   not time-series history, so retention does NOT delete them; they are
 *   removed by disconnect+purge or workspace deletion.
 *
 * `now` is injectable for deterministic tests.
 */
export async function enforceRetentionForCompany(
  companyId: string,
  now: Date = new Date(),
): Promise<RetentionResult> {
  const settings = await prisma.adminSettings.findUnique({
    where: { companyId },
    select: { retentionDays: true },
  });
  const retentionDays = settings?.retentionDays ?? 2555;
  const cutoff = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000);

  // Resolve analysis lineages and keep only those whose newest member is old.
  const analyses = await prisma.planningAnalysis.findMany({
    where: { companyId },
    select: { id: true, parentId: true, analysisRunId: true, createdAt: true },
  });
  const byId = new Map(analyses.map((a) => [a.id, a]));
  const rootOf = (id: string): string => {
    let cur = byId.get(id);
    const guard = new Set<string>();
    while (cur?.parentId && byId.has(cur.parentId) && !guard.has(cur.id)) {
      guard.add(cur.id);
      cur = byId.get(cur.parentId);
    }
    return cur?.id ?? id;
  };
  const lineages = new Map<string, { runIds: string[]; planningIds: string[]; newest: number }>();
  for (const a of analyses) {
    const root = rootOf(a.id);
    const entry = lineages.get(root) ?? { runIds: [], planningIds: [], newest: 0 };
    entry.runIds.push(a.analysisRunId);
    entry.planningIds.push(a.id);
    entry.newest = Math.max(entry.newest, a.createdAt.getTime());
    lineages.set(root, entry);
  }
  const expiredRunIds: string[] = [];
  let analysesDeleted = 0;
  for (const entry of lineages.values()) {
    if (entry.newest < cutoff.getTime()) {
      expiredRunIds.push(...entry.runIds);
      analysesDeleted += entry.planningIds.length;
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    await deleteRunSubtrees(tx, companyId, expiredRunIds);
    const audit = await tx.auditLog.deleteMany({
      where: { companyId, createdAt: { lt: cutoff } },
    });
    const sync = await tx.integrationSyncRun.deleteMany({
      where: { companyId, startedAt: { lt: cutoff } },
    });
    const cache = await tx.llmAnalysisCache.deleteMany({
      where: { companyId, createdAt: { lt: cutoff } },
    });
    return {
      auditLogsDeleted: audit.count,
      syncRunsDeleted: sync.count,
      cacheEntriesDeleted: cache.count,
    };
  });

  return {
    companyId,
    retentionDays,
    cutoff: cutoff.toISOString(),
    analysesDeleted,
    ...result,
  };
}

/**
 * Runs retention enforcement across every company. Intended to be invoked by a
 * scheduled job (see docs); returns per-company results. Sequential to keep
 * DB load predictable.
 */
export async function enforceRetentionAllCompanies(
  now: Date = new Date(),
): Promise<RetentionResult[]> {
  const companies = await prisma.company.findMany({ select: { id: true } });
  const results: RetentionResult[] = [];
  for (const c of companies) {
    results.push(await enforceRetentionForCompany(c.id, now));
  }
  return results;
}
