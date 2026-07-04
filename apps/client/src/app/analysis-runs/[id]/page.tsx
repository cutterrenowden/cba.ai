import { prisma } from "@cba/db";
import { DecisionSupportBanner, Panel } from "@cba/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function AnalysisRunPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const run = await prisma.analysisRun.findFirst({
    where: { id, companyId: user.companyId },
    include: { recommendation: true, task: true, project: true, program: true },
  });
  if (!run) notFound();

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Analysis run</h1>
      <Panel title="Run metadata">
        <dl className="grid gap-2 text-sm md:grid-cols-2">
          <div>
            <dt className="text-slate-500">Status</dt>
            <dd>{run.status}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Mode</dt>
            <dd>{run.mode}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Created</dt>
            <dd>{run.createdAt.toISOString()}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Subject</dt>
            <dd>
              {run.task?.title ?? run.project?.title ?? run.program?.title ?? "n/a"}
            </dd>
          </div>
        </dl>
        {run.recommendation ? (
          <p className="mt-3 text-sm">
            <Link href={`/recommendations/${run.recommendation.id}`}>
              Open recommendation
            </Link>
          </p>
        ) : null}
      </Panel>
      <Panel title="Estimates (agent proposals)">
        <pre className="overflow-auto rounded-md bg-slate-50 p-3 text-xs">
          {JSON.stringify(run.estimatesJson, null, 2)}
        </pre>
      </Panel>
      <Panel title="Decision engine output">
        <pre className="overflow-auto rounded-md bg-slate-50 p-3 text-xs">
          {JSON.stringify(run.decisionJson, null, 2)}
        </pre>
      </Panel>
    </AppShell>
  );
}
