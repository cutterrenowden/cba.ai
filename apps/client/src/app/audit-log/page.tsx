import Link from "next/link";
import { can } from "@cba/api";
import { prisma } from "@cba/db";
import { AppShell } from "@/components/app-shell";
import { PermissionDenied, PlanningPageHeader } from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/app/planning/analyses/format";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Audit log" };

/**
 * Audit trail with human attribution (audit BL-10): actor IDs resolve to
 * names/emails (full ID on hover), targets resolve to linked objects with a
 * type label, timestamps use the app's standard local format (ISO on
 * hover), and review-decision rows expand to show the decision, reason
 * code, and rationale that were recorded — the log's whole purpose.
 * Read-side presentation only; rows remain append-only.
 */

const EVENT_LABELS: Record<string, string> = {
  "planning_analysis.created": "Analysis created",
  "plan.recomputed": "Analysis recomputed",
  "review.decision": "Review decision",
  "review.override": "Review override",
  "report.exported": "Report exported",
  "context.imported": "Context imported",
  "company.seeded": "Company seeded",
  "outcome.logged": "Outcome logged",
  "calibration.parameter_proposed": "Calibration parameter proposed",
  "calibration.parameter_decided": "Calibration parameter decided",
  "misuse.automated_hiring_attempt": "Misuse blocked: automated hiring attempt",
};

function eventLabel(eventType: string): string {
  return EVENT_LABELS[eventType] ?? eventType.replaceAll("_", " ").replaceAll(".", " — ");
}

const DECISION_LABELS: Record<string, string> = {
  approve: "Approved",
  reject: "Rejected",
  override: "Overridden",
  request_info: "Information requested",
};

interface TargetInfo {
  label: string;
  href?: string;
}

export default async function AuditLogPage() {
  const user = await requireUser();

  if (!can(user, "viewAudit")) {
    // Restricted state matches every other restricted page (audit BL-46 /
    // C2-06): a real h1 via PlanningPageHeader (clears axe
    // page-has-heading-one) on the themed page surface. min-h-screen wraps
    // the shell (dashboard precedent) so no unthemed slab shows behind the
    // black card in dark mode.
    return (
      <div className="min-h-screen bg-background text-on-surface">
        <AppShell user={user}>
          <PlanningPageHeader eyebrow="Governance" title="Audit log" />
          <div className="mt-stack-md">
            <PermissionDenied description="Only reviewers and administrators can read the audit trail. Contact an administrator if you need access." />
          </div>
        </AppShell>
      </div>
    );
  }

  const logs = await prisma.auditLog.findMany({
    where: { companyId: user.companyId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  // --- Actor attribution: resolve IDs to names/emails in one query. ---
  const actorIds = [...new Set(logs.map((log) => log.actorId).filter((id): id is string => id !== null))];
  const actors = actorIds.length
    ? await prisma.user.findMany({
        where: { id: { in: actorIds } },
        select: { id: true, name: true, email: true },
      })
    : [];
  const actorById = new Map(actors.map((actor) => [actor.id, actor]));

  // --- Target resolution, by event type. ---
  const decisionIds = logs
    .filter((log) => log.eventType.startsWith("review.") && log.targetId)
    .map((log) => log.targetId as string);
  const decisions = decisionIds.length
    ? await prisma.reviewDecision.findMany({
        where: {
          id: { in: decisionIds },
          recommendation: { analysisRun: { companyId: user.companyId } },
        },
        include: {
          reviewer: { select: { name: true } },
          recommendation: {
            include: { analysisRun: { include: { planningAnalysis: { select: { id: true, goal: true } } } } },
          },
        },
      })
    : [];
  const decisionById = new Map(decisions.map((decision) => [decision.id, decision]));

  const analysisIds = logs
    .filter(
      (log) =>
        (log.eventType === "planning_analysis.created" || log.eventType === "plan.recomputed") &&
        log.targetId,
    )
    .map((log) => log.targetId as string);
  // Outcome events target the OutcomeRecord itself; the analysis they belong
  // to lives in the event payload (see logOutcome in @cba/api). Resolve it in
  // the same company-scoped query so the row can link to the analysis.
  for (const log of logs) {
    if (log.eventType === "outcome.logged") {
      const analysisId = (log.eventPayload as { analysisId?: unknown } | null)?.analysisId;
      if (typeof analysisId === "string") analysisIds.push(analysisId);
    }
  }
  const analyses = analysisIds.length
    ? await prisma.planningAnalysis.findMany({
        where: { id: { in: analysisIds }, companyId: user.companyId },
        select: { id: true, goal: true },
      })
    : [];
  const analysisById = new Map(analyses.map((analysis) => [analysis.id, analysis]));

  // Export targets resolve to the analysis they exported (audit
  // 06-vc-verify-V1 / 10-adversarial-qa-v1-04): an auditor tracing an
  // export should not have to correlate by timestamp.
  const reportIds = logs
    .filter((log) => log.eventType === "report.exported" && log.targetId)
    .map((log) => log.targetId as string);
  const reports = reportIds.length
    ? await prisma.reportExport.findMany({
        where: {
          id: { in: reportIds },
          recommendation: { analysisRun: { companyId: user.companyId } },
        },
        select: {
          id: true,
          recommendation: {
            select: {
              analysisRun: {
                select: { planningAnalysis: { select: { goal: true } } },
              },
            },
          },
        },
      })
    : [];
  const reportById = new Map(reports.map((report) => [report.id, report]));

  // Events targeting the company itself (e.g. the seed event) show its
  // name, not a CUID.
  const companyIsTarget = logs.some((log) => log.targetId === user.companyId);
  const company = companyIsTarget
    ? await prisma.company.findUnique({
        where: { id: user.companyId },
        select: { id: true, name: true },
      })
    : null;

  function targetInfo(log: (typeof logs)[number]): TargetInfo | null {
    if (!log.targetId) return null;
    const decision = decisionById.get(log.targetId);
    if (decision) {
      const analysis = decision.recommendation.analysisRun.planningAnalysis;
      return analysis
        ? { label: `Analysis: ${analysis.goal}`, href: `/planning/analyses/${analysis.id}` }
        : { label: "Review decision" };
    }
    const analysis = analysisById.get(log.targetId);
    if (analysis) {
      return { label: `Analysis: ${analysis.goal}`, href: `/planning/analyses/${analysis.id}` };
    }
    if (log.eventType === "report.exported") {
      const goal = reportById.get(log.targetId)?.recommendation.analysisRun.planningAnalysis?.goal;
      return {
        label: goal ? `Exported report — ${goal}` : "Exported report",
        href: "/planning/reports",
      };
    }
    if (log.eventType === "outcome.logged") {
      const analysisId = (log.eventPayload as { analysisId?: unknown } | null)?.analysisId;
      const outcomeAnalysis = typeof analysisId === "string" ? analysisById.get(analysisId) : undefined;
      return outcomeAnalysis
        ? { label: `Analysis: ${outcomeAnalysis.goal}`, href: `/planning/analyses/${outcomeAnalysis.id}` }
        : { label: "Outcome record" };
    }
    if (
      log.eventType === "calibration.parameter_proposed" ||
      log.eventType === "calibration.parameter_decided"
    ) {
      // The target is a CalibrationParameter CUID; the payload's key is the
      // friendly identity, and the parameter page shows the full history.
      const key = (log.eventPayload as { key?: unknown } | null)?.key;
      return {
        label:
          typeof key === "string"
            ? `Calibration parameter: ${key.replaceAll("_", " ")}`
            : "Calibration parameter",
        href: "/planning/calibration",
      };
    }
    if (company && log.targetId === company.id) {
      return { label: `Company: ${company.name}` };
    }
    return { label: log.targetId };
  }

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <AppShell user={user}>
        <PlanningPageHeader
          eyebrow="Governance"
          title="Audit log"
          description="Append-only application audit trail with payload hashes. Review decisions expand to show the recorded decision, reason code, and rationale."
        />

        <div className="mt-stack-md overflow-x-auto rounded-plan-lg border border-outline-variant bg-surface">
          <table className="w-full min-w-[52rem] border-collapse font-plan-sans text-body-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-high text-left">
                <th scope="col" className="px-3 py-2 font-medium text-on-surface-variant">
                  Time
                </th>
                <th scope="col" className="px-3 py-2 font-medium text-on-surface-variant">
                  Event
                </th>
                <th scope="col" className="px-3 py-2 font-medium text-on-surface-variant">
                  Actor
                </th>
                <th scope="col" className="px-3 py-2 font-medium text-on-surface-variant">
                  Target
                </th>
                <th scope="col" className="px-3 py-2 font-medium text-on-surface-variant">
                  Hash
                </th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const actor = log.actorId ? actorById.get(log.actorId) : null;
                const target = targetInfo(log);
                const decision = log.targetId ? decisionById.get(log.targetId) : null;
                return (
                  <tr key={log.id} className="border-b border-outline-variant/50 align-top last:border-b-0">
                    <td className="whitespace-nowrap px-3 py-2 text-on-surface-variant" title={log.createdAt.toISOString()}>
                      {formatDateTime(log.createdAt.toISOString())}
                    </td>
                    <td className="px-3 py-2 text-on-surface">
                      {decision ? (
                        <details>
                          <summary
                            className="cursor-pointer rounded-plan text-on-surface hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                            title={log.eventType}
                          >
                            {eventLabel(log.eventType)}
                          </summary>
                          <div className="mt-2 rounded-plan-lg border border-outline-variant bg-surface-container-low px-3 py-2">
                            <p className="text-on-surface">
                              {DECISION_LABELS[decision.decision] ?? decision.decision} — reason code:{" "}
                              {decision.reasonCode}
                            </p>
                            <p className="mt-1 text-on-surface-variant">{decision.reason}</p>
                            {decision.selectedOption ? (
                              <p className="mt-1 text-on-surface-variant">
                                Adopted option: {decision.selectedOption}
                              </p>
                            ) : null}
                            <p className="mt-1 text-on-surface-variant">
                              Decided by {decision.reviewer.name} on{" "}
                              {formatDateTime(decision.createdAt.toISOString())}
                            </p>
                          </div>
                        </details>
                      ) : (
                        <span title={log.eventType}>{eventLabel(log.eventType)}</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {actor ? (
                        <span title={`${log.actorId} · ${actor.email}`}>
                          <span className="text-on-surface">{actor.name}</span>{" "}
                          <span className="text-on-surface-variant">({actor.email})</span>
                        </span>
                      ) : (
                        <span className="text-on-surface-variant" title={log.actorId ?? undefined}>
                          {log.actorId ? "Former member" : "System"}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {target?.href ? (
                        <Link
                          href={target.href}
                          className="rounded-plan text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                          title={log.targetId ?? undefined}
                        >
                          {target.label}
                        </Link>
                      ) : target ? (
                        <span className="text-on-surface-variant" title={log.targetId ?? undefined}>
                          {target.label}
                        </span>
                      ) : (
                        <span className="text-on-surface-variant">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs text-on-surface-variant" title={log.payloadHash}>
                      {log.payloadHash.slice(0, 12)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </AppShell>
    </div>
  );
}
