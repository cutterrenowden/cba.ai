import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import { updateAssumptionAction } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function AssumptionsPage() {
  const user = await requireUser();
  const rows = await prisma.costAssumption.findMany({
    where: { companyId: user.companyId },
    orderBy: [{ key: "asc" }, { version: "desc" }],
  });

  const latestByKey = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    if (!latestByKey.has(row.key)) latestByKey.set(row.key, row);
  }
  const assumptions = Array.from(latestByKey.values());

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Cost assumptions</h1>
      <p className="mb-4 text-sm text-slate-600">
        Changes create a new version and write an audit log. Finance analysts and
        admins can edit.
      </p>
      <div className="space-y-4">
        {assumptions.map((a) => (
          <form key={a.id} action={updateAssumptionAction} className="card grid gap-3 md:grid-cols-4">
            <input type="hidden" name="key" value={a.key} />
            <div className="md:col-span-4 font-medium">{a.key}</div>
            <div>
              <label>Low</label>
              <input className="input" name="lowValue" type="number" step="any" defaultValue={a.lowValue ?? undefined} />
            </div>
            <div>
              <label>Base</label>
              <input className="input" name="baseValue" type="number" step="any" defaultValue={a.baseValue} required />
            </div>
            <div>
              <label>High</label>
              <input className="input" name="highValue" type="number" step="any" defaultValue={a.highValue ?? undefined} />
            </div>
            <div>
              <label>Unit</label>
              <input className="input" name="unit" defaultValue={a.unit} />
            </div>
            <div>
              <label>Source</label>
              <input className="input" name="source" defaultValue={a.source ?? ""} />
            </div>
            <div>
              <label>Stale after (days)</label>
              <input className="input" name="staleAfterDays" type="number" defaultValue={a.staleAfterDays} />
            </div>
            <div className="text-xs text-slate-500 md:col-span-2">
              Owner: {a.owner ?? "n/a"} · version {a.version} · effective{" "}
              {a.effectiveAt.toISOString().slice(0, 10)}
            </div>
            <div>
              <button className="btn" type="submit">
                Save new version
              </button>
            </div>
          </form>
        ))}
      </div>
    </AppShell>
  );
}
