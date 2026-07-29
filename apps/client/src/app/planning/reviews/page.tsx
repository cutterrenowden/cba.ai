import { can } from "@cba/api";
import { AppShell } from "@/components/app-shell";
import {
  Banner,
  EmptyState,
  ErrorBanner,
  PermissionDenied,
  PlanningPageHeader,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import { recomputeVersionLabels } from "@/app/planning/analyses/version-labels";
import { ReviewQueueTable } from "./review-queue-table";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Review queue" };

export default async function ReviewsPage() {
  const user = await requireUser();

  if (!can(user, "viewRecommendations")) {
    return (
      <AppShell user={user}>
        <PlanningPageHeader eyebrow="Planning" title="Review queue" />
        <div className="mt-stack-md">
          <PermissionDenied />
        </div>
      </AppShell>
    );
  }

  // The analyses list feeds the same created-at version ordinals the
  // analyses page shows, so same-override recomputes stay distinguishable
  // in the queue too (C2-03). Best-effort: if the fetch fails, rows fall
  // back to the plain "Recomputed" marker.
  const [result, analysesResult] = await Promise.all([
    dataSource.getReviews(),
    dataSource.getAnalyses(),
  ]);
  const versionLabels = recomputeVersionLabels(analysesResult.ok ? analysesResult.data : []);

  return (
    <AppShell user={user}>
      {/* One name for the decision surface (audit BL-23): nav "Reviews",
          page "Review queue" — matching the Settings hub and dashboard. */}
      <PlanningPageHeader
        eyebrow="Planning"
        title="Review queue"
        description="Plans awaiting a reviewer decision. Open an analysis to approve, reject, or override it."
      />

      <div className="mt-stack-md">
        {!can(user, "reviewRecommendations") ? (
          <Banner>
            Decisions here are recorded by reviewers and admins. Your role can
            browse the queue and open each analysis, but cannot approve,
            reject, or override.
          </Banner>
        ) : null}
        {!result.ok ? (
          <ErrorBanner error={result.error} />
        ) : result.data.reviews.length === 0 ? (
          <EmptyState
            title="Review queue is clear"
            description="New plans will appear here when they are ready to choose."
          />
        ) : (
          <ReviewQueueTable reviews={result.data.reviews} versionLabels={versionLabels} />
        )}
      </div>
    </AppShell>
  );
}
