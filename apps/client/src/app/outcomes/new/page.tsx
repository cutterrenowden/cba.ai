import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import { logOutcomeAction } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function NewOutcomePage() {
  const user = await requireUser();
  const runs = await prisma.analysisRun.findMany({
    where: { companyId: user.companyId, status: { in: ["complete", "review_required"] } },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { task: true, program: true, project: true },
  });

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Outcome logging</h1>
      <p className="mb-4 text-sm text-slate-600">
        Log actuals for calibration. Do not enter protected traits or personal
        sensitive attributes.
      </p>
      <form action={logOutcomeAction} className="card grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="analysisRunId">Analysis run</label>
          <select className="input" id="analysisRunId" name="analysisRunId" required>
            {runs.map((run) => (
              <option key={run.id} value={run.id}>
                {run.id.slice(0, 8)} ·{" "}
                {run.task?.title ?? run.project?.title ?? run.program?.title ?? run.mode}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="actualCost">Actual cost</label>
          <input className="input" id="actualCost" name="actualCost" type="number" required />
        </div>
        <div>
          <label htmlFor="actualTimeHours">Actual time (hours)</label>
          <input className="input" id="actualTimeHours" name="actualTimeHours" type="number" required />
        </div>
        <div>
          <label htmlFor="actualQualityScore">Actual quality (0-1)</label>
          <input className="input" id="actualQualityScore" name="actualQualityScore" type="number" step="0.01" min="0" max="1" required />
        </div>
        <div>
          <label htmlFor="actualReworkHours">Rework hours</label>
          <input className="input" id="actualReworkHours" name="actualReworkHours" type="number" />
        </div>
        <div>
          <label htmlFor="actualSupervisionHours">Supervision hours</label>
          <input className="input" id="actualSupervisionHours" name="actualSupervisionHours" type="number" />
        </div>
        <div>
          <label htmlFor="actualReviewHours">Review hours</label>
          <input className="input" id="actualReviewHours" name="actualReviewHours" type="number" />
        </div>
        <div className="flex items-center gap-2 md:col-span-2">
          <input id="deadlineMet" name="deadlineMet" type="checkbox" />
          <label htmlFor="deadlineMet" className="mb-0">
            Deadline met
          </label>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="notes">Notes</label>
          <textarea className="input min-h-24" id="notes" name="notes" />
        </div>
        <div className="md:col-span-2">
          <button className="btn" type="submit">
            Log outcome
          </button>
        </div>
      </form>
    </AppShell>
  );
}
