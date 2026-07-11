import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function ReviewsPage() {
  const user = await requireUser();
  const pending = await prisma.recommendation.findMany({
    where: {
      analysisRun: { companyId: user.companyId },
      requiresHumanReview: true,
      reviewStatus: { in: ["pending", "info_requested"] },
    },
    orderBy: { createdAt: "desc" },
    include: { analysisRun: true },
  });

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Human review queue</h1>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Recommendation</th>
              <th>Option</th>
              <th>Confidence</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {pending.map((rec) => (
              <tr key={rec.id}>
                <td>{rec.id.slice(0, 8)}</td>
                <td>{rec.recommendedOption}</td>
                <td>{rec.confidence.toFixed(2)}</td>
                <td>{rec.reviewStatus}</td>
                <td>
                  <Link href={`/recommendations/${rec.id}/review`}>Review</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {pending.length === 0 ? (
          <p className="text-sm text-slate-500">No pending reviews.</p>
        ) : null}
      </div>
    </AppShell>
  );
}
