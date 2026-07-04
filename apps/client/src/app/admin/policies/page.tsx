import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import { updatePoliciesAction } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function PoliciesPage() {
  const user = await requireUser();
  const settings = await prisma.adminSettings.findUnique({
    where: { companyId: user.companyId },
  });

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Policies</h1>
      <form action={updatePoliciesAction} className="card grid gap-3 md:grid-cols-2">
        <div>
          <label htmlFor="confidenceReviewThreshold">Confidence review threshold</label>
          <input
            className="input"
            id="confidenceReviewThreshold"
            name="confidenceReviewThreshold"
            type="number"
            step="0.01"
            defaultValue={settings?.confidenceReviewThreshold ?? 0.7}
          />
        </div>
        <div>
          <label htmlFor="deadlineMissPolicyThreshold">Deadline miss policy threshold</label>
          <input
            className="input"
            id="deadlineMissPolicyThreshold"
            name="deadlineMissPolicyThreshold"
            type="number"
            step="0.01"
            defaultValue={settings?.deadlineMissPolicyThreshold ?? 0.85}
          />
        </div>
        <div>
          <label htmlFor="strategicOffsetCap">Strategic offset cap</label>
          <input
            className="input"
            id="strategicOffsetCap"
            name="strategicOffsetCap"
            type="number"
            defaultValue={settings?.strategicOffsetCap ?? 50000}
          />
        </div>
        <div>
          <label htmlFor="retentionDays">Retention days</label>
          <input
            className="input"
            id="retentionDays"
            name="retentionDays"
            type="number"
            defaultValue={settings?.retentionDays ?? 2555}
          />
        </div>
        <div className="md:col-span-2 text-sm text-slate-600">
          Protected traits and automated hiring remain hard-blocked regardless of
          policy settings. Legal review is required before production deployment.
        </div>
        <div>
          <button className="btn" type="submit">
            Save policies
          </button>
        </div>
      </form>
    </AppShell>
  );
}
