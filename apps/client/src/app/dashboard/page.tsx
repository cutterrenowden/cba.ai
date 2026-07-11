import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await requireUser();
  const [tasks, recommendations, pendingReviews] = await Promise.all([
    prisma.task.findMany({
      where: { companyId: user.companyId },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.recommendation.findMany({
      where: { analysisRun: { companyId: user.companyId } },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { analysisRun: true },
    }),
    prisma.recommendation.count({
      where: {
        analysisRun: { companyId: user.companyId },
        requiresHumanReview: true,
        reviewStatus: "pending",
      },
    }),
  ]);

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Dashboard</h1>
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="card">
          <div className="text-sm text-slate-500">Recent tasks</div>
          <div className="text-2xl font-semibold">{tasks.length}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Recommendations</div>
          <div className="text-2xl font-semibold">{recommendations.length}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Pending reviews</div>
          <div className="text-2xl font-semibold">{pendingReviews}</div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 font-semibold">Latest recommendations</h2>
          <ul className="space-y-2 text-sm">
            {recommendations.map((rec) => (
              <li key={rec.id}>
                <Link href={`/recommendations/${rec.id}`}>
                  {rec.recommendedOption ?? "no option"} · confidence{" "}
                  {rec.confidence.toFixed(2)} · {rec.reviewStatus}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2 className="mb-2 font-semibold">Latest tasks</h2>
          <ul className="space-y-2 text-sm">
            {tasks.map((task) => (
              <li key={task.id}>
                {task.title}
                {task.prohibitedDataDetected ? (
                  <span className="ml-2 text-red-700">prohibited data flagged</span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
