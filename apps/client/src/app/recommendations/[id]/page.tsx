import { prisma } from "@cba/db";
import {
  ConfidenceBadge,
  DecisionSupportBanner,
  Panel,
  ReviewStatusChip,
  WarningList,
} from "@cba/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exportReportAction } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

type RankedOption = {
  optionType: string;
  expectedTotalCost: number;
  expectedNetValue: number;
  roi: number | null;
  expectedTimeHours: number;
  expectedQuality: number;
  riskScore: number;
  confidence: number;
  score: number;
  excluded: boolean;
  exclusionReason?: string;
  components?: Record<string, number>;
  warnings?: string[];
};

type SensitivityDriver = {
  assumption: string;
  base: number;
  flipThreshold: number | null;
  impactOnScore: number;
  description: string;
};

export default async function RecommendationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;

  const recommendation = await prisma.recommendation.findFirst({
    where: { id, analysisRun: { companyId: user.companyId } },
    include: { analysisRun: true, reviewDecisions: true },
  });
  if (!recommendation) notFound();

  const ranked = (recommendation.rankedOptionsJson as RankedOption[]) ?? [];
  const sensitivity = (recommendation.sensitivityJson as SensitivityDriver[]) ?? [];
  const warnings = (recommendation.warningsJson as string[]) ?? [];
  const assumptions = recommendation.assumptionsJson as Record<string, unknown>;
  const top = ranked.find((r) => !r.excluded);

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      {query.error ? <WarningList warnings={[query.error]} /> : null}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Recommendation</h1>
        <ConfidenceBadge value={recommendation.confidence} />
        <ReviewStatusChip status={recommendation.reviewStatus} />
        <Link className="btn-secondary" href={`/recommendations/${id}/review`}>
          Review
        </Link>
        <Link className="btn-secondary" href={`/analysis-runs/${recommendation.analysisRunId}`}>
          Analysis run
        </Link>
      </div>

      <Panel title="Recommended option">
        <p className="text-lg font-semibold">
          {recommendation.recommendedOption ?? "None (defer / blocked)"}
        </p>
        <p className="mt-2 text-sm text-slate-700">{recommendation.explanation}</p>
      </Panel>

      <WarningList warnings={warnings} />

      <Panel title="Ranked options">
        <table className="table">
          <thead>
            <tr>
              <th>Option</th>
              <th>Cost</th>
              <th>Net value</th>
              <th>ROI</th>
              <th>Time</th>
              <th>Quality</th>
              <th>Risk</th>
              <th>Score</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((option) => (
              <tr key={option.optionType}>
                <td>{option.optionType}</td>
                <td>{option.expectedTotalCost?.toFixed?.(0) ?? option.expectedTotalCost}</td>
                <td>{option.expectedNetValue?.toFixed?.(0)}</td>
                <td>{option.roi == null ? "n/a" : option.roi.toFixed(2)}</td>
                <td>{option.expectedTimeHours}</td>
                <td>{option.expectedQuality}</td>
                <td>{option.riskScore}</td>
                <td>{option.score?.toFixed?.(3)}</td>
                <td>
                  {option.excluded
                    ? `excluded: ${option.exclusionReason ?? ""}`
                    : option.optionType === recommendation.recommendedOption
                      ? "recommended"
                      : "alternative"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="Cost component breakdown (top option)">
        {top?.components ? (
          <table className="table">
            <tbody>
              {Object.entries(top.components).map(([key, value]) => (
                <tr key={key}>
                  <td>{key}</td>
                  <td>{Number(value).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-slate-600">No component breakdown available.</p>
        )}
      </Panel>

      <Panel title="Sensitivity drivers">
        <table className="table">
          <thead>
            <tr>
              <th>Assumption</th>
              <th>Base</th>
              <th>Flip threshold</th>
              <th>Impact</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {sensitivity.slice(0, 8).map((driver) => (
              <tr key={driver.assumption}>
                <td>{driver.assumption}</td>
                <td>{driver.base}</td>
                <td>{driver.flipThreshold ?? "n/a"}</td>
                <td>{driver.impactOnScore}</td>
                <td>{driver.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="Assumptions">
        <pre className="overflow-auto rounded-md bg-slate-50 p-3 text-xs">
          {JSON.stringify(assumptions, null, 2)}
        </pre>
      </Panel>

      <Panel title="Human-review status">
        <p className="text-sm">
          Requires human review:{" "}
          <strong>{recommendation.requiresHumanReview ? "yes" : "no"}</strong>
        </p>
        <p className="text-sm">Status: {recommendation.reviewStatus}</p>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {recommendation.reviewDecisions.map((d) => (
            <li key={d.id}>
              {d.decision} · {d.reasonCode} · {d.reason}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Machine-readable JSON summary">
        <pre className="overflow-auto rounded-md bg-slate-900 p-3 text-xs text-slate-100">
          {JSON.stringify(recommendation.jsonSummary, null, 2)}
        </pre>
      </Panel>

      <Panel title="Export report">
        <p className="mb-3 text-sm text-slate-600">
          Final export is blocked while required human review is unresolved.
        </p>
        <div className="flex gap-3">
          <form action={exportReportAction}>
            <input type="hidden" name="recommendationId" value={recommendation.id} />
            <input type="hidden" name="format" value="markdown" />
            <button className="btn" type="submit">
              Export markdown
            </button>
          </form>
          <form action={exportReportAction}>
            <input type="hidden" name="recommendationId" value={recommendation.id} />
            <input type="hidden" name="format" value="json" />
            <button className="btn-secondary" type="submit">
              Export JSON
            </button>
          </form>
        </div>
      </Panel>
    </AppShell>
  );
}
