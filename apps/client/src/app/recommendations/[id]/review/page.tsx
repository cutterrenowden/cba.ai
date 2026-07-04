import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import { notFound } from "next/navigation";
import { reviewAction } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const recommendation = await prisma.recommendation.findFirst({
    where: { id, analysisRun: { companyId: user.companyId } },
  });
  if (!recommendation) notFound();

  const options = (recommendation.rankedOptionsJson as Array<{ optionType: string }>) ?? [];

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Human review</h1>
      <p className="mb-4 text-sm text-slate-600">
        Reviewers must provide a reason code and explanation. Approvals certify
        that no final hiring decision is automated by this system.
      </p>
      <form action={reviewAction} className="card grid gap-3">
        <input type="hidden" name="recommendationId" value={id} />
        <div>
          <label htmlFor="decision">Decision</label>
          <select className="input" id="decision" name="decision" defaultValue="approve">
            <option value="approve">Approve</option>
            <option value="reject">Reject</option>
            <option value="override">Override</option>
            <option value="request_info">Request info</option>
          </select>
        </div>
        <div>
          <label htmlFor="selectedOption">Override option (if override)</label>
          <select className="input" id="selectedOption" name="selectedOption" defaultValue="">
            <option value="">Keep current</option>
            {options.map((o) => (
              <option key={o.optionType} value={o.optionType}>
                {o.optionType}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="reasonCode">Reason code</label>
          <input className="input" id="reasonCode" name="reasonCode" required placeholder="deadline_risk" />
        </div>
        <div>
          <label htmlFor="reason">Explanation</label>
          <textarea className="input min-h-28" id="reason" name="reason" required />
        </div>
        <button className="btn" type="submit">
          Submit review decision
        </button>
      </form>
    </AppShell>
  );
}
