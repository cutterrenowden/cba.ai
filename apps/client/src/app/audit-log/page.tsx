import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function AuditLogPage() {
  const user = await requireUser();
  const logs = await prisma.auditLog.findMany({
    where: { companyId: user.companyId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Audit log</h1>
      <p className="mb-4 text-sm text-slate-600">
        Append-only application audit trail with payload hashes.
      </p>
      <div className="card overflow-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Event</th>
              <th>Actor</th>
              <th>Target</th>
              <th>Hash</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="whitespace-nowrap">{log.createdAt.toISOString()}</td>
                <td>{log.eventType}</td>
                <td>{log.actorId?.slice(0, 8) ?? "system"}</td>
                <td>{log.targetId?.slice(0, 8) ?? "—"}</td>
                <td className="font-mono text-xs">{log.payloadHash.slice(0, 12)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
