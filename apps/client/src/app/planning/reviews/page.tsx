import { can } from "@cba/api";
import { AppShell } from "@/components/app-shell";
import {
  EmptyState,
  ErrorBanner,
  PermissionDenied,
  PlanningPageHeader,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import { ReviewQueueTable } from "./review-queue-table";

export default async function ReviewsPage() {
  const user = await requireUser();

  if (!can(user, "viewRecommendations")) {
    return (
      <AppShell user={user}>
        <PlanningPageHeader eyebrow="Planning" title="Pending reviews" />
        <div className="mt-stack-md">
          <PermissionDenied />
        </div>
      </AppShell>
    );
  }

  const result = await dataSource.getReviews();

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Planning"
        title="Decision queue"
        description="Plans ready for a decision. Planning analyses open in the scenario simulator; classic task recommendations open in the original review flow."
      />

      <div className="mt-stack-md">
        {!result.ok ? (
          <ErrorBanner error={result.error} />
        ) : result.data.reviews.length === 0 ? (
          <EmptyState
            title="Decision queue is clear"
            description="New plans will appear here when they are ready to choose."
          />
        ) : (
          <ReviewQueueTable reviews={result.data.reviews} />
        )}
      </div>
    </AppShell>
  );
}
