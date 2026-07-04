import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function ReportsPage() {
  const user = await requireUser();
  const reports = await prisma.reportExport.findMany({
    where: {
      recommendation: { analysisRun: { companyId: user.companyId } },
    },
    orderBy: { createdAt: "desc" },
    include: { recommendation: true },
    take: 50,
  });

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Reports</h1>
      <div className="space-y-4">
        {reports.map((report) => (
          <div key={report.id} className="card">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                <strong>{report.format}</strong> ·{" "}
                {report.createdAt.toISOString()}
              </div>
              <Link href={`/recommendations/${report.recommendationId}`}>
                Recommendation
              </Link>
            </div>
            <pre className="max-h-80 overflow-auto rounded-md bg-slate-50 p-3 text-xs">
              {report.content}
            </pre>
          </div>
        ))}
        {reports.length === 0 ? (
          <p className="text-sm text-slate-500">No exports yet.</p>
        ) : null}
      </div>
    </AppShell>
  );
}
